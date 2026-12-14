import { defineConfig, devices } from '@playwright/test';
import { env } from './config/env';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['./reporters/ai.ts'],
    ['html', { open: 'never' }],
    ['allure-playwright', { outputFolder: 'allure-results' }],
  ],
  use: {
    baseURL: env.baseUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testMatch: '**/ui/**/*.spec.ts' },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testMatch: '**/ui/**/*.spec.ts' },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: '**/ui/**/*.spec.ts' },
    { name: 'api', testMatch: '**/api/**/*.spec.ts' },
  ],
});
