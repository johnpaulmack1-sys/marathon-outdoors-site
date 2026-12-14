// LAYER 5 — Quality scans: accessibility, SEO basics, links, data files.
// Lighthouse (speed) and the W3C-style HTML validator run as separate steps on GitHub (see .github/workflows/tests.yml).
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, readData } = require('./helpers');

let AxeBuilder = null;
try { AxeBuilder = require('@axe-core/playwright').default; } catch { /* installed on GitHub; may be missing locally */ }

const once = (info) => test.skip(info.project.name !== 'chrome-laptop', 'page-structure checks run once');

test.describe('page basics', () => {
  test.beforeEach(({}, info) => once(info));

  test('title, description and language are set', async ({ page }) => {
    await openSite(page);
    expect((await page.title()).length).toBeGreaterThan(20);
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toMatch(/.{70,}/);
    expect(await page.locator('html').getAttribute('lang')).toBe('en');
  });

  test('exactly one main heading, and headings don\'t skip levels', async ({ page }) => {
    await openSite(page);
    expect(await page.locator('h1').count()).toBe(1);
    const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll((hs) => hs.map((h) => +h.tagName[1]));
    levels.forEach((lv, i) => { if (i) expect(lv - levels[i - 1], `heading order ${levels.join(',')}`).toBeLessThanOrEqual(1); });
  });

  test('every photo has a description (alt text / aria-label)', async ({ page }) => {
    await openSite(page);
    const missing = await page.evaluate(() => [
      ...[...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => `img ${i.src.slice(0, 60)}`),
      ...[...document.querySelectorAll('[role="img"]')].filter((e) => !(e.getAttribute('aria-label') || '').trim()).map((e) => `role=img .${e.className}`),
    ]);
    expect(missing).toEqual([]);
  });

  test('no duplicate ids', async ({ page }) => {
    await openSite(page);
    const dupes = await page.evaluate(() => {
      const seen = {}; document.querySelectorAll('[id]').forEach((e) => { seen[e.id] = (seen[e.id] || 0) + 1; });
      return Object.keys(seen).filter((k) => seen[k] > 1);
    });
    expect(dupes).toEqual([]);
  });

  test('every on-page link goes to a section that exists', async ({ page }) => {
    await openSite(page);
    const broken = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')]
      .filter((a) => a.getAttribute('href').length > 1 && !document.getElementById(a.getAttribute('href').slice(1)))
      .map((a) => `${a.textContent.trim()} → ${a.getAttribute('href')}`));
    expect(broken).toEqual([]);
  });

  test('"Learn more"-style links take the visitor somewhere new (no dead ends)', async ({ page }) => {
    await openSite(page);
    // A link that points to the section it sits in looks like it does nothing when tapped.
    const selfLinks = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]:not([data-quote])')]
      .filter((a) => { const s = a.closest('section'); return s && s.id && a.getAttribute('href') === `#${s.id}`; })
      .map((a) => `"${a.textContent.trim().replace(/\s+/g, ' ')}" in #${a.closest('section').id}`));
    expect(selfLinks, 'links that go nowhere (known: gallery page not built yet)').toEqual([]);
  });

  test('no errors in the browser console (including missing files like the favicon)', async ({ page }) => {
    const { errors } = await openSite(page);
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test('ARIA roles are used correctly (slideshow dots)', async ({ page }) => {
    await openSite(page);
    // role="tablist" must contain role="tab" children, or screen readers announce a broken widget.
    const bad = await page.evaluate(() => [...document.querySelectorAll('[role="tablist"]')]
      .filter((t) => [...t.children].some((c) => c.getAttribute('role') !== 'tab')).map((t) => t.className));
    expect(bad).toEqual([]);
  });

  test('every estimator question box has a label', async ({ page }) => {
    await openSite(page);
    await openEstimator(page);
    await page.locator('.q-next').click();
    for (const t of ['patio', 'walkway', 'lighting']) await page.locator(`[data-multi="types"][data-value="${t}"]`).click();
    await page.locator('.q-next').click();
    await page.locator('[data-pick="d.patioSize"][data-value="custom"]').click();
    const unnamed = await page.locator('#quote-dialog input, #quote-dialog textarea').evaluateAll((els) =>
      els.filter((e) => !(e.labels && [...e.labels].some((l) => l.textContent.trim().length > 2)) && !e.getAttribute('aria-label')).map((e) => e.outerHTML.slice(0, 80)));
    expect(unnamed).toEqual([]);
  });
});

test.describe('axe accessibility scan', () => {
  test('home page has no serious or critical problems', async ({ page }, info) => {
    test.skip(!AxeBuilder, '@axe-core/playwright not installed here; runs on GitHub');
    test.skip(!['chrome-laptop', 'chrome-android'].includes(info.project.name));
    await openSite(page);
    // Show every section first (they fade in on scroll), so the scan checks the whole page.
    await page.evaluate(() => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible')));
    await page.waitForTimeout(1000);
    const r = await new AxeBuilder({ page }).analyze();
    const bad = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
    expect(bad).toEqual([]);
  });
  test('estimator has no serious or critical problems', async ({ page }, info) => {
    test.skip(!AxeBuilder, '@axe-core/playwright not installed here; runs on GitHub');
    test.skip(info.project.name !== 'chrome-laptop');
    await openSite(page);
    await openEstimator(page);
    const r = await new AxeBuilder({ page }).include('#quote-dialog').analyze();
    expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => v.id)).toEqual([]);
  });
});

test.describe('data files', () => {
  test.beforeEach(({}, info) => once(info));

  test('rates.json: every price is a sensible [low, high] range', () => {
    const r = readData('rates');
    const ranges = [];
    const walk = (o, path) => Object.entries(o).forEach(([k, v]) => {
      if (k.startsWith('_')) return;
      if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number')) ranges.push([`${path}${k}`, v]);
      else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, `${path}${k}.`);
    });
    walk(r, '');
    expect(ranges.length).toBeGreaterThan(10);
    for (const [k, [lo, hi]] of ranges) { expect(lo, k).toBeGreaterThan(0); expect(hi, k).toBeGreaterThanOrEqual(lo); }
    expect(r.minimumJob).toBeGreaterThan(0);
    expect(r.minimumJob % r.roundTo, 'minimum job should be a multiple of the rounding').toBe(0);
    for (const m of Object.values(r.materials)) expect(m.label && m.desc && m.perSqFt).toBeTruthy();
    for (const k of ['slope', 'access']) for (const [n, v] of Object.entries(r[k])) expect(v, `${k}.${n}`).toBeGreaterThanOrEqual(1);
  });

  test('site.json: contact details and settings look right', () => {
    const s = readData('site');
    expect(s.phone.replace(/\D/g, '')).toMatch(/^1?\d{10}$/);
    expect(s.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(s.consultFee).toBeGreaterThan(0);
    s.serviceZips.forEach((z) => expect(z).toMatch(/^\d{5}$/));
    expect(new Set(s.serviceZips).size).toBe(s.serviceZips.length);
    if (s.stripePaymentLink) expect(s.stripePaymentLink).toMatch(/^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\//);
    if (s.formEndpoint) expect(s.formEndpoint).toMatch(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/);
    const values = JSON.stringify(Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('_'))));
    expect(values, 'no secret keys in site.json').not.toMatch(/sk_(live|test)_|password/i);
  });

  test('reviews.json and projects.json are complete', () => {
    const rv = readData('reviews');
    expect(rv.reviews.length).toBeGreaterThanOrEqual(3);
    expect(rv.reviewCount).toBeGreaterThanOrEqual(rv.reviews.length);
    for (const r of rv.reviews) {
      expect(r.name && r.project && r.text, JSON.stringify(r).slice(0, 80)).toBeTruthy();
      expect(r.stars).toBeGreaterThanOrEqual(1); expect(r.stars).toBeLessThanOrEqual(5);
      (r.photos || []).forEach((p) => expect(p.src && p.alt).toBeTruthy());
    }
    const pj = readData('projects').projects;
    expect(pj.length).toBeGreaterThanOrEqual(4);
    pj.forEach((p) => expect(p.title && p.caption && p.photo).toBeTruthy());
  });
});

test('Facebook and Instagram links come from site.json and open in a new tab', async ({ page }, info) => {
  once(info);
  await openSite(page);
  for (const [k, url] of [['facebook', 'https://www.facebook.com/TomNoblesLawn/'], ['instagram', 'https://www.instagram.com/marathonoutdoors/']]) {
    const links = page.locator(`[data-site="${k}-link"]`);
    expect(await links.count()).toBeGreaterThanOrEqual(2);       // footer + Meet the Owner
    for (const a of await links.all()) {
      await expect(a).toHaveAttribute('href', url);
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
      await expect(a).toHaveAccessibleName(new RegExp(k, 'i'));
    }
  }
});

test('hero has small Facebook and Instagram icons next to the rating', async ({ page }, info) => {
  once(info);
  await openSite(page);
  const row = page.locator('.hero-rating-row');
  await expect(row).toContainText('5.0 on Google');
  await expect(row.locator('[data-site="facebook-link"]')).toHaveAccessibleName(/facebook/i);
  await expect(row.locator('[data-site="instagram-link"]')).toHaveAccessibleName(/instagram/i);
});

test('projects: 7 interlocking tiles, no natural stone steps, no before & after, no "Price Your Lighting"', async ({ page }, info) => {
  once(info);
  await openSite(page);
  const tiles = page.locator('#projects .tile');
  await expect(tiles).toHaveCount(7);
  await expect(page.locator('#projects')).not.toContainText(/natural stone steps|before & after/i);
  await expect(page.locator('#projects')).toContainText(/outdoor patios/i);
  await expect(page.getByText('Price Your Lighting')).toHaveCount(0);
  // No two tiles overlap.
  const boxes = await tiles.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
    const A = boxes[a], B = boxes[b];
    const overlap = A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1;
    expect(overlap, `tiles ${a + 1} and ${b + 1} overlap`).toBe(false);
  }
});

test("Tom's 12/14 notes: dense grade, geotextile fabric, #57/#78 stone, no license claim", async ({ page }, info) => {
  once(info);
  await openSite(page);
  const method = page.locator('#method');
  await expect(method.locator('.traditional .layer.gravel')).toHaveText(/compacted dense grade/i);
  await expect(method).not.toContainText(/compacted gravel/i);
  // fabric sits between the open-graded stone and the soil
  const order = await method.locator('.marathon .layer').evaluateAll((els) => els.map((e) => e.className.replace('layer ', '')));
  expect(order.slice(-3)).toEqual(['stone', 'fabric', 'soil']);
  await expect(method.locator('.marathon .layer.fabric')).toHaveText(/geotextile fabric/i);
  await expect(method.locator('.marathon .layer.chips')).toContainText('#78');
  await expect(method.locator('.marathon .layer.stone')).toContainText('#57');
  await expect(page.locator('body')).not.toContainText(/licensed/i);
  // both service cards end with a link, so they balance
  await expect(page.locator('.service-card .link-underline')).toHaveCount(2);
});

test('an empty social link in site.json hides that button', async ({ page }, info) => {
  once(info);
  await openSite(page, { site: { instagram: '' } });
  await expect(page.locator('[data-site="instagram-link"]').first()).toBeHidden();
  await expect(page.locator('[data-site="facebook-link"]').first()).toBeAttached();
});

test.describe('outside links and photos still work', () => {
  test('every photo address and outside link answers', async ({ page, request }, info) => {
    once(info);
    test.skip(!!process.env.OFFLINE, 'needs internet');
    await openSite(page);
    const urls = await page.evaluate(() => [...new Set([
      ...[...document.querySelectorAll('img')].map((i) => i.src),
      ...[...document.querySelectorAll('[style*="--img"]')].map((e) => (e.getAttribute('style').match(/url\('([^']+)'\)/) || [])[1]),
      ...[...document.querySelectorAll('a[href^="http"]')].map((a) => a.href),
    ])].filter((u) => u && u.startsWith('http') && !u.includes('127.0.0.1')
      && !/facebook\.com|instagram\.com/.test(u)));   // these block automated checks; the next test checks their addresses
    const broken = [];
    for (const u of urls) {
      const r = await request.get(u, { failOnStatusCode: false, timeout: 15000 }).catch((e) => ({ status: () => e.message }));
      if (typeof r.status() !== 'number' || r.status() >= 400) broken.push(`${r.status()} ${u.slice(0, 90)}`);
    }
    expect(broken).toEqual([]);
  });
});
