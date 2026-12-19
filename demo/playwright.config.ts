import { defineConfig } from '@playwright/test';
import '../config/env';
export default defineConfig({
  testDir: '.',
  outputDir: '../demo-results',
  reporter: [['list'], ['../reporters/ai.ts']],
});
