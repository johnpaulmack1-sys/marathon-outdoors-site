// Booking the visit: after the request is sent (and the fee paid), the customer picks a day and time on book.html.
// The calendar is Tom's Calendly (or Google Calendar) page, set in data/site.json → bookingLink.
const { test, expect } = require('@playwright/test');
const { openSite, openEstimator, next, pick, FORM_URL } = require('./helpers');

const CALENDLY = 'https://calendly.com/marathon-test/consultation';
const GOOGLE = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZTEST';

/** Open book.html with site.json overrides; fake calendar pages so tests don't depend on Calendly/Google. */
async function openBook(page, query = '', site = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/data/site.json*', async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, json: { ...(await res.json()), ...site } });
  });
  await page.route(/calendly\.com|calendar\.google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Calendar</h1>' }));
  await page.goto(`/book.html${query}`);
  await page.locator('[data-book="calendar"] > *').first().waitFor();
  return errors;
}

async function finishBooking(page, { fit = 'yes' } = {}) {
  await openEstimator(page);
  await next(page);
  await page.locator('[data-multi="types"][data-value="patio"]').click();
  await next(page); await next(page); await next(page);
  await page.locator('[data-text="zip"]').fill('27511');
  await next(page);
  await pick(page, 'fit', fit);
  if (fit === 'no') await pick(page, 'over', 'send');
  await page.locator('[data-text="c.name"]').fill('Pat Doe');
  await page.locator('[data-text="c.phone"]').fill('919-555-0199');
  await page.locator('[data-text="c.email"]').fill('pat@example.com');
  await next(page);
  if (fit !== 'no') await page.locator('[data-paid]').click();
}

test('after paying, "You\'re all set" has a "Pick your visit time" button with the customer\'s details', async ({ page }) => {
  const { posts } = await openSite(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: '' } });
  await finishBooking(page);
  const btn = page.locator('#quote-dialog .q-book');
  await expect(btn).toHaveText(/pick your visit time/i);
  const u = new URL(await btn.getAttribute('href'), 'http://x');
  expect(u.pathname).toMatch(/book\.html$/);
  expect(u.searchParams.get('name')).toBe('Pat Doe');
  expect(u.searchParams.get('email')).toBe('pat@example.com');
  expect(u.searchParams.get('ref')).toBe(posts[0].reference);
});

test('"send my info, no fee" path has no booking button', async ({ page }) => {
  await openSite(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: '' } });
  await finishBooking(page, { fit: 'no' });
  await expect(page.locator('#quote-dialog .q-title')).toHaveText(/thank you/i);
  await expect(page.locator('#quote-dialog .q-book')).toHaveCount(0);
});

test('coming back from Stripe keeps the name and email for the booking button', async ({ page }) => {
  await openSite(page, { site: { formEndpoint: FORM_URL, stripePaymentLink: 'https://buy.stripe.com/test_x' } });
  await page.route('https://buy.stripe.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Stripe</h1>' }));
  await openEstimator(page);
  await next(page);
  await page.locator('[data-multi="types"][data-value="patio"]').click();
  await next(page); await next(page); await next(page);
  await page.locator('[data-text="zip"]').fill('27511');
  await next(page);
  await pick(page, 'fit', 'yes');
  await page.locator('[data-text="c.name"]').fill('Pat Doe');
  await page.locator('[data-text="c.phone"]').fill('919-555-0199');
  await page.locator('[data-text="c.email"]').fill('pat@example.com');
  await next(page);
  await page.locator('[data-stripe]').click();
  await page.waitForURL(/buy\.stripe\.com/);
  await page.goto('/?paid=1&session_id=cs_test_1');
  const href = await page.locator('#quote-dialog .q-book').getAttribute('href');
  expect(href).toContain('name=Pat+Doe');
  expect(href).toContain('email=pat%40example.com');
});

test('with a Calendly link, the calendar shows with name, email and reference filled in', async ({ page }) => {
  const errors = await openBook(page, '?name=Pat%20Doe&email=pat%40example.com&ref=MO-ABC123', { bookingLink: CALENDLY, consultDays: 'Tuesdays and Thursdays' });
  const src = new URL(await page.locator('[data-book="calendar"] iframe').getAttribute('src'));
  expect(src.origin + src.pathname).toBe(CALENDLY);
  expect(src.searchParams.get('name')).toBe('Pat Doe');
  expect(src.searchParams.get('email')).toBe('pat@example.com');
  expect(src.searchParams.get('a1')).toBe('MO-ABC123');
  await expect(page.locator('[data-book="lead"]')).toContainText('Tuesdays and Thursdays');
  await expect(page.locator('[data-book="ref"]')).toHaveText('Your reference: MO-ABC123');
  expect(errors).toEqual([]);
});

test('with a Google Calendar booking link, the embeddable view is used', async ({ page }) => {
  await openBook(page, '', { bookingLink: GOOGLE });
  expect(await page.locator('[data-book="calendar"] iframe').getAttribute('src')).toContain('gv=true');
});

test('with no booking link yet, the page says Tom will call and offers a call button', async ({ page }) => {
  const errors = await openBook(page, '?ref=MO-ABC123', { bookingLink: '' });
  await expect(page.locator('.book-fallback')).toContainText(/Tom will call you/i);
  await expect(page.locator('.book-fallback a')).toHaveAttribute('href', /^tel:\d{10}$/);
  expect(errors).toEqual([]);
});

test('booking page: no sideways scrolling, readable text, phone number shown', async ({ page }) => {
  await openBook(page, '', { bookingLink: CALENDLY });
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(w[0]).toBeLessThanOrEqual(w[1]);
  const small = await page.evaluate(() => [...document.querySelectorAll('.book-main p, .book-main a, .book-main h1')]
    .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 15).map((e) => e.textContent.trim().slice(0, 30)));
  expect(small).toEqual([]);
  await expect(page.locator('.book-help')).toContainText('(919) 665-7652');
});

test('booking page ignores junk in the address (no code injection)', async ({ page }) => {
  await openBook(page, '?ref=%3Cimg%20src%3Dx%20onerror%3Dwindow.__x%3D1%3E&name=%22%3E%3Cscript%3Ewindow.__x%3D1%3C%2Fscript%3E', { bookingLink: CALENDLY });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__x)).toBeUndefined();
  await expect(page.locator('[data-book="ref"]')).toHaveText('Your reference: imgsrcxonerrorwindow__x1');
});
