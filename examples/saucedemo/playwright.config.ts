import { defineConfig } from '@playwright/test';
import '../../config/env';

export default defineConfig({
  testDir: './functional',
  outputDir: '../../sauce-results/functional',
  workers: 2,
  retries: 0,
  reporter: [
    ['list'],
    ['../../reporters/ai.ts'],
    ['html', { outputFolder: '../../sauce-reports/functional', open: 'never' }],
  ],
  use: {
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 10000,
  },
  projects: (['chromium', 'firefox', 'webkit'] as const).map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
});
