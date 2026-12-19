import { expect, type Locator, type Page } from '@playwright/test';

export interface Visual {
  checkWindow(name: string, mask?: Locator[]): Promise<void>;
  checkElement(name: string, element: Locator, mask?: Locator[]): Promise<void>;
}

export interface ImageSession {
  check(name: string, png: Buffer): Promise<void>;
  finish(abort: boolean): Promise<void>;
}

export function visualChecks(page: Page, fullPage: boolean, session?: ImageSession): Visual {
  const names = new Set<string>();
  async function check(name: string, mask: Locator[], element?: Locator) {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(name) || names.has(name))
      throw new Error('Use unique lowercase checkpoint slugs within each test.');
    names.add(name);
    // Missing required masks must fail before any capture or upload.
    for (const region of mask) await expect(region).toBeVisible();
    const options = { mask, animations: 'disabled', caret: 'hide', scale: 'css' } as const;
    if (session) {
      const png = element
        ? await element.screenshot(options)
        : await page.screenshot({ ...options, fullPage });
      await session.check(name, png);
    } else if (element) {
      await expect(element).toHaveScreenshot(name + '.png', options);
    } else {
      await expect(page).toHaveScreenshot(name + '.png', { ...options, fullPage });
    }
  }
  return {
    checkWindow: (name, mask = []) => check(name, mask),
    checkElement: (name, element, mask = []) => check(name, mask, element),
  };
}
