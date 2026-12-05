// Playwright test settings for the Marathon Outdoors site.
// Run all tests:      npx playwright test
// See the report:     npx playwright show-report
//
// On GitHub (CI=true) the tests run in Chrome, Firefox and Safari (WebKit) at phone, tablet and laptop sizes.
// On a computer without those browsers installed, set CHROME_PATH to a Chrome install to run the Chrome-only set.
const { defineConfig, devices } = require('@playwright/test');

const CI = !!process.env.CI;
const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } } : {};
const sizes = {
  laptop: { viewport: { width: 1280, height: 800 } },
  tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
  iphone: { ...devices['iPhone 13'] },
  android: { ...devices['Pixel 7'] },
};

const projects = [
  // Chrome engine at every size (runs everywhere)
  { name: 'chrome-laptop', use: { ...sizes.laptop, browserName: 'chromium', ...chrome } },
  { name: 'chrome-tablet', use: { ...sizes.tablet, browserName: 'chromium', ...chrome } },
  { name: 'chrome-android', use: { ...sizes.android, browserName: 'chromium', ...chrome } },
  { name: 'chrome-iphone-size', use: { ...sizes.iphone, browserName: 'chromium', defaultBrowserType: 'chromium', ...chrome } },
];
if (CI) {
  projects.push(
    { name: 'firefox-laptop', use: { ...sizes.laptop, browserName: 'firefox' } },
    { name: 'safari-laptop', use: { ...sizes.laptop, browserName: 'webkit' } },
    { name: 'safari-iphone', use: { ...sizes.iphone } },          // real WebKit, like Safari on iPhone
    { name: 'safari-tablet', use: { ...sizes.tablet, browserName: 'webkit' } },
  );
}

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: true,
  retries: CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: 'python3 -m http.server 4173 --bind 127.0.0.1',
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: !CI,
  },
  projects,
});
