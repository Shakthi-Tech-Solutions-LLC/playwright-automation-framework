import { test as base } from '../../fixtures/visual';
import { LoginPage, ProductsPage, CartPage, CheckoutPage } from './pages';
import { backpack } from './data';
export { expect } from '@playwright/test';

export const test = base.extend<{
  login: LoginPage;
  products: ProductsPage;
  cart: CartPage;
  checkout: CheckoutPage;
}>({
  login: async ({ page }, use) => {
    const login = new LoginPage(page);
    await login.open();
    await use(login);
  },
  products: async ({ login, page }, use) => {
    await login.login();
    const products = new ProductsPage(page);
    await products.ready();
    await use(products);
  },
  cart: async ({ products, page }, use) => {
    await products.add(backpack);
    await products.openCart();
    await use(new CartPage(page));
  },
  checkout: async ({ cart, page }, use) => {
    await cart.checkout();
    await use(new CheckoutPage(page));
  },
});
