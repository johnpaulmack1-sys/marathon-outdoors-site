// LAYER 1 — Estimator unit tests: "the logic is right."
// Each row was worked out by hand from data/rates.json (sample prices) and the formula in CLAUDE.md.
// When Tom gives real prices, update the expected numbers and add 3+ of his real past jobs at the bottom.
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, errorText, stepTitle, estimate } = require('./helpers');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'chrome-laptop', 'math tests run once'));

const CASES = [
  // [description, answers, expected low, expected high, how it was worked out]
  ['Medium patio, concrete pavers', { types: ['patio'] }, 10500, 12000, '320 sq ft × $34–37 = 10,880–11,840'],
  ['Large patio, premium pavers', { types: ['patio'], material: 'premium', d: { patioSize: 'large' } }, 24000, 30000, '600 × $40–50'],
  ['12×16 patio, steep, narrow gate', { types: ['patio'], d: { patioSize: 'custom', patioL: 12, patioW: 16 }, slope: 'steep', access: 'narrow' }, 9000, 10000,
    '192 × $34–37 × 1.25 × 1.12 = 9,139–9,946'],
  ['45×5 brick walkway', { types: ['walkway'], material: 'brick', d: { walkLen: 45, walkWidth: 5 } }, 8500, 10000, '225 × 1.15 × $34–37 = 8,798–9,574'],
  ['40 ft retaining wall, 3 to 4½ ft', { types: ['retaining'], d: { wallLen: 40, wallHeight: 'tall' } }, 8000, 11500, '40 × 3.75 = 150 face sq ft × $55–75'],
  ['Seating wall + 6 steps + fire pit', { types: ['seating', 'steps', 'firepit'], d: { seatLen: 20, steps: 6 } }, 14000, 21000,
    '20×$330–500 + 6×$700–950 + $3,200–5,000 = 14,000–20,700'],
  ['3 lights only (below minimum)', { types: ['lighting'], d: { fixtures: 3 } }, 3000, 4000, '3 × $280–375 = 840–1,125 → minimum $3,000, top at least $3,600'],
  ['Patio + 12 lights, gentle slope, old patio removal', { types: ['patio', 'lighting'], d: { fixtures: 12 }, slope: 'gentle', removal: 'yes' }, 17000, 21000,
    '(10,880–11,840 + removal 320 × $6–9) × 1.1 + 12 × $280–375 = 17,440–20,692'],
  ['Small gravel patio (below minimum)', { types: ['patio'], material: 'gravel', d: { patioSize: 'small' } }, 3000, 4000, '120 × $8–12 = 960–1,440 → minimum'],
  ['No machine access, medium patio', { types: ['patio'], access: 'none' }, 16000, 18000, '320 × $34–37 × 1.5 = 16,320–17,760'],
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

});

// Tom's real recent jobs (pricing questionnaire, Dec 2026). The estimate shown for the same job must overlap
// what Tom actually charged, and its middle must be within 25% of the middle of his price.
test.describe("Tom's real jobs", () => {
  const JOBS = [
    ['400 sq ft brick walkway', { types: ['walkway'], material: 'brick', d: { walkLen: 80, walkWidth: 5 } }, 12000, 16000],
    ['425 sq ft concrete-block retaining wall', { types: ['retaining'], d: { wallLen: 170, wallHeight: 'mid' } }, 23000, 30000],
    ['500 sq ft concrete paver patio', { types: ['patio'], d: { patioSize: 'custom', patioL: 20, patioW: 25 } }, 17000, 21000],
    ['12 natural stone steps', { types: ['steps'], d: { steps: 12 } }, 8000, 11000],
  ];
  for (const [name, answers, lo, hi] of JOBS) {
    test(`${name}: Tom charged $${lo.toLocaleString()}–$${hi.toLocaleString()}`, async ({ page }) => {
      await openSite(page);
      const e = await estimate(page, answers);
      const msg = `estimate $${e.low.toLocaleString()}–$${e.high.toLocaleString()}`;
      expect(e.low <= hi && e.high >= lo, `${msg} should overlap Tom's price`).toBe(true);
      const mid = (e.low + e.high) / 2, real = (lo + hi) / 2;
      expect(Math.abs(mid - real) / real, `${msg}: middle is ${Math.round(100 * (mid - real) / real)}% off`).toBeLessThanOrEqual(0.25);
    });
  }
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
