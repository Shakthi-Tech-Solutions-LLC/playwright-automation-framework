import * as dotenv from 'dotenv';

dotenv.config({ path: process.env.ENV_FILE ?? '.env' });

/** Public demo defaults; override with environment variables in your own project. */
export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://playwright.dev',
  apiBaseUrl: process.env.API_BASE_URL ?? 'https://jsonplaceholder.typicode.com',
} as const;
