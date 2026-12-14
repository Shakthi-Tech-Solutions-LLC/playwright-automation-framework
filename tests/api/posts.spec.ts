import { test, expect } from '@playwright/test';
import { env } from '../../config/env';
import { ApiClient } from '../../utils/apiClient';

test('@smoke public API responds with a post', async ({ request }) => {
  const api = new ApiClient(request, env.apiBaseUrl);
  const response = await api.get('/posts/1');
  expect(response.ok()).toBeTruthy();
  const body: unknown = await response.json();
  expect(body).toEqual(expect.objectContaining({ id: 1, userId: 1 }));
});

test('public API accepts a demo POST', async ({ request }) => {
  const api = new ApiClient(request, env.apiBaseUrl);
  const response = await api.post('/posts', { title: 'example', body: 'sample', userId: 1 });
  expect(response.status()).toBe(201);
  expect(await response.json()).toEqual(expect.objectContaining({ title: 'example' }));
});
