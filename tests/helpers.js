// Shared helpers for the Marathon Outdoors tests.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const readData = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${name}.json`), 'utf8'));
const FORM_URL = 'https://formsubmit.test/ajax/test@example.com';

// A 1×1 gray PNG used in place of photos from Squarespace/Google, so tests are fast and don't depend on those sites.
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mOMrwcAAWMBGwJQ0d0AAAAASUVORK5CYII=', 'base64');

/**
 * Open the home page with test-friendly settings.
 *   site:      values merged into data/site.json (e.g. a fake formEndpoint)
 *   formDelay: ms the fake form service waits before answering
 *   formStatus: HTTP status the fake form service returns
 *   formReply: JSON the fake form service answers with (FormSubmit says {success:"true"})
 * Returns { errors, posts } — console/page errors and every request "emailed to Tom".
 */
async function openSite(page, { site = {}, formDelay = 0, formStatus = 200, formReply = { success: 'true' }, realImages = false } = {}) {
  const errors = [];
  const posts = [];
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

  if (!realImages) {
    await page.route(/^https:\/\/(images\.squarespace-cdn\.com|lh3\.googleusercontent\.com)\//, (r) =>
      r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
  }
  if (Object.keys(site).length) {
    await page.route('**/data/site.json*', async (r) => {
      const res = await r.fetch();
      const json = { ...(await res.json()), ...site };
      await r.fulfill({ response: res, json });
    });
  }
  await page.route('https://formsubmit.test/**', async (r) => {
    posts.push(parseMultipart(r.request()));
    if (formDelay) await new Promise((res) => setTimeout(res, formDelay));
    await r.fulfill({ status: formStatus, json: formReply });
  });

  await page.goto('/');
  await page.waitForFunction(() => !!window.MO_estimate && !!window.MO_PRICING);
  return { errors, posts };
}

/** Turn a multipart/form-data request into { field: value, ..., files: [{ field, filename, type, size }] }. */
function parseMultipart(req) {
  const type = req.headers()['content-type'] || '';
  const raw = req.postDataBuffer() || Buffer.alloc(0);
  const m = type.match(/boundary=(.+)$/);
  if (!m) { try { return JSON.parse(raw.toString()); } catch { return { raw: raw.toString() }; } }
  const out = { files: [] };
  const parts = raw.toString('latin1').split(`--${m[1]}`).slice(1, -1);
  for (const part of parts) {
    const [head, ...rest] = part.split('\r\n\r\n');
    const body = rest.join('\r\n\r\n').replace(/\r\n$/, '');
    const name = (head.match(/name="([^"]+)"/) || [])[1];
    const filename = (head.match(/filename="([^"]*)"/) || [])[1];
    if (filename !== undefined) out.files.push({ field: name, filename, type: (head.match(/Content-Type: (.+)/i) || [])[1], size: Buffer.byteLength(body, 'latin1') });
    else out[name] = Buffer.from(body, 'latin1').toString('utf8');
  }
  return out;
}

/** Click a visible "Request a Quote" button and wait for the estimator to open. */
async function openEstimator(page) {
  await page.locator('#quote [data-quote]').first().click();
  await page.locator('#quote-dialog[open]').waitFor();
}

const next = (page) => page.locator('#quote-dialog .q-next').click();
const pick = (page, group, value) => page.locator(`#quote-dialog [data-pick="${group}"][data-value="${value}"]`).click();
const errorText = (page) => page.locator('#quote-dialog .q-error').innerText();
const stepTitle = (page) => page.locator('#quote-dialog .q-title').innerText();

/** Price math straight from the page: window.MO_estimate(answers). */
const estimate = (page, answers) => page.evaluate((a) => {
  const e = window.MO_estimate(a);
  return { low: e.low, high: e.high, raisedToMin: e.raisedToMin, items: e.items.map((i) => [i[0], i[1][0], i[1][1]]) };
}, answers);

module.exports = { ROOT, readData, FORM_URL, openSite, openEstimator, next, pick, errorText, stepTitle, estimate };
