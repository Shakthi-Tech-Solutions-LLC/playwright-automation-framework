import { expect, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class PlaywrightHomePage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<void> {
    await this.goto('/');
  }

  async expectGetStartedVisible(): Promise<void> {
    await expect(this.page.getByRole('link', { name: 'Get started' }).first()).toBeVisible();
  }
}
