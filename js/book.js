/* =========================================================
   Marathon Outdoors: BOOK YOUR CONSULTATION page (book.html)
   Reads data/site.json and shows Tom's booking calendar:
     bookingLink   Calendly (https://calendly.com/...) or Google Calendar booking page
     consultDays   e.g. "Tuesdays and Thursdays" (shown in the text; optional)
   If there's no bookingLink yet, the page tells the visitor Tom will call to schedule.
   ========================================================= */
(async () => {
  const q = new URLSearchParams(location.search);
  const name = (q.get('name') || '').slice(0, 100);
  const email = (q.get('email') || '').slice(0, 200);
  const ref = (q.get('ref') || '').replace(/[^\w-]/g, '').slice(0, 30);
  const $ = (k) => document.querySelector(`[data-book="${k}"]`);

  let site = null;
  try {
    const r = await fetch('data/site.json', { cache: 'no-cache' });
    site = await r.json();
  } catch (err) {
    console.error('Could not load data/site.json:', err.message);
  }

  if (site) {
    document.querySelectorAll('[data-site="phone"]').forEach((el) => { el.textContent = site.phone; });
    document.querySelectorAll('[data-site="phone-link"]').forEach((el) => { el.href = 'tel:' + site.phone.replace(/\D/g, ''); });
    document.querySelectorAll('[data-site="towns"]').forEach((el) => { el.textContent = site.townsServed; });
    if (site.consultDays) {
      $('lead').textContent = `Tom does on-site consultations on ${site.consultDays}. Choose a time for him to come see your yard; the visit takes about an hour.`;
    }
  }
  if (ref) {
    $('ref').hidden = false;
    $('ref').textContent = `Your reference: ${ref}`;
  }

  const box = $('calendar');
  const link = site && site.bookingLink;
  if (!link) {
    box.innerHTML = `<div class="book-fallback"><p><strong>Online booking is coming soon.</strong>
      Tom will call you within one business day to set up your visit.</p>
      <a class="btn-solid" href="tel:${site ? site.phone.replace(/\D/g, '') : '9196657652'}">Call Tom now</a></div>`;
    return;
  }

  // Build the calendar address. Calendly can fill in the customer's details for them.
  const url = new URL(link);
  if (url.hostname.endsWith('calendly.com')) {
    if (name) url.searchParams.set('name', name);
    if (email) url.searchParams.set('email', email);
    if (ref) url.searchParams.set('a1', ref);              // answer to the first custom question: "Reference number"
    url.searchParams.set('hide_gdpr_banner', '1');
    url.searchParams.set('embed_domain', location.hostname);
    url.searchParams.set('embed_type', 'Inline');
  } else if (url.hostname.includes('google.com') && !url.searchParams.has('gv')) {
    url.searchParams.set('gv', 'true');                   // Google Calendar's embeddable view
  }
  const frame = document.createElement('iframe');
  frame.src = url.toString();
  frame.title = 'Choose a day and time for your consultation';
  frame.loading = 'eager';
  box.appendChild(frame);
  const open = document.createElement('p');
  open.className = 'book-open';
  open.innerHTML = `Calendar not showing? <a href="${url.toString().replace(/"/g, '&quot;')}" target="_blank" rel="noopener">Open it in a new tab</a>.`;
  box.after(open);
})();
