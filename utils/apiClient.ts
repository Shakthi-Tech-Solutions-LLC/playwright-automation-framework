import type { APIRequestContext, APIResponse } from '@playwright/test';

/** Thin typed API helper; keep assertions in tests. */
export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly baseUrl: string,
  ) {}

  async get(path: string): Promise<APIResponse> {
    return this.request.get(new URL(path, this.baseUrl).toString());
  }

  async post(path: string, data: unknown): Promise<APIResponse> {
    return this.request.post(new URL(path, this.baseUrl).toString(), { data });
  }
}
