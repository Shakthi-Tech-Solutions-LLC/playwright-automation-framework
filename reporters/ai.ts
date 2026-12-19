import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import type { FullConfig, Reporter, Suite } from '@playwright/test/reporter';
import { createProvider, readConfig } from '../ai/config';
import { diagnose } from '../ai/diagnostics';
import { AIError, Analysis, Diagnostic, ErrorCode, Provider } from '../ai/provider';

interface Group {
  tests: number[];
  diagnostic: Diagnostic;
  analysis?: Analysis;
  unavailable?: ErrorCode | 'disabled';
}

function markdown(group: Group) {
  const { diagnostic, analysis } = group;
  const heading = '## Tests ' + group.tests.join(', ') + ' — ' + diagnostic.category;
  const details = analysis
    ? [
        'Summary: ' + analysis.summary,
        'Possible root cause: ' + analysis.possibleRootCause,
        'Supporting evidence: ' + analysis.supportingEvidence.join(' / '),
        'Suggested resolution: ' + analysis.suggestedResolution,
        'Confidence: ' + analysis.confidence,
      ]
    : ['Analysis unavailable: ' + group.unavailable];
  // Indent every line to render untrusted model output as literal text.
  return (
    heading +
    '\n\n' +
    diagnostic.status +
    ' / ' +
    diagnostic.operation +
    '\n\n' +
    details.join('\n').replace(/^/gm, '    ')
  );
}

export default class AIReporter implements Reporter {
  private suite?: Suite;
  private outputDir = 'test-results';
  constructor(
    private readonly options: { trustedBaseUrl?: string; localDiagnostics?: boolean } = {},
  ) {}
  onBegin(config: Pick<FullConfig, 'projects'>, suite: Suite) {
    this.outputDir = config.projects[0]?.outputDir ?? 'test-results';
    this.suite = suite;
  }
  printsToStdio() {
    return false;
  }

  async onEnd(): Promise<void> {
    try {
      const config = readConfig();
      if ((!config && !this.options.localDiagnostics) || !this.suite) return;
      const groups = new Map<string, Group>();
      let omitted = 0;
      this.suite.allTests().forEach((test, index) => {
        const result = test.results.at(-1);
        if (
          test.outcome() !== 'unexpected' ||
          !result ||
          (result.status !== 'failed' && result.status !== 'timedOut')
        )
          return;
        const diagnostic = diagnose(result.status, result.error?.message ?? '');
        const key = JSON.stringify(diagnostic);
        const existing = groups.get(key);
        if (existing) existing.tests.push(index + 1);
        else if (groups.size < (config?.maxFailures ?? 20))
          groups.set(key, { tests: [index + 1], diagnostic });
        else omitted++;
      });
      if (!groups.size) return;
      const deadline = config && AbortSignal.timeout(config.budgetMs);
      const failures = [...groups.values()];
      let provider: Provider | undefined;
      let stopped: ErrorCode | undefined;
      for (const group of failures) {
        if (!config || !deadline) {
          group.unavailable = 'disabled';
          continue;
        }
        if (deadline.aborted) stopped = 'deadline';
        if (stopped) {
          group.unavailable = stopped;
          continue;
        }
        try {
          provider ??= createProvider(config, this.options.trustedBaseUrl);
          group.analysis = await provider.analyze(group.diagnostic, deadline);
        } catch (error) {
          group.unavailable = error instanceof AIError ? error.code : 'provider';
          if (group.unavailable !== 'malformed') stopped = group.unavailable;
        }
      }
      const dir = join(this.outputDir, 'ai-analysis');
      await mkdir(dir, { recursive: true });
      await writeFile(
        dir + '/failures.json',
        JSON.stringify({ advisory: true, omitted, failures }, null, 2),
      );
      await writeFile(
        dir + '/failures.md',
        [
          '# Advisory failure analysis',
          'Verify all suggestions manually. Test numbers follow suite order. Omitted failures: ' +
            omitted,
          ...failures.map(markdown),
        ].join('\n\n'),
      );
    } catch {
      console.warn(
        'AI analysis unavailable. Check configuration and report directory permissions.',
      );
    }
  }
}
