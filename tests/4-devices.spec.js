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

test('the site opens at the top, on the night-steps hero photo', async ({ page }) => {
  await openSite(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.hero .slide.is-active')).toHaveAttribute('aria-label', /steps.*night.*from above/i);
  await expect(page.locator('.hero')).toBeInViewport();
});

test('menu links don\'t leave #section in the address, so reopening starts at the top', async ({ page }) => {
  await openSite(page);
  if (page.viewportSize().width <= 900) await page.locator('.nav-toggle').click();
  await page.locator('.main-nav a[href="#projects"]').click();
  await expect(page.locator('#projects')).toBeInViewport();
  expect(new URL(page.url()).hash).toBe('');
  await page.reload();
  await page.waitForFunction(() => !!window.MO_estimate);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('an old link ending in #projects still opens at the top', async ({ browser }) => {
  const page = await browser.newPage();
  await openSite(page);
  await page.goto('about:blank');
  await page.goto('/#projects');
  await page.waitForFunction(() => !!window.MO_estimate);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(new URL(page.url()).hash).toBe('');
  await page.close();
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
  // Scroll down (mobile Safari has no mouse wheel). Repeat until the bar shows: under heavy load the first
  // scroll event can arrive before main.js is listening (seen once in a 6-worker run, 12/12).
  await expect.poll(async () => {
    await page.evaluate(() => { window.scrollTo(0, 2000); window.dispatchEvent(new Event('scroll')); });
    return page.locator('.mobile-bar').getAttribute('class');
  }).toMatch(/is-shown/);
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

test('reviews: one endless row that drifts, pauses, and wraps around', async ({ page }) => {
  await openSite(page);
  const grid = page.locator('.review-grid');
  await page.locator('.review.is-copy').first().waitFor({ state: 'attached' });
  await grid.scrollIntoViewIfNeeded();
  const cards = page.locator('.review');
  const tops = await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size, 'all review cards on one row').toBe(1);
  // The copies that make the loop are hidden from screen readers and the keyboard.
  const real = await page.locator('.review:not(.is-copy)').count();
  await expect(page.locator('.review.is-copy')).toHaveCount(real);
  for (const c of await page.locator('.review.is-copy').all()) {
    await expect(c).toHaveAttribute('aria-hidden', 'true');
    expect(await c.evaluate((el) => el.inert)).toBe(true);
  }
  // It drifts on its own (the pointer is parked away from it)…
  await page.mouse.move(1, 1);
  const a = await grid.evaluate((g) => g.scrollLeft);
  await expect.poll(() => grid.evaluate((g) => g.scrollLeft), { timeout: 8000 }).toBeGreaterThan(a + 10);
  // …and stops when paused.
  const play = page.locator('[data-rv-play]');
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  const b = await grid.evaluate((g) => g.scrollLeft);
  await page.waitForTimeout(800);
  expect(Math.abs((await grid.evaluate((g) => g.scrollLeft)) - b)).toBeLessThanOrEqual(1);
  // ← from the very first card wraps around instead of stopping.
  await grid.evaluate((g) => { g.scrollLeft = 0; });
  await page.locator('.rv-btn[data-rv="-1"]').click();
  await expect.poll(() => grid.evaluate((g) => g.scrollLeft)).toBeGreaterThan(50);
  // It never runs out: the row always has more to show.
  expect(await grid.evaluate((g) => g.scrollWidth > g.clientWidth * 1.5)).toBe(true);
  // no sideways scrolling of the page itself
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('reviews stay still with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  const grid = page.locator('.review-grid');
  await page.locator('.review.is-copy').first().waitFor({ state: 'attached' });
  await grid.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  expect(await grid.evaluate((g) => g.scrollLeft)).toBe(0);
  await expect(page.locator('[data-rv-play]')).toHaveAttribute('aria-pressed', 'true');
});
