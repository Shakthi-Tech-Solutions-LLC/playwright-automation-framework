import { test, expect } from '../fixtures';
import { users, backpack, light, password } from '../data';

test('TC001 @smoke sign in', async ({ products, page }) => {
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(products.names).toContainText([backpack]);
});
for (const [name, user, secret, error] of [
  ['TC002 invalid credentials', users.standard, 'incorrect', 'Username and password do not match'],
  ['TC003 locked account', users.locked, password, 'locked out'],
  ['TC004 empty username', '', password, 'Username is required'],
  ['TC005 empty password', users.standard, '', 'Password is required'],
]) {
  test(name, async ({ login }) => {
    await login.login(user, secret);
    await expect(login.error).toContainText(error);
    await expect(login.submit).toBeVisible();
  });
}
test('TC006 product catalog', async ({ products }) => {
  await expect(products.names).toHaveText([
    backpack,
    light,
    'Sauce Labs Bolt T-Shirt',
    'Sauce Labs Fleece Jacket',
    'Sauce Labs Onesie',
    'Test.allTheThings() T-Shirt (Red)',
  ]);
});
test('TC007 sort by ascending price', async ({ products }) => {
  await products.sort.selectOption('lohi');
  await expect(products.prices).toHaveText([
    '$7.99',
    '$9.99',
    '$15.99',
    '$15.99',
    '$29.99',
    '$49.99',
  ]);
});
test('TC008 product details', async ({ products }) => {
  await products.details(backpack);
  await expect(products.names).toHaveText(backpack);
  await expect(products.prices).toHaveText('$29.99');
});
test('TC009 @smoke add backpack', async ({ cart }) => {
  await expect(cart.items).toHaveText([backpack]);
});
test('TC010 add two products', async ({ products, page }) => {
  await products.add(backpack);
  await products.add(light);
  await products.openCart();
  await expect(page.getByTestId('inventory-item-name')).toHaveText([backpack, light]);
});
test('TC011 remove product', async ({ cart, products }) => {
  await expect(cart.items).toHaveCount(1);
  await cart.remove(backpack);
  await expect(cart.items).toHaveCount(0);
  await expect(products.badge).toHaveCount(0);
});
test('TC012 cart badge counts distinct products', async ({ products }) => {
  await products.add(light);
  await expect(products.badge).toHaveText('1');
  await products.add(backpack);
  await expect(products.badge).toHaveText('2');
});
test('TC013 checkout requires first name', async ({ checkout }) => {
  await checkout.continueButton.click();
  await expect(checkout.error).toContainText('First Name is required');
});
test('TC014 checkout totals', async ({ checkout }) => {
  await checkout.review();
  const summary = checkout.summary;
  await expect(summary.getByTestId('inventory-item-name')).toHaveText(backpack);
  await expect(summary.getByTestId('subtotal-label')).toHaveText('Item total: $29.99');
  await expect(summary.getByTestId('tax-label')).toHaveText('Tax: $2.40');
  await expect(summary.getByTestId('total-label')).toHaveText('Total: $32.39');
});
test('TC015 @smoke complete demo order', async ({ checkout, products }) => {
  await checkout.review();
  await checkout.finish();
  await expect(products.badge).toHaveCount(0);
});
test('TC016 logout', async ({ products, login, page }) => {
  await products.logout();
  await expect(login.submit).toBeVisible();
  await expect(page).toHaveURL('https://www.saucedemo.com/');
});
