import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  reporter: 'list',
  workers: 1,
  outputDir: '../.unit-results',
});
