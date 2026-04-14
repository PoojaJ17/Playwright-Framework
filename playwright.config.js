// @ts-check
import { defineConfig, devices } from '@playwright/test';
import { getBaseURL } from './config/environment.js';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * @see https://playwright.dev/docs/test-configuration
 */


export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [
        /**
         * CI reporters
         *
         * blob   — writes a binary report shard under blob-report/ that the
         *          GitHub Actions "merge-reports" step merges into one HTML.
         * github — annotates PRs and commits with inline failure messages
         *          directly inside the GitHub Actions summary.
         * list   — streams real-time pass/fail lines to stdout for the CI log.
         */
        ['blob', { outputDir: 'blob-report' }],
        ['github'],
        ['list'],
      ]
    : [
        /**
         * Local reporters
         *
         * html — generates a self-contained report under playwright-report/.
         *        Opens automatically in the browser only when a test fails.
         * list — streams real-time pass/fail lines to the terminal.
         */
        [
          'html',
          {
            outputFolder: 'playwright-report',
            open: 'on-failure',
            host: 'localhost',
            port: 9323,
          },
        ],
        ['list'],
      ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: getBaseURL(),
    
    testIdAttribute: 'data-test',
    ignoreHTTPSErrors: true,
    acceptDownloads: true,
    bypassCSP: true,
    screenshot: 'on',
    headless: true,
    trace: 'retain-on-failure',
    navigationTimeout: 30000,
    actionTimeout: 30000,
    viewport: { width: 1280, height: 720 },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

   /* {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },*/

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

  ]
  
});

