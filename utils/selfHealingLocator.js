/**
 * utils/selfHealingLocator.js
 *
 * Smart locator fallback utility (self-healing concept).
 *
 * Idea:
 * - Keep a ranked list of strategies for a target element.
 * - Try each strategy quickly.
 * - Return the first locator that is visible.
 * - Emit a clear error message with attempted strategies if all fail.
 *
 * This does NOT silently hide flaky selectors — it provides controlled fallback
 * and traceability via logs.
 */

/**
 * @typedef {{
 *   name: string,
 *   create: (page: import('@playwright/test').Page) => import('@playwright/test').Locator
 * }} LocatorStrategy
 */

/**
 * Resolve a locator using fallback strategies.
 *
 * @param {import('@playwright/test').Page} page
 * @param {LocatorStrategy[]} strategies
 * @param {{
 *   timeoutMs?: number,
 *   elementName?: string,
 *   log?: (message: string) => void
 * }} [options]
 * @returns {Promise<import('@playwright/test').Locator>}
 */
export async function resolveSelfHealingLocator(page, strategies, options = {}) {
  const {
    timeoutMs = 1500,
    elementName = 'element',
    log = () => {},
  } = options;

  const failures = [];

  for (const strategy of strategies) {
    try {
      const locator = strategy.create(page).first();
      await locator.waitFor({ state: 'visible', timeout: timeoutMs });
      log(`Self-healing: matched ${elementName} via strategy "${strategy.name}"`);
      return locator;
    } catch (error) {
      failures.push(`${strategy.name}: ${error.message}`);
    }
  }

  throw new Error(
    `Self-healing failed for "${elementName}". Tried ${strategies.length} strategies.\n` +
    failures.join('\n')
  );
}

/**
 * Convenience helper to build common strategy stacks.
 *
 * @param {{
 *   testId?: string,
 *   role?: import('@playwright/test').AriaRole,
 *   roleName?: string|RegExp,
 *   label?: string|RegExp,
 *   placeholder?: string|RegExp,
 *   css?: string,
 * }} options
 * @returns {LocatorStrategy[]}
 */
export function buildCommonStrategies(options) {
  const strategies = [];

  if (options.testId) {
    strategies.push({
      name: `testId:${options.testId}`,
      create: (page) => page.getByTestId(options.testId),
    });
  }

  if (options.role && options.roleName !== undefined) {
    strategies.push({
      name: `role:${options.role}`,
      create: (page) => page.getByRole(options.role, { name: options.roleName }),
    });
  }

  if (options.label !== undefined) {
    strategies.push({
      name: 'label',
      create: (page) => page.getByLabel(options.label),
    });
  }

  if (options.placeholder !== undefined) {
    strategies.push({
      name: 'placeholder',
      create: (page) => page.getByPlaceholder(options.placeholder),
    });
  }

  if (options.css) {
    strategies.push({
      name: `css:${options.css}`,
      create: (page) => page.locator(options.css),
    });
  }

  return strategies;
}
