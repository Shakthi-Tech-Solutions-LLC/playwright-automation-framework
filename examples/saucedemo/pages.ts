import { expect } from '@playwright/test';
import { BasePage } from '../../pages/BasePage';
import { password, users, customer } from './data';

export class LoginPage extends BasePage {
  get submit() {
    return this.page.getByTestId('login-button');
  }
  get error() {
    return this.page.getByTestId('error');
  }
  async open() {
    await this.goto('https://www.saucedemo.com/');
    await expect(this.submit).toBeVisible();
  }
  async login(username: string = users.standard, secret = password) {
    await this.page.getByTestId('username').fill(username);
    await this.page.getByTestId('password').fill(secret);
    await this.submit.click();
  }
}
export class ProductsPage extends BasePage {
  get names() {
    return this.page.getByTestId('inventory-item-name');
  }
  get prices() {
    return this.page.getByTestId('inventory-item-price');
  }
  get badge() {
    return this.page.getByTestId('shopping-cart-badge');
  }
  get images() {
    return this.page.getByTestId('inventory-list').getByRole('img');
  }
  get sort() {
    return this.page.getByTestId('product-sort-container');
  }
  async ready() {
    await expect(this.page.getByTestId('title')).toHaveText('Products');
    await expect(this.page.getByTestId('inventory-list')).toBeVisible();
  }
  async add(name: string) {
    await this.page
      .getByTestId('inventory-item')
      .filter({ has: this.page.getByText(name, { exact: true }) })
      .getByRole('button', { name: 'Add to cart' })
      .click();
  }
  async details(name: string) {
    await this.page.getByText(name, { exact: true }).click();
    await expect(this.page.getByTestId('back-to-products')).toBeVisible();
  }
  async openCart() {
    await this.page.getByTestId('shopping-cart-link').click();
    await expect(this.page.getByTestId('title')).toHaveText('Your Cart');
  }
  async logout() {
    await this.page.getByRole('button', { name: 'Open Menu' }).click();
    await this.page.getByTestId('logout-sidebar-link').click();
  }
}
export class CartPage extends BasePage {
  get items() {
    return this.page.getByTestId('cart-list').getByTestId('inventory-item-name');
  }
  async remove(name: string) {
    await this.page
      .getByTestId('inventory-item')
      .filter({ hasText: name })
      .getByRole('button', { name: 'Remove' })
      .click();
  }
  async checkout() {
    await this.page.getByTestId('checkout').click();
    await expect(this.page.getByTestId('checkout-info-container')).toBeVisible();
  }
}
export class CheckoutPage extends BasePage {
  get error() {
    return this.page.getByTestId('error');
  }
  get continueButton() {
    return this.page.getByTestId('continue');
  }
  get summary() {
    return this.page.getByTestId('checkout-summary-container');
  }
  async review(data = customer) {
    await this.page.getByTestId('firstName').fill(data.first);
    await this.page.getByTestId('lastName').fill(data.last);
    await this.page.getByTestId('postalCode').fill(data.postal);
    await this.continueButton.click();
    await expect(this.summary).toBeVisible();
  }
  async finish() {
    await this.page.getByTestId('finish').click();
    await expect(this.page.getByTestId('complete-header')).toHaveText('Thank you for your order!');
  }
}
