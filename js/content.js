/* =========================================================
   Marathon Outdoors: CONTENT LOADER
   Reads the editable data files in /data, fills them into the page,
   then starts the estimator and the page animations.

     data/rates.json     estimator prices
     data/site.json      phone, email, towns, fee, Stripe/Formspree, service ZIPs
     data/reviews.json   Google rating + review cards
     data/projects.json  project photo tiles

   Needs a web server (GitHub Pages, or `python3 -m http.server` locally).
   Opening index.html by double-clicking can't read the data files.
   ========================================================= */
(async () => {
  // Version from this script's own ?v=N, reused so all files update together.
  const V = (document.currentScript?.src.match(/[?&]v=([^&]+)/) || [])[1] || Date.now();

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function load(name) {
    try {
      const r = await fetch(`data/${name}.json?v=${V}`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (err) {
      // A typo in a data file (missing comma or quote) shows up here.
      console.error(`Could not load data/${name}.json: ${err.message}. ` +
        'Check the file for a missing comma, quote or bracket (paste it into jsonlint.com).');
      return null;
    }
  }
  const [rates, site, reviews, projects] = await Promise.all(
    ['rates', 'site', 'reviews', 'projects'].map(load));

  const problem = (el, what) => {
    if (el) el.innerHTML = `<p class="data-error">Sorry, the ${what} couldn't load. Please refresh the page.</p>`;
  };

  // ---------- business details: anything marked data-site="..." ----------
  if (site) {
    const telHref = 'tel:' + site.phone.replace(/\D/g, '');
    document.querySelectorAll('[data-site="phone"]').forEach((el) => { el.textContent = site.phone; });
    document.querySelectorAll('[data-site="phone-link"]').forEach((el) => { el.href = telHref; });
    document.querySelectorAll('[data-site="email"]').forEach((el) => { el.textContent = site.email; });
    document.querySelectorAll('[data-site="email-link"]').forEach((el) => { el.href = `mailto:${site.email}`; });
    document.querySelectorAll('[data-site="towns"]').forEach((el) => { el.textContent = site.townsServed; });
    // Social pages: set the link, or hide it if site.json leaves it empty.
    ['facebook', 'instagram'].forEach((k) => document.querySelectorAll(`[data-site="${k}-link"]`).forEach((el) => {
      if (site[k]) el.href = site[k]; else el.hidden = true;
    }));
  }

  // ---------- reviews ----------
  const grid = document.querySelector('.review-grid');
  if (reviews) {
    document.querySelectorAll('[data-reviews="rating"]').forEach((el) => { el.textContent = reviews.rating; });
    document.querySelectorAll('[data-reviews="count"]').forEach((el) => { el.textContent = `${reviews.reviewCount} reviews on Google`; });
    document.querySelectorAll('[data-reviews="link"]').forEach((el) => { el.href = reviews.googleLink; });
    grid.innerHTML = reviews.reviews.map((r, i) => {
      const photos = r.photos || [];
      const pics = photos.length
        ? `<div class="review-photos${photos.length > 1 ? ' two' : ''}">${photos.map((p) =>
            `<figure><img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" referrerpolicy="no-referrer">` +
            `${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('')}</div>`
        : '';
      return `<blockquote class="review reveal${photos.length ? ' has-photo' : ''}" style="--d:${i % 3}">
          ${pics}
          <span class="stars" aria-hidden="true">${'★'.repeat(r.stars)}</span>
          <p class="review-text">“${esc(r.text)}”</p>
          <footer><strong>${esc(r.name)}</strong><span>${esc(r.project)} · Google review</span></footer>
        </blockquote>`;
    }).join('');
  } else problem(grid, 'reviews');

  // ---------- projects ----------
  const tiles = document.querySelector('.project-grid');
  if (projects) {
    const delay = [0, 1, 1, 2];   // stagger used by the 4-tile layout
    const pos = (p) => (p.position ? `;--pos:${esc(p.position)}` : '');
    const tile = (p, i) =>
      `<div class="tile t${(i % 4) + 1} reveal" style="--d:${delay[i % 4]}">
         <div class="photo dark" role="img" aria-label="${esc(p.caption)}" style="--img:url('${esc(p.photo)}')${pos(p)}"></div>
         <div class="tile-caption"><h3>${esc(p.title)}</h3><span>${esc(p.caption)}</span></div>
       </div>`;
    // Every 4 tiles fill one staggered block; extra blocks go right after the first one.
    const groups = [];
    for (let i = 0; i < projects.projects.length; i += 4) groups.push(projects.projects.slice(i, i + 4));
    tiles.innerHTML = (groups[0] || []).map(tile).join('');
    groups.slice(1).reverse().forEach((g) => tiles.insertAdjacentHTML('afterend', `<div class="project-grid more">${g.map(tile).join('')}</div>`));
    // Before & after pairs, under the tiles.
    const ba = document.querySelector('.before-after');
    if (ba && projects.beforeAfter && projects.beforeAfter.length) {
      ba.innerHTML = projects.beforeAfter.map((p) =>
        `<figure class="ba reveal">
           <div class="ba-pair">
             <div class="ba-side"><div class="photo dark" role="img" aria-label="${esc(p.title)}, before" style="--img:url('${esc(p.before)}')"></div><span class="ba-tag">Before</span></div>
             <div class="ba-side"><div class="photo dark" role="img" aria-label="${esc(p.title)}, after: ${esc(p.caption)}" style="--img:url('${esc(p.after)}')"></div><span class="ba-tag ba-after">After</span></div>
           </div>
           <figcaption><h3>${esc(p.title)}</h3><span>${esc(p.caption)}</span></figcaption>
         </figure>`).join('');
    } else if (ba) ba.hidden = true;
  } else problem(tiles, 'project photos');

  // ---------- local photo paths ----------
  // A url() inside a CSS variable is read relative to css/styles.css, not the page. So a local photo like
  // 'assets/img/projects/x.jpg' (in index.html or a data file) is turned into a full address here.
  document.querySelectorAll('[style*="--img"]').forEach((el) => {
    const v = el.style.getPropertyValue('--img');
    const m = v.match(/url\((['"]?)([^'")]+)\1\)/);
    if (m && !/^(https?:|data:|\/)/.test(m[2])) el.style.setProperty('--img', `url('${new URL(m[2], document.baseURI).href}')`);
  });

  // ---------- estimator settings ----------
  if (rates && site) window.MO_PRICING = { ...rates, ...site };

  // ---------- start the estimator, then the page animations (order matters) ----------
  const addScript = (src) => new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = `${src}?v=${V}`;
    s.onload = resolve;
    s.onerror = () => { console.error(`Could not load ${src}`); resolve(); };
    document.body.appendChild(s);
  });
  if (window.MO_PRICING) await addScript('js/estimator.js');
  else {
    // Never leave a dead button: if the estimator can't start, "Request a Quote" calls Tom instead.
    console.error('Estimator is off because rates.json or site.json did not load. Quote buttons now call Tom.');
    const tel = site ? 'tel:' + site.phone.replace(/\D/g, '') : document.querySelector('.mb-call')?.getAttribute('href');
    document.querySelectorAll('[data-quote]').forEach((a) => { a.removeAttribute('data-quote'); if (tel) a.href = tel; });
  }
  await addScript('js/main.js');
})();
