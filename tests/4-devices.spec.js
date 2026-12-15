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

test('reviews loop forever: arrows on computers, swipe on phones, nothing moves on its own', async ({ page }) => {
  test.setTimeout(90_000);   // lots of clicks
  await openSite(page);
  const grid = page.locator('.review-grid');
  await page.locator('.review.is-copy').first().waitFor({ state: 'attached' });
  await grid.scrollIntoViewIfNeeded();
  // copies that make the loop are hidden from screen readers and the keyboard
  const real = await page.locator('.review:not(.is-copy)').count();
  await expect(page.locator('.review.is-copy')).toHaveCount(real * 2);
  for (const c of await page.locator('.review.is-copy').all()) {
    await expect(c).toHaveAttribute('aria-hidden', 'true');
    expect(await c.evaluate((el) => el.inert)).toBe(true);
  }
  const tops = await page.locator('.review').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size, 'all review cards in one row').toBe(1);
  // the real first card is the one showing at the start
  const firstReal = page.locator('.review:not(.is-copy)').first();
  const gridBox = await grid.boundingBox();
  expect(Math.abs((await firstReal.boundingBox()).x - gridBox.x)).toBeLessThan(40);
  // nothing moves on its own
  const s0 = await grid.evaluate((g) => g.scrollLeft);
  await page.waitForTimeout(1200);
  expect(await grid.evaluate((g) => g.scrollLeft)).toBe(s0);

  const phone = page.viewportSize().width <= 900;
  const next = page.locator('.rv-btn[data-rv="1"]'), prev = page.locator('.rv-btn[data-rv="-1"]');
  if (!phone) {
    await expect(next).toBeVisible();
    // click → once past every review and then some: it must keep moving every time (never hits an end)
    for (let k = 0; k < real + 2; k++) {
      const before = await grid.evaluate((g) => g.scrollLeft);
      await next.click();
      await expect.poll(() => grid.evaluate((g) => g.scrollLeft)).not.toBe(before);
      await page.waitForTimeout(250);
    }
    for (let k = 0; k < real + 2; k++) {
      const before = await grid.evaluate((g) => g.scrollLeft);
      await prev.click();
      await expect.poll(() => grid.evaluate((g) => g.scrollLeft)).not.toBe(before);
      await page.waitForTimeout(250);
    }
  } else {
    await expect(next).toBeHidden();
    // a swipe all the way to either end lands back in the middle once it comes to rest, so there's always more
    for (const end of ['right', 'left']) {
      await grid.evaluate((g, e) => { g.scrollLeft = e === 'right' ? g.scrollWidth : 0; }, end);
      await expect.poll(async () => grid.evaluate((g) => {
        const room = g.scrollWidth - g.clientWidth;
        return g.scrollLeft > room * 0.15 && g.scrollLeft < room * 0.85;
      })).toBe(true);
    }
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('a height-only resize (phone address bar) does not throw the reviews back to the start', async ({ page }) => {
  await openSite(page);
  const grid = page.locator('.review-grid');
  await page.locator('.review.is-copy').first().waitFor({ state: 'attached' });
  await grid.scrollIntoViewIfNeeded();
  await grid.evaluate((g) => { g.style.scrollSnapType = 'none'; g.scrollLeft += 300; });
  const moved = await grid.evaluate((g) => g.scrollLeft);
  const vp = page.viewportSize();
  await page.setViewportSize({ width: vp.width, height: vp.height - 60 });
  await page.waitForTimeout(300);
  expect(Math.abs((await grid.evaluate((g) => g.scrollLeft)) - moved)).toBeLessThan(5);
});

