# Marathon Outdoors website: handoff runbook

For Tom, a future student, or a contractor. Everything you need to keep the site running.
Last updated 2026-12-06.

## Where the site lives

| What | Where | Owner |
|---|---|---|
| Code | GitHub: `johnpaulmack1-sys/marathon-outdoors-site` | **Move to Tom's account** (see "Accounts" below) |
| Hosting | GitHub Pages, from the `main` branch | Same GitHub account |
| Address | `https://<account>.github.io/marathon-outdoors-site/` (class demo, no custom domain) | — |
| Request emails | Google Apps Script (`apps-script/Code.gs`) → email with photos + Google Sheet log; to johnpaulmack1@gmail.com for the demo | Move the script to Tom's Google account (or change `SEND_TO`) |
| $150 payments | Stripe Payment Link, **test mode**, connected 12/6 (John Paul's Stripe account) | Move to Tom's Stripe account to go live |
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
| Change the first photo visitors see | `index.html` | First `class="slide"` in the hero **and** the `<link rel="preload">` near the top (same address) |
| Change where requests go | `apps-script/Code.gs` (at script.google.com) | `SEND_TO`, then Deploy → Manage deployments → New version |
| Turn on payments | `data/site.json` | Paste the Stripe Payment Link into `stripePaymentLink` |

Typo in a data file? Paste it into jsonlint.com to find it. The site stays up meanwhile: photos and reviews still
show, and "Request a Quote" calls Tom instead of opening the estimator.

## Setting up the Stripe payment (test mode)

Someone with the Stripe login does this (it takes about 10 minutes):

1. Sign up at stripe.com (or sign in). Turn on **Test mode** (top right). Test mode uses fake cards; no real money moves.
2. **Product catalog → Add product:** "On-site consultation", one-time price **$150.00 USD**.
3. **Payment Links → New:** choose that product.
   - **After payment** → *Don't show confirmation page* → redirect to:
     `https://johnpaulmack1-sys.github.io/marathon-outdoors-site/?paid=1&session_id={CHECKOUT_SESSION_ID}`
   - Optional: under Options, collect the customer's phone number.
4. Create the link and copy it (it starts with `https://buy.stripe.com/test_`). Paste it into `data/site.json` →
   `"stripePaymentLink"`, commit and push.
5. Each payment shows in Stripe → Payments, with a **Client reference ID** like `MO-ABC123`. The same reference is
   in the request email, so you can match a payment to its request.
6. Going live later: Tom creates the same link with test mode **off**, using his own verified business account.

## Setting up visit booking (Calendly, free)

After paying, customers land on **book.html** to pick a day and time for Tom's visit. To turn the calendar on (about 15 minutes,
ideally signed in with Tom's MarathonOutdoorsNC@gmail.com so visits land in his Google Calendar):

1. Sign up at **calendly.com** (free plan) and connect Tom's Google Calendar, so busy times are blocked automatically.
2. Edit the one event type: name **On-site consultation**, duration **60 min**, location **In person** (the customer's
   address; ask for it as a question if Calendly doesn't).
3. **Availability:** only Tom's two consultation days and hours. Under limits, add a buffer (e.g. 30 min) between visits
   for driving, a minimum notice (e.g. 24 hours), and a maximum number of visits per day if he wants one.
4. **Booking questions:** make the **first** question "Reference number (from the website)" so the site can fill in the
   customer's `MO-` reference, then add "Project address" (required) and a phone number question.
5. Copy the event link (like `https://calendly.com/marathonoutdoors/on-site-consultation`) into `data/site.json` →
   `"bookingLink"`, and the days into `"consultDays"` (e.g. `"Tuesdays and Thursdays"`). Commit and push.
6. Test: run the estimator on the live site, pay with the test card, click **Pick your visit time**, and book a slot.
   It should show in Tom's calendar with the reference number.

Google Calendar's own booking page also works (paste its link instead); it's free but can't fill in the customer's details.
Anyone with the book.html link can book, so Tom should check each booking's reference against a paid request.

## Checking that requests and payments really arrive

Do this after changing the mailer or Stripe link, and once a month after that.

1. On the live site, run the estimator as a pretend customer with your own email and phone.
2. **Email:** the request should arrive within a minute from "Marathon Outdoors website", with every field filled in and
   any photos attached, and a new row should appear in the "Marathon Outdoors – Quote Requests" Google Sheet.
   Nothing? Open the script at script.google.com → **Executions** to see the error.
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
- [ ] Quote mailer moved to Tom's Google account (paste `apps-script/Code.gs` into his script.google.com, deploy, update `formEndpoint`) or `SEND_TO` changed to his email.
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
| Tom Nobles | Owner, Marathon Outdoors | (919) 665-7652 · MarathonOutdoorsNC@gmail.com |
| John Paul Mack | Built the site (Fall 2026) | johnpaulmack1@gmail.com |
| Mr. Govert | Course teacher | [school email] |
