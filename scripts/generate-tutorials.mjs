import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const OUT_DIR = path.join(ROOT_DIR, 'marketing', 'tutorials');
const PREVIEW_PORT = 4179;
const BASE_URL = `http://localhost:${PREVIEW_PORT}/`;

function findBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Vite preview server at ${url}`);
}

function loadFontFaceCss() {
  const fontSpecs = [
    {
      family: 'Barlow Condensed',
      weight: 700,
      style: 'normal',
      file: 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2',
    },
    {
      family: 'Barlow Condensed',
      weight: 800,
      style: 'normal',
      file: 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2',
    },
    {
      family: 'Cormorant Garamond',
      weight: 500,
      style: 'normal',
      file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2',
    },
    {
      family: 'Cormorant Garamond',
      weight: 500,
      style: 'italic',
      file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2',
    },
    {
      family: 'Cormorant Garamond',
      weight: 600,
      style: 'italic',
      file: 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2',
    },
    {
      family: 'Commissioner',
      weight: 400,
      style: 'normal',
      file: 'node_modules/@fontsource/commissioner/files/commissioner-latin-400-normal.woff2',
    },
    {
      family: 'Commissioner',
      weight: 600,
      style: 'normal',
      file: 'node_modules/@fontsource/commissioner/files/commissioner-latin-600-normal.woff2',
    },
    {
      family: 'Commissioner',
      weight: 700,
      style: 'normal',
      file: 'node_modules/@fontsource/commissioner/files/commissioner-latin-700-normal.woff2',
    },
    {
      family: 'JetBrains Mono',
      weight: 500,
      style: 'normal',
      file: 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2',
    },
    {
      family: 'JetBrains Mono',
      weight: 700,
      style: 'normal',
      file: 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2',
    },
  ];

  return fontSpecs
    .map((spec) => {
      const fullPath = path.join(ROOT_DIR, spec.file);
      const b64 = fs.readFileSync(fullPath).toString('base64');
      return `@font-face {
        font-family: "${spec.family}";
        font-weight: ${spec.weight};
        font-style: ${spec.style};
        font-display: block;
        src: url("data:font/woff2;base64,${b64}") format("woff2");
      }`;
    })
    .join('\n');
}

async function getBoundingBoxRect(locator) {
  await locator.waitFor({ state: 'visible', timeout: 8000 });
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Target element had null boundingBox()');
  }
  return box;
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPosterHtml({
  fontCss,
  stepLabel,
  headline,
  subLine,
  subPill,
  screenshotBase64,
  highlights,
  sideContextCard,
}) {
  // Phone frame geometry inside 1080x1350 poster
  const PHONE_W = 416;
  const PHONE_H = Math.round(PHONE_W * (844 / 390)); // 900px
  const PHONE_LEFT = 64;
  const PHONE_TOP = subPill ? 326 : 302;
  const SCALE = PHONE_W / 390;

  const CALLOUT_LEFT = 552;
  const CALLOUT_W = 464;

  // Map DOM rects into 1080x1350 poster space & generate SVG highlight boxes + curved arrows
  const svgParts = [];
  const calloutHtmlParts = [];

  for (const h of highlights) {
    const hx = Math.round(PHONE_LEFT + h.rect.x * SCALE);
    const hy = Math.round(PHONE_TOP + h.rect.y * SCALE);
    const hw = Math.round(h.rect.width * SCALE);
    const hh = Math.round(h.rect.height * SCALE);

    // Highlight box + crisp corner ticks
    const tick = 10;
    svgParts.push(`
      <rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="rgba(230, 50, 24, 0.08)" stroke="#E63218" stroke-width="3" />
      <path d="M${hx - 4} ${hy + tick} V${hy - 4} H${hx + tick}" fill="none" stroke="#0F0F11" stroke-width="3" />
      <path d="M${hx + hw - tick} ${hy - 4} H${hx + hw + 4} V${hy + tick}" fill="none" stroke="#0F0F11" stroke-width="3" />
      <path d="M${hx - 4} ${hy + hh - tick} V${hy + hh + 4} H${hx + tick}" fill="none" stroke="#0F0F11" stroke-width="3" />
      <path d="M${hx + hw - tick} ${hy + hh + 4} H${hx + hw + 4} V${hy + hh - tick}" fill="none" stroke="#0F0F11" stroke-width="3" />
    `);

    const targetX = h.arrowEntry === 'bottom' ? Math.round(hx + hw / 2) : Math.round(hx + hw + 6);
    const targetY = h.arrowEntry === 'bottom' ? Math.round(hy + hh + 6) : Math.round(hy + hh / 2);
    const cardTop = h.calloutTop;
    const cardMidY = cardTop + 62;
    const startX = CALLOUT_LEFT - 4;
    const startY = cardMidY;

    const midX = Math.round((startX + targetX) / 2);
    // Keep bottom-entering curves cleanly below the phone bottom utility bar without touching adjacent buttons
    const ctrl1X = h.arrowEntry === 'bottom' ? Math.round(startX - 40) : midX;
    const ctrl1Y = h.arrowEntry === 'bottom' ? Math.round(Math.max(startY + 18, targetY + 34)) : startY + (h.curveBias ?? 0);
    const ctrl2X = h.arrowEntry === 'bottom' ? targetX : midX;
    const ctrl2Y = h.arrowEntry === 'bottom' ? Math.round(targetY + 46) : targetY + (h.curveBias ?? 0) * 0.5;

    svgParts.push(`
      <path
        d="M ${startX} ${startY} C ${ctrl1X} ${ctrl1Y}, ${ctrl2X} ${ctrl2Y}, ${targetX} ${targetY}"
        fill="none"
        stroke="#E63218"
        stroke-width="3.5"
        stroke-linecap="round"
        marker-end="url(#arrowhead)"
      />
      <circle cx="${startX}" cy="${startY}" r="5" fill="#0F0F11" />
    `);

    calloutHtmlParts.push(`
      <div class="callout-card" style="top: ${cardTop}px; left: ${CALLOUT_LEFT}px; width: ${CALLOUT_W}px;">
        <div class="callout-badge" style="background: ${h.badgeBg ?? '#E63218'}; color: #FFFFFF;">
          ${escapeHtml(h.badgeText)}
        </div>
        <div class="callout-title">${escapeHtml(h.title)}</div>
        <div class="callout-desc">${escapeHtml(h.description)}</div>
      </div>
    `);
  }

  const sideContextHtml = sideContextCard
    ? `<div class="side-context" style="top: ${sideContextCard.top}px; left: ${CALLOUT_LEFT}px; width: ${CALLOUT_W}px;">
         <div class="side-kicker">${escapeHtml(sideContextCard.kicker)}</div>
         <div class="side-body">${escapeHtml(sideContextCard.body)}</div>
       </div>`
    : '';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${fontCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    position: relative;
    width: 1080px;
    height: 1350px;
    overflow: hidden;
    background-color: #F3EFE6;
    color: #0F0F11;
    font-family: "Commissioner", sans-serif;
    border: 8px solid #0F0F11;
    background-image:
      linear-gradient(rgba(15, 15, 17, 0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(15, 15, 17, 0.055) 1px, transparent 1px);
    background-size: 36px 36px;
  }
  .grain {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.14;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.24'/%3E%3C/svg%3E");
    z-index: 40;
  }
  .header {
    position: relative;
    z-index: 10;
    padding: 36px 56px 0 56px;
  }
  .meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }
  .step-pill {
    display: inline-block;
    background: #0F0F11;
    color: #F3EFE6;
    padding: 7px 16px;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .brand-tag {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #484740;
    border: 2px solid #0F0F11;
    background: #FEFCF8;
    padding: 5px 12px;
  }
  h1 {
    font-family: "Barlow Condensed", sans-serif;
    font-weight: 800;
    font-size: 74px;
    line-height: 0.9;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    color: #0F0F11;
  }
  .subline {
    font-family: "Cormorant Garamond", serif;
    font-style: italic;
    font-weight: 600;
    font-size: 27px;
    line-height: 1.22;
    margin-top: 8px;
    color: #0F0F11;
  }
  .subpill {
    display: inline-block;
    margin-top: 12px;
    border: 2px solid #0F0F11;
    background: #FEFCF8;
    padding: 6px 14px;
    font-family: "JetBrains Mono", monospace;
    font-weight: 700;
    font-size: 12.5px;
    letter-spacing: 0.04em;
    color: #0F0F11;
  }
  .phone-frame {
    position: absolute;
    left: ${PHONE_LEFT}px;
    top: ${PHONE_TOP}px;
    width: ${PHONE_W}px;
    height: ${PHONE_H}px;
    border: 3px solid #0F0F11;
    background: #F3EFE6;
    box-shadow: 10px 10px 0 #0F0F11;
    overflow: hidden;
    z-index: 15;
  }
  .phone-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .overlay-svg {
    position: absolute;
    inset: 0;
    width: 1080px;
    height: 1350px;
    pointer-events: none;
    z-index: 30;
  }
  .callout-card {
    position: absolute;
    border: 3px solid #0F0F11;
    background: #FEFCF8;
    padding: 18px 20px;
    box-shadow: 7px 7px 0 #0F0F11;
    z-index: 25;
  }
  .callout-badge {
    display: inline-block;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-bottom: 10px;
    border: 2px solid #0F0F11;
  }
  .callout-title {
    font-family: "Barlow Condensed", sans-serif;
    font-weight: 800;
    font-size: 36px;
    line-height: 0.96;
    text-transform: uppercase;
    color: #0F0F11;
    margin-bottom: 8px;
  }
  .callout-desc {
    font-size: 16.5px;
    line-height: 1.4;
    font-weight: 600;
    color: #484740;
  }
  .side-context {
    position: absolute;
    border: 2px dashed #0F0F11;
    background: #F3EFE6;
    padding: 16px 20px;
    z-index: 20;
  }
  .side-kicker {
    font-family: "JetBrains Mono", monospace;
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #0047FF;
    margin-bottom: 6px;
  }
  .side-body {
    font-size: 15px;
    line-height: 1.42;
    font-weight: 600;
    color: #0F0F11;
  }
  .footer {
    position: absolute;
    left: 56px;
    right: 56px;
    bottom: 26px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 2px solid #0F0F11;
    padding-top: 14px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #484740;
    z-index: 20;
  }
</style>
</head>
<body>
  <div class="grain"></div>
  <header class="header">
    <div class="meta-row">
      <span class="step-pill">${escapeHtml(stepLabel)}</span>
      <span class="brand-tag">MONIEPOINT &amp; OPAY WRAPPED // 2026</span>
    </div>
    <h1>${escapeHtml(headline)}</h1>
    <p class="subline">${escapeHtml(subLine)}</p>
    ${subPill ? `<div class="subpill">${escapeHtml(subPill)}</div>` : ''}
  </header>

  <div class="phone-frame">
    <img src="data:image/png;base64,${screenshotBase64}" alt="Mobile UI capture" />
  </div>

  ${sideContextHtml}
  ${calloutHtmlParts.join('\n')}

  <svg class="overlay-svg" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="arrowhead" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto">
        <polygon points="0 0, 10 4, 0 8" fill="#E63218" />
      </marker>
    </defs>
    ${svgParts.join('\n')}
  </svg>

  <footer class="footer">
    <span>ZERO UPLOADS • RUNS ON YOUR DEVICE • WORKS ONLINE OR IN AIRPLANE MODE</span>
    <span style="color: #E63218;">EDITION 2026</span>
  </footer>
</body>
</html>`;
}

async function run() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run "npm run build" before "npm run tutorials".');
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const previewProc = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PREVIEW_PORT), '--strictPort'],
    { cwd: ROOT_DIR, stdio: 'ignore' },
  );

  let browser;
  try {
    await waitForServer(BASE_URL);
    const executablePath = findBrowserExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    const fontCss = loadFontFaceCss();

    // 1. Capture live mobile app frames (390x844 @ 2x DPR) using Demo Data only
    const captureContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const page = await captureContext.newPage();

    const slidesData = [];

    // --- SLIDE 01: Landing Screen ---
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);

    const dropSlabRect = await getBoundingBoxRect(
      page.locator('article', { hasText: 'DROP YOUR MONIEPOINT OR OPAY PDF' }),
    );
    const slide1Shot = (await page.screenshot({ type: 'png' })).toString('base64');

    slidesData.push({
      fileName: '01-drop-pdf.png',
      stepLabel: 'STEP 01 / 04',
      headline: 'DROP YOUR PDF STATEMENT.',
      subLine: 'Auto-detects Moniepoint & OPay statements — works 100% locally in Airplane Mode.',
      subPill: 'MONIEPOINT: HISTORY → EXPORT → STANDARD PDF  •  OPAY: TRANSACTIONS → STATEMENT PDF',
      screenshotBase64: slide1Shot,
      highlights: [
        {
          rect: dropSlabRect,
          calloutTop: 640,
          badgeText: '1. LOCAL PDF INPUT',
          badgeBg: '#0047FF',
          title: 'TAP TO UPLOAD OR DROP HERE',
          description:
            'Zero files ever leave your phone. Password-locked PDFs unlock locally.',
          curveBias: -15,
        },
      ],
      sideContextCard: {
        top: 390,
        kicker: '100% PRIVATE BY DESIGN',
        body: 'Built local-first. Works online or even if you flip on Airplane Mode first.',
      },
    });

    // --- SLIDE 02: Browse Cards (Moniepoint Demo Card 03 Thermal Receipt) ---
    await page.locator('button', { hasText: 'MONIEPOINT DEMO' }).click();
    await page.locator('button[aria-label="Pause story timer"]').click();
    await page.locator('button[aria-label^="Go to card 3"]').click();
    await page.waitForTimeout(550);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);

    const progressStripRect = await getBoundingBoxRect(page.locator('div.grid.grid-cols-9').first());
    const receiptRect = await getBoundingBoxRect(
      page.locator('article', { hasText: 'PAID TO CBN' }).first(),
    );
    const slide2Shot = (await page.screenshot({ type: 'png' })).toString('base64');

    slidesData.push({
      fileName: '02-browse-cards.png',
      stepLabel: 'STEP 02 / 04',
      headline: 'SWIPE THROUGH 9 RECEIPTS.',
      subLine: 'Tap card edges to skip, hold anywhere to pause, or audit every levy down to the kobo.',
      subPill: null,
      screenshotBase64: slide2Shot,
      highlights: [
        {
          rect: progressStripRect,
          calloutTop: 335,
          badgeText: 'NAVIGATE STORY',
          badgeBg: '#0F0F11',
          title: 'HOLD TO PAUSE • TAP EDGES',
          description:
            '9 interactive slides covering Money Flow, Taxman Levies, Peak Sapa, Midnight Spend & Archetype.',
          curveBias: 15,
        },
        {
          rect: receiptRect,
          calloutTop: 680,
          badgeText: 'STATUTORY AUDIT',
          badgeBg: '#E63218',
          title: 'EXACT KOBO BREAKDOWN',
          description:
            'Separates confirmed EMTL, Stamp Duty & VAT from estimated transfer fees on a thermal print receipt.',
          curveBias: -15,
        },
      ],
      sideContextCard: null,
    });

    // --- SLIDE 03: Stealth Mode (Card 09 Final Archetype + Stealth ON) ---
    await page.locator('button[aria-label^="Go to card 9"]').click();
    await page.waitForTimeout(550);
    await page.locator('button', { hasText: /Stealth Mode/i }).click();
    await page.waitForTimeout(350);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);

    const stealthToggleRect = await getBoundingBoxRect(
      page.locator('button', { hasText: /Stealth: ON/i }),
    );
    const redactedStatRect = await getBoundingBoxRect(
      page.locator('span[aria-label="Redacted amount"]').first(),
    );
    const slide3Shot = (await page.screenshot({ type: 'png' })).toString('base64');

    slidesData.push({
      fileName: '03-stealth-mode.png',
      stepLabel: 'STEP 03 / 04',
      headline: 'HIDE EXACT FIGURES IN 1 TAP.',
      subLine: 'Masks sensitive Naira balances into stealth tiers while keeping roasts and counts intact.',
      subPill: null,
      screenshotBase64: slide3Shot,
      highlights: [
        {
          rect: redactedStatRect,
          calloutTop: 640,
          badgeText: '1. BLACKOUT MODE',
          badgeBg: '#0F0F11',
          title: 'REDACTS NAIRA FIGURES',
          description:
            'Balances and Silent Bills turn into blackout ₦•,••• bars across every card and exported PNG.',
          curveBias: 10,
        },
        {
          rect: stealthToggleRect,
          calloutTop: 1055,
          arrowEntry: 'bottom',
          badgeText: '2. ONE-TAP TOGGLE',
          badgeBg: '#E63218',
          title: 'FLIP STEALTH ON OR OFF',
          description:
            'Safe to post publicly on WhatsApp Status, X, or IG Stories without exposing real balances.',
        },
      ],
      sideContextCard: null,
    });

    // --- SLIDE 04: Export & Share (OPay Demo Card 02 OWealth Auto-Sweep Log) ---
    await page.locator('button', { hasText: /Stealth: ON/i }).click();
    await page.locator('button', { hasText: 'NEW PDF' }).click();
    await page.waitForTimeout(250);
    await page.locator('button', { hasText: 'OPAY DEMO' }).click();
    await page.locator('button[aria-label="Pause story timer"]').click();
    await page.locator('button[aria-label^="Go to card 2"]').click();
    await page.waitForTimeout(550);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);

    const downloadRect = await getBoundingBoxRect(page.locator('button', { hasText: 'Download PNG' }));
    const shareRect = await getBoundingBoxRect(page.locator('button', { hasText: 'Share' }));
    const exportGroupRect = {
      x: Math.min(downloadRect.x, shareRect.x) - 4,
      y: Math.min(downloadRect.y, shareRect.y) - 4,
      width:
        Math.max(downloadRect.x + downloadRect.width, shareRect.x + shareRect.width) -
        Math.min(downloadRect.x, shareRect.x) +
        8,
      height:
        Math.max(downloadRect.y + downloadRect.height, shareRect.y + shareRect.height) -
        Math.min(downloadRect.y, shareRect.y) +
        8,
    };
    const slide4Shot = (await page.screenshot({ type: 'png' })).toString('base64');

    slidesData.push({
      fileName: '04-export-share.png',
      stepLabel: 'STEP 04 / 04',
      headline: 'EXPORT CRISP 9:16 POSTERS.',
      subLine: 'Ready for WhatsApp Status, X, and IG Stories in one tap.',
      subPill: null,
      screenshotBase64: slide4Shot,
      highlights: [
        {
          rect: exportGroupRect,
          calloutTop: 840,
          badgeText: 'PRINT-READY EXPORT',
          badgeBg: '#00A86B',
          title: 'SAVES 1080×1920 PNG',
          description:
            'Downloads sharp vertical posters matching Cobalt (Moniepoint) or Emerald OWealth (OPay) themes.',
          curveBias: -10,
        },
      ],
      sideContextCard: {
        top: 430,
        kicker: 'OPAY + OWEALTH READY',
        body: 'Auto-sweeps between Wallet and OWealth are deduplicated cleanly so your flow stays accurate.',
      },
    });

    await captureContext.close();

    // 2. Composite all 4 1080x1350 PNG tutorial slides
    const posterContext = await browser.newContext({
      viewport: { width: 1080, height: 1350 },
      deviceScaleFactor: 1,
    });
    const posterPage = await posterContext.newPage();

    for (const slide of slidesData) {
      const html = buildPosterHtml({
        fontCss,
        ...slide,
      });
      await posterPage.setContent(html, { waitUntil: 'load' });
      await posterPage.evaluate(() => document.fonts.ready);
      await posterPage.waitForTimeout(100);
      const outPath = path.join(OUT_DIR, slide.fileName);
      await posterPage.screenshot({ path: outPath, type: 'png' });
      console.log(`Generated ${path.relative(ROOT_DIR, outPath)}`);
    }

    await posterContext.close();
  } finally {
    if (browser) {
      await browser.close();
    }
    previewProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
