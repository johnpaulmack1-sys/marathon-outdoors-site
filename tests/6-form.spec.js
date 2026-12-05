// LAYER 6 — Form and abuse tests: "leads reach Tom; spam doesn't."
// A fake form service stands in for Formspree. (To test the real one, see MAINTENANCE.md.)
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, FORM_URL } = require('./helpers');

test.beforeEach(({}, info) => test.skip(!['chrome-laptop', 'chrome-android'].includes(info.project.name), 'form tests: laptop + phone'));

/** Walk to the contact step with a simple patio project. */
async function toContact(page, opts = {}) {
  const ctx = await openSite(page, { site: { formEndpoint: FORM_URL }, ...opts });
  await openEstimator(page);
  await next(page);
  await page.locator('[data-multi="types"][data-value="patio"]').click();
  await next(page); await next(page); await next(page);
  await page.locator('[data-text="zip"]').fill('27511');
  await next(page);
  await pick(page, 'fit', 'yes');
  return ctx;
}
const fill = async (page, name = 'Pat Doe', phone = '919-555-0199', email = 'pat@example.com') => {
  await page.locator('[data-text="c.name"]').fill(name);
  await page.locator('[data-text="c.phone"]').fill(phone);
  await page.locator('[data-text="c.email"]').fill(email);
};

test.describe('required fields', () => {
  for (const [what, args, msg] of [
    ['empty name', ['', '919-555-0199', 'pat@example.com'], /name/i],
    ['short phone', ['Pat Doe', '555-0199', 'pat@example.com'], /10-digit/],
    ['bad email', ['Pat Doe', '919-555-0199', 'pat@example'], /email/i],
  ]) {
    test(`${what} is caught and nothing is sent`, async ({ page }) => {
      const { posts } = await toContact(page);
      await fill(page, ...args);
      await next(page);
      await expect(page.locator('.q-error')).toHaveText(msg);
      expect(posts).toHaveLength(0);
    });
  }
  test('phone with letters in it is refused', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page, 'Pat Doe', 'call me 9195550199 x2 asap', 'pat@example.com');
    await next(page);
    await expect(page.locator('.q-error')).toHaveText(/phone/i);
    expect(posts).toHaveLength(0);
  });
});

test.describe('the request reaches Tom once', () => {
  test('a good request is sent once, with every field', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts).toHaveLength(1);
    for (const k of ['name', 'phone', 'email', 'zip', 'projects', 'material', 'sizes', 'slope', 'access', 'estimate', 'budgetFit'])
      expect(posts[0][k], k).toBeTruthy();
  });

  test('pressing Enter many times while sending only sends once', async ({ page }) => {
    const { posts } = await toContact(page, { formDelay: 1500 });
    await fill(page);
    const email = page.locator('[data-text="c.email"]');
    await page.locator('.q-next').click();
    for (let i = 0; i < 5; i++) await email.press('Enter').catch(() => {});
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i, { timeout: 8000 });
    expect(posts.length, 'duplicate requests sent to Tom').toBe(1);
  });

  test('going Back from payment and continuing again does not send a duplicate', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    await page.locator('.q-back').click();
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts.length, 'duplicate requests sent to Tom').toBe(1);
  });

  test('if the form service is down, the visitor sees a clear message and can retry', async ({ page }) => {
    const { posts } = await toContact(page, { formStatus: 500 });
    await fill(page);
    await next(page);
    await expect(page.locator('.q-error')).toContainText(/try again or call/i);
    await expect(page.locator('.q-next')).toHaveText(/try again/i);
    expect(posts).toHaveLength(1);
  });
});

test.describe('spam and abuse', () => {
  test('a hidden "honeypot" field exists to catch bots', async ({ page }) => {
    await toContact(page);
    const trap = page.locator('#quote-dialog input[name="_gotcha"]');
    await expect(trap, 'honeypot field').toHaveCount(1);
    await expect(trap).toBeHidden();
  });

  test('a bot that fills the honeypot gets no email sent', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await page.evaluate(() => {
      const t = document.querySelector('#quote-dialog input[name="_gotcha"]');
      if (t) { t.value = 'http://spam.example'; t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await next(page);
    expect(posts.filter((p) => !p._gotcha)).toHaveLength(0);
  });

  test('code typed into the form is shown as plain text, never run', async ({ page }) => {
    await toContact(page);
    const evil = '"><img src=x onerror="window.__hacked=1"><script>window.__hacked=1</script>';
    await fill(page, evil, '919-555-0199', 'pat@example.com');
    await page.locator('[data-text="c.notes"]').fill(evil);
    await page.locator('.q-back').click();
    await page.locator('.q-next').click();                 // re-renders the notes box from saved text
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__hacked)).toBeUndefined();
    await expect(page.locator('[data-text="c.notes"]')).toHaveValue(evil);
  });

  test('a very long note (20,000 characters) does not break anything', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await page.locator('[data-text="c.notes"]').fill('drainage '.repeat(2223));
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts).toHaveLength(1);
  });

  test.fixme('oversized photo uploads are refused politely (photo upload not built yet, spec C-4)', async () => {});
});
