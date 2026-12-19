import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env';
import { visualConfig } from './config';

const config = visualConfig();
if (config.provider === 'applitools') {
  if (process.argv.some((arg) => arg.startsWith('--update-snapshots') || arg === '-u'))
    throw new Error('Baseline updates require the native provider.');
  process.env.APPLITOOLS_BATCH_ID ||= randomUUID();
}
export default defineConfig({
  testDir: '../tests/visual',
  outputDir: '../visual-results',
  snapshotPathTemplate: '{testDir}/baselines/{projectName}/{testFilePath}/{testName}/{arg}{ext}',
  updateSnapshots: 'none',
  forbidOnly: !!process.env.CI,
  workers: 1,
  reporter: [
    ['list'],
    ['../reporters/comparison/reporter.mjs'],
    ['html', { outputFolder: '../visual-report', open: 'never' }],
  ],
  use: {
    baseURL: env.baseUrl,
    viewport: { width: 800, height: 600 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: config.ratio, threshold: 0 } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
