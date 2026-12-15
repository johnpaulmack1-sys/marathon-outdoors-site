# Changelog

All notable changes to the Marathon Outdoors website. Newest first.
Entries before 2026-12-03 were rebuilt from the git history.

## 2026-12-14 — Hand-in to Mr. Govert
- **Final spec v2.0** added: `docs/Marathon Outdoors - Final Solution Specification.docx` and `.pdf`. Every requirement
  from the 11/24 draft with its status (done / changed and why / not built), Tom's real prices and answers, the
  actual build timeline and test results. Also saved to the class project.
- **README**: new "How to use it" section (step by step for a customer, with the Stripe test card, and for Tom);
  folder table now lists the mailer, project photos, spec and test settings; "Tom calls" → "Tom texts"; test count
  261; photo note updated; Tom's email filled in.
- **CLAUDE.md**: marked handed in; "mid-build" wording replaced; spec location; Lighthouse 12/14 scores.
- Full test run: **261 passed, 0 failed** locally; GitHub: 431 passing runs (Chrome, Firefox, Safari), Lighthouse
  performance 99 · accessibility 100 · best practices 96 · SEO 100.
- The Desktop project folder (last synced 12/5) was replaced with this final version for zipping.

## 2026-12-14 (late night) — Sharper, looser hero photos
- Hero photos now fill only the part of the hero you can see: right of the black panel on computers, the top 70% on
  phones (text sits on black below). They used to stretch under the panel too, zooming them ~1.6× (pixelated, tight
  crop). Now they show at or near their real size with much more of each photo visible.
- Slide 3 (patio with water features at dusk) replaced with John Paul's 5× upscale, saved at full 1501×2000.
- Review loop test adjusted for 12 reviews (clicks once around the set + 2, longer time limit). Cache-buster `v=28`.

## 2026-12-14 (late night) — 6 more Google reviews
- Added Pavan S., Keith C., Molly G., Kevin K., Marty T. and K. P. from John Paul's screenshots and paste of Tom's
  Google listing (Raki P. was already on the site). Now 12 reviews. Long reviews trimmed with "…" using the
  reviewers' own words; Marty T. and K. P. end where Google's "More" cut them off. Tom's OK still needed.
- Cards without a photo get a big accent quote mark and larger text, so they don't look empty beside photo cards.
- **Bug fixed:** the reviews row snapped back to the first review on any window resize. Phones fire resizes when the
  address bar hides/shows while scrolling, so phone visitors would lose their place. Now it only re-centres when the
  width changes. New test for it. Cache-buster `v=27`.

## 2026-12-14 (night) — More reviews requested (pending)
- John Paul asked for ~9 more of Tom's Google reviews (site shows 6 of ~21). Google blocks automated reading of its
  review pages, so the review text is coming from John Paul by copy-paste. Logged in CLAUDE.md known issues (2d).

## 2026-12-14 (later evening) — Reviews loop forever
- Computers: reviews are one row again with ← → arrows; you can click either way forever without reaching an end.
- Phones: no arrows; swipe with a finger, and that loops too.
- Nothing moves on its own. Done by copying the cards on both sides and quietly jumping one set when the row rests.
- Test: copies hidden from screen readers/keyboard; arrows keep moving for 13 clicks each way; phone swipes to
  either end recentre; no auto-movement. Cache-buster `v=25`.

## 2026-12-14 (evening) — Reviews: swipe on phones, still grid elsewhere
- Removed the drifting endless reviews row, its arrows and pause button (John Paul: no slideshow movement).
- Phones: one row of reviews you swipe sideways with a finger; each swipe settles on a card (scroll-snap).
- Computers and tablets: the reviews are a still 3-column grid again.
- Test rewritten: nothing moves on its own, no arrows, swipeable row on phones, multi-row grid on bigger screens.
  Cache-buster `v=24`.

## 2026-12-14 — Tom's answers and notes, endless reviews, design pass
- **Tom's answers** (final questions doc): visits Tue & Thu 2–4 pm, 30 min–1 hr; he **texts first** to set up a call,
  so the done panel now says "Tom will text you within one business day"; the payment step lists visit days, length
  and the cancel policy (free reschedule, refund if cancelled 24+ hours ahead). New `site.json` keys `consultDays`,
  `visitLength`, `cancelPolicy`. Phone box says "Mobile phone (Tom texts first)". Removed "Licensed & insured".
- **Section view (Tom's notes):** "Compacted gravel" → **compacted dense grade**; new **geotextile fabric** layer between
  the soil and the open-graded stone; stone labels now say **#78** bedding and **#57** base.
- **Reviews** drift sideways endlessly (seamless loop), with a pause button; arrows wrap around; still for reduced motion.
- **Estimator first screen (mobile):** fills the space with a 3-step "how it works" list, centred, and the Start button
  is centred (it was pushed right by an invisible Back button). Same centring on the last screen.
- **Design pass:** main CTAs (hero Request a Quote, closing Get Your Estimate) are solid accent buttons instead of thin
  underline links; Outdoor Lighting card gets a "See Our Work" link so both service cards end the same way.
- Tests added for all of the above. Cache-buster `v=23`.

## 2026-12-12 (afternoon) — Reviews carousel, tidier projects
- **Reviews** are one horizontal carousel on every screen (3 visible on desktop) with ← → buttons; swipe still works.
- **Projects:** removed Natural Stone Steps; Seating Walls is now **Outdoor Patios**; removed the Before & After
  section; the 7 tiles now interlock in one grid (new spots `.t5`–`.t7`) instead of a second, gappy block.
- **Sharper photos:** fire pit at dusk and the lit path to the fire pit replaced with John Paul's higher-quality edits
  (tile, hero slide 2, lighting card).
- **Hero:** small Facebook and Instagram icons next to "5.0 on Google".
- Removed the **Price Your Lighting** button from the Outdoor Lighting card.
- Tests: reviews in one row + arrow buttons; 7 tiles, none overlapping; hero icons; removed items gone. Cache-buster `v=20`.

## 2026-12-12 — Tom's photos, social links, "not final" checkbox, bigger callback message
- **Photos:** 16 of the photos from John Paul's `marathonoutdoorspics` folder are now in `assets/img/projects/` (resized,
  camera/GPS data stripped). Used for 8 project tiles (now two staggered blocks), a new **Before & After** pair (front
  walkway), hero slides 2–3 and both service cards. `content.js` now resolves local photo paths (a url() in a CSS
  variable was being read relative to `css/`).
- **Social:** Facebook (facebook.com/TomNoblesLawn) and Instagram (@marathonoutdoors) buttons in the footer and Meet
  the Owner; addresses in `site.json`.
- **Estimator:** new required step after "Yes, that works" / "Close": tick a box confirming the range is an estimate,
  not a final quote, and Tom sets the price on site.
- **Done screen:** "Tom will call you within one business day" is now a large blue panel with the customer's number
  and the number Tom calls from (was a small gray line).
- Tests: checkbox required (yes + close paths), panel size/content, social links (hrefs, new tab, hidden when empty).
  Cache-buster `v=19`.

## 2026-12-10 — Project address
- The contact step asks for the **project address** (street and town, required), so Tom knows where the job is before
  he calls. It's sent to the mailer as `address` and shows as "Project address" in the email and sheet.
- `apps-script/Code.gs`: new "Project address" row; the sheet header row now updates itself when fields change.
  Redeployed by John Paul on 12/10 (same /exec URL).
- Email "Next step" line now reads "Paying the $150 fee; call to set up the visit".
- Tests: address required (2 cases), address reaches Tom, personas fill an address, sheet header. 236 pass. Cache-buster `v=18`.

## 2026-12-08 — Tom calls to schedule (booking page removed)
- Decided with John Paul: no online calendar. Tom calls each customer to set up the visit, which is more personal and
  lets him group visits by town on his two consultation days.
- Removed `book.html`, `js/book.js`, the **Pick your visit time** button, `bookingLink`/`consultDays` in `site.json`,
  and the booking styles.
- "You're all set" now says Tom will call **within one business day** to set up his visit; the pay step says the same.
- Tests: `8-booking.spec.js` replaced by `8-callback.spec.js` (4 tests). 230 pass. HTML validator checks index.html only.
- Docs: MAINTENANCE.md "Scheduling visits" replaces the Calendly setup. Cache-buster `v=17`.

## 2026-12-08 — Visit booking page (removed later the same day)
- New `book.html` (+ `js/book.js`): after paying, customers pick the day and time for Tom's visit from his booking
  calendar (Calendly or Google Calendar link in `site.json` → `bookingLink`; days in `consultDays`). Calendly gets the
  customer's name, email and `MO-` reference filled in. No link yet → "Tom will call you to schedule" + call button.
- "You're all set" now says "Last step: pick the day and time for his visit" with a **Pick your visit time** button;
  name and email are kept through the Stripe round trip. No booking button on the "send my info, no fee" path.
- HTML validator now checks book.html too. Tests: new `tests/8-booking.spec.js` (8 tests).
- Calendly setup steps in `docs/MAINTENANCE.md`. Cache-buster `v=16`.
- Fixed a timing flaw in the "Enter many times" test (it could wait on a box that had already gone). 245 tests pass.

## 2026-12-06 (night) — Opens at the top, legibility, cleanup
- Fixed the site reopening at Projects: in-page links no longer add `#section` to the address; the page always opens
  at the hero, even from an old `#projects` link (`#get-quote` still opens the estimator).
- First hero photo (lit steps at night, from above) is preloaded, and the slideshow waits for it.
- Legibility: diagram labels, tags, review sources, captions, footer and phone links enlarged (nothing important under 13px).
- Removed repeated or dead content: 3 benefit cards (repeated the diagram notes), owner fact list (repeated his bio),
  duplicate "Get an Estimate" button, dead "Learn More"/"View All Projects" links; project tiles are no longer fake links.
  Hardscapes tags now match Tom's services; lighting card links to the estimator. Meta description mentions Raleigh.
- User-test task card now asks for a paver patio (Tom doesn't do stone patios).
- Tests: +4 (opens at top, no hash, old #projects link, no dead ends). 214 pass. Cache-buster `v=14`.
- HTML validator: fixed all 14 errors (raw `&`, unlabeled header/footer landmarks, buttons without `type`, region role,
  `aria-label` on a plain div) and made it a required check. Lighthouse scores now print in the GitHub log, and the
  report uploads (hidden folder was being skipped).
- Speed (Lighthouse performance was 81–84): photos lower on the page now download only as you scroll near them;
  hero slides 2–3 wait until the first photo has loaded; Tom's bib photo lazy-loads. Cache-buster `v=15`.

## 2026-12-06 — Live Stripe test payment passed
- John Paul paid the $150 test-mode link with Stripe's test card from the live site; it returned to the
  "You're all set · $150 paid" screen. Email + payment flow now verified end to end.

## 2026-12-06 — Live email test passed
- Real request from the live site (patio + retaining wall, $15,000–17,500, one photo) arrived in the test inbox
  from "Marathon Outdoors website" with every field, reference MO-MXCP1KSP and the photo attached.

## 2026-12-06 — Mailer URL connected
- `site.json` → `formEndpoint` set to the deployed Apps Script `/exec` URL.

## 2026-12-06 — Email switched to a Google Apps Script mailer
- FormSubmit's activation kept failing (their server down), so requests now go to `apps-script/Code.gs`, a free Google
  Apps Script web app: it emails each request with photos attached (Reply-To = customer) and logs it in a Google Sheet
  (spec C-10). Site sends JSON as text/plain with photos in base64.
- `site.json` → `formEndpoint` empty (demo mode) until the script is deployed.
- New `tests/7-mailer.spec.js` runs the script with stand-ins for Gmail and Sheets (7 tests). Form tests updated.
- Cache-buster `v=13`.

## 2026-12-06 — Stripe test-mode Payment Link connected
- `site.json` → `stripePaymentLink` set to the $150 "On-site consultation" test-mode link. The Pay button now goes to
  Stripe checkout (test card 4242 4242 4242 4242) and returns to `?paid=1` for the confirmation screen.
- Persona tests use the demo Pay button (real Stripe redirect is covered in `6-form.spec.js`). 194 pass.

## 2026-12-06 — Tom's real pricing and contact details
- All estimator prices from Tom's questionnaire: pavers/brick $34–37/sq ft, premium $40–50, gravel $8–12; walkways +15%;
  retaining wall $55–75 per face sq ft; seating wall $330–500/ft; steps $700–950 each; fire pit $3,200–5,000;
  lighting $280–375 per fixture (transformer included); old patio removal $6–9/sq ft; no machine access +50%;
  minimum job $3,000. "Sample pricing" note removed.
- Removed services Tom doesn't offer: drainage, artificial turf/gravel areas, natural-stone patios and walkways.
- Wall height now has a fourth choice, "Over 4½ ft", with Tom's engineer note.
- "Switch to concrete pavers" only offered when it actually saves money.
- Site shows Tom's phone (919) 665-7652 and MarathonOutdoorsNC@gmail.com (tap to call / tap to email); Raleigh added to towns.
- Tests: price table rebuilt on Tom's numbers; new check that the estimator matches Tom's 4 real recent jobs; personas updated. 194 pass.
- Cache-buster `v=12`.

## 2026-12-05 — Clear sizes, photo uploads, email, Stripe
- Every size box now says what to measure and the unit ("Wall length, along the ground · feet", "Wall height, ground to
  top", "Area (length × width) · square feet"…). First estimator page cut to one short line.
- "Anything else?" now takes up to 5 photos; they're shrunk in the browser and attached to the email.
- Requests now email through **FormSubmit** (free, supports photos) to johnpaulmack1@gmail.com for testing.
  Email rows are readable (sizes listed, material name, reference number, reply-to set to the customer).
- Stripe: pay in the same tab with the customer's email and a reference `MO-…` passed along; coming back with
  `?paid=1` shows "You're all set · $150 paid". Waiting on the test-mode Payment Link.
- Honeypot renamed `_honey` (FormSubmit's). Fixed the `#get-quote` comment.
- Tests: +9 (photos attach/shrink/limit/refuse/remove, Stripe redirect + return, "not activated" reply). 190 pass.
- Cache-buster `v=11`.

## 2026-12-05 — First GitHub test run (Chrome, Firefox, Safari)
- 672 tests: 293 passed, 3 failed. Firefox passed everything.
- Fixed: gray review labels too faint (3.46:1 → 5.3:1 contrast, new `--grey-dark`); swipeable review row on
  phones now keyboard-reachable (labeled, focusable region).
- Test fixes: Safari phone test no longer uses a mouse wheel; axe scan reveals all sections before checking.
- Cache-buster bumped to `v=10`.

## 2026-12-03 — Automated tests, bug fixes, runbook (Maintenance Plan part 2 + step 5)
- Added Playwright tests for testing layers 1–6 (`tests/`): hand-worked price table, 5,000-project fuzz test,
  25 simulated customers, device sizes, quality scans, form/abuse tests. GitHub Actions runs them on every push in
  Chrome, Firefox and Safari, plus Lighthouse and an HTML validator.
- First run: 153 passed / 22 failed → 10 bugs. All fixed; second run 174 passed / 0 failed. Details in `docs/TEST-REPORT.md`.
- Fixed: minimum-job math (one-number ranges; bigger jobs showing lower prices); duplicate emails from Enter
  and from Back + Continue; no spam honeypot; no maximum sizes; "go smaller" suggesting bigger; crawlspace price
  never asked; loose phone check; slideshow-dot accessibility; removal area shrinking.
- New "Wet crawlspace too?" question under Drainage. Size boxes now have maximums with a "call Tom" message.
- Added `docs/MAINTENANCE.md` (handoff runbook), `docs/TEST-REPORT.md`, `docs/USER-TEST-CARD.md`.
- Added `.gitignore`; stopped tracking `.DS_Store`. Cache-buster bumped to `v=9`.

## 2026-12-03 — Content moved out of the code (Maintenance Plan steps 2–3)
- New `data/` folder: `rates.json` (prices), `site.json` (phone, email, towns, fee, Stripe/Formspree, service ZIPs),
  `reviews.json` (rating + 6 reviews), `projects.json` (4 tiles). Values copied exactly; estimator results checked identical on 11 test cases.
- New `js/content.js` loads the data files, fills the page, then starts the estimator and animations.
  If a price file has a typo, the page still works and quote buttons call Tom.
- Removed `js/pricing.js`. Reviews, project tiles and the 3 hard-coded phone numbers removed from `index.html` / `estimator.js`.
- Material descriptions moved from `estimator.js` into `rates.json`. Added `window.MO_estimate()` for automated tests.
- Footer phone number is now a tap-to-call link.
- Added the `/wrap-up` Claude Code command (`.claude/commands/wrap-up.md`).
- Found: estimates can collapse to one number at the minimum job (e.g. $5,000 – $5,000). Logged in CLAUDE.md, not fixed yet.
- Cache-buster bumped to `v=8`.

## 2026-12-03 — Documentation rebuilt
- Added `CLAUDE.md` (instructions and file map for Claude Code), rewrote `README.md` for a person, added this `CHANGELOG.md`.
- Recorded known issues and gaps against the Solution Specification in `CLAUDE.md`.

## 2026-12-01 — Removed outdoor kitchen (`ec25550`)
- Dropped "Outdoor kitchen" as a project type from the estimator, its size question, and its prices in `pricing.js`.
- Cache-buster bumped to `v=7`.

## 2026-11-27 — Estimator questionnaire revised (`b9bcf5c`)
- Reworked estimator steps and wording; adjusted pricing settings and estimator styles.

## 2026-11-26 — Quote estimator added (`18992de`)
- New step-by-step estimator pop-up (`js/estimator.js`) opened by any `data-quote` button.
- All prices moved into `js/pricing.js` (sample numbers, `demoPricing: true`).
- Budget-fit question with three paths: book, see ways to lower the price, or send info to Tom with no fee.
- $150 consultation step (demo button until a Stripe Payment Link is added); Formspree hook ready but empty.
- Estimator styles and full-screen mobile layout added to `css/styles.css`; README section added.

## 2026-11-23 — Real content and polish (`adcae27`, `1eedbed`, `3afad86`, `a06868d`)
- Real project photos and Tom's family/Olympic Trials photos (loaded from his Squarespace site).
- Real Google reviews with reviewer photos; 5.0 rating, 21 reviews.
- Logo blue accent `#8ab8fe`; hero title changed to "Enhanced Outdoor Living".
- Night lit-stairs photo as the first hero slide.
- `main.js`: added procedurally drawn stone textures for the open-graded cross-section diagram.

## 2026-11-23 — First version (`c53f577`, `b0a856b`)
- Repository created.
- One-page site: hero slideshow, Services, Open-Graded Method diagram, Reviews, Projects, Meet the Owner, call to action, footer.
- Black-and-white layout modeled on Mulder Outdoors; HiJO / Antonio / Satoshi fonts.
- Scroll reveal animations, header scroll effect, reduced-motion support.
