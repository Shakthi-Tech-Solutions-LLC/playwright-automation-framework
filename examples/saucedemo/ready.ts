import type { Page } from '@playwright/test';

export async function settle(page: Page) {
  // Keep hover effects outside the comparison region after clicks or navigation.
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    // WebKit can resolve fonts.ready before dynamically mounted controls trigger font loading.
    await Promise.all(
      ['400', '500', '700'].map((weight) => document.fonts.load(weight + ' 14px "DM Sans"')),
    );
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    await Promise.all(Array.from(document.images, (image) => image.decode()));
  });
}
