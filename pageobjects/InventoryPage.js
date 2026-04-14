/**
 * pageobjects/InventoryPage.js
 * Page Object for the SauceDemo inventory / dashboard screen.
 *
 * Extends BasePage for shared waits, assertions and logging.
 */

import { BasePage } from './BasePage.js';
import { buildCommonStrategies } from '../utils/selfHealingLocator.js';

export class InventoryPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page, 'InventoryPage');

    // ── Locators ──────────────────────────────────────────────────────────
    this._pageTitle     = page
      .getByRole('heading', { name: /products/i })
      .or(page.getByTestId('title'));

    this._inventoryList  = page.getByTestId('inventory-list');
    this._inventoryItems = page.getByTestId('inventory-item');

    // Single unambiguous button — avoids strict-mode collision with the
    // decorative <img alt="Open Menu"> that also carries data-test="open-menu".
    this._menuButton    = page.locator('#react-burger-menu-btn');

    this._logoutLink    = page.getByTestId('logout-sidebar-link');

    this._cartBadge     = page.getByTestId('shopping-cart-badge');
    this._cartLink      = page.getByTestId('shopping-cart-link');
    this._sortDropdown  = page.getByTestId('product-sort-container');
  }

  // ── Getters ──────────────────────────────────────────────────────────────
  get pageTitle()      { return this._pageTitle; }
  get inventoryList()  { return this._inventoryList; }
  get inventoryItems() { return this._inventoryItems; }
  get menuButton()     { return this._menuButton; }
  get logoutLink()     { return this._logoutLink; }
  get cartBadge()      { return this._cartBadge; }
  get cartLink()       { return this._cartLink; }
  get sortDropdown()   { return this._sortDropdown; }

  // ── Page-state assertions ────────────────────────────────────────────────

  /**
   * Verify the dashboard is fully loaded:
   * URL, page heading and inventory list all present.
   */
  async verifyDashboardLoaded() {
    this.log('Verifying dashboard loaded...');
    try {
      await this.verifyURL(/.*inventory\.html/i, this.navigationTimeout);
      await this.verifyElementVisible(this.pageTitle,    'Products title');
      await this.verifyElementVisible(this.inventoryList,'Inventory list');
      this.log('✓ Dashboard verified');
    } catch (error) {
      await this.takeScreenshot('dashboard-verification-failed');
      throw error;
    }
  }

  /**
   * Assert the browser tab title.
   * TODO(roadmap): currently unused by active specs; keep for future
   * environment smoke checks and branding validations.
   */
  async verifyPageTitle() {
    await super.verifyPageTitle(/swag labs/i);
  }

  /**
   * Assert the inventory list contains at least one item.
   */
  async verifyProductsVisible() {
    this.log('Verifying products are visible...');
    const count = await this.inventoryItems.count();
    if (count === 0) {
      await this.takeScreenshot('no-products');
      throw new Error('No inventory items found on page');
    }
    this.log(`✓ ${count} products visible`);
  }

  /**
   * Assert the inventory shows exactly `expected` products.
   * @param {number} expected
   */
  async verifyProductCount(expected) {
    await this.verifyElementCount(this.inventoryItems, expected, 'inventory items');
  }

  /**
   * Assert the cart badge shows the given quantity.
   * @param {number} quantity
    * TODO(roadmap): currently unused by active specs; keep for future cart flows.
   */
  async verifyCartBadge(quantity) {
    this.log(`Verifying cart badge = ${quantity}...`);
    await this.verifyElementVisible(this.cartBadge, 'Cart badge');
    await this.verifyElementText(this.cartBadge, String(quantity), 'Cart badge');
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  /**
   * Return the current product count.
   * @returns {Promise<number>}
    * TODO(roadmap): currently unused by active specs; keep for future inventory metrics.
   */
  async getProductCount() {
    return this.inventoryItems.count();
  }

  /**
   * Return a locator for a product card by (partial) name.
   * @param {string} productName
   * @returns {import('@playwright/test').Locator}
   */
  getProductByName(productName) {
    return this.page
      .getByTestId('inventory-item')
      .filter({ hasText: productName });
  }

  /**
   * Add the first matching product to the cart.
   * @param {string} productName
    * TODO(roadmap): currently unused by active specs; keep for future add-to-cart flows.
   */
  async addProductToCart(productName) {
    this.log(`Adding "${productName}" to cart...`);
    const item = this.getProductByName(productName);
    const addButton = item.getByRole('button', { name: /add to cart/i });
    await this.clickElement(addButton, `Add to cart — ${productName}`);
    this.log(`✓ "${productName}" added to cart`);
  }

  /**
   * Sort the product list by a visible option label.
   * @param {'Name (A to Z)'|'Name (Z to A)'|'Price (low to high)'|'Price (high to low)'} label
    * TODO(roadmap): currently unused by active specs; keep for future sorting scenarios.
   */
  async sortProducts(label) {
    this.log(`Sorting products by: "${label}"`);
    await this.selectOption(this.sortDropdown, label, 'Sort dropdown');
  }

  /**
   * Open the sidebar menu and click Logout.
   */
  async logout() {
    const menuStrategies = buildCommonStrategies({
      role: 'button',
      roleName: /open menu/i,
      css: '#react-burger-menu-btn',
    });
    await this.clickWithFallback(menuStrategies, 'Menu button');

    const logoutStrategies = buildCommonStrategies({
      testId: 'logout-sidebar-link',
      role: 'link',
      roleName: /logout/i,
      css: '#logout_sidebar_link',
    });
    await this.clickWithFallback(logoutStrategies, 'Logout link');
  }
}