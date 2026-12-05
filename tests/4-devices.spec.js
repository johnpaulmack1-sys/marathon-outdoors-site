// LAYER 4 — Devices and browsers: "it looks right everywhere."
// Runs in every project in playwright.config.js (Chrome, and on GitHub also Firefox and Safari) at
// laptop, tablet, Android and iPhone sizes. Full-page screenshots are saved for a person to look over.
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator } = require('./helpers');

const noSidewaysScroll = (page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth;
  const wide = [...document.querySelectorAll('body *')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.right > w + 1 && getComputedStyle(el).position !== 'fixed';
  }).slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} (right edge ${Math.round(el.getBoundingClientRect().right)}px)`);
  return { scroll: document.documentElement.scrollWidth, width: w, wide };
});

test('no sideways scrolling, and a screenshot for review', async ({ page }, info) => {
  await openSite(page);
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible')));
  const r = await noSidewaysScroll(page);
  expect(r.scroll, `page is ${r.scroll}px wide on a ${r.width}px screen; too-wide parts: ${r.wide.join(', ')}`).toBeLessThanOrEqual(r.width);
  await page.screenshot({ path: `test-results/screens/${info.project.name}-home.png`, fullPage: true });
});

test('estimator fits the screen', async ({ page }, info) => {
  await openSite(page);
  await openEstimator(page);
  await page.locator('#quote-dialog .q-next').click();
  await page.locator('[data-multi="types"]').first().waitFor();
  const box = await page.locator('#quote-dialog .q-shell').boundingBox();
  const vw = page.viewportSize().width;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vw + 1);
  await expect(page.locator('#quote-dialog .q-next')).toBeInViewport();
  await page.screenshot({ path: `test-results/screens/${info.project.name}-estimator.png` });
});

test('every menu link can be reached and scrolls to its section', async ({ page }) => {
  await openSite(page);
  const isPhone = page.viewportSize().width <= 900;
  for (const id of ['projects', 'services', 'reviews', 'owner']) {
    if (isPhone) {
      await page.locator('.nav-toggle').click();
      await expect(page.locator('.nav-toggle')).toHaveAttribute('aria-expanded', 'true');
    }
    await page.locator(`.main-nav a[href="#${id}"]`).click();
    await expect(page.locator(`#${id}`)).toBeInViewport();
    if (isPhone) await expect(page.locator('.nav-toggle')).toHaveAttribute('aria-expanded', 'false');
  }
});

test('phones get the sticky Call / Quote bar with a working phone link', async ({ page }) => {
  await openSite(page);
  test.skip(page.viewportSize().width > 900, 'phone/tablet only');
  await page.evaluate(() => window.scrollTo(0, 2000));   // (mobile Safari has no mouse wheel)
  await expect(page.locator('.mobile-bar')).toHaveClass(/is-shown/);
  await expect(page.locator('.mb-call')).toHaveAttribute('href', /^tel:\d{10}$/);
});

test('"reduce motion" setting stops the slideshow', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await openSite(page);
  const first = await page.locator('.hero .slide.is-active').getAttribute('aria-label');
  await page.waitForTimeout(6500);
  expect(await page.locator('.hero .slide.is-active').getAttribute('aria-label')).toBe(first);
  await ctx.close();
});
