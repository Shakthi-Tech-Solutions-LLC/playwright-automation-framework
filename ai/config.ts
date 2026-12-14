import { AIConfig, AIError, Provider } from './provider';
import { NimProvider } from './nim';

function bounded(value: string | undefined, fallback: number, min: number, max: number) {
  const n = Number(value || fallback);
  if (!Number.isInteger(n) || n < min || n > max) throw new AIError('configuration');
  return n;
}

export function readConfig(env = process.env): AIConfig | undefined {
  if (env.AI_ENABLED !== 'true') return;
  return {
    provider: env.AI_PROVIDER || 'nvidia-nim',
    apiKey: env.AI_API_KEY?.trim() || '',
    model: env.AI_MODEL?.trim() || '',
    baseUrl: env.AI_BASE_URL || 'https://integrate.api.nvidia.com/v1',
    timeoutMs: bounded(env.AI_TIMEOUT_MS, 10000, 100, 30000),
    maxRetries: bounded(env.AI_MAX_RETRIES, 1, 0, 3),
    maxFailures: bounded(env.AI_MAX_FAILURES, 5, 1, 20),
  };
}

export function createProvider(config: AIConfig): Provider {
  switch (config.provider) {
    case 'nvidia-nim':
      return new NimProvider(config);
    default:
      throw new AIError('configuration');
  }
}
