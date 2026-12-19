import { existsSync } from 'node:fs';
import { test, expect } from '../fixtures';
import { users } from '../data';
import { ProductsPage } from '../pages';
import { settle } from '../ready';

test('AI001 duplicate product images', async ({ page, login }) => {
  await login.login(users.problem);
  const products = new ProductsPage(page);
  await products.ready();
  await expect(products.images).toHaveCount(6);
  const sources = await products.images.evaluateAll((images) =>
    images.map((img) => img.getAttribute('src')),
  );
  expect(
    new Set(sources).size,
    'Possible application defect - duplicate product images in catalog',
  ).toBe(sources.length);
});
test('AI002 ambiguous locator', async ({ products }) => {
  await products.names.click();
});
test('AI003 incorrect expected price', async ({ products }) => {
  expect(await products.prices.first().innerText()).toBe('$0.01');
});
test('AI004 delayed navigation', async ({ page }) => {
  await page.route('https://www.saucedemo.com/', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ body: 'Delayed synthetic page' });
  });
  await page.goto('https://www.saucedemo.com/', { timeout: 200 });
});
test('AI005 connection reset', async ({ page }) => {
  await page.route('https://www.saucedemo.com/', (route) => route.abort('connectionreset'));
  await page.goto('https://www.saucedemo.com/');
});
test('AI006 compare visual user with standard inventory', async ({ login, page }) => {
  test.skip(
    !existsSync(test.info().snapshotPath('inventory.png', { kind: 'screenshot' })),
    'Create and inspect the standard inventory with npm run test:sauce:update first.',
  );
  await login.login(users.visual);
  await new ProductsPage(page).ready();
  await settle(page);
  await expect(page.getByTestId('inventory-list')).toHaveScreenshot('inventory.png', {
    animations: 'disabled',
    caret: 'hide',
    scale: 'css',
    threshold: 0,
  });
});
