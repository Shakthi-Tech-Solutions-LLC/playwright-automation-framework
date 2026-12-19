import { defineConfig } from '@playwright/test';
import native from '../../visual/playwright.config';
export default defineConfig({
  ...native,
  testDir: './visual',
  outputDir: '../../sauce-results/visual',
  reporter: [
    ['list'],
    ['../../reporters/comparison/reporter.mjs'],
    ['html', { outputFolder: '../../sauce-reports/visual', open: 'never' }],
  ],
  snapshotPathTemplate: '{testDir}/../baselines/{platform}/{projectName}/{arg}{ext}',
  use: { ...native.use, testIdAttribute: 'data-test', viewport: { width: 1280, height: 900 } },
});
