// LAYER 6 — Form and abuse tests: "leads reach Tom; spam doesn't."
// A fake mailer stands in for the Google Apps Script (apps-script/Code.gs). To test the real one, see MAINTENANCE.md.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, FORM_URL, agree } = require('./helpers');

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
  await agree(page);
  return ctx;
}
const fill = async (page, name = 'Pat Doe', phone = '919-555-0199', email = 'pat@example.com', address = '101 Main St, Cary') => {
  await page.locator('[data-text="c.name"]').fill(name);
  await page.locator('[data-text="c.phone"]').fill(phone);
  await page.locator('[data-text="c.email"]').fill(email);
  await page.locator('[data-text="c.address"]').fill(address);
};

test('the address is sent to Tom', async ({ page }) => {
  const { posts } = await toContact(page);
  await fill(page, 'Pat Doe', '919-555-0199', 'pat@example.com', '742 Evergreen Ter, Apex');
  await next(page);
  await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
  expect(posts[0].address).toBe('742 Evergreen Ter, Apex');
});

test.describe('required fields', () => {
  for (const [what, args, msg] of [
    ['empty name', ['', '919-555-0199', 'pat@example.com'], /name/i],
    ['short phone', ['Pat Doe', '555-0199', 'pat@example.com'], /10-digit/],
    ['bad email', ['Pat Doe', '919-555-0199', 'pat@example'], /email/i],
    ['empty address', ['Pat Doe', '919-555-0199', 'pat@example.com', ''], /address/i],
    ['address with no street', ['Pat Doe', '919-555-0199', 'pat@example.com', '12345'], /address/i],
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
    for (const k of ['reference', 'name', 'phone', 'email', 'zip', 'projects', 'material', 'sizes', 'slope', 'access', 'estimate', 'budgetFit', '_subject', '_replyto'])
      expect(posts[0][k], k).toBeTruthy();
    expect(posts[0].sizes).toMatch(/sq ft/);
    expect(posts[0]._replyto).toBe('pat@example.com');
    // text/plain avoids a CORS preflight, which Google Apps Script can't answer
    expect(posts[0].contentType).toMatch(/^text\/plain/);
  });

  test('pressing Enter many times while sending only sends once', async ({ page }) => {
    const { posts } = await toContact(page, { formDelay: 1500 });
    await fill(page);
    // Enter in the email box sends; 5 more Enters while "Sending…" must not send again.
    // (keyboard.press doesn't wait for the box, which disappears once the next step shows.)
    await page.locator('[data-text="c.email"]').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Enter');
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

  test('if the mailer says "not sent", the visitor is told', async ({ page }) => {
    await toContact(page, { formReply: { ok: false, message: 'Missing name, email or phone.' } });
    await fill(page);
    await next(page);
    await expect(page.locator('.q-error')).toContainText(/try again or call/i);
  });
});

test.describe('spam and abuse', () => {
  test('a hidden "honeypot" field exists to catch bots', async ({ page }) => {
    await toContact(page);
    const trap = page.locator('#quote-dialog input[name="_honey"]');
    await expect(trap, 'honeypot field').toHaveCount(1);
    await expect(trap).toBeHidden();
  });

  test('a bot that fills the honeypot gets no email sent', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await page.evaluate(() => {
      const t = document.querySelector('#quote-dialog input[name="_honey"]');
      if (t) { t.value = 'http://spam.example'; t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await next(page);
    expect(posts).toHaveLength(0);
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

});

// Make a real photo of any size in the browser, so tests don't need image files.
const makePhoto = (page, w, h) => page.evaluate(async ([w, h]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i * 7},60%,${30 + (i % 40)}%)`; g.fillRect((i * 37) % w, (i * 53) % h, w / 6, h / 6); }
  const b = await new Promise((r) => c.toBlob(r, 'image/png'));
  return [...new Uint8Array(await b.arrayBuffer())];
}, [w, h]).then((a) => Buffer.from(a));

test.describe('photos in "Anything else?" (spec C-4)', () => {
  test('two photos are attached to the email to Tom', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    const a = await makePhoto(page, 800, 600);
    await page.locator('[data-photos]').setInputFiles([
      { name: 'backyard.png', mimeType: 'image/png', buffer: a },
      { name: 'side-yard.png', mimeType: 'image/png', buffer: a },
    ]);
    await expect(page.locator('.q-photo-list li')).toHaveCount(2);
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts).toHaveLength(1);
    expect(posts[0].files.map((f) => f.filename)).toEqual(['backyard.jpg', 'side-yard.jpg']);
    expect(posts[0].photos).toBe('2 attached');
  });

  test('a big phone photo (4000 × 3000) is shrunk to email size', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    await page.locator('[data-photos]').setInputFiles([{ name: 'IMG_1234.png', mimeType: 'image/png', buffer: await makePhoto(page, 4000, 3000) }]);
    await expect(page.locator('.q-photo-list li')).toHaveCount(1);
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts[0].files[0].size).toBeLessThan(1_500_000);
  });

  test('no more than 5 photos; extras are left off with a message', async ({ page }) => {
    await toContact(page);
    const a = await makePhoto(page, 200, 150);
    await page.locator('[data-photos]').setInputFiles([1, 2, 3, 4, 5, 6, 7].map((i) => ({ name: `p${i}.png`, mimeType: 'image/png', buffer: a })));
    await expect(page.locator('.q-photo-list li')).toHaveCount(5);
    await expect(page.locator('.q-error')).toContainText(/up to 5 photos/i);
    await expect(page.locator('[data-photos]')).toBeDisabled();
  });

  test('a non-photo file is refused politely', async ({ page }) => {
    await toContact(page);
    await page.locator('[data-photos]').setInputFiles([{ name: 'plans.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') }]);
    await expect(page.locator('.q-error')).toContainText(/only photos/i);
    await expect(page.locator('.q-photo-list li')).toHaveCount(0);
  });

  test('a photo can be removed before sending', async ({ page }) => {
    const { posts } = await toContact(page);
    await fill(page);
    const a = await makePhoto(page, 300, 200);
    await page.locator('[data-photos]').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: a }, { name: 'b.png', mimeType: 'image/png', buffer: a }]);
    await page.locator('[data-remove-photo="0"]').click();
    await expect(page.locator('.q-photo-list li')).toHaveCount(1);
    await next(page);
    await expect(page.locator('.q-title')).toHaveText(/book your consultation/i);
    expect(posts[0].files.map((f) => f.filename)).toEqual(['b.jpg']);
  });
});

test.describe('Stripe payment (spec C-5 / C-9)', () => {
  const LINK = 'https://buy.stripe.com/test_marathon';
  test('Pay sends the visitor to Stripe with their email and a reference that matches the email to Tom', async ({ page }) => {
    const { posts } = await toContact(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: LINK } });
    await page.route('https://buy.stripe.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Stripe test checkout</h1>' }));
    await fill(page);
    await next(page);
    await expect(page.locator('.q-hint')).toContainText('4242 4242 4242 4242');
    await page.locator('[data-stripe]').click();
    await page.waitForURL(/buy\.stripe\.com/);
    const u = new URL(page.url());
    expect(u.searchParams.get('prefilled_email')).toBe('pat@example.com');
    expect(u.searchParams.get('client_reference_id')).toBe(posts[0].reference);
    expect(posts[0].reference).toMatch(/^MO-[A-Z0-9]+$/);
  });

  test('coming back from Stripe shows "You\'re all set" with the fee paid and the same estimate', async ({ page }) => {
    await toContact(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: LINK } });
    await page.route('https://buy.stripe.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Stripe</h1>' }));
    await fill(page);
    await next(page);
    const price = await page.evaluate(() => window.MO_estimate({ types: ['patio'] }));
    await page.locator('[data-stripe]').click();
    await page.waitForURL(/buy\.stripe\.com/);
    await page.goto('/?paid=1&session_id=cs_test_123');            // what Stripe's redirect does
    await expect(page.locator('#quote-dialog .q-title')).toHaveText(/all set/i);
    await expect(page.locator('#quote-dialog .q-summary')).toContainText('$150 paid');
    await expect(page.locator('#quote-dialog .q-summary')).toContainText(`$${price.low.toLocaleString('en-US')}`);
    expect(new URL(page.url()).search).toBe('');                    // address bar tidied
  });
});
