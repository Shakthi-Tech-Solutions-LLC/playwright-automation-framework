import { test, expect } from '@playwright/test';
import type { Suite } from '@playwright/test/reporter';
import { readFile } from 'node:fs/promises';
import { createProvider, readConfig } from '../ai/config';
import { diagnose } from '../ai/diagnostics';
import AIReporter from '../reporters/ai';

const env = {
  AI_ENABLED: 'true',
  AI_API_KEY: 'synthetic-secret',
  AI_MODEL: 'sample/model',
  AI_MAX_RETRIES: '0',
};
const config = readConfig(env)!;
const originalFetch = globalThis.fetch;
const originalEnv = process.env;
const cwd = process.cwd();
let calls = 0;
test.beforeEach(() => {
  calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new Error('unexpected fetch');
  };
});
test.afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = originalEnv;
  process.chdir(cwd);
});
const analysis = {
  summary: 'Mismatch',
  possibleRootCause: 'Data changed',
  supportingEvidence: ['assertion'],
  suggestedResolution: 'Review expected value',
  confidence: 'low',
};
const response = (data: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] });
const diagnostic = diagnose(
  'failed',
  'expect(foo) password=pw Jane Doe user@example.org https://host/?token=secret Authorization: Bearer token',
);
const reporter = () => {
  const instance = new AIReporter();
  instance.onBegin({}, {
    allTests: () =>
      ['expect(foo)', 'expect(bar)', 'HTTP 500', 'timeout'].map((message) => ({
        outcome: () => 'unexpected',
        results: [{ status: 'failed', error: { message } }],
      })),
  } as unknown as Suite);
  return instance;
};

test('disabled by default even with invalid settings', async () => {
  process.env = { AI_MAX_FAILURES: '999' };
  expect(readConfig()).toBeUndefined();
  await reporter().onEnd();
  expect(calls).toBe(0);
});

test('rejects unsafe configuration', () => {
  for (const option of [
    { AI_MAX_FAILURES: '999' },
    { AI_MAX_RETRIES: '-1' },
    { AI_MODEL: '' },
    { AI_PROVIDER: 'other' },
    { AI_BASE_URL: 'http://local' },
  ]) {
    expect(() => createProvider(readConfig({ ...env, ...option })!)).toThrow('configuration');
  }
});

test('classification uses only fixed safe signals', () => {
  for (const [message, category] of [
    ['HTTP 503', 'possible application defect'],
    ['strict mode violation', 'locator issue'],
    ['expect(x)', 'assertion failure'],
    ['ECONNRESET', 'network failure'],
    ['ENOENT', 'environment issue'],
    ['Timeout exceeded', 'timeout'],
    ['other', 'unknown'],
  ])
    expect(diagnose('failed', message).category).toBe(category);
});

test('OpenAI-compatible payload excludes raw diagnostics and extra properties', async () => {
  let sent: RequestInit | undefined;
  let endpoint = '';
  globalThis.fetch = async (url, init) => {
    endpoint = String(url);
    sent = init;
    return response({ ...analysis, summary: config.apiKey, extra: 'ignored' });
  };
  const input = { ...diagnostic, trace: 'private' };
  expect(await createProvider(config).analyze(input)).toEqual({
    ...analysis,
    summary: '[redacted]',
  });
  expect(endpoint).toBe('https://integrate.api.nvidia.com/v1/chat/completions');
  expect(sent?.redirect).toBe('error');
  expect(new Headers(sent?.headers).get('Authorization')).toBe('Bearer ' + config.apiKey);
  const body = JSON.parse(String(sent?.body));
  expect(body.model).toBe(config.model);
  expect(JSON.parse(body.messages[1].content)).toEqual({
    category: 'assertion failure',
    operation: 'assertion',
    status: 'failed',
  });
});

test('malformed envelope, JSON and analysis are rejected', async () => {
  for (const result of [
    new Response('bad'),
    Response.json({}),
    response({ ...analysis, confidence: 1 }),
    response({ ...analysis, supportingEvidence: [] }),
    response({ ...analysis, summary: ' ' }),
  ]) {
    globalThis.fetch = async () => result;
    await expect(createProvider(config).analyze(diagnostic)).rejects.toMatchObject({
      code: 'malformed',
    });
  }
});

for (const [status, code, count] of [
  [401, 'authentication', 1],
  [403, 'authentication', 1],
  [429, 'rate-limit', 1],
  [503, 'provider', 2],
] as const) {
  test('bounded handling of ' + status, async () => {
    globalThis.fetch = async () => {
      calls++;
      return new Response(config.apiKey, {
        status,
        headers: { 'Retry-After': status === 429 ? '60' : '0' },
      });
    };
    await expect(
      createProvider({ ...config, maxRetries: 1 }).analyze(diagnostic),
    ).rejects.toMatchObject({ code, message: code });
    expect(calls).toBe(count);
  });
}

test('recovers from rate limit', async () => {
  globalThis.fetch = async () =>
    ++calls === 1 ? new Response(null, { status: 429 }) : response(analysis);
  expect(await createProvider({ ...config, maxRetries: 1 }).analyze(diagnostic)).toEqual(analysis);
  expect(calls).toBe(2);
});

test('aborts a stalled request', async () => {
  globalThis.fetch = async (_, init) =>
    new Promise((_, reject) => init!.signal!.addEventListener('abort', () => reject(new Error())));
  await expect(
    createProvider({ ...config, timeoutMs: 100 }).analyze(diagnostic),
  ).rejects.toMatchObject({ code: 'timeout' });
});

for (const offline of [true, false]) {
  test('report deduplicates, caps and preserves status, offline=' + offline, async () => {
    process.chdir(test.info().outputPath('.'));
    process.env = { ...env, AI_MAX_FAILURES: '2' };
    globalThis.fetch = async () => {
      calls++;
      if (offline) throw new Error(config.apiKey);
      return response(analysis);
    };
    expect(await reporter().onEnd()).toBeUndefined();
    expect(calls).toBe(offline ? 1 : 2);
    const path = 'test-results/ai-analysis/failures.';
    const json = await readFile(path + 'json', 'utf8');
    const md = await readFile(path + 'md', 'utf8');
    expect(json + md).not.toContain(config.apiKey);
    expect(md).toContain(offline ? 'unavailable: network' : 'Mismatch');
    expect(JSON.parse(json)).toMatchObject({
      advisory: true,
      omitted: 1,
      failures: [{ tests: [1, 2] }, { tests: [3] }],
    });
  });
}

test('rejects untrusted labels at the transport boundary', async () => {
  const input = Object.assign({}, diagnostic);
  Object.assign(input, { operation: 'customer@example.org' });
  await expect(createProvider(config).analyze(input)).rejects.toMatchObject({
    code: 'configuration',
  });
  expect(calls).toBe(0);
});
