/**
 * Marathon Outdoors: quote-request mailer (Google Apps Script)
 *
 * The website's estimator sends each finished request here. This script:
 *   1. emails it (with any yard photos attached) to SEND_TO, with Reply-To set to the customer, and
 *   2. adds a row to the "Marathon Outdoors – Quote Requests" Google Sheet (created automatically the first time).
 *
 * SETUP (about 5 minutes, once):
 *   1. Go to https://script.google.com → New project. Name it "Marathon Outdoors quote mailer".
 *   2. Delete what's in Code.gs and paste this whole file. Check SEND_TO below. Click Save.
 *   3. Deploy → New deployment → gear icon → "Web app".
 *        Description: Quote mailer   Execute as: Me   Who has access: Anyone
 *      Click Deploy, then Authorize access and allow it (it needs to send email and create one spreadsheet).
 *      ("Google hasn't verified this app" → Advanced → Go to project. It's your own script.)
 *   4. Copy the Web app URL (ends in /exec) and put it in data/site.json → "formEndpoint".
 *
 * Changing SEND_TO later: edit it, Save, then Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy.
 * The /exec URL stays the same.
 */

const SEND_TO = 'johnpaulmack1@gmail.com';          // Tom's inbox once testing is done: MarathonOutdoorsNC@gmail.com
const SHEET_NAME = 'Marathon Outdoors – Quote Requests';
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 6 * 1024 * 1024;             // per photo, after the website shrinks it (usually ~300 KB)

// Rows of the email/sheet, in order: [field name sent by the website, label Tom sees]
const FIELDS = [
  ['reference', 'Reference'], ['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'],
  ['address', 'Project address'], ['zip', 'ZIP'],
  ['projects', 'Projects'], ['sizes', 'Sizes'], ['material', 'Material'], ['slope', 'Slope'], ['access', 'Machine access'],
  ['estimate', 'Estimate shown'], ['budgetFit', 'Budget fit'], ['budget', 'Budget'], ['path', 'Next step'],
  ['notes', 'Notes'], ['photos', 'Photos'],
];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    // Spam trap: real visitors never fill the hidden "_honey" field. Pretend it worked.
    if (data._honey) return reply({ ok: true });
    if (!data.name || !data.email || !data.phone) return reply({ ok: false, message: 'Missing name, email or phone.' });

    const photos = (data.photoFiles || []).slice(0, MAX_PHOTOS).map((p, i) => {
      const bytes = Utilities.base64Decode(p.data);
      if (bytes.length > MAX_PHOTO_BYTES) throw new Error('Photo too large.');
      return Utilities.newBlob(bytes, p.type || 'image/jpeg', p.name || `photo-${i + 1}.jpg`);
    });

    const rows = FIELDS.map(([k, label]) =>
      `<tr><td style="padding:6px 12px;background:#f2f2f0;font-weight:bold;vertical-align:top">${label}</td>` +
      `<td style="padding:6px 12px;white-space:pre-wrap">${esc(data[k])}</td></tr>`).join('');
    MailApp.sendEmail({
      to: SEND_TO,
      replyTo: data.email,
      name: 'Marathon Outdoors website',
      subject: String(data._subject || `Quote request: ${data.name}`).slice(0, 200),
      htmlBody: `<p>New request from the Marathon Outdoors website. Reply to this email to reach the customer.</p>` +
        `<table style="border-collapse:collapse;font:14px Arial,sans-serif">${rows}</table>`,
      attachments: photos,
    });

    logRow(data, photos.length);
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, message: String(err.message || err) });
  }
}

// Visiting the /exec URL in a browser shows this, so you can check the deployment is up.
function doGet() {
  return reply({ ok: true, message: 'Marathon Outdoors quote mailer is running.' });
}

function logRow(data, photoCount) {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  let sheet;
  const header = ['Received'].concat(FIELDS.map(([, label]) => label));
  if (id) {
    sheet = SpreadsheetApp.openById(id).getSheets()[0];
    // Keep the header row in step with FIELDS (e.g. "Project address" was added 12/10).
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
  } else {
    const ss = SpreadsheetApp.create(SHEET_NAME);
    props.setProperty('SHEET_ID', ss.getId());
    sheet = ss.getSheets()[0];
    sheet.appendRow(header);
    sheet.setFrozenRows(1);
  }
  sheet.appendRow([new Date()].concat(FIELDS.map(([k]) => (k === 'photos' ? photoCount : data[k] || ''))));
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
