// LAYER 2 — Randomized (fuzz) tests: "nothing breaks on odd input."
// Thousands of random projects, each checked against rules that must ALWAYS hold.
const { test, expect } = require('@playwright/test');
const { openSite } = require('./helpers');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'chrome-laptop', 'fuzz tests run once'));
test.setTimeout(120_000);

const RUNS = Number(process.env.FUZZ_RUNS || 5000);

test(`${RUNS} random projects obey every pricing rule`, async ({ page }) => {
  await openSite(page);
  const failures = await page.evaluate((RUNS) => {
    // Seeded random numbers so a failure can be reproduced exactly.
    let seed = 20261203;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const one = (xs) => xs[int(0, xs.length - 1)];
    const P = window.MO_PRICING;
    const TYPES = ['patio', 'walkway', 'retaining', 'seating', 'steps', 'firepit', 'lighting', 'drainage', 'turf'];
    const SLOPES = ['flat', 'gentle', 'steep'];
    const ACCESS = ['wide', 'narrow', 'none'];
    const randomAnswers = () => {
      const types = TYPES.filter(() => rnd() < 0.3);
      if (!types.length) types.push(one(TYPES));
      return {
        types,
        material: one(Object.keys(P.materials)),
        slope: one(SLOPES), access: one(ACCESS), removal: one(['yes', 'no']),
        d: {
          patioSize: one(['small', 'medium', 'large', 'custom']), patioL: int(1, 80), patioW: int(1, 80),
          walkLen: int(1, 300), walkWidth: one([3, 4, 5]),
          wallLen: int(1, 300), wallHeight: one(['low', 'mid', 'tall']),
          seatLen: int(1, 100), steps: int(1, 60), fixtures: int(1, 200),
          drainLen: int(1, 500), crawl: rnd() < 0.5, turfKind: one(['turf', 'gravel']), turfSqFt: int(1, 3000),
        },
      };
    };
    const est = (a) => window.MO_estimate(a);
    const clone = (a) => JSON.parse(JSON.stringify(a));
    const out = [];
    const fail = (rule, a, detail) => { if (out.length < 40) out.push({ rule, answers: a, detail }); };

    for (let i = 0; i < RUNS; i++) {
      const a = randomAnswers();
      const e = est(a);
      const money = `$${e.low}–$${e.high}`;
      if (!Number.isFinite(e.low) || !Number.isFinite(e.high)) fail('no NaN / Infinity', a, money);
      if (e.low <= 0) fail('never $0', a, money);
      if (e.low > e.high) fail('low ≤ high', a, money);
      if (e.low === e.high) fail('always a range, never one number', a, money);
      if (e.low < P.minimumJob) fail('never below the minimum job', a, money);
      if (e.low % P.roundTo || e.high % P.roundTo) fail('rounded to the nearest $500', a, money);

      // Bigger is never cheaper: +5 ft on every dimension.
      const big = clone(a);
      for (const k of ['patioL', 'patioW', 'walkLen', 'wallLen', 'seatLen', 'drainLen', 'turfSqFt']) big.d[k] += 5;
      big.d.steps += 1; big.d.fixtures += 1;
      const eb = est(big);
      if (eb.low < e.low || eb.high < e.high) fail('a bigger project never costs less', a, `${money} → bigger $${eb.low}–$${eb.high}`);

      // Adding more work is never cheaper.
      const extra = TYPES.find((t) => !a.types.includes(t));
      if (extra) {
        const more = clone(a); more.types.push(extra);
        const em = est(more);
        if (em.low < e.low || em.high < e.high) fail(`adding work (${extra}) never costs less`, a, `${money} → $${em.low}–$${em.high}`);
      }
      // A harder site is never cheaper.
      const steep = { ...clone(a), slope: 'steep', access: 'none' };
      const es = est(steep);
      if (es.low < e.low || es.high < e.high) fail('steep / no access never costs less', a, `${money} → $${es.low}–$${es.high}`);
    }
    return out;
  }, RUNS);

  const summary = {};
  failures.forEach((f) => { summary[f.rule] = (summary[f.rule] || 0) + 1; });
  test.info().attachments.push({ name: 'fuzz-failures.json', contentType: 'application/json', body: Buffer.from(JSON.stringify(failures, null, 2)) });
  expect(failures.slice(0, 5), `rules broken (first 40 examples counted): ${JSON.stringify(summary)}`).toEqual([]);
});
