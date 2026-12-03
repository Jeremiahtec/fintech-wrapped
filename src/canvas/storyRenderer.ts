import type { WrappedReport } from '../core/analytics.ts';
import { getWrappedCopy } from '../core/copy.ts';
import { formatKoboToNaira } from '../core/kobo.ts';

export type StoryCardId =
  | 'INTRO'
  | 'FLOW'
  | 'TAXMAN'
  | 'BALLER_SAPA'
  | 'MIDNIGHT'
  | 'LEADERBOARD'
  | 'LIFESTYLE'
  | 'SURVIVAL_CADENCE'
  | 'ARCHETYPE';

export interface StorySlide {
  id: StoryCardId;
  kicker: string;
  title: string;
}

export function getStorySlides(report: WrappedReport): StorySlide[] {
  const copy = getWrappedCopy(report, false);
  return [
    { id: 'INTRO', kicker: copy.intro.kicker, title: copy.intro.headline },
    { id: 'FLOW', kicker: copy.flow.kicker, title: copy.flow.headline },
    { id: 'TAXMAN', kicker: copy.taxman.kicker, title: copy.taxman.headline },
    { id: 'BALLER_SAPA', kicker: copy.ballerSapa.kicker, title: copy.ballerSapa.headline },
    { id: 'MIDNIGHT', kicker: copy.midnight.kicker, title: copy.midnight.headline },
    { id: 'LEADERBOARD', kicker: copy.leaderboard.kicker, title: copy.leaderboard.headline },
    { id: 'LIFESTYLE', kicker: copy.lifestyle.kicker, title: copy.lifestyle.headline },
    {
      id: 'SURVIVAL_CADENCE',
      kicker: copy.reversalsOrRhythm.kicker,
      title: copy.reversalsOrRhythm.headline,
    },
    { id: 'ARCHETYPE', kicker: `2026 ARCHETYPE • ${copy.archetype.badge}`, title: copy.archetype.title },
  ];
}

// Stitch Print Palette
const INK = '#0F0F11';
const BONE = '#F3EFE6';
const BONE_BRIGHT = '#FEFCF8';
const BONE_DIM = '#E6E2D9';
const COBALT = '#0047FF';
const COBALT_DARK = '#00228A';
const COBALT_TINT = '#DDE1FF';
const EMERALD = '#00A86B';
const EMERALD_DARK = '#007348';
const EMERALD_TINT = '#D6F5E7';
const EMERALD_WATERMARK = '#008F5B';
const RED = '#E63218';
const RED_TINT = '#FFEDE9';
const MUTED = '#484740';
const INK_BORDER = '#31302B';

const FONT_DISPLAY = '"Barlow Condensed", ui-sans-serif, sans-serif';
const FONT_EDITORIAL = '"Cormorant Garamond", Georgia, serif';
const FONT_BODY = '"Commissioner", ui-sans-serif, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

function firstNameOnly(name: string | null): string {
  if (!name) return 'N/A';
  return name.trim().split(/\s+/)[0] ?? name;
}

function fmtMoney(kobo: number, stealth: boolean, compact = false): string {
  return formatKoboToNaira(kobo, { stealth, compact });
}

function drawHardBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke = INK,
  strokeWidth = 3,
  shadowColor?: string,
  shadowOffset = 10,
): void {
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    ctx.fillRect(x + shadowOffset, y + shadowOffset, w, h);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.strokeRect(x, y, w, h);
  }
}

function drawStampBadge(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fg: string,
  bg: string,
  border?: string,
): number {
  ctx.font = `700 22px ${FONT_BODY}`;
  const padX = 22;
  const h = 48;
  const w = Math.ceil(ctx.measureText(text).width) + padX * 2;
  drawHardBox(ctx, x, y, w, h, bg, border ?? bg, border ? 3 : 0);
  ctx.fillStyle = fg;
  ctx.fillText(text, x + padX, y + 32);
  return w;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  let count = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      count++;
      if (count >= maxLines) {
        ctx.fillText(`${line}…`, x, currY);
        return currY + lineHeight;
      }
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function fitTextLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  weight: number,
  startPx: number,
  minPx: number,
  family: string,
  style = 'normal',
): void {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${style} ${weight} ${px}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  ctx.font = `${style} ${weight} ${px}px ${family}`;
  ctx.fillText(text, x, y);
}

function splitHeadlineLines(headline: string): string[] {
  const words = headline.trim().toUpperCase().split(/\s+/);
  if (words.length <= 2) return [words.join(' ')];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

function drawPrintGrid(ctx: CanvasRenderingContext2D, width: number, height: number, stroke = 'rgba(15, 15, 17, 0.08)'): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPaperGrainOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const tctx = tile.getContext('2d');
  if (!tctx) return;

  const img = tctx.createImageData(160, 160);
  const d = img.data;
  let seed = 2026;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = seed & 0xff;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 12;
  }
  tctx.putImageData(img, 0, 0);

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawCardHeader(
  ctx: CanvasRenderingContext2D,
  kicker: string,
  indexNum: number,
  headlineLines: string[],
  stampBg: string,
  stampFg: string,
  titleColor: string,
  indexBg = INK,
  indexFg = BONE,
): number {
  ctx.font = `700 20px ${FONT_BODY}`;
  const indexText = `${String(indexNum).padStart(2, '0')} / 09`;
  const idxW = Math.ceil(ctx.measureText(indexText).width) + 36;
  drawHardBox(ctx, 996 - idxW, 84, idxW, 48, indexBg, indexBg, 0);
  ctx.fillStyle = indexFg;
  ctx.fillText(indexText, 996 - idxW + 18, 115);

  const maxKickerW = 996 - idxW - 104;
  ctx.font = `700 20px ${FONT_BODY}`;
  const kickerW = Math.min(maxKickerW, Math.ceil(ctx.measureText(kicker).width) + 40);
  drawHardBox(ctx, 84, 84, kickerW, 48, stampBg, stampBg, 0);
  ctx.fillStyle = stampFg;
  fitTextLine(ctx, kicker, 104, 115, kickerW - 40, 700, 20, 14, FONT_BODY);

  let y = 264;
  ctx.fillStyle = titleColor;
  for (const line of headlineLines) {
    fitTextLine(ctx, line.toUpperCase(), 84, y, 912, 800, 112, 68, FONT_DISPLAY);
    y += 108;
  }
  return y;
}

function drawBarcode(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 3, color = INK): void {
  const bars: Array<[number, number]> = [
    [0, 3],
    [5, 1],
    [8, 4],
    [15, 2],
    [20, 1],
    [24, 5],
    [32, 2],
    [37, 1],
    [41, 3],
    [47, 2],
    [52, 4],
    [59, 1],
    [63, 3],
    [69, 2],
    [74, 5],
    [82, 1],
    [86, 3],
    [92, 2],
    [97, 4],
    [104, 2],
    [109, 1],
    [113, 3],
    [119, 2],
    [124, 4],
  ];
  ctx.fillStyle = color;
  for (const [bx, bw] of bars) {
    ctx.fillRect(x + bx * scale, y, bw * scale, 64);
  }
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.allSettled([
    document.fonts.load(`800 88px ${FONT_DISPLAY}`),
    document.fonts.load(`700 40px ${FONT_DISPLAY}`),
    document.fonts.load(`italic 500 36px ${FONT_EDITORIAL}`),
    document.fonts.load(`700 28px ${FONT_BODY}`),
    document.fonts.load(`400 28px ${FONT_BODY}`),
  ]);
  await document.fonts.ready;
}

export async function renderStoryCardToPngBlob(
  report: WrappedReport,
  cardId: StoryCardId,
  stealth: boolean,
): Promise<Blob> {
  await ensureFontsReady();

  const copy = getWrappedCopy(report, stealth);
  const isOpay = report.summary.bank === 'opay';
  const ACCENT = isOpay ? EMERALD : COBALT;
  const ACCENT_DARK = isOpay ? EMERALD_DARK : COBALT_DARK;
  const ACCENT_TINT = isOpay ? EMERALD_TINT : COBALT_TINT;
  const BANK_TAG = isOpay ? 'OPAY' : 'MONIEPOINT';

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isLightPoster =
    cardId === 'INTRO' ||
    cardId === 'BALLER_SAPA' ||
    cardId === 'LEADERBOARD' ||
    cardId === 'ARCHETYPE';

  // Card-specific Stitch Print Poster layouts
  if (cardId === 'INTRO') {
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, width, height);
    drawPrintGrid(ctx, width, height);

    // Oversized faint 2026 watermark
    ctx.save();
    ctx.fillStyle = BONE_DIM;
    ctx.font = `800 340px ${FONT_DISPLAY}`;
    ctx.fillText('2026', 320, 470);
    ctx.restore();

    const afterH = drawCardHeader(
      ctx,
      copy.intro.kicker,
      1,
      splitHeadlineLines(copy.intro.headline),
      INK,
      BONE,
      INK,
    );

    const holder = stealth
      ? firstNameOnly(report.summary.accountHolderName)
      : report.summary.accountHolderName;
    ctx.fillStyle = ACCENT;
    fitTextLine(ctx, holder.toUpperCase(), 84, afterH + 22, 912, 700, 42, 26, FONT_DISPLAY);

    ctx.fillStyle = INK;
    ctx.font = `italic 500 42px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.intro.subCopy, 84, afterH + 92, 912, 56, 3);

    // 2-Cell Hard Hairline Ledger
    const gy = 980;
    drawHardBox(ctx, 84, gy, 456, 260, BONE_BRIGHT, INK, 4, INK, 12);
    drawHardBox(ctx, 540, gy, 456, 260, BONE_BRIGHT, INK, 4, INK, 12);
    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('RAW LEDGER ROWS', 124, gy + 64);
    ctx.fillText('NET ACTIVE TXNS', 580, gy + 64);
    ctx.fillStyle = INK;
    ctx.font = `800 92px ${FONT_DISPLAY}`;
    ctx.fillText(report.totalRawTxCount.toLocaleString('en-NG'), 124, gy + 188);
    ctx.fillStyle = ACCENT;
    ctx.fillText(report.activeTxCount.toLocaleString('en-NG'), 580, gy + 188);

    // Status Stamp Bar
    const introWarning = !report.checksum.matchesSummary && report.checksum.summaryFound !== false;
    const introStatusLabel = report.checksum.matchesSummary
      ? '100% CHECKSUM VERIFIED • LOCAL'
      : report.checksum.summaryFound === false
        ? 'PARSED LOCALLY • ZERO UPLOADS'
        : copy.intro.statusPill;
    drawHardBox(
      ctx,
      84,
      1300,
      912,
      104,
      introWarning ? RED : INK,
      INK,
      4,
    );
    ctx.fillStyle = BONE;
    fitTextLine(ctx, introStatusLabel, 124, 1364, 620, 700, 24, 18, FONT_BODY);
    ctx.fillStyle = ACCENT_TINT;
    ctx.font = `700 22px ${FONT_BODY}`;
    const zeroLabel = '0 KB UPLOADED';
    ctx.fillText(zeroLabel, 956 - ctx.measureText(zeroLabel).width, 1364);
  } else if (cardId === 'FLOW' && isOpay) {
    ctx.fillStyle = EMERALD;
    ctx.fillRect(0, 0, width, height);

    // Cropped Emerald OWEALTH Watermark
    ctx.save();
    ctx.fillStyle = EMERALD_WATERMARK;
    ctx.font = `800 280px ${FONT_DISPLAY}`;
    ctx.fillText('OWEALTH', 180, 480);
    ctx.restore();

    drawCardHeader(ctx, copy.flow.kicker, 2, [], INK, BONE, '#FFFFFF');

    // Massive Stacked Figures: IN white, OUT ink black
    ctx.fillStyle = '#FFFFFF';
    fitTextLine(ctx, `${fmtMoney(report.netInflowKobo, stealth, true)} IN.`, 84, 340, 912, 800, 124, 68, FONT_DISPLAY);
    ctx.fillStyle = INK;
    fitTextLine(ctx, `${fmtMoney(report.netSpendKobo, stealth, true)} OUT.`, 84, 464, 912, 800, 124, 68, FONT_DISPLAY);

    // Split Velocity Ratio Bar (Ink Black / Warm Bone)
    const totalMoved = Math.max(report.netInflowKobo + report.netSpendKobo, 1);
    const inRatio = Math.max(0.18, Math.min(0.82, report.netInflowKobo / totalMoved));
    const velocityPct = report.netInflowKobo > 0 ? Math.round((report.netSpendKobo / report.netInflowKobo) * 100) : 100;

    drawHardBox(ctx, 84, 576, 912, 54, BONE, INK, 4);
    const splitW = Math.round(912 * inRatio);
    ctx.fillStyle = INK;
    ctx.fillRect(84, 576, splitW, 54);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(84 + splitW, 576);
    ctx.lineTo(84 + splitW, 630);
    ctx.stroke();

    ctx.fillStyle = BONE;
    ctx.font = `700 24px ${FONT_BODY}`;
    ctx.fillText(`NET FLOW: ${fmtMoney(report.netFlowDeltaKobo, stealth, true)}`, 84, 678);
    drawStampBadge(ctx, `${velocityPct}% VELOCITY`, 750, 642, '#FFFFFF', EMERALD_DARK);

    // Tilted OWealth Auto-Sweep Physical Ticket
    ctx.save();
    ctx.translate(540, 1080);
    ctx.rotate(-0.022);
    const lw = 890;
    const lh = 520;
    const lx = -lw / 2;
    const ly = -lh / 2;
    drawHardBox(ctx, lx, ly, lw, lh, BONE, INK, 4, INK, 14);

    ctx.fillStyle = INK;
    ctx.font = `700 38px ${FONT_DISPLAY}`;
    ctx.fillText('OWEALTH AUTO-SWEEP LOG', lx + 44, ly + 74);
    ctx.fillStyle = EMERALD_DARK;
    ctx.font = `700 20px ${FONT_BODY}`;
    const dedupeTag = 'DUAL-LEDGER DEDUPED';
    ctx.fillText(dedupeTag, lx + lw - 44 - ctx.measureText(dedupeTag).width, ly + 72);

    ctx.fillStyle = INK;
    ctx.fillRect(lx + 44, ly + 98, lw - 88, 4);

    ctx.fillStyle = MUTED;
    ctx.font = `600 26px ${FONT_BODY}`;
    ctx.fillText('INTERNAL SWEEPS EXCLUDED', lx + 44, ly + 172);
    ctx.fillText('DAILY INTEREST EARNED', lx + 44, ly + 252);

    const sweepVal = `${report.owealth.sweepCount.toLocaleString('en-NG')}× (${fmtMoney(report.owealth.sweepVolumeKobo, stealth, true)})`;
    ctx.fillStyle = INK;
    ctx.font = `700 28px ${FONT_BODY}`;
    ctx.fillText(sweepVal, lx + lw - 44 - ctx.measureText(sweepVal).width, ly + 172);

    const intVal = `${report.owealth.interestDaysCount.toLocaleString('en-NG')} DAYS (+${fmtMoney(report.owealth.totalInterestEarnedKobo, stealth)})`;
    ctx.fillStyle = EMERALD_DARK;
    ctx.font = `700 28px ${FONT_BODY}`;
    ctx.fillText(intVal, lx + lw - 44 - ctx.measureText(intVal).width, ly + 252);

    // Dashed bottom line + ZERO IDLE NAIRA Stamp
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx + 44, ly + 332);
    ctx.lineTo(lx + lw - 44, ly + 332);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText(`SELF-TRANSFERS EXCLUDED: ${report.selfTransferCount}×`, lx + 44, ly + 420);

    ctx.save();
    ctx.translate(lx + lw - 190, ly + 412);
    ctx.rotate(-0.11);
    ctx.strokeStyle = EMERALD_DARK;
    ctx.lineWidth = 5;
    ctx.strokeRect(-150, -34, 300, 68);
    ctx.fillStyle = EMERALD_DARK;
    ctx.font = `800 32px ${FONT_DISPLAY}`;
    const zLabel = 'ZERO IDLE NAIRA';
    ctx.fillText(zLabel, -ctx.measureText(zLabel).width / 2, 11);
    ctx.restore();

    ctx.restore();

    // Bottom Deadpan Editorial Punchline
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `italic 500 44px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.flow.subCopy, 84, 1520, 912, 56, 3);
  } else if (cardId === 'FLOW') {
    ctx.fillStyle = COBALT;
    ctx.fillRect(0, 0, width, height);

    const afterH = drawCardHeader(
      ctx,
      copy.flow.kicker,
      2,
      splitHeadlineLines(copy.flow.headline),
      INK,
      BONE,
      '#FFFFFF',
    );
    ctx.fillStyle = COBALT_TINT;
    ctx.font = `italic 500 40px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.flow.subCopy, 84, afterH + 16, 912, 52, 2);

    const maxK = Math.max(report.netInflowKobo, report.netSpendKobo, 1);
    const inW = Math.max(120, Math.round((report.netInflowKobo / maxK) * 912));
    const outW = Math.max(120, Math.round((report.netSpendKobo / maxK) * 912));

    // Inflow block
    ctx.fillStyle = BONE;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('NET INFLOW (EXCL. REVERSALS & SELF)', 84, 680);
    drawHardBox(ctx, 84, 704, 912, 42, COBALT_DARK, BONE, 3);
    ctx.fillStyle = BONE;
    ctx.fillRect(84, 704, inW, 42);
    ctx.fillStyle = '#FFFFFF';
    fitTextLine(ctx, fmtMoney(report.netInflowKobo, stealth), 84, 832, 912, 800, 86, 48, FONT_DISPLAY);

    // Outflow block
    ctx.fillStyle = COBALT_TINT;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('NET OUTFLOW (TRUE SPEND)', 84, 940);
    drawHardBox(ctx, 84, 964, 912, 42, COBALT_DARK, BONE, 3);
    ctx.fillStyle = COBALT_TINT;
    ctx.fillRect(84, 964, outW, 42);
    ctx.fillStyle = COBALT_TINT;
    fitTextLine(ctx, fmtMoney(report.netSpendKobo, stealth), 84, 1092, 912, 800, 86, 48, FONT_DISPLAY);

    // Bottom Print Ledger Slab
    drawHardBox(ctx, 84, 1230, 912, 310, BONE_BRIGHT, INK, 4, INK, 12);
    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('NET DELTA', 128, 1300);
    ctx.fillStyle = INK;
    fitTextLine(ctx, fmtMoney(report.netFlowDeltaKobo, stealth), 128, 1378, 824, 800, 68, 40, FONT_DISPLAY);

    if (copy.flow.selfTransferFootnote) {
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(128, 1418);
      ctx.lineTo(952, 1418);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = MUTED;
      ctx.font = `600 26px ${FONT_BODY}`;
      drawWrappedText(ctx, copy.flow.selfTransferFootnote, 128, 1465, 824, 36, 2);
    }
  } else if (cardId === 'TAXMAN') {
    // Stitch Vermilion Card 3 Verbatim
    ctx.fillStyle = RED;
    ctx.fillRect(0, 0, width, height);

    // Giant Faint CBN Watermark
    ctx.save();
    ctx.fillStyle = 'rgba(15, 15, 17, 0.14)';
    ctx.font = `800 440px ${FONT_DISPLAY}`;
    const cbnW = ctx.measureText('CBN').width;
    ctx.fillText('CBN', (width - cbnW) / 2, 540);
    ctx.restore();

    drawCardHeader(ctx, copy.taxman.kicker, 3, [], INK, BONE, '#FFFFFF');

    // Centerpiece: Tilted Off-White Thermal Receipt with Serrated Zig-Zag Top & Bottom
    ctx.save();
    ctx.translate(540, 880);
    ctx.rotate(-0.032);

    const rw = 780;
    const rh = 1040;
    const left = -rw / 2;
    const top = -rh / 2;

    const buildReceiptPath = (ox = 0, oy = 0) => {
      ctx.beginPath();
      ctx.moveTo(left + ox, top + oy);
      const step = 26;
      for (let x = left; x < left + rw; x += step) {
        ctx.lineTo(x + step / 2 + ox, top - 16 + oy);
        ctx.lineTo(x + step + ox, top + oy);
      }
      ctx.lineTo(left + rw + ox, top + rh + oy);
      for (let x = left + rw; x > left; x -= step) {
        ctx.lineTo(x - step / 2 + ox, top + rh + 16 + oy);
        ctx.lineTo(x - step + ox, top + rh + oy);
      }
      ctx.closePath();
    };

    // Hard ink offset shadow
    ctx.fillStyle = INK;
    buildReceiptPath(14, 14);
    ctx.fill();

    // Receipt body
    ctx.fillStyle = BONE_BRIGHT;
    buildReceiptPath(0, 0);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Receipt Header
    ctx.fillStyle = INK;
    ctx.font = `700 38px ${FONT_DISPLAY}`;
    ctx.fillText(`${BANK_TAG} // 2026`, left + 48, top + 84);
    ctx.fillStyle = MUTED;
    ctx.font = `700 20px ${FONT_BODY}`;
    const refStr = 'REF #NG-CBN';
    ctx.fillText(refStr, left + rw - 48 - ctx.measureText(refStr).width, top + 82);

    ctx.fillStyle = INK;
    ctx.fillRect(left + 48, top + 112, rw - 96, 4);

    // Line items
    const taxRows: Array<[string, string]> = [
      [`EMTL LEVIES (${report.emtlCount}×)`, fmtMoney(report.emtlKobo, stealth)],
      [`STAMP DUTY (${report.stampDutyCount}×)`, fmtMoney(report.stampDutyKobo, stealth)],
      [`VAT ON TRANSFERS (${report.vatCount}×)`, fmtMoney(report.vatKobo, stealth)],
      [`EST. BUNDLED FEES (${report.bundledTransferFeeCount}×)`, fmtMoney(report.estimatedBundledFeesKobo, stealth)],
    ];

    let ty = top + 190;
    for (const [label, val] of taxRows) {
      ctx.fillStyle = MUTED;
      ctx.font = `400 28px ${FONT_BODY}`;
      ctx.fillText(label, left + 48, ty);
      ctx.fillStyle = INK;
      ctx.font = `600 28px ${FONT_BODY}`;
      const vw = ctx.measureText(val).width;
      ctx.fillText(val, left + rw - 48 - vw, ty);
      ty += 82;
    }

    // Dashed Thermal Fold
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(left + 48, top + 560);
    ctx.lineTo(left + rw - 48, top + 560);
    ctx.stroke();
    ctx.setLineDash([]);

    // Total Silent Bill
    ctx.fillStyle = INK;
    ctx.font = `700 32px ${FONT_DISPLAY}`;
    ctx.fillText(copy.taxman.headline, left + 48, top + 645);
    fitTextLine(
      ctx,
      fmtMoney(report.confirmedChargesKobo, stealth),
      left + 48,
      top + 735,
      rw - 96,
      800,
      78,
      44,
      FONT_DISPLAY,
    );

    // Distressed Rotated Red Rubber Stamp: PAID TO CBN
    ctx.save();
    ctx.translate(left + rw - 210, top + 890);
    ctx.rotate(-0.11);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 6;
    ctx.strokeRect(-140, -38, 280, 76);
    ctx.fillStyle = RED;
    ctx.font = `800 38px ${FONT_DISPLAY}`;
    const stampW = ctx.measureText(copy.taxman.receiptStamp).width;
    ctx.fillText(copy.taxman.receiptStamp, -stampW / 2, 13);
    ctx.restore();

    ctx.restore();

    // Bottom Deadpan Editorial Punchline
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 54px ${FONT_DISPLAY}`;
    const afterPunch = drawWrappedText(ctx, copy.taxman.roast.toUpperCase(), 84, 1525, 912, 60, 2);
    if (copy.taxman.bundledFeeLine) {
      ctx.fillStyle = RED_TINT;
      ctx.font = `400 26px ${FONT_BODY}`;
      drawWrappedText(ctx, copy.taxman.bundledFeeLine, 84, afterPunch + 12, 912, 34, 2);
    }
  } else if (cardId === 'BALLER_SAPA') {
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, width, height);
    drawPrintGrid(ctx, width, height);

    drawCardHeader(
      ctx,
      copy.ballerSapa.kicker,
      4,
      splitHeadlineLines(copy.ballerSapa.headline),
      INK,
      BONE,
      INK,
    );

    // Curve Slab
    drawHardBox(ctx, 84, 520, 912, 350, BONE_BRIGHT, INK, 4, INK, 12);
    const pts = report.monthly.length >= 2 ? report.monthly.map((m) => m.avgBalanceKobo) : [100, 220, 130, 290, 80, 210];
    const minV = Math.min(...pts);
    const maxV = Math.max(...pts, minV + 1);
    const coords = pts.map((v, i) => ({
      x: 140 + (i / (pts.length - 1)) * 800,
      y: 810 - ((v - minV) / (maxV - minV)) * 220,
    }));

    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = '#CAC6BE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 695);
    ctx.lineTo(960, 695);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 8;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    coords.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    const peakPt = coords[pts.indexOf(Math.max(...pts))] ?? coords[0];
    const troughPt = coords[pts.indexOf(Math.min(...pts))] ?? coords[coords.length - 1];
    drawHardBox(ctx, peakPt.x - 11, peakPt.y - 11, 22, 22, ACCENT, INK, 3);
    drawHardBox(ctx, troughPt.x - 11, troughPt.y - 11, 22, 22, RED, INK, 3);

    // Peak & Trough Ink Slabs
    drawHardBox(ctx, 84, 930, 912, 310, ACCENT_TINT, INK, 4, INK, 12);
    ctx.fillStyle = ACCENT_DARK;
    fitTextLine(ctx, copy.ballerSapa.peakPinLabel, 128, 995, 824, 700, 22, 18, FONT_BODY);
    ctx.fillStyle = INK;
    fitTextLine(
      ctx,
      fmtMoney(report.peakBallerMonth?.inflowKobo ?? 0, stealth),
      128,
      1092,
      824,
      800,
      72,
      40,
      FONT_DISPLAY,
    );
    ctx.fillStyle = INK;
    ctx.font = `italic 500 34px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.ballerSapa.peakPinCopy, 128, 1168, 824, 42, 2);

    drawHardBox(ctx, 84, 1295, 912, 270, RED_TINT, INK, 4, INK, 12);
    ctx.fillStyle = RED;
    fitTextLine(ctx, copy.ballerSapa.troughPinLabel, 128, 1360, 824, 700, 22, 18, FONT_BODY);
    ctx.fillStyle = INK;
    ctx.font = `600 32px ${FONT_BODY}`;
    drawWrappedText(ctx, copy.ballerSapa.troughPinCopy, 128, 1440, 824, 44, 3);
  } else if (cardId === 'MIDNIGHT') {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);

    const afterH = drawCardHeader(
      ctx,
      copy.midnight.kicker,
      5,
      splitHeadlineLines(copy.midnight.headline),
      ACCENT,
      '#FFFFFF',
      BONE,
      INK,
      BONE_DIM,
    );
    ctx.fillStyle = BONE_DIM;
    ctx.font = `italic 500 38px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.midnight.subCopy, 84, afterH + 14, 912, 48, 2);

    // Geometric Radar Dial
    const cx = 540;
    const cy = 920;
    const r = 270;
    ctx.strokeStyle = INK_BORDER;
    ctx.lineWidth = 3;
    [r, r * 0.68].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.fillStyle = isOpay ? 'rgba(0, 168, 107, 0.45)' : 'rgba(0, 71, 255, 0.45)';
    ctx.strokeStyle = ACCENT_TINT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (5 / 24) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = BONE;
    ctx.font = `800 132px ${FONT_DISPLAY}`;
    const countStr = `${report.midnightDebitCount}`;
    const cw = ctx.measureText(countStr).width;
    ctx.fillText(countStr, cx - cw / 2, cy + 44);
    ctx.fillStyle = ACCENT_TINT;
    ctx.font = `700 24px ${FONT_BODY}`;
    const subStr = `${report.midnightDebitSharePct}% OF DEBITS`;
    ctx.fillText(subStr, cx - ctx.measureText(subStr).width / 2, cy + 94);

    // Bottom Ticket Slab
    drawHardBox(ctx, 84, 1280, 912, 310, BONE_BRIGHT, BONE, 4, ACCENT, 12);
    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('MIDNIGHT TOTAL', 128, 1345);
    ctx.fillStyle = ACCENT;
    fitTextLine(ctx, fmtMoney(report.midnightSpendKobo, stealth), 128, 1425, 824, 800, 68, 38, FONT_DISPLAY);

    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 1455);
    ctx.lineTo(952, 1455);
    ctx.stroke();
    ctx.setLineDash([]);

    if (report.wildestMidnightTx && copy.midnight.highlightTag) {
      ctx.fillStyle = RED;
      fitTextLine(ctx, copy.midnight.highlightTag, 128, 1508, 824, 700, 22, 16, FONT_BODY);
      ctx.fillStyle = INK;
      fitTextLine(ctx, fmtMoney(report.wildestMidnightTx.debitKobo, stealth), 128, 1564, 824, 800, 44, 28, FONT_DISPLAY);
    } else {
      ctx.fillStyle = INK;
      ctx.font = `700 24px ${FONT_BODY}`;
      ctx.fillText('00:00–04:59 CLEAN • NO LATE-NIGHT DEBITS', 128, 1525);
    }
  } else if (cardId === 'LEADERBOARD') {
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, width, height);
    drawPrintGrid(ctx, width, height);

    const afterH = drawCardHeader(
      ctx,
      copy.leaderboard.kicker,
      6,
      splitHeadlineLines(copy.leaderboard.headline),
      INK,
      BONE,
      INK,
    );
    if (copy.leaderboard.businessSubCopy) {
      ctx.fillStyle = INK;
      ctx.font = `italic 500 36px ${FONT_EDITORIAL}`;
      drawWrappedText(ctx, copy.leaderboard.businessSubCopy, 84, afterH + 10, 912, 46, 2);
    }

    const benName = stealth
      ? firstNameOnly(report.topBeneficiary?.name ?? null)
      : (report.topBeneficiary?.name ?? 'N/A');
    const spName = stealth
      ? firstNameOnly(report.topSponsor?.name ?? null)
      : (report.topSponsor?.name ?? 'N/A');

    // #1 Beneficiary Spotlight Slab
    drawHardBox(ctx, 84, 560, 912, 490, ACCENT, INK, 4, INK, 12);
    drawStampBadge(ctx, '#1 BENEFICIARY', 128, 608, INK, BONE);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 96px ${FONT_DISPLAY}`;
    const countLabel = `${report.topBeneficiary?.count ?? 0}×`;
    ctx.fillText(countLabel, 952 - ctx.measureText(countLabel).width, 676);

    ctx.fillStyle = '#FFFFFF';
    fitTextLine(ctx, benName.toUpperCase(), 128, 775, 824, 700, 62, 34, FONT_DISPLAY);
    ctx.fillStyle = ACCENT_TINT;
    fitTextLine(
      ctx,
      `${fmtMoney(report.topBeneficiary?.totalKobo ?? 0, stealth)} sent`,
      128,
      845,
      824,
      700,
      32,
      22,
      FONT_BODY,
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `italic 500 38px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.leaderboard.beneficiaryRoast, 128, 920, 824, 48, 2);

    // #1 Sponsor Hairline Slab
    drawHardBox(ctx, 84, 1110, 912, 440, BONE_BRIGHT, INK, 4, INK, 12);
    ctx.fillStyle = ACCENT;
    fitTextLine(
      ctx,
      `${copy.leaderboard.sponsorLabel ?? 'TOP SENDER • N/A'}  •  ${report.topSponsor?.count ?? 0}×`,
      128,
      1180,
      824,
      700,
      24,
      18,
      FONT_BODY,
    );
    ctx.fillStyle = INK;
    fitTextLine(ctx, spName.toUpperCase(), 128, 1270, 824, 700, 56, 32, FONT_DISPLAY);
    ctx.fillStyle = MUTED;
    fitTextLine(
      ctx,
      `${fmtMoney(report.topSponsor?.totalKobo ?? 0, stealth)} received`,
      128,
      1336,
      824,
      700,
      28,
      20,
      FONT_BODY,
    );
    if (copy.leaderboard.sponsorCopy) {
      ctx.fillStyle = INK;
      ctx.font = `400 28px ${FONT_BODY}`;
      drawWrappedText(ctx, copy.leaderboard.sponsorCopy, 128, 1412, 824, 38, 2);
    }
  } else if (cardId === 'LIFESTYLE') {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);

    drawCardHeader(
      ctx,
      copy.lifestyle.kicker,
      7,
      splitHeadlineLines(copy.lifestyle.headline),
      ACCENT,
      '#FFFFFF',
      BONE,
      INK,
      BONE_DIM,
    );
    ctx.fillStyle = ACCENT_TINT;
    fitTextLine(ctx, fmtMoney(report.telecomSpendKobo, stealth), 84, 540, 912, 800, 74, 42, FONT_DISPLAY);
    ctx.fillStyle = BONE_DIM;
    ctx.font = `italic 500 36px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, copy.lifestyle.telecomRoast, 84, 608, 912, 46, 2);

    // Sharp Rectangular Carrier Blocks
    let by = 740;
    const telcos = report.telecomByNetwork.slice(0, 3);
    for (const item of telcos) {
      const n = item.network.toUpperCase();
      const bg = n.includes('MTN') ? '#FFCC00' : n.includes('AIRTEL') ? RED : n.includes('GLO') ? '#009E38' : ACCENT;
      const fg = n.includes('MTN') ? INK : '#FFFFFF';
      const barW = Math.max(460, Math.round((item.sharePct / 100) * 912));

      drawHardBox(ctx, 84, by, barW, 124, bg, BONE, 3);
      ctx.fillStyle = fg;
      ctx.font = `700 44px ${FONT_DISPLAY}`;
      ctx.fillText(n, 120, by + 78);
      const shareStr = `${item.sharePct}% (${item.count}×)`;
      ctx.font = `700 28px ${FONT_BODY}`;
      ctx.fillText(shareStr, 84 + barW - ctx.measureText(shareStr).width - 32, by + 74);
      by += 150;
    }

    // POS Cashout & Food / Checkout Hairline Grid
    drawHardBox(ctx, 84, 1240, 456, 250, BONE_BRIGHT, INK, 4);
    drawHardBox(ctx, 540, 1240, 456, 250, BONE_BRIGHT, INK, 4);
    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText(`POS CASHOUT (${report.posCashoutCount}×)`, 124, 1308);
    ctx.fillText(
      report.foodMerchantCount > 0
        ? `FOOD / DELIVERY (${report.foodMerchantCount}×)`
        : `CHECKOUTS (${report.onlineCheckoutCount}×)`,
      580,
      1308,
    );

    ctx.fillStyle = INK;
    fitTextLine(ctx, fmtMoney(report.posCashoutKobo, stealth), 124, 1410, 376, 800, 56, 32, FONT_DISPLAY);
    ctx.fillStyle = ACCENT;
    fitTextLine(
      ctx,
      fmtMoney(report.foodMerchantCount > 0 ? report.foodMerchantKobo : report.onlineCheckoutKobo, stealth),
      580,
      1410,
      376,
      800,
      56,
      32,
      FONT_DISPLAY,
    );

    const lifestyleLines = [copy.lifestyle.posCallout, copy.lifestyle.checkoutCallout].filter(
      (line): line is string => Boolean(line),
    );
    if (lifestyleLines.length > 0) {
      ctx.fillStyle = BONE_DIM;
      ctx.font = `400 26px ${FONT_BODY}`;
      let ly = 1555;
      for (const line of lifestyleLines) {
        ly = drawWrappedText(ctx, line, 84, ly, 912, 36, 2) + 8;
      }
    }
  } else if (cardId === 'SURVIVAL_CADENCE') {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);

    const hasReversals = copy.reversalsOrRhythm.variant === 'reversals';
    drawCardHeader(
      ctx,
      copy.reversalsOrRhythm.kicker,
      8,
      splitHeadlineLines(copy.reversalsOrRhythm.headline),
      hasReversals ? RED : ACCENT,
      '#FFFFFF',
      BONE,
      INK,
      BONE_DIM,
    );

    if (hasReversals) {
      drawHardBox(ctx, 84, 540, 912, 540, BONE_BRIGHT, BONE, 4, RED, 12);
      drawStampBadge(ctx, 'RESCUED BACK TO BALANCE', 128, 592, RED, RED_TINT, RED);
      ctx.fillStyle = INK;
      ctx.font = `800 132px ${FONT_DISPLAY}`;
      ctx.fillText(`${report.reversalsCount}×`, 128, 795);
      ctx.fillStyle = ACCENT;
      fitTextLine(
        ctx,
        fmtMoney(report.reversalsRescuedKobo, stealth),
        128,
        885,
        824,
        800,
        72,
        40,
        FONT_DISPLAY,
      );
      ctx.fillStyle = INK;
      ctx.font = `italic 500 38px ${FONT_EDITORIAL}`;
      drawWrappedText(ctx, copy.reversalsOrRhythm.subCopy, 128, 965, 824, 48, 2);
    } else {
      drawHardBox(ctx, 84, 540, 912, 540, BONE_BRIGHT, BONE, 4, ACCENT, 12);
      ctx.fillStyle = INK;
      ctx.font = `italic 500 36px ${FONT_EDITORIAL}`;
      drawWrappedText(ctx, copy.reversalsOrRhythm.subCopy, 128, 610, 824, 46, 2);

      const maxC = Math.max(...report.dayOfWeekCounts.map((d) => d.count), 1);
      report.dayOfWeekCounts.forEach((d, idx) => {
        const bx = 132 + idx * 120;
        drawHardBox(ctx, bx, 740, 76, 240, BONE_DIM, INK, 2);
        const barH = Math.max(28, Math.round((d.count / maxC) * 236));
        ctx.fillStyle = ACCENT;
        ctx.fillRect(bx + 2, 978 - barH, 72, barH);
        ctx.fillStyle = INK;
        ctx.font = `700 22px ${FONT_BODY}`;
        ctx.fillText(d.day.toUpperCase(), bx + 12, 1028);
      });
    }

    drawHardBox(ctx, 84, 1140, 456, 250, BONE_BRIGHT, INK, 4);
    drawHardBox(ctx, 540, 1140, 456, 250, BONE_BRIGHT, INK, 4);
    ctx.fillStyle = MUTED;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText('BUSIEST DAY', 124, 1210);
    ctx.fillText('PEAK WINDOW', 580, 1210);

    ctx.fillStyle = INK;
    fitTextLine(
      ctx,
      `${copy.reversalsOrRhythm.busiestDayFull} (${report.busiestDay.count}×)`,
      124,
      1315,
      376,
      700,
      44,
      26,
      FONT_DISPLAY,
    );
    ctx.fillStyle = ACCENT;
    fitTextLine(
      ctx,
      copy.reversalsOrRhythm.peakHourWindow,
      580,
      1315,
      376,
      700,
      40,
      24,
      FONT_DISPLAY,
    );
  } else if (cardId === 'ARCHETYPE') {
    // Stitch Final Archetype Poster Verbatim
    ctx.fillStyle = BONE;
    ctx.fillRect(0, 0, width, height);

    // Outer 6px Ink Frame around poster
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    // Top Header Strip
    drawHardBox(ctx, 72, 72, width - 144, 72, BONE_BRIGHT, INK, 4);
    ctx.fillStyle = INK;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText(copy.wrappedHeader, 102, 116);

    const statusStamp = stealth ? 'STEALTH MODE ON' : '09 / 09';
    ctx.font = `700 22px ${FONT_BODY}`;
    const stW = Math.ceil(ctx.measureText(statusStamp).width) + 36;
    drawHardBox(ctx, width - 88 - stW, 84, stW, 48, INK, INK, 0);
    ctx.fillStyle = BONE;
    ctx.fillText(statusStamp, width - 88 - stW + 18, 116);

    // Bank Accent Hero Box
    drawHardBox(ctx, 72, 188, width - 144, 620, ACCENT, INK, 4);

    // Tilted Archetype Sticker Tag
    ctx.save();
    ctx.translate(108, 250);
    ctx.rotate(-0.05);
    drawStampBadge(ctx, copy.archetype.badge, 0, 0, isOpay ? BONE : INK, isOpay ? INK : BONE, INK);
    ctx.restore();

    ctx.fillStyle = ACCENT_TINT;
    ctx.font = `700 22px ${FONT_BODY}`;
    const issueStr = 'ISSUE #09';
    ctx.fillText(issueStr, width - 116 - ctx.measureText(issueStr).width, 282);

    // Oversized Title
    const lines = splitHeadlineLines(copy.archetype.title);
    let ty = 435;
    ctx.fillStyle = '#FFFFFF';
    for (const line of lines) {
      fitTextLine(ctx, line, 116, ty, width - 232, 800, 116, 68, FONT_DISPLAY);
      ty += 110;
    }

    // Hairline divider + Cormorant Garamond italic roast
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(116, 636);
    ctx.lineTo(width - 116, 636);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `italic 500 44px ${FONT_EDITORIAL}`;
    drawWrappedText(ctx, `“${copy.archetype.roast}”`, 116, 696, width - 232, 54, 3);

    // 2x2 Hairline Print Stats Grid
    const gx = 72;
    const gy = 868;
    const cw = (width - 144) / 2;
    const ch = 260;

    drawHardBox(ctx, gx, gy, cw, ch, BONE_BRIGHT, INK, 4);
    drawHardBox(ctx, gx + cw, gy, cw, ch, BONE_BRIGHT, INK, 4);
    drawHardBox(ctx, gx, gy + ch, cw, ch, BONE_BRIGHT, INK, 4);
    drawHardBox(ctx, gx + cw, gy + ch, cw, ch, BONE_BRIGHT, INK, 4);

    const silentBillVal = stealth
      ? '₦•,•••'
      : fmtMoney(report.confirmedChargesKobo, false, true);

    const useOwealthCells = isOpay && report.owealth.hasSavingsLedger;
    const gridCells = [
      {
        x: gx + 36,
        y: gy + 58,
        label: useOwealthCells ? 'ACTIVE ENTRIES' : 'TRANSACTIONS',
        value: report.activeTxCount.toLocaleString('en-NG'),
        redact: false,
        valColor: INK,
      },
      {
        x: gx + cw + 36,
        y: gy + 58,
        label: useOwealthCells ? 'INTEREST DAYS' : 'PEAK MONTH',
        value: useOwealthCells
          ? `${report.owealth.interestDaysCount.toLocaleString('en-NG')} DAYS`
          : (report.peakBallerMonth?.label ?? 'N/A'),
        redact: false,
        valColor: INK,
      },
      {
        x: gx + 36,
        y: gy + ch + 58,
        label: useOwealthCells ? 'TOP MERCHANT' : 'TOP BENEFICIARY',
        value: `${firstNameOnly(report.topBeneficiary?.name ?? null)} (${report.topBeneficiary?.count ?? 0}×)`,
        redact: false,
        valColor: INK,
      },
      {
        x: gx + cw + 36,
        y: gy + ch + 58,
        label: 'SILENT BILL',
        value: silentBillVal,
        redact: stealth,
        valColor: isOpay ? EMERALD_DARK : ACCENT,
      },
    ];

    for (const c of gridCells) {
      ctx.fillStyle = MUTED;
      ctx.font = `700 22px ${FONT_BODY}`;
      ctx.fillText(c.label, c.x, c.y);

      if (c.redact) {
        drawHardBox(ctx, c.x, c.y + 42, 220, 74, INK, INK, 0);
        ctx.fillStyle = BONE;
        ctx.font = `700 52px ${FONT_DISPLAY}`;
        ctx.fillText(c.value, c.x + 22, c.y + 98);
      } else {
        ctx.fillStyle = c.valColor;
        fitTextLine(ctx, c.value, c.x, c.y + 114, cw - 72, 700, 68, 36, FONT_DISPLAY);
      }
    }

    // Bottom Barcode + EDITION 2026
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(72, 1620);
    ctx.lineTo(width - 72, 1620);
    ctx.stroke();

    drawBarcode(ctx, 72, 1656, 3, INK);
    ctx.fillStyle = RED;
    ctx.font = `700 56px ${FONT_DISPLAY}`;
    const edStr = 'EDITION 2026';
    ctx.fillText(edStr, width - 72 - ctx.measureText(edStr).width, 1712);
  }

  // Procedural tactile paper grain overlay
  drawPaperGrainOverlay(ctx, width, height);

  // Unified Print Footer Stamp across all cards
  ctx.fillStyle = isLightPoster ? MUTED : 'rgba(243, 239, 230, 0.72)';
  ctx.font = `700 22px ${FONT_BODY}`;
  ctx.fillText(
    'EDITION 2026  •  UNOFFICIAL  •  ZERO UPLOADS  •  RUNS ON YOUR DEVICE',
    cardId === 'ARCHETYPE' ? 72 : 84,
    cardId === 'ARCHETYPE' ? 1812 : 1830,
  );

  // Also ensure FONT_MONO stays referenced cleanly for tabular fallback safety
  void FONT_MONO;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG blob'));
    }, 'image/png');
  });
}
