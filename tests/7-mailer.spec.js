// The Google Apps Script mailer (apps-script/Code.gs), run here with stand-ins for Gmail, Sheets and Drive,
// so we know it works before it's deployed to a Google account.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'chrome-laptop', 'no browser needed; run once'));

function loadMailer() {
  const sent = [], rows = [], props = {};
  const sheet = {
    appendRow: (r) => rows.push(r), setFrozenRows: () => {},
    getRange: (r) => ({ setValues: ([v]) => { rows[r - 1] = v; } }),
  };
  const ctx = {
    console,
    MailApp: { sendEmail: (o) => sent.push(o) },
    Utilities: {
      base64Decode: (b) => [...Buffer.from(b, 'base64')],
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
    },
    SpreadsheetApp: {
      create: () => ({ getId: () => 'sheet-1', getSheets: () => [sheet] }),
      openById: () => ({ getSheets: () => [sheet] }),
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx);
  const post = (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  return { post, sent, rows, ctx };
}

const REQUEST = {
  _subject: 'Quote request: Pat Doe ($10,500–$12,000)', _replyto: 'pat@example.com', reference: 'MO-TEST1',
  name: 'Pat Doe', phone: '919-555-0199', email: 'pat@example.com', zip: '27511', projects: 'patio',
  sizes: 'Patio · 320 sq ft', material: 'Concrete pavers', slope: 'flat', access: 'wide',
  estimate: '$10,500 – $12,000', budgetFit: 'Yes, works', budget: 'not given', path: 'Booking', notes: 'Gate is 4 ft <wide> & "tight"',
  photos: '2 attached', _honey: '',
  photoFiles: [
    { name: 'backyard.jpg', type: 'image/jpeg', data: Buffer.from('fake-jpeg-1').toString('base64') },
    { name: 'side.jpg', type: 'image/jpeg', data: Buffer.from('fake-jpeg-2').toString('base64') },
  ],
};

test('emails the request with photos attached and reply-to the customer', () => {
  const m = loadMailer();
  expect(m.post(REQUEST)).toEqual({ ok: true });
  expect(m.sent).toHaveLength(1);
  const e = m.sent[0];
  expect(e.to).toBe(m.ctx.SEND_TO ?? vm.runInContext('SEND_TO', m.ctx));
  expect(e.replyTo).toBe('pat@example.com');
  expect(e.subject).toBe(REQUEST._subject);
  expect(e.attachments.map((a) => a.name)).toEqual(['backyard.jpg', 'side.jpg']);
  expect(Buffer.from(e.attachments[0].bytes).toString()).toBe('fake-jpeg-1');
  for (const v of ['MO-TEST1', 'Pat Doe', '919-555-0199', '27511', '$10,500 – $12,000']) expect(e.htmlBody).toContain(v);
});

test('customer text is shown safely in the email (no HTML injection)', () => {
  const m = loadMailer();
  m.post(REQUEST);
  expect(m.sent[0].htmlBody).toContain('Gate is 4 ft &lt;wide&gt; &amp; &quot;tight&quot;');
  expect(m.sent[0].htmlBody).not.toContain('<wide>');
});

test('logs each request as a row in a Google Sheet (header row created once)', () => {
  const m = loadMailer();
  m.post(REQUEST);
  m.post({ ...REQUEST, reference: 'MO-TEST2' });
  expect(m.rows).toHaveLength(3);                       // header + 2 requests
  expect(m.rows[0][0]).toBe('Received');
  expect(m.rows[0]).toContain('Project address');
  expect(m.rows[1]).toContain('MO-TEST1');
  expect(m.rows[2]).toContain('MO-TEST2');
});

test('a bot that filled the honeypot gets "ok" but nothing is emailed or logged', () => {
  const m = loadMailer();
  expect(m.post({ ...REQUEST, _honey: 'http://spam.example' })).toEqual({ ok: true });
  expect(m.sent).toHaveLength(0);
  expect(m.rows).toHaveLength(0);
});

test('a request missing name, phone or email is refused', () => {
  const m = loadMailer();
  expect(m.post({ ...REQUEST, phone: '' }).ok).toBe(false);
  expect(m.sent).toHaveLength(0);
});

test('only the first 5 photos are attached', () => {
  const m = loadMailer();
  const photoFiles = Array.from({ length: 8 }, (_, i) => ({ name: `p${i}.jpg`, type: 'image/jpeg', data: 'AAAA' }));
  m.post({ ...REQUEST, photoFiles });
  expect(m.sent[0].attachments).toHaveLength(5);
});

test('a garbled request returns a clear error instead of crashing', () => {
  const m = loadMailer();
  const r = m.ctx.doPost({ postData: { contents: 'not json' } });
  expect(r.ok).toBe(false);
});
