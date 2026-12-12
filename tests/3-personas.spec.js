// LAYER 3 — Simulated customers: "whole journeys work."
// Each persona in personas.json is driven through the real site: open the estimator, answer every question,
// check the price shown, answer the budget question, fill in contact info, pay (demo) and land on the confirmation.
// A fake form service records exactly what would be emailed to Tom.
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, estimate, FORM_URL, agree } = require('./helpers');
const PERSONAS = require('./personas.json');

const NUM_KEYS = ['patioL', 'patioW', 'walkLen', 'wallLen', 'seatLen', 'steps', 'fixtures', 'drainLen', 'turfSqFt'];

for (const p of PERSONAS) {
  test(`${p.id}: ${p.who}`, async ({ page }, info) => {
    // Every persona runs on phone sizes; laptop runs them too. (Keeps the run time reasonable.)
    const started = Date.now();
    // Journeys use the demo Pay button; the real Stripe redirect is tested in 6-form.spec.js.
    const { posts, errors } = await openSite(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: '' } });
    const answers = { types: p.types, d: p.d || {}, material: p.material || 'standard', slope: p.slope || 'flat', access: p.access || 'wide' };
    const expected = await estimate(page, answers);

    await openEstimator(page);
    await next(page);                                               // intro

    // 1. project types
    for (const t of p.types) await page.locator(`[data-multi="types"][data-value="${t}"]`).click();
    await next(page);

    // 2. sizes
    const d = p.d || {};
    if (d.patioSize) await pick(page, 'd.patioSize', d.patioSize);
    if (d.walkWidth) await pick(page, 'd.walkWidth', String(d.walkWidth));
    if (d.wallHeight) await pick(page, 'd.wallHeight', d.wallHeight);
    if (d.turfKind) await pick(page, 'd.turfKind', d.turfKind);
    for (const k of NUM_KEYS) if (d[k] != null) await page.locator(`[data-num="${k}"]`).fill(String(d[k]));
    if (d.crawl) {
      const q = page.locator('[data-pick="d.crawl"][data-value="true"]');
      await expect(q, 'the estimator should ask about crawlspace drainage').toHaveCount(1);
      await q.click();
    }
    await next(page);

    // 3. material (only for patios and walkways)
    if (p.types.includes('patio') || p.types.includes('walkway')) {
      await pick(page, 'material', answers.material);
      await next(page);
    }

    // 4. yard
    await pick(page, 'slope', answers.slope);
    await pick(page, 'access', answers.access);
    await page.locator('[data-text="zip"]').fill(p.zip);
    await next(page);

    // 5. the estimate shown must match the price math
    const price = page.locator('.q-price');
    await expect(price).toHaveText(`$${expected.low.toLocaleString('en-US')} – $${expected.high.toLocaleString('en-US')}`, { timeout: 3000 });

    // 6. budget question
    await pick(page, 'fit', p.fit);
    if (p.fit === 'close') {
      if (p.idea) {
        const idea = page.locator(`[data-pick="idea"][data-value^="${p.idea}:"]`);
        await expect(idea, `"${p.idea}" suggestion should be offered`).toHaveCount(1);
        await idea.click();                                         // back to an updated estimate
        await pick(page, 'fit', 'yes');
      } else {
        if (p.budget) await pick(page, 'budget', p.budget);
        await next(page);
      }
    }
    if (p.fit === 'no') {
      if (p.budget) await pick(page, 'budget', p.budget);
      await pick(page, 'over', 'send');
    }

    // 6b. "estimate, not a final quote" checkbox (only on the booking paths)
    if (p.fit !== 'no') {
      await expect(page.locator('.q-title')).toHaveText(/before you book/i);
      await agree(page);
    }

    // 7. contact
    await page.locator('[data-text="c.name"]').fill(p.contact.name);
    await page.locator('[data-text="c.phone"]').fill(p.contact.phone);
    await page.locator('[data-text="c.email"]').fill(p.contact.email);
    await page.locator('[data-text="c.address"]').fill(p.contact.address);
    if (p.contact.notes) await page.locator('[data-text="c.notes"]').fill(p.contact.notes);
    await next(page);

    // 8. pay (skipped for "send my info, no fee")
    if (p.fit !== 'no') {
      await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
      await page.locator('[data-paid]').click();
    }
    await expect(page.locator('.q-title')).toHaveText(p.fit === 'no' ? /thank you/i : /all set/i);

    // 9. exactly one request reached Tom, with what he needs
    expect(posts.length, 'requests emailed to Tom').toBe(1);
    const sent = posts[0];
    expect(sent.name).toBe(p.contact.name);
    expect(sent.phone).toBe(p.contact.phone);
    expect(sent.email).toBe(p.contact.email);
    expect(sent.address).toBe(p.contact.address);
    expect(sent.zip).toBe(p.zip);
    expect(sent.projects.split(', ').sort()).toEqual([...(p.idea === 'phase' ? [p.types[0]] : p.types)].sort());
    expect(sent.estimate).toMatch(/^\$[\d,]+ – \$[\d,]+$/);
    if (p.contact.notes) expect(sent.notes).toBe(p.contact.notes);
    if (p.budget) expect(sent.budget).toBe(p.budget);

    // 10. no script errors, and fast enough (spec: under 3 minutes for a real person; a script should take seconds)
    expect(errors).toEqual([]);
    expect(Date.now() - started).toBeLessThan(30_000);
  });
}

test.describe('spec items not built yet', () => {
  test.fixme('request includes the project address (spec section 6)', async () => {});
  test.fixme('request includes the timeline (spec section 6)', async () => {});
  // Photo upload (C-4) and the Stripe return page (C-5/C-9) are now tested in 6-form.spec.js.
});
