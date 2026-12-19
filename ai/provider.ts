export const categories = [
  'possible application defect',
  'visual regression',
  'locator issue',
  'assertion failure',
  'network failure',
  'environment issue',
  'timeout',
  'unknown',
] as const;
export type Category = (typeof categories)[number];
export const operationValues = [
  'navigation',
  'click',
  'fill',
  'assertion',
  'request',
  'unknown',
] as const;
export const statusValues = ['failed', 'timedOut'] as const;
export interface Diagnostic {
  category: Category;
  status: (typeof statusValues)[number];
  operation: (typeof operationValues)[number];
}
export interface Analysis {
  summary: string;
  possibleRootCause: string;
  supportingEvidence: string[];
  suggestedResolution: string;
  confidence: 'low' | 'medium' | 'high';
}
export interface Provider {
  analyze(request: Diagnostic, deadline?: AbortSignal): Promise<Analysis>;
}
export interface AIConfig {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl: string;
  timeoutMs: number;
  budgetMs: number;
  maxRetries: number;
  maxFailures: number;
}
export type ErrorCode =
  | 'configuration'
  | 'deadline'
  | 'oversized'
  | 'authentication'
  | 'timeout'
  | 'rate-limit'
  | 'malformed'
  | 'network'
  | 'provider';
export class AIError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly retryAfterMs?: number,
  ) {
    super(code);
  }
}
