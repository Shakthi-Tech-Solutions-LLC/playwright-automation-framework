import { test } from '../fixtures';
import { backpack } from '../data';
import { settle } from '../ready';

test('VT001 login form', async ({ login, page, visual }) => {
  await settle(page);
  await visual.checkElement('login', page.locator('form').filter({ has: login.submit }));
});
test('VT002 inventory', async ({ products, page, visual }) => {
  await products.ready();
  await settle(page);
  await visual.checkElement('inventory', page.getByTestId('inventory-list'));
});
test('VT003 product details', async ({ products, page, visual }) => {
  await products.details(backpack);
  await settle(page);
  await visual.checkElement('details', page.getByTestId('inventory-container'));
});
test('VT004 cart', async ({ cart, page, visual }) => {
  await cart.items.first().waitFor();
  await settle(page);
  await visual.checkElement('cart', page.getByTestId('cart-contents-container'));
});
test('VT005 checkout information', async ({ checkout, page, visual }) => {
  await checkout.continueButton.waitFor();
  await settle(page);
  await visual.checkElement('checkout', page.getByTestId('checkout-info-container'));
});
test('VT006 order confirmation', async ({ checkout, page, visual }) => {
  await checkout.review();
  await checkout.finish();
  await settle(page);
  await visual.checkElement('confirmation', page.getByTestId('checkout-complete-container'));
});
