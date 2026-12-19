import { setTimeout as sleep } from 'node:timers/promises';
import {
  categories,
  statusValues,
  operationValues,
  AIConfig,
  AIError,
  Analysis,
  Diagnostic,
  Provider,
} from './provider';

export const defaultNimUrl = 'https://integrate.api.nvidia.com/v1';
const maxResponseBytes = 64 * 1024;

async function readContent(response: Response): Promise<unknown> {
  if (!response.body) throw new AIError('malformed');
  const reader = response.body.getReader();
  const buffer = new Uint8Array(maxResponseBytes);
  let size = 0;
  try {
    if (Number(response.headers.get('content-length')) > maxResponseBytes)
      throw new AIError('oversized');
    // Count decoded bytes too, including compressed or chunked responses.
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxResponseBytes) throw new AIError('oversized');
      buffer.set(value, size);
      size += value.byteLength;
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  const body = JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)));
  return body?.choices?.[0]?.message?.content;
}

const instructions =
  'Give advisory Playwright failure analysis based only on supplied signals. Distinguish hypotheses from evidence. No code or commands. Return only JSON with nonempty strings summary, possibleRootCause, suggestedResolution, confidence (low, medium or high), and supportingEvidence (1-5 short strings).';

function parse(content: unknown, key: string): Analysis {
  const invalid = new AIError('malformed');
  function field(value: unknown) {
    if (typeof value !== 'string' || !value.trim() || value.length > 1500) throw invalid;
    return value.split(key).join('[redacted]').trim();
  }
  if (typeof content !== 'string') throw invalid;
  const data = JSON.parse(content);
  const evidence = data?.supportingEvidence;
  if (
    !Array.isArray(evidence) ||
    !evidence.length ||
    evidence.length > 5 ||
    !['low', 'medium', 'high'].includes(data.confidence)
  )
    throw invalid;
  return {
    summary: field(data.summary),
    possibleRootCause: field(data.possibleRootCause),
    supportingEvidence: evidence.map(field),
    suggestedResolution: field(data.suggestedResolution),
    confidence: data.confidence,
  };
}

function retryDelay(header: string | null) {
  if (!header) return;
  const ms = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
  return Number.isNaN(ms) ? undefined : Math.max(0, ms);
}

export class NimProvider implements Provider {
  private readonly endpoint: string;
  constructor(
    private readonly config: AIConfig,
    trustedBaseUrl = defaultNimUrl,
  ) {
    try {
      // Pin the entire API root independently of environment-controlled configuration.
      const base = config.baseUrl.replace(/\/$/, '');
      const url = new URL(base);
      if (
        base !== trustedBaseUrl.replace(/\/$/, '') ||
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        base !== url.origin + (url.pathname === '/' ? '' : url.pathname) ||
        !/^\/(?:[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*)?$/.test(url.pathname) ||
        !config.apiKey ||
        !config.model ||
        config.model.includes(config.apiKey)
      )
        throw new Error();
      this.endpoint = base + '/chat/completions';
    } catch {
      throw new AIError('configuration');
    }
  }

  async analyze(request: Diagnostic, deadline?: AbortSignal): Promise<Analysis> {
    for (let attempt = 0; ; attempt++) {
      try {
        if (deadline?.aborted) throw new AIError('deadline');
        return await this.complete(request, deadline);
      } catch (error) {
        if (
          !(error instanceof AIError) ||
          attempt >= this.config.maxRetries ||
          !['network', 'timeout', 'rate-limit', 'provider'].includes(error.code) ||
          (error.retryAfterMs ?? 0) > 5000
        )
          throw error;
        try {
          await sleep(Math.max(250 * 2 ** attempt, error.retryAfterMs ?? 0), undefined, {
            signal: deadline,
          });
        } catch {
          throw new AIError('deadline');
        }
      }
    }
  }

  private async complete(
    { category, status, operation }: Diagnostic,
    deadline?: AbortSignal,
  ): Promise<Analysis> {
    if (
      !categories.includes(category) ||
      !statusValues.includes(status) ||
      !operationValues.includes(operation)
    ) {
      throw new AIError('configuration');
    }
    const { apiKey, model, timeoutMs } = this.config;
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, timeoutMs);
    deadline?.addEventListener('abort', abort, { once: true });
    const signal = controller.signal;
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          max_tokens: 700,
          messages: [
            { role: 'system', content: instructions },
            { role: 'user', content: JSON.stringify({ category, status, operation }) },
          ],
        }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        const code = response.status;
        if (code === 401 || code === 403) throw new AIError('authentication');
        if (code === 429 || code >= 500)
          throw new AIError(
            code === 429 ? 'rate-limit' : 'provider',
            retryDelay(response.headers.get('retry-after')),
          );
        throw new AIError('configuration');
      }
      return parse(await readContent(response), apiKey);
    } catch (error) {
      if (deadline?.aborted) throw new AIError('deadline');
      if (error instanceof AIError) throw error;
      throw new AIError(
        signal.aborted ? 'timeout' : error instanceof SyntaxError ? 'malformed' : 'network',
      );
    } finally {
      clearTimeout(timer);
      deadline?.removeEventListener('abort', abort);
    }
  }
}
