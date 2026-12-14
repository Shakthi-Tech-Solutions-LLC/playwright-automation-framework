import { defineConfig } from '@playwright/test';
import '../config/env';
export default defineConfig({ testDir: '.', reporter: [['list'], ['../reporters/ai.ts']] });
