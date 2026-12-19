import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

test('demo isolates artifacts and reporter errors preserve real Playwright exit codes', async () => {
  const root = test.info().outputPath('project');
  const prior = join(root, 'test-results', 'prior.txt');
  await mkdir(join(root, 'test-results'), { recursive: true });
  await writeFile(prior, 'preserve');
  for (const file of [
    'demo/playwright.config.ts',
    'demo/failure.spec.ts',
    'config/env.ts',
    'ai/provider.ts',
    'ai/config.ts',
    'ai/nim.ts',
    'ai/diagnostics.ts',
    'reporters/ai.ts',
  ]) {
    await cp(join(__dirname, '..', file), join(root, file));
  }
  const marker = join(root, 'called');
  await writeFile(
    join(root, 'offline.cjs'),
    `
    globalThis.fetch = async () => {
      require('node:fs').writeFileSync('called','yes');
      throw new Error('mock transport failure');
    };
  `,
  );
  function run() {
    const result = spawnSync(
      process.execPath,
      [
        '--require',
        './offline.cjs',
        require.resolve('@playwright/test/cli'),
        'test',
        '--config',
        'demo/playwright.config.ts',
      ],
      {
        cwd: root,
        timeout: 10000,
        encoding: 'utf8',
        env: {
          ...process.env,
          ENV_FILE: join(root, '.missing'),
          AI_ENABLED: 'true',
          AI_API_KEY: 'synthetic-secret',
          AI_MODEL: 'sample/model',
          AI_PROVIDER: 'nvidia-nim',
          AI_BASE_URL: '',
          AI_MAX_RETRIES: '0',
          AI_MAX_FAILURES: '5',
          AI_TIMEOUT_MS: '10000',
          AI_BUDGET_MS: '60000',
        },
      },
    );
    expect(result.error).toBeUndefined();
    expect(result.stdout + result.stderr).not.toContain('synthetic-secret');
    return result;
  }
  const failed = run();
  expect(failed.status).toBe(1);
  expect(failed.stdout).toContain('1 failed');
  expect(await readFile(prior, 'utf8')).toBe('preserve');
  const dir = join(root, 'demo-results', 'ai-analysis');
  for (const ext of ['md', 'json']) {
    const report = await readFile(join(dir, 'failures.' + ext), 'utf8');
    expect(report).toContain('network');
    expect(report).not.toContain('synthetic-secret');
  }
  expect(await readFile(marker, 'utf8')).toBe('yes');
  // A regular file blocks mkdir even when the runner has elevated permissions.
  await writeFile(
    join(root, 'demo', 'failure.spec.ts'),
    `
    import { test,expect } from '@playwright/test';
    import { writeFileSync } from 'node:fs';
    import { join } from 'node:path';
    test('blocked report',()=>{
      writeFileSync(join(test.info().project.outputDir,'ai-analysis'),'blocked');
      expect(1).toBe(2);
    });
  `,
  );
  const blocked = run();
  expect(blocked.status).toBe(1);
  expect(blocked.stdout).toContain('1 failed');
  expect(blocked.stdout + blocked.stderr).toContain('AI analysis unavailable');
  await writeFile(marker, 'untouched');
  await writeFile(
    join(root, 'demo', 'failure.spec.ts'),
    `
    import {test,expect} from '@playwright/test';
    test('success',()=>expect(1).toBe(1));
    test('expected',()=>{test.fail();expect(1).toBe(2)});
    test('recovered',()=>expect(test.info().retry).toBe(1));
    test.describe.configure({retries:1});
  `,
  );
  const passed = run();
  expect(passed.status).toBe(0);
  expect(passed.stdout).toContain('1 flaky');
  expect(await readFile(marker, 'utf8')).toBe('untouched');
});
