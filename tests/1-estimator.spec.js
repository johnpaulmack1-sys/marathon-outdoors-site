// LAYER 1 — Estimator unit tests: "the logic is right."
// Each row was worked out by hand from data/rates.json (sample prices) and the formula in CLAUDE.md.
// When Tom gives real prices, update the expected numbers and add 3+ of his real past jobs at the bottom.
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, errorText, stepTitle, estimate } = require('./helpers');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'chrome-laptop', 'math tests run once'));

const CASES = [
  // [description, answers, expected low, expected high, how it was worked out]
  ['Medium patio, concrete pavers', { types: ['patio'] }, 5500, 8500, '320 sq ft × $18–26 = 5,760–8,320'],
  ['Large patio, natural stone', { types: ['patio'], material: 'natural', d: { patioSize: 'large' } }, 18000, 27000, '600 × $30–45'],
  ['12×16 patio, steep, narrow gate', { types: ['patio'], d: { patioSize: 'custom', patioL: 12, patioW: 16 }, slope: 'steep', access: 'narrow' }, 5000, 7000,
    '192 × $18–26 × 1.25 × 1.12 = 4,838–6,989; low raised to $5,000 minimum'],
  ['45×5 brick walkway', { types: ['walkway'], material: 'brick', d: { walkLen: 45, walkWidth: 5 } }, 5000, 8000, '225 × 1.1 × $22–32 = 5,445–7,920'],
  ['40 ft retaining wall, over 3 ft', { types: ['retaining'], d: { wallLen: 40, wallHeight: 'tall' } }, 6000, 10500, '40 × 3.5 = 140 face sq ft × $45–75'],
  ['Seating wall + 6 steps + fire pit', { types: ['seating', 'steps', 'firepit'], d: { seatLen: 20, steps: 6 } }, 6500, 13000,
    '20×$90–140 + 6×$400–800 + $2,500–5,000 = 6,700–12,600'],
  ['3 lights only (below minimum)', { types: ['lighting'], d: { fixtures: 3 } }, 5000, 6000, '3×$250–400 + $800–1,200 = 1,550–2,400 → minimum $5,000–6,000'],
  ['Patio + 12 lights, gentle slope, old patio removal', { types: ['patio', 'lighting'], d: { fixtures: 12 }, slope: 'gentle', removal: 'yes' }, 11500, 18000,
    '(5,760–8,320 + removal 1,280–2,560) × 1.1 + lights 3,800–6,000 = 11,544–17,968'],
  ['100 ft drain + crawlspace', { types: ['drainage'], d: { drainLen: 100, crawl: true } }, 6000, 11500, '100×$30–55 + $3,000–6,000'],
  ['500 sq ft gravel area', { types: ['turf'], d: { turfKind: 'gravel', turfSqFt: 500 } }, 5000, 6000,
    '500 × $6–10 = 3,000–5,000 → below/at minimum, so $5,000–6,000 (must still be a range)'],
];

test.describe('price table', () => {
  for (const [name, answers, low, high, why] of CASES) {
    test(`${name} → $${low.toLocaleString()}–$${high.toLocaleString()}`, async ({ page }) => {
      test.info().annotations.push({ type: 'worked out', description: why });
      await openSite(page);
      const e = await estimate(page, answers);
      expect([e.low, e.high], why).toEqual([low, high]);
    });
  }

  test('every estimate is a range, never one number, never $0', async ({ page }) => {
    await openSite(page);
    for (const [, answers] of CASES) {
      const e = await estimate(page, answers);
      expect(e.low, JSON.stringify(answers)).toBeGreaterThan(0);
      expect(e.high, JSON.stringify(answers)).toBeGreaterThan(e.low);
    }
  });

  // Add Tom's real past jobs here once he shares his pricing method. Each result must contain his actual price.
  test.fixme('Tom\'s real past jobs land inside the estimate (needs Tom\'s numbers)', async () => {});
});

test.describe('bad input is stopped with a friendly message', () => {
  async function toPatioSize(page) {
    await openSite(page);
    await openEstimator(page);
    await next(page);                                             // intro
    await page.locator('[data-multi="types"][data-value="patio"]').click();
    await next(page);
    await pick(page, 'd.patioSize', 'custom');
  }

  for (const [label, value] of [['zero', '0'], ['negative', '-12'], ['blank', '']]) {
    test(`${label} patio length is refused`, async ({ page }) => {
      await toPatioSize(page);
      await page.locator('[data-num="patioL"]').fill(value);
      await next(page);
      await expect(page.locator('.q-error')).toContainText('number above 0');
      expect(await stepTitle(page)).toMatch(/size/i);           // still on the size step
    });
  }

  test('text typed into a size box is refused', async ({ page }) => {
    await toPatioSize(page);
    const box = page.locator('[data-num="patioL"]');
    await box.fill('').catch(() => {});
    await box.pressSequentially('abc');                          // number boxes ignore letters
    await next(page);
    await expect(page.locator('.q-error')).toContainText('number above 0');
  });

  test('a huge patio (99,999 × 99,999 ft) gets a friendly "too big" message', async ({ page }) => {
    await toPatioSize(page);
    await page.locator('[data-num="patioL"]').fill('99999');
    await page.locator('[data-num="patioW"]').fill('99999');
    await next(page);
    // Spec E-6: sensible maximums. The visitor should be told, not shown a $100-million estimate.
    expect(await stepTitle(page), 'should stay on the size step').toMatch(/size/i);
    expect(await errorText(page)).not.toBe('');
  });

  test('no project type chosen is refused', async ({ page }) => {
    await openSite(page);
    await openEstimator(page);
    await next(page);
    await next(page);
    await expect(page.locator('.q-error')).toContainText('at least one');
  });

  test('ZIP must be 5 digits', async ({ page }) => {
    await openSite(page);
    await openEstimator(page);
    await next(page);
    await page.locator('[data-multi="types"][data-value="steps"]').click();
    await next(page); await next(page);
    await page.locator('[data-text="zip"]').fill('2751');
    await next(page);
    await expect(page.locator('.q-error')).toContainText('5-digit');
  });

  test.fixme('budget below the minimum shows a gentle note (spec E-8, nice-to-have, not built yet)', async () => {});
});

test.describe('"ways to bring it down" suggestions', () => {
  test('"Go a size smaller" is always cheaper than the current plan', async ({ page }) => {
    await openSite(page);
    // A custom 10×10 patio is already smaller than the "medium" preset (320 sq ft).
    const now = await estimate(page, { types: ['patio'], d: { patioSize: 'custom', patioL: 10, patioW: 10 } });
    await openEstimator(page);
    await next(page);
    await page.locator('[data-multi="types"][data-value="patio"]').click();
    await next(page);
    await pick(page, 'd.patioSize', 'custom');
    await page.locator('[data-num="patioL"]').fill('10');
    await page.locator('[data-num="patioW"]').fill('10');
    await next(page); await next(page);                         // size, material
    await page.locator('[data-text="zip"]').fill('27511');
    await next(page);
    await pick(page, 'fit', 'close');
    const idea = page.locator('[data-pick="idea"][data-value^="patio:"]');
    if (await idea.count()) {
      const text = await idea.innerText();
      const low = Number(text.match(/\$([\d,]+)/)[1].replace(/,/g, ''));
      expect(low, `suggestion "${text.replace(/\s+/g, ' ')}" vs current $${now.low}`).toBeLessThanOrEqual(now.low);
    }
  });
});
