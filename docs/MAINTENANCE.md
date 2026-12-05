# Marathon Outdoors website: handoff runbook

For Tom, a future student, or a contractor. Everything you need to keep the site running.
Last updated 2026-12-03.

## Where the site lives

| What | Where | Owner |
|---|---|---|
| Code | GitHub: `johnpaulmack1-sys/marathon-outdoors-site` | **Move to Tom's account** (see "Accounts" below) |
| Hosting | GitHub Pages, from the `main` branch | Same GitHub account |
| Address | `https://<account>.github.io/marathon-outdoors-site/` (class demo, no custom domain) | — |
| Request emails | Formspree (not connected yet) | Tom's business email |
| $150 payments | Stripe Payment Link, test mode (not connected yet) | Tom's Stripe account |
| Photos | Tom's Squarespace site + Google reviews (linked, not copied) | Tom |

## Making a change

1. Edit the file. Content lives in `data/` (prices, contact info, reviews, projects); see the README for each one.
2. Preview it: in a terminal in the site folder, run `python3 -m http.server 8000` and open http://localhost:8000.
3. Commit and push to `main`. GitHub runs all tests automatically (repo → **Actions** tab). Green check = safe.
   Red X = something broke: open the run and download **test-report** to see what and where.
4. GitHub Pages updates the live site within a minute or two.
5. If you changed a `.css` or `.js` file, bump `?v=N` in `index.html` first (README explains).

Using Claude Code? Open it in the site folder (it reads `CLAUDE.md` automatically) and end every session with `/wrap-up`.

## Common jobs (no code needed)

| Job | File | What to change |
|---|---|---|
| Change estimator prices | `data/rates.json` | The `[low, high]` numbers. Set `demoPricing` to `false` once prices are Tom's. |
| Change phone or email | `data/site.json` | `phone`, `email` (updates footer, phone bar and estimator) |
| Add a project photo | `data/projects.json` | Copy one `{ … }` block, change title, caption, photo |
| Add or update a review | `data/reviews.json` | Copy one review block; update `reviewCount` to match Google |
| Turn on request emails | `data/site.json` | Paste the Formspree address into `formEndpoint` |
| Turn on payments | `data/site.json` | Paste the Stripe Payment Link into `stripePaymentLink` |

Typo in a data file? Paste it into jsonlint.com to find it. The site stays up meanwhile: photos and reviews still
show, and "Request a Quote" calls Tom instead of opening the estimator.

## Checking that requests and payments really arrive

Do this after connecting Formspree or Stripe, and once a month after that.

1. On the live site, run the estimator as a pretend customer with your own email and phone.
2. **Email:** the request should arrive at Tom's inbox within a minute with every field filled in.
   Check Formspree's spam folder if not.
3. **Payment (test mode):** pay with Stripe's test card `4242 4242 4242 4242`, any future date, any CVC.
   It should show in Stripe's **test** dashboard. No real money moves in test mode.
4. Taking real payments needs Tom's own live Stripe account. That's his decision and his cost.

## Rolling back a bad change

- **Easiest:** on GitHub, open the repo → **Commits** → open the bad commit → **Revert** (or ask Claude Code:
  "revert the last commit and push"). The site goes back within minutes.
- **Just one file:** open the file on GitHub → **History** → open the last good version → copy it back.
- Every change is listed with its date in `CHANGELOG.md`, so you can find the last good point.

## Running the tests yourself (optional)

```
npm install
npx playwright install
npx playwright test            # all tests, every browser size
npx playwright show-report     # opens the results with screenshots
```

What's tested is listed in `docs/TEST-REPORT.md`.

## Accounts and ownership (Maintenance Plan step 4)

Everything should belong to Tom's business, with the site builder as a helper, so the site isn't stranded when
a student graduates. **Tom types in his own passwords. No passwords or secret keys ever go in the code or in these docs.**

- [ ] GitHub repo transferred to Tom's account or a "Marathon Outdoors" organization; John Paul added as collaborator
      (repo → Settings → General → Transfer ownership).
- [ ] GitHub Pages turned on in the new owner's repo (Settings → Pages → Branch: `main`, folder `/ (root)`).
- [ ] Formspree account created with Tom's business email.
- [ ] Stripe account in Tom's name (test mode for the demo).
- [ ] Optional later: a custom domain (e.g. from Squarespace or Google Domains successor), in Tom's name.
- [ ] Project photos downloaded into `assets/img/` so the site doesn't depend on the old Squarespace site.

## Once a year

- Update `reviewCount` and add new Google reviews.
- Check prices in `rates.json` with Tom.
- Check that the email and payment test above still works.
- Look at the latest test run on GitHub (Actions tab) and the Lighthouse report.

## Who to call

| Person | Role | Contact |
|---|---|---|
| Tom Nobles | Owner, Marathon Outdoors | [Tom's business email / phone] |
| John Paul Mack | Built the site (Fall 2026) | johnpaulmack1@gmail.com |
| Mr. Govert | Course teacher | [school email] |
