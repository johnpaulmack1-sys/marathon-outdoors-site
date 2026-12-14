/* =========================================================
   Marathon Outdoors: QUOTE ESTIMATOR
   A step-by-step pop-up (<dialog>) that:
     1. asks a few quick questions about the project,
     2. shows a ballpark price range (prices live in data/rates.json),
     3. asks if that range works for the visitor's budget,
     4. collects contact info and the $150 consultation.
   Any element with [data-quote] opens it.
   Loaded by js/content.js after window.MO_PRICING is built from
   data/rates.json + data/site.json.
   ========================================================= */
{
  const P = window.MO_PRICING;
  const dlg = document.getElementById('quote-dialog');
  if (!P || !dlg) { console.warn('Estimator: missing pricing or dialog'); }
  const body = dlg.querySelector('.q-body');
  const backBtn = dlg.querySelector('.q-back');
  const nextBtn = dlg.querySelector('.q-next');
  const stepLabel = dlg.querySelector('.q-step');
  const bar = dlg.querySelector('.q-bar span');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- options ----------
  const TYPES = [
    ['patio', 'Patio', 'Paver, brick or gravel patio'],
    ['walkway', 'Walkway', 'Path or front walk'],
    ['retaining', 'Retaining wall', 'Holds back a slope'],
    ['seating', 'Seating wall', 'Low wall around a patio'],
    ['steps', 'Steps & stairs', 'Natural stone or paver steps'],
    ['firepit', 'Fire pit', 'Built-in fire feature'],
    ['lighting', 'Landscape lighting', 'Paths, walls, steps, accents'],
  ];
  const PATIO_SIZES = { small: 120, medium: 320, large: 600 };
  // Wall height choices → feet of wall face used for pricing (length × height).
  const WALL_HEIGHTS = { low: 1.5, mid: 2.5, tall: 3.75, xtall: 5.5 };
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

  // ---------- state ----------
  const fresh = () => ({
    types: new Set(),
    d: {
      patioSize: 'medium', patioL: 16, patioW: 20,
      walkLen: 30, walkWidth: 4,
      wallLen: 30, wallHeight: 'mid',
      seatLen: 16, steps: 4,
      fixtures: 10,
    },
    material: 'standard',
    slope: 'flat', access: 'wide', removal: 'no', water: 'no',
    zip: '', timeline: '',
    fit: null, budget: '', sendAnyway: false, agreed: false,
    c: { name: '', phone: '', email: '', address: '', notes: '' },
    hp: '',                       // honeypot: real people never see or fill this
    photos: [],                   // [{ name, blob }] already shrunk for email
    id: '',                       // request reference, also sent to Stripe so Tom can match payment to request
    est: null, sent: false, sentKey: '', paid: false,
  });
  let S = fresh();
  let step = 'intro';

  // ---------- flow ----------
  const needsMaterial = () => S.types.has('patio') || S.types.has('walkway');
  // before anything is picked, assume the material step so the step count doesn't jump
  const showMaterial = () => S.types.size === 0 || needsMaterial();
  const flow = () => [
    'intro', 'type', 'details', showMaterial() ? 'material' : null, 'site', 'estimate',
    S.fit === 'close' ? 'options' : null,
    S.fit === 'no' ? 'over' : null,
    (S.fit === 'yes' || S.fit === 'close') ? 'understand' : null,
    (S.fit === 'yes' || S.fit === 'close' || S.sendAnyway) ? 'contact' : null,
    (S.fit === 'yes' || S.fit === 'close') ? 'pay' : null,
    'done',
  ].filter(Boolean);
  const questionSteps = () => flow().slice(1, flow().indexOf('estimate'));

  // ---------- math ----------
  const times = ([lo, hi], k) => [lo * k, hi * k];
  function estimate(state = S) {
    const d = state.d;
    const m = P.materials[state.material] || P.materials.standard;
    const items = [];
    let patioArea = 0;
    if (state.types.has('patio')) {
      patioArea = d.patioSize === 'custom' ? Math.max(0, d.patioL * d.patioW) : PATIO_SIZES[d.patioSize];
      items.push([`Patio · about ${patioArea} sq ft`, times(m.perSqFt, patioArea)]);
    }
    if (state.types.has('walkway')) {
      const a = d.walkLen * d.walkWidth;
      items.push([`Walkway · ${d.walkLen} ft × ${d.walkWidth} ft`, times(m.perSqFt, a * P.walkwayMultiplier)]);
    }
    if (state.types.has('retaining')) {
      const face = d.wallLen * WALL_HEIGHTS[d.wallHeight];
      items.push([`Retaining wall · ${d.wallLen} ft long`, times(P.retainingWallPerFaceSqFt, face)]);
    }
    if (state.types.has('seating')) items.push([`Seating wall · ${d.seatLen} ft`, times(P.seatingWallPerLinearFt, d.seatLen)]);
    if (state.types.has('steps')) items.push([`Steps · ${d.steps}`, times(P.stepEach, d.steps)]);
    if (state.types.has('firepit')) items.push(['Fire pit', P.firePit]);
    if (state.removal === 'yes') {
      const a = Math.max(patioArea, 200);   // assume at least 200 sq ft of old patio/concrete
      items.push([`Remove old patio/concrete · ~${a} sq ft`, times(P.removalPerSqFt, a)]);
    }
    // site adjustments apply to construction, not to lighting
    const mult = (P.slope[state.slope] || 1) * (P.access[state.access] || 1);
    let lo = 0, hi = 0;
    items.forEach(([, r]) => { lo += r[0]; hi += r[1]; });
    const siteExtra = [lo * (mult - 1), hi * (mult - 1)];
    lo *= mult; hi *= mult;
    if (state.types.has('lighting')) {
      // Tom's per-fixture price includes the transformer and controls.
      const t = P.lightingTransformer || [0, 0];
      const r = [d.fixtures * P.lightingPerFixture[0] + t[0], d.fixtures * P.lightingPerFixture[1] + t[1]];
      items.push([`Lighting · ${d.fixtures} fixtures, transformer included`, r]);
      lo += r[0]; hi += r[1];
    }
    if (mult > 1) items.push([`Slope / access adjustment (+${Math.round((mult - 1) * 100)}%)`, siteExtra]);
    // Minimum job: the low end is never below the minimum, and the high end is never below minimum × 1.2,
    // so small jobs still show a range and a bigger/harder job never shows a lower top number.
    const raisedToMin = lo < P.minimumJob;
    lo = Math.max(lo, P.minimumJob);
    hi = Math.max(hi, P.minimumJob * 1.2);
    const R = P.roundTo;
    return { items, low: Math.floor(lo / R) * R, high: Math.ceil(hi / R) * R, raisedToMin };
  }

  // For automated tests: run the price math on any answers without clicking through the pop-up.
  window.MO_estimate = (answers) => estimate({ ...fresh(), ...answers, d: { ...fresh().d, ...(answers.d || {}) }, types: new Set(answers.types) });

  // ---------- small template helpers ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const opt = (group, value, label, desc = '', on = false, multi = false) =>
    `<button type="button" class="q-opt${on ? ' is-on' : ''}" data-${multi ? 'multi' : 'pick'}="${group}" data-value="${value}" aria-pressed="${on}">
       <span class="q-opt-label">${label}</span>${desc ? `<span class="q-opt-desc">${desc}</span>` : ''}
     </button>`;
  const chips = (group, list, cur) =>
    `<div class="q-chips" role="group">${list.map(([v, l]) =>
      `<button type="button" class="q-chip${cur === v ? ' is-on' : ''}" data-pick="${group}" data-value="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  // Largest size the online estimator accepts for each box (bigger jobs: call Tom).
  const MAX = { patioL: 150, patioW: 150, walkLen: 1000, wallLen: 1000, seatLen: 300, steps: 60, fixtures: 200 };
  // A number box with a caption saying exactly what to measure, and the unit next to the number.
  const num = (key, val, what, unit, min = 1, max = MAX[key] || 5000) =>
    `<label class="q-numfield"><span class="q-numcap">${what}</span>` +
    `<span class="q-num"><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}" data-num="${key}"><span class="q-unit">${unit}</span></span></label>`;
  const field = (label, html, hint = '') =>
    `<div class="q-field"><div class="q-label">${label}</div>${html}${hint ? `<p class="q-hint">${hint}</p>` : ''}</div>`;
  const head = (title, sub = '') =>
    `<h2 class="q-title" id="q-title" tabindex="-1">${title}</h2>${sub ? `<p class="q-sub">${sub}</p>` : ''}`;

  // ---------- steps ----------
  const STEPS = {
    intro: {
      render: () => head('Get a ballpark price', 'A few quick questions, about 2 minutes.') +
        `<ol class="q-how">
           <li><b>1</b><span><strong>Describe your project</strong>What you want built and roughly how big</span></li>
           <li><b>2</b><span><strong>See a price range</strong>Based on Tom's real prices</span></li>
           <li><b>3</b><span><strong>Book Tom's visit</strong>${money(P.consultFee)}, credited if you hire him</span></li>
         </ol>`,
      valid: () => true,
    },
    type: {
      render: () => head('What are you building?', 'Pick everything that applies. You can choose more than one.') +
        `<div class="q-grid">${TYPES.map(([v, l, d]) => opt('types', v, l, d, S.types.has(v), true)).join('')}</div>`,
      valid: () => S.types.size > 0 || 'Choose at least one project.',
    },
    details: {
      render: () => {
        const d = S.d; let h = head('Tell us the size', 'All sizes are in feet. Rough numbers are fine; Tom measures on site.');
        if (S.types.has('patio')) h += field('Patio size (length × width)', chips('d.patioSize', [['small', 'Small · about 10 × 12 ft'], ['medium', 'Medium · about 16 × 20 ft'], ['large', 'Large · 20 × 30 ft or more'], ['custom', 'I know my size']], d.patioSize) +
          (d.patioSize === 'custom' ? `<div class="q-row">${num('patioL', d.patioL, 'Patio length', 'feet')}${num('patioW', d.patioW, 'Patio width', 'feet')}</div>` : ''));
        if (S.types.has('walkway')) h += field('Walkway', `<div class="q-row">${num('walkLen', d.walkLen, 'Walkway length, end to end', 'feet')}</div>` +
          `<div class="q-label q-sublabel">Walkway width</div>` + chips('d.walkWidth', [[3, '3 ft wide'], [4, '4 ft wide'], [5, '5 ft wide']], d.walkWidth));
        if (S.types.has('retaining')) h += field('Retaining wall', `<div class="q-row">${num('wallLen', d.wallLen, 'Wall length, along the ground', 'feet')}</div>` +
          `<div class="q-label q-sublabel">Wall height you'll see, ground to top</div>` + chips('d.wallHeight', [['low', 'Under 2 ft'], ['mid', '2 to 3 ft'], ['tall', '3 to 4½ ft'], ['xtall', 'Over 4½ ft']], d.wallHeight),
          d.wallHeight === 'xtall' ? `Walls over ${String(P.engineerOverFt || 4.5).replace('.5', '½')} ft tall need an engineer's design. That cost isn't in this estimate; Tom will go over it on site.` : '');
        if (S.types.has('seating')) h += field('Seating wall', `<div class="q-row">${num('seatLen', d.seatLen, 'Seating wall length', 'feet')}</div>`, 'Built at seat height, about 18–24 inches tall.');
        if (S.types.has('steps')) h += field('Steps', `<div class="q-row">${num('steps', d.steps, 'Number of steps (count each rise)', 'steps')}</div>`);
        if (S.types.has('lighting')) h += field('Lighting', `<div class="q-row">${num('fixtures', d.fixtures, 'Number of lights', 'lights')}</div>`, 'A typical front yard uses 8–15 lights.');
        if (S.types.has('firepit')) h += field('Fire pit', '<p class="q-note">Included. Tom will help you pick the style.</p>');
        return h;
      },
      valid: () => {
        for (const i of dlg.querySelectorAll('[data-num]')) {
          if (!(+i.value > 0)) return 'Please fill in each size with a number above 0.';
          if (+i.value > +i.max) return `That's larger than we can estimate online (up to ${(+i.max).toLocaleString('en-US')} ${i.nextElementSibling.textContent}). For bigger projects, call Tom at ${P.phone}.`;
        }
        return true;
      },
    },
    material: {
      render: () => head('Which material?', 'This is the biggest factor in price.') +
        `<div class="q-grid two">${Object.entries(P.materials).map(([v, m]) =>
          opt('material', v, m.label, m.desc || '', S.material === v)).join('')}</div>`,
      valid: () => true,
    },
    site: {
      render: () => {
        const z = S.zip.trim();
        const inArea = /^\d{5}$/.test(z) ? P.serviceZips.includes(z) : null;
        return head('About your yard', 'Last question before your estimate.') +
          field('How flat is the area?', chips('slope', [['flat', 'Flat'], ['gentle', 'Gentle slope'], ['steep', 'Steep']], S.slope)) +
          field('Can a small machine reach it?', chips('access', [['wide', 'Yes · 6 ft+ gate'], ['narrow', 'Narrow gate'], ['none', 'No access']], S.access)) +
          field('Project ZIP code', `<input class="q-input short" type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="27511" value="${esc(z)}" data-text="zip">`,
            inArea === true ? '<span class="q-ok">✓ In our service area</span>' : inArea === false ? `That ZIP may be outside our usual area (${esc(P.townsServed)}). You can still continue.` : '');
      },
      valid: () => /^\d{5}$/.test(S.zip.trim()) || 'Enter a 5-digit ZIP code.',
    },
    estimate: {
      render: () => {
        S.est = estimate();
        const e = S.est;
        return `<p class="q-kicker">Your estimated range</p>` + head(`<span class="q-price" data-low="${e.low}" data-high="${e.high}">${money(e.low)} – ${money(e.high)}</span>`) +
          `<p class="q-sub">A ballpark for planning. Your final price is set after Tom sees the site.</p>
           <details class="q-break"><summary>See what's included</summary><ul>${e.items.map(([l, [lo, hi]]) =>
             `<li><span>${esc(l)}</span><span>${money(lo)} – ${money(hi)}</span></li>`).join('')}</ul>
             ${e.raisedToMin ? `<p class="q-hint">Raised to our ${money(P.minimumJob)} minimum project size.</p>` : ''}</details>
           ${P.demoPricing ? '<p class="q-demo">Sample pricing. Final numbers coming from Tom.</p>' : ''}
           <div class="q-ask"><div class="q-label">Does this range work for your budget?</div>
             <div class="q-grid three">
               ${opt('fit', 'yes', 'Yes, that works', 'Book a consultation', S.fit === 'yes')}
               ${opt('fit', 'close', 'Close, a little high', 'See ways to lower it', S.fit === 'close')}
               ${opt('fit', 'no', 'More than I planned', 'Let’s talk options', S.fit === 'no')}
             </div></div>`;
      },
      valid: () => !!S.fit || 'Choose an answer to continue.',
    },
    options: {
      render: () => {
        const ideas = [];
        if (needsMaterial() && S.material !== 'standard' && S.material !== 'gravel') {
          const e = estimate({ ...S, material: 'standard' });
          if (e.high < S.est.high)   // only offer it if it actually saves money
            ideas.push(['material:standard', 'Switch to concrete pavers', `Same layout, durable concrete pavers: ${money(e.low)} – ${money(e.high)}`]);
        }
        const area = S.d.patioSize === 'custom' ? S.d.patioL * S.d.patioW : PATIO_SIZES[S.d.patioSize];
        const smaller = Object.keys(PATIO_SIZES).reverse().find((k) => PATIO_SIZES[k] < area);   // biggest preset that is still smaller
        if (S.types.has('patio') && smaller) {
          const e = estimate({ ...S, d: { ...S.d, patioSize: smaller } });
          ideas.push([`patio:${smaller}`, 'Go a size smaller', `A ${smaller} patio: ${money(e.low)} – ${money(e.high)}`]);
        }
        if (S.types.size > 1) {
          const first = [...S.types][0];
          const e = estimate({ ...S, types: new Set([first]) });
          const name = TYPES.find(([v]) => v === first)[1];
          ideas.push([`phase:${first}`, 'Build it in phases', `Start with the ${name.toLowerCase()} now (${money(e.low)} – ${money(e.high)}), add the rest later.`]);
        }
        return head('Ways to bring it down', 'Tap one to update your estimate, or keep your plan and book.') +
          (ideas.length ? `<div class="q-grid">${ideas.map(([v, l, d]) => opt('idea', v, l, d)).join('')}</div>` :
            '<p class="q-note">Your plan is already lean. Tom can suggest other savings at the consultation.</p>') +
          field('Roughly what budget did you have in mind? (optional)', budgetChips());
      },
      valid: () => true,
    },
    over: {
      render: () => head('Thanks for being upfront', 'Most projects can be scaled or phased. Here are your options.') +
        field('What budget did you have in mind?', budgetChips()) +
        `<div class="q-grid">
           ${opt('over', 'smaller', 'Plan something smaller', 'Go back and adjust your project')}
           ${opt('over', 'send', 'Send my info to Tom', 'No fee. He’ll reach out if he can help', S.sendAnyway)}
         </div>`,
      valid: () => S.sendAnyway || 'Choose an option, or close this window.',
    },
    // The visitor confirms the range is an estimate, not a final price (required before booking).
    understand: {
      render: () => head('Before you book', 'One quick thing to agree to.') +
        `<div class="q-understand">
           <div class="q-understand-est"><span>Your estimate</span><strong>${money(S.est.low)} – ${money(S.est.high)}</strong></div>
           <label class="q-check">
             <input type="checkbox" data-agree ${S.agreed ? 'checked' : ''}>
             <span>I understand this price range is <strong>an estimate, not a final quote.</strong> Tom sets the final price
             after he sees my yard at the on-site consultation, and it may be higher or lower than this range.</span>
           </label>
         </div>`,
      valid: () => S.agreed || 'Please check the box to continue.',
    },
    contact: {
      render: () => head('Your contact info', S.sendAnyway ? 'Tom will reach out if he can fit your budget.' : 'So Tom can confirm your consultation.') +
        `<div class="q-form">
          ${input('name', 'Full name', 'text', 'name')}
          ${input('phone', 'Mobile phone (Tom texts first)', 'tel', 'tel')}
          ${input('email', 'Email', 'email', 'email')}
          ${input('address', 'Project address (street and town)', 'text', 'street-address', 'full')}
          <div class="q-hp" aria-hidden="true"><label>Leave this empty <input type="text" name="_honey" tabindex="-1" autocomplete="off" data-text="hp"></label></div>
          <div class="q-field full"><span class="q-label">Anything else? (optional)</span>
            <label class="q-sr" for="q-notes">Notes for Tom</label>
            <textarea id="q-notes" class="q-input" rows="3" data-text="c.notes" placeholder="Slope, drainage, existing patio, HOA…">${esc(S.c.notes)}</textarea>
            ${photoPicker()}
          </div>
        </div>`,
      valid: () => {
        const c = S.c;
        if (c.name.trim().length < 2) return 'Please enter your name.';
        const digits = c.phone.replace(/\D/g, '');
        if (!/^[\d\s().+-]+$/.test(c.phone.trim()) || digits.length < 10 || digits.length > 11) return 'Please enter a 10-digit phone number.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return 'Please enter a valid email.';
        if (c.address.trim().length < 5 || !/[a-z]/i.test(c.address)) return 'Please enter the project address.';
        return true;
      },
    },
    pay: {
      render: () => head('Book your consultation') +
        `<div class="q-pay">
           <div class="q-pay-row"><span>On-site consultation with Tom</span><strong>${money(P.consultFee)}</strong></div>
           <p class="q-sub">Credited toward your project if you hire Marathon Outdoors. After you pay, Tom texts you to set up a quick call and pick a day for his visit. He measures, checks drainage and access, and gives you a written quote.</p>
           ${P.consultDays || P.visitLength || P.cancelPolicy ? `<ul class="q-facts">
             ${P.consultDays ? `<li><span>Visit days</span>${esc(P.consultDays)}</li>` : ''}
             ${P.visitLength ? `<li><span>Visit length</span>${esc(P.visitLength)}</li>` : ''}
             ${P.cancelPolicy ? `<li><span>Changes</span>${esc(P.cancelPolicy)}</li>` : ''}
           </ul>` : ''}
           ${P.stripePaymentLink
             ? `<a class="q-primary" href="${esc(stripeUrl())}" data-stripe>Pay ${money(P.consultFee)} securely</a>
                <p class="q-hint">You'll pay on Stripe's secure checkout page, then come right back here.${P.stripePaymentLink.includes('/test_') ? ' <strong>Test mode:</strong> use card 4242 4242 4242 4242, any future date, any CVC.' : ''}</p>`
             : `<button type="button" class="q-primary" data-paid>Pay ${money(P.consultFee)} (demo)</button>
                <p class="q-demo">Demo: payment connects to Stripe once Tom's account is set up.</p>`}
         </div>`,
      valid: () => true,
    },
    done: {
      render: () => head(S.sendAnyway ? 'Got it. Thank you!' : 'You’re all set!',
        S.sendAnyway ? 'Tom has your project details and will reach out if he can help.'
          : (S.paid ? 'Your payment went through and Tom has your project details.' : 'Tom has your project details.')) +
        (S.sendAnyway ? '' : `<div class="q-next-up" role="status">
           <svg class="q-next-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>
           <div>
             <p class="q-next-kicker">What happens next</p>
             <p class="q-next-big">Tom will text you within one business day</p>
             <p class="q-next-text">He’ll text${S.c.phone ? ` <strong>${esc(S.c.phone)}</strong>` : ''} to set up a quick call and pick a day for his visit to your yard${P.consultDays ? ` (${esc(P.consultDays)})` : ''}. Texts come from <strong>${esc(P.phone)}</strong>.</p>
           </div>
         </div>`) +
        `<div class="q-summary"><div><span>Your estimate</span><strong>${money(S.est.low)} – ${money(S.est.high)}</strong></div>
          <div><span>Project</span><strong>${[...S.types].map((t) => TYPES.find(([v]) => v === t)[1]).join(', ')}</strong></div>
          ${S.paid ? `<div><span>Consultation fee</span><strong>${money(P.consultFee)} paid ✓</strong></div>` : ''}
          ${S.id ? `<div><span>Reference</span><strong>${esc(S.id)}</strong></div>` : ''}</div>
         <p class="q-sub">Questions? Call <a href="tel:${P.phone.replace(/\D/g, '')}">${esc(P.phone)}</a>.</p>`,
      valid: () => true,
    },
  };
  // ---------- photos ("Anything else?") ----------
  const MAX_PHOTOS = 5;
  function photoPicker() {
    const list = S.photos.map((p, i) =>
      `<li><span>${esc(p.name)}</span><span class="q-photo-size">${Math.max(1, Math.round(p.blob.size / 1024))} KB</span>` +
      `<button type="button" class="q-link" data-remove-photo="${i}" aria-label="Remove ${esc(p.name)}">Remove</button></li>`).join('');
    return `<div class="q-photos">
        <label class="q-photo-btn${S.photos.length >= MAX_PHOTOS ? ' is-full' : ''}">
          <input type="file" accept="image/*" multiple data-photos ${S.photos.length >= MAX_PHOTOS ? 'disabled' : ''}>
          <span>+ Add photos of your yard</span></label>
        <p class="q-hint">Optional, up to ${MAX_PHOTOS} photos. They help Tom see slope, access and what's there now.</p>
        ${list ? `<ul class="q-photo-list">${list}</ul>` : ''}
      </div>`;
  }
  // Shrink a photo to max 1600 px JPEG so five phone photos fit in one email (10 MB limit).
  async function shrink(file) {
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
      if (blob) return { name: file.name.replace(/\.[^.]+$/, '') + '.jpg', blob };
    } catch { /* browser can't read this format; fall back to the original if it's small */ }
    if (file.size <= 3 * 1024 * 1024) return { name: file.name, blob: file };
    return null;
  }
  async function addPhotos(input) {
    const err = body.querySelector('.q-error');
    const files = [...input.files];
    input.value = '';
    const room = MAX_PHOTOS - S.photos.length;
    const notImages = files.filter((f) => f.type && !f.type.startsWith('image/'));
    const imgs = files.filter((f) => !f.type || f.type.startsWith('image/')).slice(0, room);
    const label = body.querySelector('.q-photo-btn span');
    if (label) label.textContent = 'Adding…';
    const added = (await Promise.all(imgs.map(shrink))).filter(Boolean);
    S.photos.push(...added);
    render(0);
    const msgs = [];
    if (notImages.length) msgs.push('Only photos can be attached.');
    if (files.length - notImages.length > room) msgs.push(`Up to ${MAX_PHOTOS} photos; extra ones were left off.`);
    if (added.length < imgs.length) msgs.push('One photo couldn\'t be read. Try a JPG or PNG.');
    body.querySelector('.q-error').textContent = msgs.join(' ');
  }
  async function toBase64(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function stripeUrl() {
    const u = new URL(P.stripePaymentLink);
    u.searchParams.set('prefilled_email', S.c.email);
    u.searchParams.set('client_reference_id', S.id);
    return u.toString();
  }

  function budgetChips() {
    return chips('budget', [['<10k', 'Under $10k'], ['10-25k', '$10k–25k'], ['25-50k', '$25k–50k'], ['50k+', '$50k+']], S.budget);
  }
  function input(key, label, type, ac, cls = '') {
    return `<label class="q-field${cls ? ' ' + cls : ''}"><span class="q-label">${label}</span>
      <input class="q-input" type="${type}" autocomplete="${ac}" value="${esc(S.c[key])}" data-text="c.${key}"></label>`;
  }

  // ---------- render ----------
  function render(dir = 1) {
    const f = flow();
    const qs = questionSteps();
    const qi = qs.indexOf(step);
    stepLabel.textContent = qi >= 0 ? `Step ${qi + 1} of ${qs.length}` : step === 'intro' ? 'About 2 minutes' : step === 'done' ? 'Done' : 'Your estimate';
    bar.style.width = (step === 'intro' ? 0 : qi >= 0 ? (qi + 1) / (qs.length + 1) : 1) * 100 + '%';
    body.innerHTML = STEPS[step].render() + '<p class="q-error" role="alert"></p>';
    body.scrollTop = 0;
    dlg.dataset.step = step;   // lets the CSS lay out the first and last screens differently
    // footer buttons
    const i = f.indexOf(step);
    backBtn.hidden = i === 0 || step === 'done';
    const labels = { intro: 'Start questionnaire', site: 'See my estimate', estimate: 'Continue', contact: S.sendAnyway ? 'Send to Tom' : 'Continue to booking', done: 'Close' };
    nextBtn.hidden = step === 'pay';
    nextBtn.textContent = labels[step] || 'Continue';
    if (!reduceMotion) {
      body.classList.remove('q-in', 'q-in-back');
      void body.offsetWidth;
      body.classList.add(dir > 0 ? 'q-in' : 'q-in-back');
    }
    if (step === 'estimate') countUp();
    dlg.querySelector('#q-title')?.focus({ preventScroll: true });
  }
  function countUp() {
    const el = body.querySelector('.q-price');
    if (!el || reduceMotion) return;
    const lo = +el.dataset.low, hi = +el.dataset.high, t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      el.textContent = `${money(lo * e)} – ${money(hi * e)}`;
      if (k < 1) requestAnimationFrame(tick); else el.textContent = `${money(lo)} – ${money(hi)}`;
    };
    requestAnimationFrame(tick);
  }
  function go(to, dir = 1) { step = to; render(dir); }
  function next() {
    if (nextBtn.disabled) return;   // already sending: ignore extra clicks and Enter presses
    const ok = STEPS[step].valid();
    if (ok !== true) { body.querySelector('.q-error').textContent = ok; return; }
    if (step === 'done') { close(); return; }
    if (step === 'contact') { submit(); return; }
    const f = flow();
    go(f[f.indexOf(step) + 1], 1);
  }
  function back() {
    const f = flow();
    const i = f.indexOf(step);
    if (i > 0) go(f[i - 1], -1);
  }

  // ---------- submit ----------
  async function submit() {
    const advance = () => { const f = flow(); go(f[f.indexOf('contact') + 1], 1); };
    if (!S.id) S.id = 'MO-' + Date.now().toString(36).toUpperCase();
    // Field names become the rows of the email Tom gets (labels are set in apps-script/Code.gs).
    const fields = {
      _subject: `Quote request: ${S.c.name} (${money(S.est.low)}–${money(S.est.high)})`,
      _replyto: S.c.email,
      reference: S.id,
      name: S.c.name, phone: S.c.phone, email: S.c.email, address: S.c.address, zip: S.zip,
      projects: [...S.types].join(', '), material: needsMaterial() ? P.materials[S.material].label : 'n/a',
      sizes: S.est.items.map(([l]) => l).join('; '),
      slope: S.slope, access: S.access,
      estimate: `${money(S.est.low)} – ${money(S.est.high)}`,
      budgetFit: { yes: 'Yes, works', close: 'Close, a little high', no: 'More than planned' }[S.fit] || S.fit,
      budget: S.budget || 'not given',
      path: S.sendAnyway ? 'Over budget: sent info, no fee' : `Paying the ${money(P.consultFee)} fee; call to set up the visit`,
      notes: S.c.notes || '(none)',
      photos: S.photos.length ? `${S.photos.length} attached` : 'none',
    };
    // Already sent exactly this request (visitor went Back and Continue again): don't email Tom twice.
    const key = JSON.stringify(fields) + S.photos.map((p) => p.name + p.blob.size).join();
    if (S.sent && S.sentKey === key) return advance();
    // A bot filled the hidden honeypot field: act like it worked, but send nothing.
    if (S.hp) { console.info('[Estimator] spam blocked by honeypot'); return advance(); }
    nextBtn.disabled = true; nextBtn.textContent = S.photos.length ? 'Sending photos…' : 'Sending…';
    try {
      if (P.formEndpoint) {
        // Google Apps Script mailer (apps-script/Code.gs): one JSON request, photos as base64.
        // Sent as text/plain so the browser doesn't need a CORS "preflight" (Apps Script can't answer one).
        const photoFiles = await Promise.all(S.photos.map(async (p) => ({ name: p.name, type: p.blob.type || 'image/jpeg', data: await toBase64(p.blob) })));
        const r = await fetch(P.formEndpoint, {
          method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ ...fields, _honey: '', photoFiles }),
        });
        const res = await r.json().catch(() => ({}));
        if (!r.ok || res.ok !== true) throw new Error(res.message || `HTTP ${r.status}`);
      } else {
        console.info('[Estimator demo] Request that would be emailed to Tom:', fields, S.photos);
        await new Promise((r) => setTimeout(r, 500));
      }
      S.sent = true; S.sentKey = key;
      nextBtn.disabled = false;
      advance();
    } catch (err) {
      console.error('[Estimator] request not sent:', err.message);
      nextBtn.disabled = false; nextBtn.textContent = 'Try again';
      body.querySelector('.q-error').textContent = `Something went wrong sending your request. Please try again or call ${P.phone}.`;
    }
  }

  // ---------- events ----------
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (e.target === dlg) { close(); return; }   // click on the dark backdrop
    if (!b) return;
    if (b.matches('.q-close')) return close();
    if (b.matches('[data-paid]')) { S.paid = false; go('done', 1); return; }   // demo button (no Stripe link yet)
    if (b.matches('[data-stripe]')) { saveForReturn(); return; }               // link continues to Stripe in this tab
    if (b.dataset.removePhoto != null) { S.photos.splice(+b.dataset.removePhoto, 1); render(0); return; }
    if (b.dataset.multi === 'types') {
      const v = b.dataset.value;
      S.types.has(v) ? S.types.delete(v) : S.types.add(v);
      b.classList.toggle('is-on'); b.setAttribute('aria-pressed', S.types.has(v));
      body.querySelector('.q-error').textContent = '';
      return;
    }
    if (b.dataset.pick) {
      const g = b.dataset.pick;
      let v = b.dataset.value;
      if (v === 'true' || v === 'false') v = v === 'true';
      else if (/^\d+$/.test(v) && g === 'd.walkWidth') v = +v;
      if (g === 'idea') return applyIdea(v);
      if (g === 'over') {
        if (v === 'smaller') { S.fit = null; return go('type', -1); }
        S.sendAnyway = true; return next();
      }
      if (g.startsWith('d.')) S.d[g.slice(2)] = v; else S[g] = v;
      if (g === 'fit') { S.sendAnyway = false; render(0); return next(); }
      render(0);
    }
  });
  dlg.addEventListener('change', (e) => {
    if (e.target.matches('[data-photos]')) addPhotos(e.target);
    if (e.target.matches('[data-agree]')) { S.agreed = e.target.checked; body.querySelector('.q-error').textContent = ''; }
  });
  dlg.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.num) S.d[t.dataset.num] = Math.max(0, +t.value || 0);
    if (t.dataset.text) {
      const [a, b] = t.dataset.text.split('.');
      if (b) S[a][b] = t.value; else S[a] = t.value;
      if (a === 'zip' && t.value.length === 5) { const pos = t.selectionStart; render(0); const z = body.querySelector('[data-text="zip"]'); z.focus(); z.setSelectionRange(pos, pos); }
    }
    const err = body.querySelector('.q-error'); if (err) err.textContent = '';
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); next(); }
  });
  function applyIdea(v) {
    const [k, val] = v.split(':');
    if (k === 'material') S.material = val;
    if (k === 'patio') S.d.patioSize = val;
    if (k === 'phase') S.types = new Set([val]);
    S.fit = null;
    go('estimate', -1);
  }
  nextBtn.addEventListener('click', next);
  backBtn.addEventListener('click', back);
  dlg.addEventListener('close', () => document.documentElement.classList.remove('q-open'));

  // ---------- open / close ----------
  function open() {
    if (S.sent || step === 'done') { S = fresh(); }
    if (!S.est) step = 'intro';
    document.documentElement.classList.add('q-open');
    document.body.classList.remove('menu-open');
    dlg.showModal();
    render(0);
  }
  function close() {
    dlg.close();
    if (step === 'done') { S = fresh(); step = 'intro'; }
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-quote]');
    if (!t) return;
    e.preventDefault();
    open();
  });
  // allow opening from a link like .../#get-quote
  if (location.hash === '#get-quote') open();

  // ---------- coming back from Stripe ----------
  // Before going to Stripe we save the summary in this browser tab. Stripe's payment link sends the visitor
  // back to  ...?paid=1&session_id=...  and we show the "You're all set" screen with the payment marked.
  function saveForReturn() {
    try {
      sessionStorage.setItem('mo-booking', JSON.stringify({ est: S.est, types: [...S.types], id: S.id, c: { name: S.c.name, email: S.c.email, phone: S.c.phone } }));
    } catch { /* private browsing: the confirmation just won't show the summary */ }
  }
  const params = new URLSearchParams(location.search);
  if (params.get('paid') === '1') {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('mo-booking') || 'null'); sessionStorage.removeItem('mo-booking'); } catch { /* ignore */ }
    S = fresh();
    if (saved) { S.est = saved.est; S.types = new Set(saved.types); S.id = saved.id; Object.assign(S.c, saved.c || {}); }
    S.paid = true; S.sent = true;
    history.replaceState(null, '', location.pathname);   // tidy the address bar
    if (S.est) { step = 'done'; document.documentElement.classList.add('q-open'); dlg.showModal(); render(0); }
    else {
      // Paid in another browser/tab: still confirm, without the summary.
      S.est = { low: 0, high: 0, items: [] };
      step = 'done'; document.documentElement.classList.add('q-open'); dlg.showModal(); render(0);
      body.querySelector('.q-summary')?.remove();
    }
  }
}
