import { defineConfig } from '@playwright/test';
import '../../config/env';
if (process.argv.some((arg) => arg.startsWith('--update-snapshots') || arg === '-u'))
  throw new Error('The failure experiments cannot update baselines.');
export default defineConfig({
  testDir: './experiments',
  workers: 1,
  retries: 0,
  outputDir: '../../sauce-results/experiments',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  use: {
    testIdAttribute: 'data-test',
    viewport: { width: 1280, height: 900 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  },
  updateSnapshots: 'none',
  snapshotPathTemplate: '{testDir}/../baselines/{platform}/{projectName}/{arg}{ext}',
  reporter: [
    ['list'],
    ['../../reporters/comparison/reporter.mjs'],
    ['../../reporters/ai.ts', { localDiagnostics: true }],
    ['html', { outputFolder: '../../sauce-reports/experiments', open: 'never' }],
  ],
});
