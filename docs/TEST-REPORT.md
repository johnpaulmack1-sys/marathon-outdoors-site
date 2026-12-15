# Marathon Outdoors website: test report

**Prepared by:** John Paul Mack · **Course:** Design Thinking with Claude and Claude Code (Mr. Govert)
**Status:** DRAFT, first full run 2026-12-03, last updated 2026-12-06. Final version due 2026-12-14.

## Summary

| | |
|---|---|
| Automated tests written | 7 test files: layers 1–6 of the Maintenance and Testing Plan plus the email script, and a task card for layer 7 |
| Local run (12/3, Chrome engine, 4 screen sizes) | **First run: 153 passed, 22 failed.** After fixes: **174 passed, 0 failed** |
| Bugs found | **12** (plus 3 mistakes in tests) |
| Bugs fixed | **12 of 12** |
| First GitHub run (12/5, Chrome + Firefox + Safari, 8 browser/size combinations) | **672 tests: 293 passed, 3 failed** → 1 real accessibility problem + 2 test mistakes, all fixed |
| Still to run | Real people (layer 7) |

The test count includes tests that are skipped on purpose (for example, the pure math tests run on one screen size,
not four) and 7 placeholder tests for spec items that aren't built yet (address, timeline, photo upload, Stripe
confirmation, budget note, Tom's real past jobs, gallery links). Those turn into real tests as each feature is built.

## What was tested

| Layer | File | What it checks | Result 12/3 |
|---|---|---|---|
| 1. Estimator unit tests | `tests/1-estimator.spec.js` | 10 projects worked out by hand; zero, negative, blank, text and huge sizes; missing project type; bad ZIP; "go smaller" suggestion | Passed after fixes |
| 2. Randomized (fuzz) tests | `tests/2-fuzz.spec.js` | 5,000 random projects. Rules that must always hold: no NaN, never $0, always a real range, never below the minimum, rounded to $500, bigger/harder/more work never costs less | Passed after fixes |
| 3. Simulated customers | `tests/3-personas.spec.js`, `personas.json` | 25 customer personas driven through the real site on 4 screen sizes: estimate shown matches the math, budget paths (yes / close / no), contact, pay, confirmation, exactly one request to Tom with the right details | 25 / 25 on all 4 sizes after fixes |
| 4. Devices and browsers | `tests/4-devices.spec.js` | No sideways scrolling; estimator fits the screen; every menu link works (hamburger on phones); phone call bar; "reduce motion" stops the slideshow. Screenshots saved for review | Passed (Chrome engine: laptop, tablet, Android, iPhone size) |
| 5. Quality scans | `tests/5-quality.spec.js` + GitHub | Title, description, language; heading order; alt text; duplicate ids; broken on-page links; console errors; ARIA roles; labeled inputs; data files valid and sensible; axe scan; outside links | Passed (axe + outside links run on GitHub) |
| 6. Form and abuse | `tests/6-form.spec.js` | Required fields; bad phone/email; one request only (Enter spam, Back + Continue); form service down; honeypot; code injection; 20,000-character note | Passed after fixes |
| 7. Real people | `docs/USER-TEST-CARD.md` | 3–5 classmates/parents, then Tom on his phone, with the patio task card | **Not done yet** |

All tests also run automatically on GitHub on every change (`.github/workflows/tests.yml`), in Chrome, Firefox and
Safari (WebKit), plus Lighthouse and an HTML validator.

## What failed, and what was fixed

| # | Bug | Found by | Fix |
|---|---|---|---|
| 1 | Estimates near the $5,000 minimum could collapse to one number ("$5,000 – $5,000"), and a bigger or steeper project could show a *lower* top price ($5,000–6,000 → $5,000–5,500) | Layers 1 & 2 (30+ random cases) | Low end is never below the minimum; high end is never below minimum × 1.2 |
| 2 | Pressing Enter while the request was sending sent it again each time: **6 duplicate emails** to Tom in the test | Layer 6 | Ignore Continue/Enter while sending |
| 3 | Going Back from the payment screen and pressing Continue sent a duplicate request | Layer 6 | Don't resend an identical request |
| 4 | No spam protection ("honeypot" field) | Layer 6 | Hidden `_gotcha` field; if a bot fills it, nothing is sent |
| 5 | No maximum sizes: a 99,999 × 99,999 ft patio was accepted (spec E-6) | Layer 1 | Each box has a maximum (e.g. 150 ft patio sides, 60 steps, 200 lights) with a "call Tom for bigger projects" message |
| 6 | "Go a size smaller" could suggest a *bigger*, more expensive patio (custom 10×10 → "medium" 320 sq ft) | Layer 1 | Always suggest the next preset that is actually smaller, or none |
| 7 | Crawlspace drainage had a price but no question ever asked about it | Layer 3 (persona "wet crawlspace") | Added "Wet crawlspace too?" Yes/No |
| 8 | Phone check only counted digits ("call me 9195550199 x2 asap" accepted) | Layer 6 | Only digits, spaces and ( ) - . + allowed; 10–11 digits |
| 9 | Slideshow dots were marked as a tab list without tabs (screen readers announce a broken control) | Layer 5 | Marked as a button group; current photo announced |
| 10 | "Remove old patio" assumed 200 sq ft unless a patio was chosen, so *adding* a small patio lowered the price (not reachable yet; no removal question) | Layer 2 | Removal area is never smaller than 200 sq ft |
| 11 | Gray review labels ("Backyard transformation · Google review") too faint: 3.46:1 contrast, minimum is 4.5:1 | Layer 5, axe on GitHub | Darker gray `--grey-dark` (5.3:1) for text on light backgrounds |
| 12 | The swipeable review row on phones couldn't be reached or scrolled with a keyboard | Layer 5, axe on GitHub | Row is now a labeled, focusable region; arrow keys scroll it |
| — | My test flagged the word "passwords" inside a note in `site.json` as a secret | Layer 5 | Test fixed to ignore notes (not a site bug) |
| — | Safari phone/tablet test scrolled with a mouse wheel, which mobile Safari doesn't have | Layer 4, GitHub | Test scrolls the page directly (not a site bug) |
| — | The laptop axe scan ran before the reviews faded in, so it missed bug 11 | Layer 5 | Scan now reveals every section first |

Before vs. after: of the 11 sample projects recorded before any changes, 10 give exactly the same estimate; the
only change is the 500 sq ft gravel area, from "$5,000 – $5,000" to "$5,000 – $6,000" (bug 1).

## 12/5 additions
Photo upload (C-4) and the Stripe return page (C-5/C-9) were built and their placeholder tests replaced with real ones:
photos attach to the email, big photos are shrunk, a 6th photo and non-photos are refused, photos can be removed, Pay
goes to Stripe with the customer's email and matching reference, and returning shows the paid confirmation.
Local run after the changes: **190 passed, 0 failed**.

## 12/6: checked against Tom's real jobs
Tom's pricing questionnaire listed 4 recent jobs. With his rates in the estimator, each is now an automated test:

| Job | Tom charged | Estimator shows | Middle off by |
|---|---|---|---|
| 400 sq ft brick walkway | $12,000–16,000 | $15,500–17,500 | +18% (high) |
| 425 sq ft concrete-block retaining wall | $23,000–30,000 | $23,000–32,000 | +4% |
| 500 sq ft concrete paver patio | $17,000–21,000 | $17,000–18,500 | −7% |
| 12 natural stone steps | $8,000–11,000 | $8,000–11,500 | +3% |

All four overlap Tom's actual price. The walkway runs high because Tom's brick rate ($34–37) plus his "+15% for walkways"
is more than that job cost; question for Tom at the review. Full local run after the update: **194 passed, 0 failed**.

## 12/6: live email test
The quote mailer (Google Apps Script, `apps-script/Code.gs`) replaced FormSubmit, whose activation failed twice
because its server was down. A real request sent from the live site arrived in the inbox within seconds with all
16 fields, the reference number and the attached photo. The mailer itself also has 7 automated tests (`tests/7-mailer.spec.js`).

## 12/6 overnight pass: opening position, legibility, cleanup
| # | Problem | Found by | Fix |
|---|---|---|---|
| 13 | Site reopened at Projects instead of the hero: clicking a menu link added `#projects` to the address, so every refresh or reopen jumped there (3,000 px down on a laptop) | John Paul; reproduced with a script | Links scroll without changing the address; page always opens at the top; old `#projects` links open at the top too |
| 14 | First hero photo (night steps from above) loaded late, so visitors could see a dark hero or the 2nd photo first | Review | Photo preloaded; slideshow waits for it |
| 15 | Small labels hard to read (diagram labels 11 px, tags, review sources, captions, footer 12–14 px) | Legibility script (every text element measured at 375 px and 1440 px) | Raised to 13–16 px |
| 16 | Dead-end links ("Learn More" on lighting, "View All Projects", project tiles) | Test that was waiting on this | Removed or pointed somewhere useful |
| — | Repeated content: benefit cards repeating the diagram notes, owner fact list repeating his bio, two identical buttons | Review | Removed |

Quality scans on GitHub: Lighthouse first scored performance 81–84 (accessibility 100, best practices 96, SEO 100)
because every photo downloaded on open. After lazy-loading photos below the first screen: **performance 98–100**. The HTML validator had 14 small markup errors that nobody saw because it was report-only;
all fixed, and it's now a required check.

New tests: opens at the top on the night-steps photo; no `#section` after clicking the menu; an old `#projects` link still
opens at the top; no dead-end links. Local run: **214 passed, 0 failed**.

## 12/8: visit booking (built, then replaced)
A `book.html` calendar page was built and tested (8 tests), then removed the same day: Tom will call each customer to
set up the visit instead. Replaced by `tests/8-callback.spec.js` (4 tests): after paying, the site says Tom will call
within one business day and shows his number; nothing links to a calendar; the no-fee path makes no visit promise;
the message survives the Stripe round trip. Local run: **230 passed, 0 failed**.

## 12/10: project address
The contact step now asks for the project address (required). New tests: the address reaches Tom's email; an empty
address or one with no street name is refused; all 25 personas fill an address and it's checked in what's sent; the
mailer's sheet header includes "Project address". Local run: **236 passed, 0 failed**.

## 12/12: photos, social links, "not final" checkbox, callback panel
New tests: the checkbox step blocks booking until ticked (yes and close paths) and stays ticked after Back; the no-fee
path skips it; the "Tom will call you" panel is visible, at least 24px, and shows both phone numbers; Facebook and
Instagram links come from site.json, open in a new tab and hide when empty. All 25 personas tick the box.
**Bug found while checking screenshots:** local photos set with `--img:url('assets/...')` loaded from `css/assets/...`
(404), because a url() inside a CSS variable is read relative to the stylesheet. Fixed in `content.js`.
Local run: **246 passed, 0 failed**.

## 12/12 (afternoon): reviews carousel, projects tidy-up
New tests: all review cards share one row and the → button scrolls it (← starts disabled); the page itself never
scrolls sideways; exactly 7 project tiles and no two overlap; Natural Stone Steps, Before & After and "Price Your
Lighting" are gone; hero has labeled Facebook/Instagram icons.
Local run: **251 passed, 1 failed** — the failure was the phone call-bar test timing out once under load (passed 4/4 on
rerun). Made that test retry its scroll so it isn't flaky.

## 12/14: Tom's notes, endless reviews, design pass
New tests: section view says "compacted dense grade", has geotextile fabric between the stone and soil, #78/#57 labels;
no "licensed" anywhere; both service cards end in a link; the estimator's first-screen button is centred; visit facts
show on the payment step; "Tom will text you" panel; reviews row has hidden, inert copies, drifts on its own, stops when
paused, stays still with reduced motion, and ← from the first card wraps around.
**Bug found by the new carousel test:** pressing ← on the first review jumped back to the start instead of wrapping
(the scroll handler re-wrapped the row mid-glide). Fixed with a "busy" flag while an arrow glide runs. The drift also
now pauses while the estimator is open, so nothing moves (or costs CPU) behind it.
**Note on speed:** this session's test machine had 2 CPU cores, and 6 parallel workers pushed the load to ~19, so slow
tests (25 personas, 4000 px photo shrink) hit the 30 s limit, on the old code as well as the new. Run with
`--workers=2` on small machines; GitHub's runners are the reference.
Local run with `--workers=2`: **261 passed, 0 failed** (18 min).

## 12/14 (evening): reviews back to still
The endless drifting row was removed at John Paul's request. The carousel tests were replaced by one test: reviews
never move on their own, no arrows exist, phones get one swipeable row that snaps to cards, bigger screens get a
multi-row grid, and the page never scrolls sideways. Device + quality tests: **52 passed, 0 failed**.

## 12/14 (later evening): looping reviews
Reviews loop: arrows on computers (13 clicks each way always move), finger swipe on phones (scrolling to either end
recentres once it rests), copies hidden and inert, nothing moves on its own. Device + quality tests: **52 passed, 0 failed**.

## 12/14 (late night): 12 reviews + resize bug
**Bug found while checking screenshots:** any resize (including the height-only resizes phones make when the address
bar moves) reset the reviews row to the first card. Fixed to re-centre only on width changes; new test "a height-only
resize does not throw the reviews back to the start". Data check covers the 12 reviews (name, project, text, stars).
Device + quality tests: **56 passed, 0 failed**.

## 12/14 (late night): hero photos
Hero photos now sit only right of the black panel (computers) / top 70% (phones). Checked by screenshots at 1440,
1920 and phone size. The review-loop test timed out with 12 reviews (25 clicks each way); it now clicks once around the
set + 2 with a 90 s limit. Device + quality tests: **56 passed, 0 failed**.

## Final result (12/14, hand-in)
- **Local:** 261 tests, **261 passed, 0 failed** (12 min, 2 workers).
- **GitHub Actions** (same code): 431 passing runs across Chrome, Firefox and Safari at phone, tablet and laptop
  sizes; HTML validator passed; Lighthouse **performance 99 · accessibility 100 · best practices 96 · SEO 100**.
- Live checks done by hand: quote email with photo received (12/6), address row (12/10), Stripe test payment and return (12/6).

## Known gaps (not built yet, from the spec)

Request address and timeline (spec §6), the real Stripe test-mode Payment Link (C-9), gallery page/lightbox (P-2; the dead-end links were removed 12/6), budget
note (E-8), Tom's real prices (E-4). Each already has a placeholder test that will be switched on when it's built.

## Still to do before 12/14

- [x] Pushed to GitHub; first Firefox/Safari/axe results recorded above (12/5).
- [ ] Copy the Lighthouse scores here from the Actions run's `lighthouse-report` artifact.
- [ ] Real-people tests (layer 7) with 3–5 people, then Tom on his phone. Fill in the results table.
- [x] Tom's 4 real past jobs added to `tests/1-estimator.spec.js` (12/6).
- [ ] Ask Tom about the walkway price (see table above).
- [x] Request email confirmed live (12/6).
- [x] Stripe test payment from the live site (4242 test card) completed and returned to the paid confirmation (12/6).

## Real people (layer 7)

| Tester | Device | Time | Finished without help? | Biggest problem |
|---|---|---|---|---|
| | | | | |

## How to rerun

```
npm install && npx playwright install
npx playwright test
npx playwright show-report
```
