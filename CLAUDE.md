# CLAUDE.md — Marathon Outdoors website

> **Rule #1: At the end of every task, update CLAUDE.md, CHANGELOG.md, and any affected docs (README.md) before committing.**
> If you changed a file, a price, a section, or a flow, the docs must say so in the same commit.

## What this is

A one-page marketing website for **Marathon Outdoors LLC**, a hardscaping and outdoor-lighting company owned by
**Tom Nobles** (Cary / Apex, NC). Built by **John Paul Mack** as a class project
(*Design Thinking with Claude and Claude Code*, Fall 2026, Mr. Govert).

Goals: reposition Tom as a hardscaping + lighting specialist, explain his **open-graded base** method,
show real projects and Google reviews, and pre-screen consultation requests with a price estimator
and a $150 consultation fee.

Status: **class demo with Tom's real data.** Prices, phone (919) 665-7652, email and towns come from Tom's pricing questionnaire (12/6/2026).
Quote requests go through a Google Apps Script mailer (`apps-script/Code.gs`) to John Paul's test inbox (Tom wants them at MarathonOutdoorsNC@gmail.com once testing is done); deployed 12/6, set in `site.json` → `formEndpoint`, and verified live (test email with photo received 12/6); Stripe **test-mode** Payment Link is live and verified end to end (John Paul's Stripe account, 12/6); Tom will need his own account to take real payments.

Key dates: prototype review with Tom **12/7/2026** · final site **12/14/2026** · Tom's feedback **12/15/2026**.
**Final site handed in 12/14/2026.** The final spec (v2.0: every requirement with its status) is in
`docs/Marathon Outdoors - Final Solution Specification.docx` (+ `.pdf`); the v1.0 draft (11/24) is in the class project.

## Stack

- Plain **HTML + CSS + vanilla JavaScript**. No framework, no build step, no package manager, no database.
- Hosting: **GitHub Pages** from `main` of `johnpaulmack1-sys/marathon-outdoors-site` →
  https://johnpaulmack1-sys.github.io/marathon-outdoors-site/
- Email: **Google Apps Script web app** (`apps-script/Code.gs`, deployed from John Paul's Google account). It emails each
  request with photos attached (Reply-To = customer) and logs a row in the "Marathon Outdoors – Quote Requests" Google Sheet.
  Web app URL (`…/exec`) goes in `site.json` → `formEndpoint`; recipient is `SEND_TO` in Code.gs. Free (~100 emails/day).
  History: FormSubmit was tried 12/5–12/6 but its activation kept failing (server down, Cloudflare 521); Formspree's
  free plan can't attach photos.
- Payment: **Stripe Payment Link** in test mode ($150). Paste the link into `site.json` → `stripePaymentLink`.
- Visit scheduling: **no booking calendar** (decided 12/8). After paying, the site says Tom will **text** within one business
  day to set up a quick call and the visit (Tom's preference, 12/14). Visits: Tue & Thu 2–4 pm, 30 min–1 hr; free
  reschedule, refund if cancelled 24+ h ahead (`site.json` → `consultDays`, `visitLength`, `cancelPolicy`). A Calendly `book.html` page was built 12/8 and
  removed the same day (it's in git history, commit 04ce702, if ever wanted back).

## File map

```
index.html          The page layout: header/nav, 7 sections, footer, mobile action bar, and the
                    empty <dialog id="quote-dialog">. Reviews and project tiles are empty containers
                    filled from /data; contact details use data-site="..." hooks.
css/styles.css      All styling (~1000 lines). Sections in order: fonts → :root variables →
                    site sections → "QUOTE ESTIMATOR" → responsive @media (≤900px, ≤420px) → prefers-reduced-motion
                    → estimator add-ons → "legibility pass" font-size overrides (keep these last).
data/rates.json     DATA. Every estimator price range, minimum job, rounding, material labels/descriptions,
                    slope/access multipliers.
data/site.json      DATA. Phone, email, towns served, Facebook/Instagram links, consult fee, Stripe link, mailer (`formEndpoint`) URL, service ZIPs.
data/reviews.json   DATA. Google rating, review count, Google link, review cards (name, project, text, photos).
data/projects.json  DATA. Project tiles (title, caption, photo, optional position). Tiles 1–7 interlock in one staggered
                    grid (`.t1`–`.t7` in styles.css); an 8th+ tile gets `.t-extra` (half width) until it's given a spot.
js/content.js       Loads the 4 JSON files, fills reviews/projects/contact into the page, builds
                    window.MO_PRICING = {...rates, ...site}, then loads estimator.js and main.js. It also turns local
                    `--img:url('assets/...')` paths into full addresses (a url() in a CSS variable is otherwise read
                    relative to css/, which broke local photos).
js/estimator.js     The quote estimator pop-up: steps, price math (estimate()), validation, submit.
                    Exposes window.MO_estimate(answers) so tests can check the math without clicking.
js/main.js          Header scroll state, mobile menu, hero slideshow + parallax, scroll reveals,
                    method-diagram animation trigger, procedurally drawn SVG stone textures.
assets/fonts/       HiJO Black (titles), Antonio Bold (labels/nav/buttons), Satoshi (body). Fontshare license.
assets/img/         logo.png (transparent), logo.webp (original).
assets/img/projects/  Tom's project photos (from John Paul's marathonoutdoorspics folder, 12/12), resized to ≤1000×1250,
                    JPEG q72, camera/GPS data stripped. Used by projects.json, hero slides 2–3 and the service cards.
                    fire-pit-night, fire-pit-path-lighting-night and gravel-path-lighting-night were replaced 12/12 with
                    sharper edited versions John Paul supplied (912×1136). patio-water-features-dusk is a 5× upscale
                    (1501×2000, q90): hero photos keep their full resolution, never resize them down.
.claude/commands/wrap-up.md   The /wrap-up end-of-session command.
tests/              Playwright tests for testing layers 1–6 of the Maintenance & Testing Plan + the mailer (see "Testing").
playwright.config.js  Test browsers/sizes. package.json  Test packages only (the site needs no install).
.github/workflows/tests.yml  Runs all tests on GitHub on every push (Chrome, Firefox, Safari) + Lighthouse + HTML validator.
lighthouserc.json, .htmlvalidate.json   Settings for those two scans.
docs/MAINTENANCE.md   Handoff runbook.  docs/TEST-REPORT.md  Test results.
docs/Marathon Outdoors - Final Solution Specification.docx/.pdf   Final spec v2.0 (12/14), requirement-by-requirement status.
docs/USER-TEST-CARD.md  Task card + observer sheet for real-person tests.
apps-script/Code.gs  The quote-request mailer (Google Apps Script). Setup steps are at the top of the file.
README.md           Human-facing guide.  CHANGELOG.md  Dated history.  CLAUDE.md  This file.
```

Load order: `index.html` loads **only** `content.js`. It fetches `/data`, renders content, then appends
`estimator.js` → `main.js` (main.js must run after rendering so new `.reveal` elements animate).
If `rates.json` or `site.json` fails to load (e.g. a JSON typo), the estimator stays off and every
`[data-quote]` button becomes a `tel:` link so no lead is lost; the console names the file, line and column.
The data files need a web server — opening `index.html` from disk (`file://`) can't fetch them.

## Page sections (index.html, top to bottom)

| # | id | Content |
|---|----|---------|
| 1 | (hero) | 3-photo slideshow (**first = lit steps at night from above**, preloaded in `<head>`; 2–3 are local: lit path to fire pit, dusk patio with water features — slide 3 is John Paul's 5× upscale, kept at full 1501×2000, JPEG q90). Photos fill only the visible area: right of the black panel on computers (`left: max(40%, 460px)`), top 70% on phones. Filling the whole hero under the panel zoomed them ~1.6× and pixelated them (fixed 12/14). **Don't shrink hero photos' resolution**, black panel, logo, "Enhanced Outdoor Living", Request a Quote (solid `.btn-accent`) / See Our Work, 5.0 on Google + small Facebook/Instagram icons |
| 2 | `#services` | Two cards: Hardscapes (tags = Tom's services; "How We Build" → #method), Outdoor Lighting ("See Our Work" → #projects; "Price Your Lighting" removed 12/12) |
| 3 | `#method` | "The Open-Graded Method": intro + animated cross-sections with 3 notes each. Traditional: pavers, bedding sand, **compacted dense grade**, soil. Marathon: pavers, **#78** stone bedding, **#57** open-graded stone, **geotextile fabric**, soil (Tom's wording, 12/14) |
| 4 | `#reviews` | 5.0 badge, "21 reviews on Google", **12** real Google reviews (6 copied Nov 2026, 6 added 12/14) in one **looping** row. Cards without a photo get a big accent quote mark and larger text so the row reads evenly. Computers: 3 visible, ← → arrows step one card and never hit an end. Phones (≤900px): no arrows, finger swipe, also loops. `main.js` copies the cards on both sides (copies `aria-hidden` + `inert`) and, once the row comes to rest more than half a set from the real cards, jumps by exactly one set (looks identical). It re-centres on resize only when the **width** changes (phones fire height-only resizes as the address bar moves; resetting then threw people back to review 1 — fixed 12/14). **Nothing moves on its own** (an auto-drifting version was tried and removed 12/14) |
| 5 | `#projects` | 7 interlocking project tiles (not links; no gallery page yet). Natural Stone Steps and Before & After removed 12/12 |
| 6 | `#owner` | Meet the Owner: Tom's bio (3 paragraphs), family photo, Olympic Trials bib, Request a Quote, Facebook/Instagram buttons |
| 7 | `#quote` | Closing call to action ($150 fee, credited if hired), one solid "Get Your Estimate" button (`.btn-accent`) |

Nav: Projects · Services · Reviews · Meet the Owner · Request a Quote. Footer repeats nav + Tom's phone/email/towns and
Facebook/Instagram buttons. The hero rating row has icon-only versions. All from site.json; an empty social link hides
its buttons. Social links open in a new tab.

**Opening position (fixed 12/6):** the site always opens at the top, on the hero. Head script sets
`history.scrollRestoration = 'manual'` and strips any `#section` from the address (except `#get-quote`); `main.js`
makes in-page links scroll smoothly **without** adding `#section` to the URL (that's what used to make the page
reopen at Projects). The slideshow waits for the first photo to load before rotating.
On phones (≤900px) a hamburger menu and a sticky "Call Tom / Request a Quote" bar appear.

## The quote estimator (js/estimator.js)

- Opened by **any element with `data-quote`** (click handler on `document`). Also opens if the URL hash is `#get-quote`.
- State lives in one object `S` (reset by `fresh()`); current step in `step`. `flow()` builds the step list dynamically.
- Steps: `intro → type → details → material* → site → estimate → [options | over] → understand* → contact → pay → done`
  - `understand` (12/12, only when the budget answer is yes/close): a required checkbox, "I understand this price range is
    an estimate, not a final quote…" (`S.agreed`). Not shown on the "send my info, no fee" path. Not sent to the mailer.
  - `intro` is one short line + a 3-step "how it works" list (`.q-how`), vertically centred; on `intro` and `done` the Back
    button is removed and the main button is centred (`dlg.dataset.step` drives this in CSS; fixed 12/14 after Tom saw
    empty space and an off-centre button on his phone). Every size box says what to measure and the unit (`num(key, val, what, unit)`).
  - `contact` asks name, phone, email and **project address** (required since 12/10: ≥5 characters with a letter;
    sent as `address`), then "Anything else?" notes + up to 5 photos. Photos are shrunk in the browser to ≤1600 px JPEG (`shrink()`).
  - `material` only if Patio or Walkway is chosen. `site` = slope, machine access, ZIP (service-area check).
  - At `estimate` the visitor answers "Does this work for your budget?":
    **yes** → contact → pay → done · **close** → `options` (cheaper material / smaller patio / phase it) → contact → pay
    · **no** → `over` (budget question; "send my info to Tom" with no fee, or start smaller).
- Project types (Tom's services): patio, walkway, retaining wall, seating wall, steps, fire pit, lighting.
  Tom does **not** offer drainage, artificial turf, or natural-stone patios/walkways (natural-stone steps yes).
  Materials: gravel, concrete pavers, brick, premium pavers, "not sure".
- **Math (`estimate()`):** sum each item's [low, high] range → multiply construction (not lighting) by
  slope × access multipliers → add lighting (per fixture, transformer included) → apply minimum job
  (low = max(low, min); high = max(high, min × 1.2)) → floor low / ceil high to `roundTo` ($500).
  This keeps every estimate a real range and guarantees bigger/harder jobs never show a lower price (fuzz-tested).
  Old-patio removal area is max(patio area, 200 sq ft).
- Still hard-coded in estimator.js: patio preset sizes (small 120 / medium 320 / large 600 sq ft),
  wall heights (under 2 / 2–3 / 3–4½ / over 4½ ft → 1.5 / 2.5 / 3.75 / 5.5 ft of face; "over 4½ ft" shows Tom's
  engineer note from `rates.json` → `engineerOverFt`), default input values, budget ranges, and `MAX` size limits per box
  (patio sides 150 ft, walkway/wall 1,000 ft, 60 steps, 200 lights…). Phone comes from `P.phone` (site.json).
- Lighting is per fixture with the transformer included (Tom's pricing); `lightingTransformer` is optional.
- "Switch to concrete pavers" is only suggested when it's actually cheaper (brick costs the same).
- "Go a size smaller" suggests the largest preset that is actually smaller than the current patio, or nothing.
- **Submit:** if `P.formEndpoint` is set, POSTs **JSON as `text/plain`** (no CORS preflight; Apps Script can't answer one):
  the fields + `_honey` + `photoFiles: [{name, type, data(base64)}]`; success = HTTP OK and `ok === true`.
  Otherwise logs to the console (demo).
  Each request gets a reference `MO-XXXX` (`S.id`), also passed to Stripe as `client_reference_id`.
  Sends **once**: Continue/Enter are ignored while sending, and an identical request isn't resent after Back.
  Hidden honeypot `_honey` (`S.hp`): if filled, nothing is sent; Code.gs also ignores requests with `_honey` set.
  Phone must be digits/spaces/( ) - . + with 10–11 digits.
- **Pay:** if `P.stripePaymentLink` is set, the button goes to Stripe **in the same tab** with `prefilled_email` and
  `client_reference_id`, after saving the summary in `sessionStorage` (`mo-booking`). The Payment Link must redirect to
  `<site>/?paid=1&session_id={CHECKOUT_SESSION_ID}`; on load, `?paid=1` opens the "You're all set · $150 paid" screen
  and tidies the URL. Without a link, a "(demo)" button is shown. Test-mode links show the 4242 test card hint.
- **Done:** "You're all set" shows a big accent-blue **"What happens next: Tom will text you within one business day"**
  panel (`.q-next-up`) with the customer's phone (kept through the Stripe round trip in `mo-booking`), Tom's visit days
  and Tom's number. The pay step says the same and lists visit days, length and the cancel policy (`.q-facts`, from
  site.json; each line hides if empty). The phone box is labelled "Mobile phone (Tom texts first)". The "send my info, no fee" path makes no
  visit promise ("Tom will reach out if he can help"). No calendar or booking link anywhere (tested).

## Run locally

No install, but you **must** serve the folder (double-clicking index.html won't load /data):

```
python3 -m http.server 8000     # then visit http://localhost:8000
```

## Deploy

Commit and push to `main`; GitHub Pages republishes automatically (once Pages is enabled on `main` / root).
**Bump the cache-buster** `?v=N` on `css/styles.css` and `js/content.js` in `index.html` whenever CSS or JS changes
(currently `v=28`). content.js passes the same version to the scripts and data files it loads.

## Testing

Tests live in `tests/` (Playwright). Every push to GitHub runs them all (Actions tab); **keep them green**.

| File | Layer |
|---|---|
| `1-estimator.spec.js` | Hand-worked price table, **Tom's 4 real jobs** (estimate must overlap his price, middle within 25%), bad-input checks. **Update expected numbers if rates.json changes.** |
| `2-fuzz.spec.js` | 5,000 random projects vs. rules that must always hold |
| `3-personas.spec.js` + `personas.json` | 25 simulated customers through the whole journey |
| `4-devices.spec.js` | Opens at top on the night-steps photo, no #hash after nav clicks, no sideways scroll, menu, phone bar, reduced motion, reviews loop (copies hidden; arrows never hit an end on computers; swipes to either end recentre on phones; no auto-movement; a height-only resize keeps the position), screenshots per size |
| `5-quality.spec.js` | SEO basics, alt text, links (no dead ends), ARIA, labels, data-file sanity, axe (if installed), outside links (Facebook/Instagram skipped: they block bots), social links from site.json, hero icons, 7 non-overlapping project tiles, Tom's 12/14 section-view wording, no "licensed" |
| `6-form.spec.js` | Required fields, send-once, form-service-down, honeypot, injection, huge input, photos, Stripe redirect/return |
| `7-mailer.spec.js` | Runs `apps-script/Code.gs` with stand-ins for Gmail/Sheets: email + attachments, reply-to, sheet log, honeypot, bad input |
| `8-callback.spec.js` | First screen's button centred; "not final" checkbox required (yes and close paths); visit facts on the pay step; after paying, the big "Tom will text you" panel (≥24px, both numbers); no calendar links; nothing on the no-fee path; survives Stripe return |

Run: `npm install && npx playwright install && npx playwright test`. Without internet set `OFFLINE=1`
(skips outside-link checks). With only a system Chrome: `CHROME_PATH=/path/to/chrome npx playwright test`.
`test.fixme(...)` marks spec items not built yet. When you build one, replace the fixme with a real test.
Tests reach the price math through `window.MO_estimate(answers)` and fake the mailer at `https://script.google.test/...`.
When you fix a bug, add a test that would have caught it, and log it in `docs/TEST-REPORT.md`.

## Coding conventions

- Plain-English comments at the top of each file and section; keep that style.
- Black & white design (Mulder Outdoors layout reference), square corners, accent blue `#8ab8fe` from the logo.
  Buttons: the main "get a quote" action is a solid accent `.btn-accent` (`.btn-solid` black on light bands); secondary
  links are `.link-underline`. Each service card ends with one link so the two cards balance.
  Colors and fonts are CSS variables in `:root` — use them, don't hard-code new colors.
- Fonts: HiJO Black for titles (lacks curly apostrophe, "·", "©", dashes — Antonio covers them), Antonio for labels, Satoshi for body.
- Photos are set with a CSS variable: `style="--img:url('...')"` (optional `--pos` for focal point) on `.photo` / `.slide`,
  with `role="img"` and an `aria-label` for accessibility. `<img>` tags need `alt`.
- Animations: add class `reveal` (and `style="--d:N"` for stagger). Everything must respect `prefers-reduced-motion`.
- Estimator HTML is built with template strings; **always pass user text through `esc()`**.
- Mobile-first check: no sideways scrolling at 375px.
- Gray text on light backgrounds uses `--grey-dark` (passes 4.5:1); `--grey` is for dark backgrounds only.
- Legibility: body text ≥ 16px; labels in the condensed Antonio font ≥ 14px (diagram layer chips 12–13px minimum).
  Don't add new small gray text; check with `tests/5-quality` and a phone-size screenshot.
- In-page links are plain `<a href="#id">`; `main.js` handles the smooth scroll. Never rely on the URL hash for state.
- Speed: `.photo` backgrounds load only when `main.js` adds `.in-view` (800px before they scroll in); hero slides 2–3
  wait for `.hero-slides.ready`. New photo blocks should use `.photo` so they lazy-load too.
- Hero: the **first** `.slide` is what visitors see on arrival. If you change it, update the `<link rel="preload">` URL in `<head>` too.

## Never do

- **Never put prices, contact details, reviews or project photos in code.** They live in `data/*.json`.
  New content Tom might change goes in a data file too.
- Keep the JSON files valid (no comments, no trailing commas). Notes for humans go in `"_note"` keys.
- Never commit real credentials, API keys, or Stripe secret keys. Only the public Payment Link and the Apps Script `/exec` URL go in `site.json`.
- Never use live (real-money) Stripe mode in the class demo.
- Tom approved his phone, email and towns for the site (12/6). Don't add other personal details without his OK.
- Never copy Mulder Outdoors' text, logo, photos, or fonts — layout ideas only.
- Never add a review that isn't a real Google review Tom approved.
- Never remove the "estimate, not a quote" framing from the estimator.

## Not built yet / known issues (as of 2026-12-14)

The final site was handed in on 12/14. These are the spec items not built (or not finished) and the open loose ends,
also listed in Section 12 of the final spec. Remove each item here when it's done.

1. **Tom's final questions answered 12/14** (Tue/Thu 2–4 pm, 30–60 min visits, texts first, 24 h refund policy, #57 base,
   #78 bedding, no license claim, busy spring–fall). All applied. Tom is setting up his own Stripe account.
2. **Timeline is never asked** (spec section 6). `S.timeline`, `S.removal`, `S.water` exist in state but no step collects
   them. (The address is asked since 12/10.)
2b. **Code.gs redeployed 12/10** with the address row (same /exec URL); live test email with an address not checked yet.
   The sheet's header row updates itself; test rows logged before the change sit one column off.
2c. **More photos coming from Tom** (12/12). 11 are in `assets/img/projects/`. A Before & After section was built and
   removed the same day at John Paul's request (in git history, commit 54cc7d1).
2d. **Reviews: 12 of Tom's ~21 on the site (12/14).** 6 added from John Paul's screenshots/paste of Tom's Google listing
   (Pavan S., Keith C., Molly G., Kevin K., Marty T., K. P.; long ones trimmed with … in the reviewer's own words).
   Still to do: **Tom's OK** for the 6 new ones; full text for Marty T. and K. P. (cut off at Google's "More");
   ~3 more if John Paul sends them (target was ~9 new). Google blocks automated reading of its review pages.
3. Stripe is **test mode** only (verified 12/6). Real payments need Tom's own Stripe account and a live Payment Link.
4. **Some photos are still hot-linked** from Tom's Squarespace site (hero slide 1, family photo, bib) and Google (review photos). If either changes, those break.
5. **No gallery page or lightbox yet** (spec P-2). Project tiles aren't clickable; dead-end "Learn More"/"View All" links were removed 12/6.
6. **Single page only.** The spec's separate Estimator, Our Method, Reviews and Projects pages are sections or a pop-up here.
7. Hero photos, the two service-card photos and the "5.0 on Google" hero line are still in index.html (not data files).
8. Tom's brick-walkway job (400 sq ft, $12–16k) prices lower than his brick rate + 15% walkway premium gives ($15.5–17.5k).
   Ask Tom which is right before 12/14.
9. Lighthouse is report-only (12/14: performance 99, accessibility 100, best practices 96, SEO 100; scores print in the Actions log under "Print Lighthouse scores"; full report in the
   `lighthouse-report` artifact). The HTML validator is a required check: keep `index.html` passing.
10. "Remove old patio" has a price but no question asks it (`S.removal` is always "no").
11. A second, older repo `johnpaulmack1-sys/Marathon-Outdoors` exists (last pushed 11/23). This repo is the live one.

## Ownership and accounts

Currently everything is under John Paul's GitHub (`johnpaulmack1-sys`). Plan: transfer repo, hosting, form service and Stripe
to Tom's business account with John Paul as collaborator. Tom enters his own passwords; none go in code or here.

## End-of-session prompt

Every session ends with **`/wrap-up`** (defined in `.claude/commands/wrap-up.md`), or this prompt:

> "Wrap up: summarize what changed, update CLAUDE.md and CHANGELOG, and list anything unfinished."

Keep sessions small: one feature per session, one commit per working step.
