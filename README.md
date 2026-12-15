# Marathon Outdoors website

The website for **Marathon Outdoors**, Tom Nobles' hardscaping and outdoor lighting business in Cary and Apex, NC.
Built by John Paul Mack as a class project in Fall 2026.

It's a simple website: a few plain files, no special software needed. Anyone who can edit a text file can
update prices, and anyone comfortable with basic HTML can update photos and reviews.

> **Prices, phone, email and towns are Tom's own** (from his pricing questionnaire, December 2026).
> While the site is being tested, quote requests (with photos) go to John Paul's test inbox and a Google Sheet, and payment runs in Stripe test mode.

**Live site:** https://johnpaulmack1-sys.github.io/marathon-outdoors-site/

## What's on the site

One long page, top to bottom:

1. **Welcome** – rotating project photos (starting with the lit steps at night), "Enhanced Outdoor Living", and buttons to get a quote or see work
2. **Services** – Hardscapes and Outdoor Lighting
3. **The Open-Graded Method** – an animated diagram showing why Tom's patios drain instead of trapping water
4. **Reviews** – Tom's 5.0 Google rating and twelve real customer reviews in a row that loops forever: arrows on computers, finger swipe on phones
5. **Projects** – 7 photos of finished work in an interlocking grid
6. **Meet the Owner** – Tom's story, with links to his Facebook and Instagram
7. **Request a Quote** – the final call to action, then contact details

Every **Request a Quote** button opens the **quote estimator**: a short questionnaire that gives the visitor a
ballpark price range and asks whether it fits their budget. If it does, they tick a box saying they understand the
range is an estimate, not a final quote (Tom sets the price on site). Then it collects their contact info and project address, optional photos of
their yard, and the $150 consultation fee (credited to the project if they hire Tom). After paying, Tom texts
them within one business day to set up a quick call and his visit (no online calendar, on purpose: it keeps it
personal); the last screen says so in a big blue "What happens next" panel. Each request is emailed to Tom
with the photos attached and a reference number that also appears on the Stripe payment.

## How to use it

### As a customer (try it on the live site)

1. Open the [live site](https://johnpaulmack1-sys.github.io/marathon-outdoors-site/) on a phone or computer.
2. Tap **Request a Quote** (top right, in the big photo, or the bar at the bottom of a phone screen).
3. Read the 3 steps and tap **Start**. Pick one or more projects (patio, walkway, retaining wall, seating wall,
   steps, fire pit, lighting) and enter the sizes. Each box says what to measure and in what unit.
4. Pick a material (patios and walkways), the slope of the yard, whether a small machine can reach it, and your ZIP code.
5. See your **price range**, then answer "Does this work for your budget?":
   - **Yes** → tick the box that says the range isn't a final quote → contact details → pay.
   - **Close** → choose a cheaper material, a smaller size, or building in phases → continue.
   - **No** → say your budget, then send your info to Tom with **no fee**, or start smaller.
6. Enter your name, mobile phone, email and the project address. Notes and up to 5 photos of the yard are optional.
7. Pay the $150 fee. The demo uses Stripe's **test mode**: card number `4242 4242 4242 4242`, any future date, any
   3-digit code. No real money moves.
8. You land on **"You're all set"**: Tom will text you within one business day.

### As Tom (getting requests)

- Each request arrives by **email** with everything the customer entered and their photos attached. Reply to the
  email to reach the customer.
- The same request is added as a row to the **"Marathon Outdoors – Quote Requests"** Google Sheet.
- Each request has a reference like **MO-AB12CD**. The same reference is on the Stripe payment, so you can tell who paid.
- Text the customer, set up a short call, and pick a Tuesday or Thursday afternoon for the visit.
- To change prices, visit days, reviews or photos, see **Common updates** below. You don't need to touch code.

## What's in the folder

| File or folder | What it is |
|---|---|
| `index.html` | The page itself: all the words, photos and reviews |
| `css/styles.css` | How it looks: colors, fonts, layout, phone version |
| `data/rates.json` | **All the prices** for the estimator. Safe to edit. |
| `data/site.json` | Phone, email, towns served, $150 fee, Tom's visit days/length/cancel policy, social links, payment and email settings. Safe to edit. |
| `data/reviews.json` | The Google rating and the review cards. Safe to edit. |
| `data/projects.json` | The project photo tiles. Safe to edit. |
| `js/content.js` | Reads the `data` files and puts them on the page |
| `js/estimator.js` | How the estimator works (questions and math). Don't edit unless you know JavaScript. |
| `js/main.js` | Animations, slideshow and phone menu |
| `assets/fonts/` | The three fonts the site uses |
| `assets/img/` | The logo; `assets/img/projects/` holds Tom's project photos |
| `apps-script/Code.gs` | The small Google program that emails each request and logs it in a Google Sheet |
| `CLAUDE.md` | Detailed notes for Claude Code (the AI tool used to build this) |
| `CHANGELOG.md` | A dated list of every change |
| `docs/Marathon Outdoors - Final Solution Specification.docx` (and `.pdf`) | The final spec: requirements and what was built |
| `docs/MAINTENANCE.md` | **Start here if you're taking over the site:** hosting, accounts, rollback, who to call |
| `docs/TEST-REPORT.md` | What's been tested, what broke, what was fixed |
| `docs/USER-TEST-CARD.md` | Task card for testing the site with real people |
| `tests/` | Automated tests (run on GitHub after every change) |
| `.github/workflows/tests.yml`, `playwright.config.js`, `package.json` | Settings for the automated tests (the site itself needs no installing) |
| `.claude/commands/wrap-up.md` | The `/wrap-up` command to run at the end of every Claude Code session |

## How to look at it on your own computer

Open a terminal in this folder and run:

```
python3 -m http.server 8000
```

then go to http://localhost:8000. (Double-clicking `index.html` won't work: the browser won't let the page read the `data` files that way.)

## How to put changes live

The site is hosted free on **GitHub Pages**. Save your change, commit it, and push to the `main` branch; the
live site updates within a minute or two.

If you changed a CSS or JS file, also bump the version number in `index.html` (for example `?v=8` → `?v=9`)
on the stylesheet and on `content.js`, so visitors' browsers load the new version.

## Common updates

All of Tom's content lives in the four files in the `data` folder. You don't need to touch any code.

**The one rule for these files:** change only what's inside the quotes or the numbers. Keep every `"`, `,`, `[` `]` and `{` `}`
exactly where it is. If something breaks after an edit, paste the file into [jsonlint.com](https://jsonlint.com) and it will
point to the mistake. (If a price file ever has a typo, the site doesn't go down: the reviews and photos still show,
and "Request a Quote" calls Tom instead of opening the estimator.)

**Change a price.** Open `data/rates.json`. Every price is a range written as `[low, high]` in dollars,
for example `"perSqFt": [34, 37]`. Then update the expected numbers in `tests/1-estimator.spec.js` (or ask Claude Code to),
so the automatic tests keep checking the math.

**Change the phone number or email.** Open `data/site.json` and change `"phone"` or `"email"`. This updates the footer,
the "Call Tom" button on phones and the estimator, all at once.

**Change where requests are emailed.** Requests are sent by a small Google Apps Script (`apps-script/Code.gs`), which
also adds each one to a Google Sheet. To change who gets them, open the script at script.google.com, change `SEND_TO`,
Save, then **Deploy → Manage deployments → edit → New version → Deploy**. The web address in `data/site.json` stays the same.

**Turn on the $150 payment.** Create a Stripe Payment Link (steps in `docs/MAINTENANCE.md`), then paste it into
`"stripePaymentLink"` in `data/site.json`.

**Add or change a review.** Open `data/reviews.json`. Copy one review (from its `{` to its `}`), paste it after a comma,
and change the name, project and text. Photos are optional. Update `"reviewCount"` to match Google.
Only use real Google reviews Tom has approved.

**Add or change a project photo.** Open `data/projects.json`. Each project has a `"title"` (big word on the photo),
a `"caption"` (short description, also read aloud by screen readers), a `"photo"` and an optional `"position"` (which
part of the photo to keep when it's cropped, e.g. `"center 70%"` keeps the lower part). Photos live in
`assets/img/projects/`: shrink them to about 1000 × 1250 pixels first (phone photos are much too big) and use a plain
name like `stone-patio-night.jpg`. The first 7 tiles have fixed spots in the grid; an 8th
gets a plain half-width spot (ask for a layout update if you add more).

**Social links.** Facebook and Instagram addresses are in `data/site.json` (`"facebook"`, `"instagram"`). Leave one
empty (`""`) to hide its buttons (footer, Meet the Owner and the small icons by the hero rating).

**Swap a hero (top of page) photo.** These are still in `index.html`; look for `class="slide"` and change the address
inside `--img:url('...')` and the `aria-label` description next to it. The **first** slide is the photo visitors see when
the site opens (right now: the lit steps at night, seen from above). If you change it, also change the matching address
in the `<link rel="preload" …>` line near the top of `index.html`, so it keeps loading first.

## Tests

Every time a change is pushed to GitHub, 261 automated tests run in Chrome, Firefox and Safari at phone,
tablet and laptop sizes (repo → **Actions** tab). They check the estimator's math, walk 25 pretend customers
through the whole quote-and-pay process, look for layout, accessibility and link problems, and make sure each
request reaches Tom exactly once. A green check means the change is safe. To run them yourself, see `docs/MAINTENANCE.md`.

## Good to know

- Tom's project photos are stored in this folder (`assets/img/projects/`). Three photos (the first hero photo, the
  family photo and the race bib) and the review photos still load from Tom's old Squarespace site and from Google.
  If those ever go away, download them into `assets/img/`.
- Fonts: HiJO Black (titles), Antonio Bold (labels and buttons), Satoshi (body text), all free from Fontshare.
- The look is black and white with one accent blue (`#8ab8fe`) taken from the logo.
- Everything that moves on the page switches off for visitors who turn on "reduce motion" on their device.

## Who to contact

- **Tom Nobles**, owner, Marathon Outdoors – MarathonOutdoorsNC@gmail.com · (919) 665-7652
- **John Paul Mack**, built the site – johnpaulmack1@gmail.com
