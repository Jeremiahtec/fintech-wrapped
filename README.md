# Moniepoint & OPay Wrapped 2026

*Editorial year-in-review for Nigerian bank statements — 100% local in your browser, zero uploads.*

[**Live App**](https://fintech-wrapped.vercel.app) • [**Parser Spec**](PARSER_SPEC.md) • [**Analytics Spec**](ANALYTICS_SPEC.md)

![Moniepoint & OPay Wrapped 2026 — Offline Statement Wrapped](public/og-image.png)

| 1. Drop PDF (or Try Demo) | 2. Browse 9 Print Cards | 3. Toggle Stealth Mode | 4. Export 1080×1920 PNG |
| :---: | :---: | :---: | :---: |
| ![Step 1: Drop PDF or launch demo](marketing/tutorials/01-drop-pdf.png) | ![Step 2: Browse 9 story cards](marketing/tutorials/02-browse-cards.png) | ![Step 3: Hide exact figures with Stealth Mode](marketing/tutorials/03-stealth-mode.png) | ![Step 4: Export 1080x1920 PNG or share](marketing/tutorials/04-export-share.png) |

---

## The 10-Second Offline Trust Audit

Verify zero data exfiltration yourself in four steps:

1. Open [fintech-wrapped.vercel.app](https://fintech-wrapped.vercel.app) and open **DevTools → Network** (clear the log after initial page load).
2. Enable **Airplane Mode** (or toggle **Offline** in DevTools).
3. Drop your Moniepoint or OPay statement PDF (or launch a 1-click Demo).
4. Confirm **`0` outbound requests** and **`0 KB`** transmitted to any server.

### How Privacy Is Enforced in Code

- **Strict CSP Lock:** `connect-src 'none'; form-action 'none'` is enforced in both [`index.html`](index.html) and [`vercel.json`](vercel.json), blocking `fetch`, `XHR`, `WebSocket`, and beacon calls at the browser level.
- **Self-Contained Fonts:** All typography (`@fontsource/barlow-condensed`, `@fontsource/cormorant-garamond`, `@fontsource/commissioner`, `@fontsource/jetbrains-mono`) is bundled locally and preloaded in [`src/main.tsx`](src/main.tsx) — zero Google Fonts or external CDN requests.
- **Zero Telemetry:** No analytics scripts, cookies, localStorage persistence of statement data, or third-party trackers.
- **Isolated Web Worker:** `pdfjs-dist` parses the PDF buffer off the main thread inside [`src/workers/pdf.worker.ts`](src/workers/pdf.worker.ts) (`worker-src 'self' blob:`) with zero nested remote worker fetches.

---

## Supported Banks & Core Features

- **Moniepoint (Business & Personal):** Auto-detects layout variants, stitches transactions across page breaks in continuous `streamY` coordinates, computes all amounts in integer kobo, and falls back gracefully when Page 1 summary headers differ across app exports.
- **OPay (Dual-Section Wallet + OWealth Savings):** Parses mid-document `Wallet Account` → `Savings Account` section splits, deduplicates paired `Auto-save to OWealth Balance` / `Withdrawal and Payment` sweeps, tracks daily `OWealth Interest Earned`, and computes Peak Sapa from the combined liquid balance (`Wallet + Savings`) so `₦0.00` wallet auto-sweeps do not trigger false lows.
- **9 Editorial Print Cards:**
  1. **Intro** — Statement date range, parsed row count, and exact-kobo checksum badge.
  2. **Money Flow** — Net inflow vs. net outflow, net delta, and cross-wallet self-transfers.
  3. **The Taxman** — Thermal receipt breakdown for EMTL, Stamp Duty, VAT, Card/Account fees, and estimated bundled NIP fees.
  4. **High Tide vs. Low Tide** — Peak inflow month vs. lowest liquid balance point.
  5. **After-Hours Moves** — Late-night debit share and wildest transaction (`00:00–04:59 WAT`).
  6. **Leaderboard** — Top non-gateway outbound beneficiary and #1 inbound sponsor.
  7. **Telecom & Lifestyle** — MTN/Airtel/Glo airtime & data split, POS cashouts, and online checkouts.
  8. **Reversals / Peak Rhythm** — Rescued reversal totals when present, or busiest weekday and peak hour window.
  9. **Final Verdict** — Archetype classification (`Midnight Menace`, `Telecom Sponsor`, `POS Commander`, `Wallet Teleporter`, `CBN Taxpayer`, `OWealth Recycler`, `Volume Engine`, or `Smooth Operator`).
- **1-Tap Stealth Mode:** Masks Naira figures into blackout bars (`₦•,•••,•••`) and tier labels, redacts Card 4 trough dates to month-only, and buckets Card 5 late-night timestamps into 1-hour windows (e.g. `01:00–02:00 WAT`) in both the DOM player and exported PNGs.
- **Local `1080×1920` Poster Export:** Generates crisp vertical PNGs on-device via Canvas 2D ([`src/canvas/storyRenderer.ts`](src/canvas/storyRenderer.ts)) with native Web Share fallback ([`src/canvas/share.ts`](src/canvas/share.ts)).

---

## Architecture Overview

```text
PDF File (ArrayBuffer)
  -> Web Worker (pdfjs-dist)         [src/workers/pdf.worker.ts]
  -> Bank Auto-Detector              [src/adapters/detector.ts]
  -> Spatial Parser (integer kobo)   [src/adapters/{moniepoint,opay}/parser.ts]
  -> Analytics Engine                [src/core/analytics.ts]
  -> StoryPlayer UI + Canvas 2D PNG  [src/ui/StoryPlayer.tsx + src/canvas/storyRenderer.ts]
```

### Repository Layout

| Path | Responsibility |
| :--- | :--- |
| [`src/adapters/`](src/adapters/) | `BankAdapter` contract ([`types.ts`](src/adapters/types.ts)), Page 1 auto-detector ([`detector.ts`](src/adapters/detector.ts)), and bank parsers/classifiers for [`moniepoint/`](src/adapters/moniepoint/) and [`opay/`](src/adapters/opay/). |
| [`src/core/`](src/core/) | Worker PDF token extraction ([`pdfStream.ts`](src/core/pdfStream.ts)), integer kobo math ([`kobo.ts`](src/core/kobo.ts)), net-of-reversal analytics ([`analytics.ts`](src/core/analytics.ts)), copy & Stealth masking ([`copy.ts`](src/core/copy.ts)), demo fixtures ([`demoData.ts`](src/core/demoData.ts)), and strict-allowlist error scrubber ([`layoutScrubber.ts`](src/core/layoutScrubber.ts)). |
| [`src/workers/`](src/workers/) | Off-main-thread Web Worker pipeline ([`pdf.worker.ts`](src/workers/pdf.worker.ts)) and typed promise client ([`workerClient.ts`](src/workers/workerClient.ts)). |
| [`src/ui/`](src/ui/) | Editorial drop zone ([`DropZone.tsx`](src/ui/DropZone.tsx)), progress/checksum HUD ([`ParseProgress.tsx`](src/ui/ParseProgress.tsx)), interactive deck ([`StoryPlayer.tsx`](src/ui/StoryPlayer.tsx)), and 9 story cards under [`src/ui/cards/`](src/ui/cards/). |
| [`src/canvas/`](src/canvas/) | Native Canvas 2D `1080×1920` card renderer ([`storyRenderer.ts`](src/canvas/storyRenderer.ts)) and Web Share / PNG download helper ([`share.ts`](src/canvas/share.ts)). |
| [`scripts/`](scripts/) | Local PDF coordinate inspector ([`inspect-pdf.mjs`](scripts/inspect-pdf.mjs)) and Playwright tutorial generator ([`generate-tutorials.mjs`](scripts/generate-tutorials.mjs)). |
| [`tests/`](tests/) | Vitest suites ([`moniepoint.parser.test.ts`](tests/moniepoint.parser.test.ts), [`opay.parser.test.ts`](tests/opay.parser.test.ts), [`analytics.test.ts`](tests/analytics.test.ts)) backed by synthetic fixtures in [`tests/fixtures/`](tests/fixtures/). |

See [`PARSER_SPEC.md`](PARSER_SPEC.md) and [`ANALYTICS_SPEC.md`](ANALYTICS_SPEC.md) for the complete kobo-exact parsing and metric rules.

---

## Local Development

### Prerequisites

- **Node.js** (LTS recommended) and **npm**

### Commands

```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev

# Run the Vitest suite (20 tests across 3 files)
npm test

# Type-check and build production bundle into dist/
npm run build

# Preview the production build locally
npm run preview

# Regenerate 1080x1350 tutorial screenshots in marketing/tutorials/
# (requires npm run build first + local Chrome/Edge for playwright-core)
npm run tutorials
```

---

## Adding a New Bank (Kuda, PalmPay, GTBank, etc.)

> **ZERO-PII RULE:** **Never** attach real PDF bank statements, account numbers, personal names, transaction references, or real balances to GitHub Issues or Pull Requests. Contributions containing real customer data will be closed and purged.

### 1. Capture Scrubbed Layout Coordinates

Choose either safe local method:

- **In-app error scrubber:** Drop an unsupported statement PDF locally, then click **`Copy Anonymous Layout Info (No Data)`** in the error alert. [`scrubPageLayoutForDebug`](src/core/layoutScrubber.ts) reduces Page 1 tokens using a strict `SAFE_LAYOUT_KEYWORDS` allowlist, masking all numbers to `[NUM]` and unrecognized words to `[TEXT]`.
- **CLI inspector:** Run [`scripts/inspect-pdf.mjs`](scripts/inspect-pdf.mjs) locally to print `(x, y)` token positions for Pages 1–2 with 6+ digit numbers scrubbed to `[NUM]`:

```bash
node scripts/inspect-pdf.mjs ./statement.pdf [optionalPassword]
```

*(Note: inspect [`scripts/inspect-pdf.mjs`](scripts/inspect-pdf.mjs) output manually and mask any remaining personal names, emails, or addresses before sharing.)*

### 2. Implement the Adapter

1. Extend `BankId` in [`src/adapters/types.ts`](src/adapters/types.ts).
2. Create `src/adapters/<bank>/index.ts`, `parser.ts`, and `classifier.ts` implementing the [`BankAdapter`](src/adapters/types.ts) contract (`detect(page1Tokens)` and `parse(pages)`).
   - Store all currency fields in integer kobo via [`src/core/kobo.ts`](src/core/kobo.ts).
   - Emit `ParseChecksum` totals so the UI verifies parsed credits/debits against the statement's Page 1 summary.
3. Register the adapter in [`src/adapters/detector.ts`](src/adapters/detector.ts).
4. Add theme tokens/copy handling where needed in [`src/ui/cards/cardTypes.ts`](src/ui/cards/cardTypes.ts), [`src/core/copy.ts`](src/core/copy.ts), and [`src/canvas/storyRenderer.ts`](src/canvas/storyRenderer.ts).
5. Add a **100% synthetic** token fixture in `tests/fixtures/<bank>.synthetic.json` and parser tests in `tests/<bank>.parser.test.ts`, then run `npm test && npm run build`.

---

## Disclaimer & License

- **Disclaimer:** *Unofficial open-source community project. Not affiliated with, endorsed by, or connected to Moniepoint Microfinance Bank or OPay Digital Services Limited.*
- **License:** Declared as `ISC` in [`package.json`](package.json) (no separate `LICENSE` file is currently committed at the repository root).
