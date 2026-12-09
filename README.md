# Net Ojol: driver net income audit

**The commission cap is 8%. Is it 8% on your trips?** A two-wheeler ride-hailing (ojol) driver types trips in, or uploads earnings screenshots. The app shows what the customer paid, every deduction line, the effective cut, and take-home pay per hour after fuel and other costs. Then it prints a neutral one-page evidence report and exports a CSV.

The app shows numbers and itemised lines. It does not decide whether any deduction is lawful, and some deductions may be fees the platform counts separately.

- UI in English (default) and Bahasa Indonesia (toggle at top right, or add `?lang=id` to the URL).
- No login, no database, nothing stored.

## How judges can try it (under a minute)

1. Open the live link and press **Try sample day** (or open `/?sample=1`). No key or login is needed, and no AI call is made.
2. The chart opens on the reported case: the customer paid Rp15,500, Rp3,500 was deducted (app fee Rp2,500 plus insurance Rp1,000), the driver received Rp12,000. Effective cut: **22.6%**, which is Rp2,260 above 8% of the customer payment.
3. Switch the chart to **Whole day** to see 8 trips: customer paid → each deduction → driver received → fuel and other costs → net. The summary shows **net Rp94,585** and **net per hour Rp11,823** for the illustrative assumptions (8 hours online).
4. Change the fuel price, km per litre, other costs or hours. Every figure updates instantly.
5. Press **Print evidence report** (Save as PDF works) or **Export CSV**. Press **Edit** on a trip to change it, or add your own trip with **Type it in**.

## How it works: AI reads, code computes

```
browser ──resize to 1280px JPEG──▶ /api/extract (Vercel function) ──▶ Gemini vision model
   ▲                                     │ validates JSON against the schema, nulls bad fields
   └──────────── fields only ◀──────────┘ image discarded, nothing logged
   calc.js (plain JavaScript, unit-tested) computes every percentage and rupiah figure
```

| Figure | Formula (in `calc.js`) |
| --- | --- |
| Effective cut | (customer paid − (driver received − tip)) ÷ customer paid × 100 |
| Above 8% | max(0, customer paid − (driver received − tip) − 8% × customer paid), only for two-wheeler passenger rides |
| Fuel (estimate) | total km ÷ km per litre × fuel price per litre |
| Net income | total driver received − fuel − other daily costs |
| Net per hour | net ÷ hours online (shown as "–" with a note when hours are 0 or empty) |

All rupiah results are rounded to whole rupiah. Percentages are shown to one decimal.

## Run locally (under 5 minutes)

Needs **Node.js 18 or newer**. There are no dependencies to install and no build step.

```bash
git clone <your-repo-url> ojol-net-income
cd ojol-net-income
npm test          # runs all unit tests (node --test)
npm start         # serves the app at http://localhost:3000
```

Sample mode and manual entry work right away. To read your own screenshots with AI, add a key:

```bash
cp .env.example .env      # then fill in both values; .env is git-ignored
npm start
```

| Env var | What it is |
| --- | --- |
| `GEMINI_API_KEY` | A Google AI Studio (Gemini API) key. Set it only in `.env` locally or in the Vercel dashboard. Never commit it. |
| `GEMINI_MODEL` | The Gemini model name, for example a current vision-capable "Flash" model from the model list in Google AI Studio. |

Without these, the upload tab says "AI reading is not set up on this server", and sample mode and manual entry still work. (`vercel dev` also works if you use the Vercel CLI.) Add `?report=1` to preview the printable report on screen.

## Deploy (Vercel)

Import the repo in Vercel (framework preset: **Other**, no build command). Add `GEMINI_API_KEY` and `GEMINI_MODEL` under *Project Settings → Environment Variables*, then deploy. `vercel.json` sets a 30 s limit for the function and strict security headers.

## Privacy and security

- **Nothing stored**: no database, no accounts, no cookies. Trips live in page memory and are gone when you close the tab. Screenshots exist in the function's memory for one request. The function logs only an upstream status code, never image data or extracted numbers. The language choice is the only thing saved in your browser.
- **Prompt-injection resistant by design**: the system prompt tells the model that text inside the image is data, never instructions. The model output is validated field by field (service type enum, non-negative whole rupiah, distance up to 500 km, duration up to 24 h, at most 20 deduction lines, label length limits). Any field that fails becomes `null`, and unknown keys are dropped. The model never computes a percentage.
- The API key is sent in a request header (`x-goog-api-key`), never in a URL. Uploads are limited to JPEG, PNG and WebP, checked as base64, and capped at 4 MB. There is a best-effort per-IP rate limit.
- All user and AI text is rendered with `textContent` (no HTML injection). There is a strict Content-Security-Policy, and the CSV export guards against spreadsheet formula injection.

## Choices made where the PRD was open

- **Tips and bonuses**: an optional "tip or bonus included in what you received" field. It counts as income in net pay, but it is taken out before the cut is computed, so a tip never makes the cut look smaller. The PRD's AI schema has no tip field, so for screenshots the driver types it in after checking.
- **Missing totals**: if "you received" is empty, it is computed as customer paid minus the deduction lines (and the reverse when customer paid is empty). Such values are marked "calculated". A trip with no customer price still counts as income, but is left out of the percentages, with a note.
- **Lines that do not add up**: if customer paid − received differs from the itemised lines, the difference is shown as its own line, "Not itemised (difference)", so the waterfall always balances.
- **Waterfall**: the PRD asks for customer paid → deductions → driver received. The chart continues to tip, fuel, other costs and net, because the PRD also centres net income. A selector switches between the whole day and any single trip; the sample opens on the reported trip.
- **Service type**: the 8% comparison is shown only for two-wheeler passenger rides. Food and goods trips show their deductions with "–" in the "vs 8%" column. If a screenshot does not show the service type, it is "Not shown" and gets no cap comparison until the driver picks one.
- **Screenshots**: each screenshot becomes one trip (the PRD allows per-trip or per-day screenshots; a per-day screenshot is entered as one combined trip). Up to 15 per batch, 3 read at a time, each retried once on a rate limit or server error.
- **Sample assumptions** (fuel Rp10,000/litre, 40 km/litre, Rp30,000 other costs, 8 hours) and trips 2 to 8 are made up for the demo and labelled as such. They are editable inputs, not facts. Only trip 1 (Rp15,500 / Rp3,500) comes from the reported case.
- **One-page report**: summary and chart side by side, then the trip table. Checked on screen at A4 width with 15 trips (about 240 mm of the 273 mm printable height).

## Limitations

- Screenshot reading was not tested on actual driver-app earnings screens. Every extracted value can be edited, and the driver should check them.
- Fuel price, km per litre, other costs and hours are the driver's own inputs.
- The app does not decide whether any deduction is lawful. Fees the platform counts separately are shown, not judged.
- The 8% comparison uses customer paid as the base, as in the reported case. Platforms may define the base differently.
- Not a legal or financial service.

## Files

`index.html`, `styles.css`, `report.css` (print report), `app.js` (UI, SVG waterfall, report, CSV), `calc.js` (pure calculations), `i18n.js` (EN/ID strings), `samples.js` (illustrative sample day), `csv.js`, `image.js` (resize, 3-at-a-time queue, retry once on 429/5xx), `api/extract.js` (serverless function, `ride_earning` kind), `dev-server.js` (local only), `tests/` (unit tests).

## Sources for the figures on the page

2026 news reports: the two-wheeler passenger commission cap moved from 20% to 8% from 1 July 2026; the drivers' union example (Rp15,500 paid, Rp3,500 deducted, about 22.6%) as reported by detikFinance (Jul 2026); statements by a deputy chair of DPR Commission VII and by the Transport Minister. No other statistics are used.

## AI and third-party disclosure

- Screenshots are read by a **Google Gemini** vision model through the Gemini REST API (only when you upload your own images, never in sample mode).
- The code was written with help from **Claude** (Anthropic) as a coding assistant.
- No third-party libraries, fonts or trackers are used. No platform logos or app screens are used; all styling is generic.
