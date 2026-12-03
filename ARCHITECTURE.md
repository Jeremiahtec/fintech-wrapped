# Fintech Wrapped (NG) — System Architecture

## Core Invariant (Zero-Trust / Offline-First)
100% of PDF parsing, analytics, and PNG card rendering executes locally in the user's browser.
- **No backend API, no telemetry, no external font/asset fetches required at runtime.**
- Enforce strict CSP in `index.html`: `connect-src 'none';` (with self-hosted fonts in `/public/fonts`).
- Provide an **"Offline Verified"** badge using `navigator.onLine` + CSP explanation so users can test in Airplane Mode.

## Tech Stack
- **Build & UI:** Vite + React 19 + TypeScript (strict mode) + Tailwind CSS v4
- **PDF Engine:** `pdfjs-dist` executed exclusively inside a dedicated **Web Worker** (`src/workers/pdf.worker.ts`)
- **Card Exporter:** Native **HTML5 Canvas 2D API** (`1080x1920` crisp PNG export + Web Share API). Do NOT use `html-to-image` or `html2canvas` (breaks fonts/glassmorphism on iOS Safari).
- **Theme:** Dark mode by default, glassmorphic telemetry surfaces, dynamic bank accent palettes:
  - Moniepoint: `#0357EE` (Electric Blue) / `#00C2FF` (Cyan glow)
  - OPay (Phase 2): `#1DCF9F` (Emerald) / `#00E5A0`

## Directory Structure
```text
src/
├── adapters/
│   ├── types.ts                # Universal Transaction, StatementSummary, BankAdapter interfaces
│   ├── detector.ts             # Fingerprints Page 1 text to route to the right adapter
│   ├── moniepoint/
│   │   ├── parser.ts           # Spatial column calibration + streamY anchor stitching
│   │   ├── classifier.ts       # Reference-prefix taxonomy, reversals, self-transfers, gateways
│   │   └── index.ts
│   └── opay/                   # Phase 2 stub (pending OPay statement spatial dump)
├── core/
│   ├── pdfStream.ts            # Extracts raw (page, x, y, text) tokens + handles password errors
│   ├── analytics.ts            # Net-of-reversal aggregates, monthly curves, archetypes
│   ├── kobo.ts                 # Integer kobo math helpers (ZERO float currency arithmetic)
│   └── demoData.ts             # Realistic 1-click demo payload for instant preview
├── workers/
│   └── pdf.worker.ts           # Off-main-thread pipeline with progress events
├── canvas/
│   ├── storyRenderer.ts        # 1080x1920 PNG generator with Stealth Mode masking
│   └── share.ts                # Web Share API + fallback download
└── ui/
    ├── DropZone.tsx            # File drop + password modal + 1-click Demo button
    ├── ParseProgress.tsx       # Live page counter + checksum verification badge
    ├── StoryPlayer.tsx         # Instagram/Spotify-style tap-through dark story deck
    └── StealthToggle.tsx       # Global toggle masking exact Naira figures
```

## Execution Pipeline
File (ArrayBuffer)
  -> Web Worker (pdfjs-dist, emits `{ type: 'PROGRESS', page, totalPages }`)
  -> Password check (if `PasswordException`, emits `{ type: 'NEED_PASSWORD' }` and pauses)
  -> Adapter Detector (inspects Page 1 tokens)
  -> Adapter.parse(pages) -> `{ summary, transactions, checksum, warnings }`
  -> AnalyticsEngine.compute(parsed) -> `WrappedReport`
  -> Main Thread renders `StoryPlayer` + on-demand `Canvas` PNG export

## Strict Engineering Rules
- **All money is stored in integer kobo** (`₦1,010.00` -> `101000`). Format to Naira only at the UI/Canvas display boundary.
- **No main-thread parsing.** Statements can exceed 100+ pages / 10,000+ rows; keep main thread at 60fps.
- **Checksum badge is first-class.** Always display whether parsed totals matched the PDF's own Account Summary to the exact kobo.
