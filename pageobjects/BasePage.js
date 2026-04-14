/**
 * pageobjects/BasePage.js
 * Abstract base class for all Page Objects.
 *
 * Responsibilities:
 *  - Centralised, labelled logging (gated by DEBUG env var)
 *  - Robust waits with explicit error messages
 *  - Fill / click / select helpers with built-in validation
 *  - Visibility, text, count and URL assertion helpers
 *  - Screenshot capture on failure
 *
 * All page objects extend this to guarantee consistency.
 */

import { expect } from '@playwright/test';
import { resolveSelfHealingLocator } from '../utils/selfHealingLocator.js';

export class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} [pageName='UnnamedPage']
   */
  constructor(page, pageName = 'UnnamedPage') {
    this.page = page;
    this.pageName = pageName;
    /** Default timeout for element waits (ms) */
    this.elementTimeout   = 10_000;
    /** Default timeout for page navigation (ms) */
    this.navigationTimeout = 15_000;
  }

  // ─── Navigation ────────────────────────────────────────────────────────────

  /**
   * Navigate to a URL or path.
   * Relative paths are resolved against the configured baseURL.
   * @param {string} [path='/']
   */
  async goto(path = '/') {
    this.log(`Navigating to: ${path}`);
    try {
      await this.page.goto(path, {
        waitUntil: 'domcontentloaded',
        timeout: this.navigationTimeout,
      });
      this.log('✓ Navigation successful');
    } catch (error) {
      this.error(`Navigation failed to ${path}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Wait until the current URL changes after an action (e.g. form submit).
   * @param {string|RegExp} urlPattern
   */
  async waitForNavigation(urlPattern) {
    this.log(`Waiting for navigation to: ${urlPattern}`);
    try {
      await expect(this.page).toHaveURL(urlPattern, { timeout: this.navigationTimeout });
      this.log('✓ Navigation complete');
    } catch (error) {
      this.error(`Navigation wait timed out for ${urlPattern}: ${error.message}`);
      throw error;
    }
  }

  // ─── Element interaction ────────────────────────────────────────────────────

  /**
   * Wait for an element to be attached to the DOM.
   * @param {import('@playwright/test').Locator} locator
   * @param {number} [timeout]
   */
  async waitForElement(locator, timeout = this.elementTimeout) {
    this.log('Waiting for element to be attached...');
    try {
      await locator.waitFor({ state: 'attached', timeout });
    } catch (error) {
      this.error(`Element not found after ${timeout}ms`);
      throw error;
    }
  }

  /**
   * Fill an input field with validation that the value was accepted.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} value
   * @param {string} [fieldName='field']
   */
  async fillInput(locator, value, fieldName = 'field') {
    this.log(`Filling ${fieldName}...`);
    try {
      await locator.waitFor({ state: 'visible', timeout: this.elementTimeout });
      await locator.fill(String(value));
      // Verify the value was actually accepted by the input
      const actual = await locator.inputValue();
      if (actual !== String(value)) {
        throw new Error(
          `Value mismatch after fill — expected: "${value}", got: "${actual}"`
        );
      }
      this.log(`✓ ${fieldName} filled`);
    } catch (error) {
      this.error(`Failed to fill ${fieldName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Click an element after confirming it is visible and enabled.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} [elementName='element']
   */
  async clickElement(locator, elementName = 'element') {
    this.log(`Clicking ${elementName}...`);
    try {
      await locator.waitFor({ state: 'visible', timeout: this.elementTimeout });
      await expect(locator).toBeEnabled({ timeout: this.elementTimeout });
      await locator.click({ timeout: this.elementTimeout });
      this.log(`✓ ${elementName} clicked`);
    } catch (error) {
      this.error(`Failed to click ${elementName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Select an option from a <select> element by visible label.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} label          - Visible text of the option
   * @param {string} [elementName='select']
   */
  async selectOption(locator, label, elementName = 'select') {
    this.log(`Selecting option "${label}" in ${elementName}...`);
    try {
      await locator.waitFor({ state: 'visible', timeout: this.elementTimeout });
      await locator.selectOption({ label });
      this.log(`✓ "${label}" selected in ${elementName}`);
    } catch (error) {
      this.error(`Failed to select option in ${elementName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Return the trimmed inner text of an element.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} [elementName='element']
   * @returns {Promise<string>}
   */
  async getText(locator, elementName = 'element') {
    this.log(`Reading text of ${elementName}...`);
    try {
      await locator.waitFor({ state: 'visible', timeout: this.elementTimeout });
      const text = (await locator.innerText()).trim();
      this.log(`✓ Got text: "${text}"`);
      return text;
    } catch (error) {
      this.error(`Failed to read text of ${elementName}: ${error.message}`);
      throw error;
    }
  }

  // ─── Assertions ─────────────────────────────────────────────────────────────

  /**
   * Assert an element is visible.
   * @param {import('@playwright/test').Locator} locator
   * @param {string} [elementName='element']
   */
  async verifyElementVisible(locator, elementName = 'element') {
    this.log(`Verifying ${elementName} is visible...`);
    try {
      await expect(locator).toBeVisible({ timeout: this.elementTimeout });
      this.log(`✓ ${elementName} is visible`);
    } catch (error) {
      this.error(`${elementName} is not visible: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assert an element is NOT visible (hidden or detached).
   * @param {import('@playwright/test').Locator} locator
   * @param {string} [elementName='element']
   */
  async verifyElementHidden(locator, elementName = 'element') {
    this.log(`Verifying ${elementName} is hidden...`);
    try {
      await expect(locator).toBeHidden({ timeout: this.elementTimeout });
      this.log(`✓ ${elementName} is hidden`);
    } catch (error) {
      this.error(`${elementName} is still visible: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assert an element contains the expected text.
   * @param {import('@playwright/test').Locator} locator
   * @param {string|RegExp} expectedText
   * @param {string} [elementName='element']
   */
  async verifyElementText(locator, expectedText, elementName = 'element') {
    this.log(`Verifying ${elementName} contains: "${expectedText}"`);
    try {
      await expect(locator).toContainText(expectedText, {
        timeout: this.elementTimeout,
      });
      this.log(`✓ ${elementName} text verified`);
    } catch (error) {
      this.error(`${elementName} text check failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assert the number of matching elements.
   * @param {import('@playwright/test').Locator} locator
   * @param {number} expectedCount
   * @param {string} [elementName='elements']
   */
  async verifyElementCount(locator, expectedCount, elementName = 'elements') {
    this.log(`Verifying count of ${elementName} = ${expectedCount}...`);
    try {
      await expect(locator).toHaveCount(expectedCount, {
        timeout: this.elementTimeout,
      });
      this.log(`✓ ${elementName} count verified (${expectedCount})`);
    } catch (error) {
      this.error(`${elementName} count check failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assert the page URL matches a string or regular expression.
   * @param {string|RegExp} urlPattern
   * @param {number} [timeoutMs]
   */
  async verifyURL(urlPattern, timeoutMs = this.navigationTimeout) {
    this.log(`Verifying URL matches: ${urlPattern}`);
    try {
      await expect(this.page).toHaveURL(urlPattern, { timeout: timeoutMs });
      this.log('✓ URL verified');
    } catch (error) {
      this.error(`URL verification failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Assert the browser page title.
   * @param {string|RegExp} expectedTitle
   */
  async verifyPageTitle(expectedTitle) {
    this.log(`Verifying page title: "${expectedTitle}"...`);
    try {
      await expect(this.page).toHaveTitle(expectedTitle, {
        timeout: this.elementTimeout,
      });
      this.log('✓ Page title verified');
    } catch (error) {
      this.error(`Page title check failed: ${error.message}`);
      throw error;
    }
  }

  // ─── Locator factory shortcuts ───────────────────────────────────────────────

  /** @param {string} role @param {object} [options] */
  locatorByRole(role, options = {}) {
    return this.page.getByRole(role, options);
  }

  /** @param {string|RegExp} label */
  locatorByLabel(label) {
    return this.page.getByLabel(label);
  }

  /** @param {string} testId */
  locatorByTestId(testId) {
    return this.page.getByTestId(testId);
  }

  /** @param {string|RegExp} placeholder */
  locatorByPlaceholder(placeholder) {
    return this.page.getByPlaceholder(placeholder);
  }

  /**
   * Resolve an element using a ranked list of locator strategies.
   *
   * Example strategy object:
   * { name: 'testId:login-button', create: (page) => page.getByTestId('login-button') }
   *
   * @param {{name: string, create: (page: import('@playwright/test').Page) => import('@playwright/test').Locator}[]} strategies
   * @param {string} [elementName='element']
   * @param {number} [timeoutMs=1500]
   * @returns {Promise<import('@playwright/test').Locator>}
   */
  async resolveLocatorWithFallback(strategies, elementName = 'element', timeoutMs = 1500) {
    return resolveSelfHealingLocator(this.page, strategies, {
      timeoutMs,
      elementName,
      log: (message) => this.log(message),
    });
  }

  /**
   * Click using self-healing strategy fallback.
   *
   * @param {{name: string, create: (page: import('@playwright/test').Page) => import('@playwright/test').Locator}[]} strategies
   * @param {string} [elementName='element']
   */
  async clickWithFallback(strategies, elementName = 'element') {
    const locator = await this.resolveLocatorWithFallback(strategies, elementName);
    await this.clickElement(locator, elementName);
  }

  // ─── Logging & diagnostics ───────────────────────────────────────────────────

  /** @param {string} message */
  log(message) {
    if (process.env.DEBUG === 'true') {
      console.log(`[${this.pageName}] ℹ️  ${message}`);
    }
  }

  /** @param {string} message */
  error(message) {
    console.error(`[${this.pageName}] ❌ ${message}`);
  }

  /**
   * Capture a full-page screenshot, e.g. on test failure.
   * Stored under screenshots/ with a timestamp to prevent collisions.
   * @param {string} label - Short descriptor appended to the filename
   */
  async takeScreenshot(label) {
    const ts   = new Date().toISOString().replace(/[:.]/g, '-');
    const path = `screenshots/${this.pageName}-${label}-${ts}.png`;
    this.log(`Taking screenshot → ${path}`);
    try {
      await this.page.screenshot({ path, fullPage: true });
    } catch (screenshotError) {
      // Never let screenshot failure mask the original test error
      this.log(`Screenshot skipped: ${screenshotError.message}`);
    }
  }
}
