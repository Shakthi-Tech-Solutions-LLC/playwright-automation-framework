import type { Page } from '@playwright/test';

/** Foundation for app-specific page objects. */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  async goto(path = '/'): Promise<void> {
    await this.page.goto(path);
  }
}
