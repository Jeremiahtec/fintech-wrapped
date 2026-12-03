import type {
  AccountSection,
  ParseChecksum,
  ParseResult,
  PdfPageTokens,
  PdfToken,
  SectionChecksum,
  StatementSummary,
  Transaction,
} from '../types.ts';
import { formatKoboToNaira, parseNairaToKobo } from '../../core/kobo.ts';
import { classifyOpayTransaction } from './classifier.ts';

const MONTHS: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

const DATE_TIME_RE = /^(\d{2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{2}:\d{2}:\d{2})$/;
const DATE_ONLY_RE = /^(\d{2})\s+([A-Za-z]{3})\s+(\d{4})$/;
const TIME_ONLY_RE = /^(\d{2}:\d{2}:\d{2})$/;
const MONEY_OR_DASH_RE = /^(?:--|\d{1,3}(?:,\d{3})*\.\d{2})$/;

const DESC_START_RE =
  /^(Transfer to |Transfer from |Airtime\s*\||Mobile Data\s*\||Auto-save to OWealth Balance|Withdrawal and Payment|Stamp Duty|Electronic Money Transfer Levy|Third-Party Merchant Order|OWealth Interest Earned|OWealth Deposit|OWealth Withdrawal|Card\s+(?:Request|Issuance|Maintenance)\s+Fee|Spend & Save|SafeBox|Targets|Cashback|Bonus|Reversal\b)/i;

const BOILERPLATE_LINE_RE =
  /www\.opayweb\.com|Alexander House|Licensed by the CBN|OPAY DIGITAL SERVICES|CERTIFIED TRUE COPY|^\s*SIGNATURE\s*$|^\s*DATE\s+\d{2}\s+[A-Za-z]{3}\s+\d{4}\s*$|Account Statement|Generated on/i;

function parseOpayDate(dateStr: string): string | null {
  const m = DATE_ONLY_RE.exec(dateStr.trim());
  if (!m) return null;
  const mon = MONTHS[m[2].toLowerCase()];
  if (!mon) return null;
  return `${m[3]}-${mon}-${m[1]}`;
}

function parseOpayDateTime(dateTimeStr: string): string {
  const m = DATE_TIME_RE.exec(dateTimeStr.trim());
  if (!m) return dateTimeStr.trim();
  const mon = MONTHS[m[2].toLowerCase()] ?? '01';
  return `${m[3]}-${mon}-${m[1]}T${m[4]}`;
}

function parseMoneyOrDash(str: string | null): number {
  if (!str || str === '--') return 0;
  return parseNairaToKobo(str);
}

interface YRow {
  y: number;
  items: PdfToken[];
}

function groupPageByY(tokens: PdfToken[]): YRow[] {
  const rows = new Map<number, PdfToken[]>();
  for (const token of tokens) {
    if (!token.text.trim()) continue;
    const yr = Math.round(token.y / 2) * 2;
    const list = rows.get(yr);
    if (list) list.push(token);
    else rows.set(yr, [token]);
  }
  return [...rows.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([y, items]) => ({
      y,
      items: [...items].sort((a, b) => a.x - b.x),
    }));
}

interface SectionMetadata {
  section: AccountSection;
  label: string;
  periodStart: string | null;
  periodEnd: string | null;
  openingBalanceKobo: number;
  closingBalanceKobo: number;
  expectedDebitsKobo: number;
  expectedCreditsKobo: number;
  expectedDebitCount?: number;
  expectedCreditCount?: number;
}

interface ColumnBounds {
  valueDateMinX: number;
  descMinX: number;
  debitMinX: number;
  creditMinX: number;
  balanceMinX: number;
  channelMinX: number;
  refMinX: number;
}

const DEFAULT_COLS: ColumnBounds = {
  valueDateMinX: 112,
  descMinX: 150,
  debitMinX: 285,
  creditMinX: 326,
  balanceMinX: 368,
  channelMinX: 416,
  refMinX: 458,
};

function calibrateColumns(items: PdfToken[]): ColumnBounds {
  const findX = (re: RegExp, fallback: number): number => {
    const match = items.find((i) => re.test(i.text));
    return match ? match.x : fallback;
  };
  const valX = findX(/Value\s*Date/i, 123);
  const descX = findX(/Description/i, 164);
  const debX = findX(/^Debit/i, 290);
  const credX = findX(/^Credit/i, 331);
  const balX = findX(/Balance\s*After/i, 372);
  const chanX = findX(/Channel/i, 420);
  const refX = findX(/Transaction\s*Reference/i, 461);

  return {
    valueDateMinX: Math.max(95, valX - 10),
    descMinX: Math.max(135, descX - 14),
    debitMinX: Math.max(250, debX - 10),
    creditMinX: Math.max(305, credX - 8),
    balanceMinX: Math.max(350, balX - 8),
    channelMinX: Math.max(400, chanX - 6),
    refMinX: Math.max(445, refX - 5),
  };
}

interface RawAnchorRow {
  page: number;
  streamY: number;
  transTime: string;
  debitStr: string | null;
  creditStr: string | null;
  balanceStr: string | null;
  channel: string | null;
  reference: string;
  sameRowDesc: string;
}

interface RawDescLine {
  streamY: number;
  text: string;
}

interface SectionWork {
  meta: SectionMetadata;
  anchors: RawAnchorRow[];
  descLines: RawDescLine[];
  lastStreamY: number;
}

function isStampFooterRow(row: YRow): boolean {
  const joined = row.items.map((i) => i.text).join(' ').trim();
  if (BOILERPLATE_LINE_RE.test(joined)) return true;
  // Standalone certification date token printed inside footer stamp at x >= 450
  if (row.items.length === 1 && row.items[0].x >= 445 && DATE_ONLY_RE.test(row.items[0].text.trim())) {
    return true;
  }
  return false;
}

function extractSummaryNumbersFromValueRow(row: YRow): { left: string | null; mid: string | null; right: string | null } {
  const cleaned = row.items.filter((i) => i.text.trim() !== '₦');
  let left: string | null = null;
  let mid: string | null = null;
  let right: string | null = null;
  for (const item of cleaned) {
    if (item.x < 180) left = item.text.trim();
    else if (item.x < 350) mid = item.text.trim();
    else right = item.text.trim();
  }
  return { left, mid, right };
}

function parseAccountHolderName(page1Rows: YRow[]): string {
  for (let i = 0; i < page1Rows.length; i++) {
    const joined = page1Rows[i].items.map((t) => t.text).join(' ');
    if (/Account\s+Name/i.test(joined) && page1Rows[i + 1]) {
      const candidate = page1Rows[i + 1].items.find((t) => t.x < 210);
      if (candidate && candidate.text.trim()) {
        return candidate.text.trim();
      }
    }
  }
  return 'OPay Account Holder';
}

function assignDescriptionsToAnchors(anchors: RawAnchorRow[], descLines: RawDescLine[]): string[] {
  if (anchors.length === 0) return [];

  // Primary strategy: segment description lines chronologically whenever a known OPay narration prefix starts
  const descBlocks: RawDescLine[][] = [];
  for (const line of descLines) {
    if (DESC_START_RE.test(line.text) || descBlocks.length === 0) {
      descBlocks.push([line]);
    } else {
      descBlocks[descBlocks.length - 1].push(line);
    }
  }

  if (descBlocks.length === anchors.length) {
    return descBlocks.map((blk) =>
      blk
        .map((b) => b.text)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
    );
  }

  // Fallback strategy (if an unrecognized narration prefix merges or splits two blocks):
  // assign every description line strictly to its closest anchor by compacted streamY
  const assigned: string[][] = anchors.map(() => []);
  for (const line of descLines) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < anchors.length; i++) {
      const dist = Math.abs(line.streamY - anchors[i].streamY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    assigned[bestIdx].push(line.text);
  }
  return assigned.map((parts) => parts.join(' ').replace(/\s+/g, ' ').trim());
}

export function detectOpay(page1Tokens: PdfToken[]): boolean {
  const joined = page1Tokens.map((t) => t.text).join(' ');
  const hasStatementAndAccount =
    /\bAccount\s+Statement\b/i.test(joined) && /\b(?:Wallet|Savings)\s+Account\b/i.test(joined);
  const hasOpayHeaders =
    /\bTrans\.\s*Time\b/i.test(joined) &&
    /\bValue\s*Date\b/i.test(joined) &&
    /\bBalance\s*After\b/i.test(joined) &&
    /\bTransaction\s*Reference\b/i.test(joined);
  return hasStatementAndAccount && hasOpayHeaders;
}

export function parseOpay(pages: PdfPageTokens[]): ParseResult {
  if (pages.length === 0) {
    throw new Error('Cannot parse empty PDF pages');
  }

  const pageRowsList = pages.map((p) => ({
    page: p.page,
    rows: groupPageByY(p.tokens),
  }));

  const accountHolderName = parseAccountHolderName(pageRowsList[0].rows);
  const warnings: string[] = [];

  const sectionWorks: SectionWork[] = [];
  let currentWork: SectionWork | null = null;
  let inSectionSummaryBlock = false;
  let expectingOpeningRow = false;
  let expectingClosingRow = false;
  let pendingPeriod: { start: string | null; end: string | null } | null = null;
  let cols: ColumnBounds = DEFAULT_COLS;

  for (const pg of pageRowsList) {
    // Compute streamY offset cleanly per page
    const validYs = pg.rows.map((r) => r.y);
    const pageTopY = validYs.length > 0 ? Math.max(...validYs) : 0;

    for (let rIdx = 0; rIdx < pg.rows.length; rIdx++) {
      const row = pg.rows[rIdx];
      const joined = row.items.map((i) => i.text).join(' ').trim();
      const first = row.items[0];

      if (isStampFooterRow(row)) {
        continue;
      }

      // Period header often sits +2pt above Wallet Account / Savings Account
      if (/Period:\s*\d{2}\s+[A-Za-z]{3}\s+\d{4}\s*-\s*\d{2}\s+[A-Za-z]{3}\s+\d{4}/i.test(joined)) {
        const periodMatch = /(\d{2}\s+[A-Za-z]{3}\s+\d{4})\s*-\s*(\d{2}\s+[A-Za-z]{3}\s+\d{4})/.exec(joined);
        const parsedPeriod = periodMatch
          ? { start: parseOpayDate(periodMatch[1]), end: parseOpayDate(periodMatch[2]) }
          : null;
        const nextFirst = pg.rows[rIdx + 1]?.items[0];
        if (!currentWork || inSectionSummaryBlock || (nextFirst && /^(Wallet Account|Savings Account)$/i.test(nextFirst.text.trim()))) {
          if (currentWork && inSectionSummaryBlock && parsedPeriod) {
            currentWork.meta.periodStart = parsedPeriod.start;
            currentWork.meta.periodEnd = parsedPeriod.end;
          } else {
            pendingPeriod = parsedPeriod;
          }
          continue;
        }
      }

      // Section Header: "Wallet Account" or "Savings Account"
      if (first && first.x < 140 && /^(Wallet Account|Savings Account)$/i.test(first.text.trim())) {
        const isSavings = /^Savings/i.test(first.text.trim());
        const section: AccountSection = isSavings ? 'SAVINGS' : 'WALLET';
        const periodMatch = /(\d{2}\s+[A-Za-z]{3}\s+\d{4})\s*-\s*(\d{2}\s+[A-Za-z]{3}\s+\d{4})/.exec(joined);
        currentWork = {
          meta: {
            section,
            label: isSavings ? 'Savings Account' : 'Wallet Account',
            periodStart: periodMatch ? parseOpayDate(periodMatch[1]) : (pendingPeriod?.start ?? null),
            periodEnd: periodMatch ? parseOpayDate(periodMatch[2]) : (pendingPeriod?.end ?? null),
            openingBalanceKobo: 0,
            closingBalanceKobo: 0,
            expectedDebitsKobo: 0,
            expectedCreditsKobo: 0,
          },
          anchors: [],
          descLines: [],
          lastStreamY: 0,
        };
        pendingPeriod = null;
        sectionWorks.push(currentWork);
        inSectionSummaryBlock = true;
        expectingOpeningRow = false;
        expectingClosingRow = false;
        continue;
      }

      if (!currentWork) {
        // Page 1 header rows before "Wallet Account" (Account Name, Period, etc.)
        continue;
      }

      // Extract Period if it sits on the slightly shifted adjacent y-line (+2pt above Wallet/Savings banner)
      if (inSectionSummaryBlock && /Period:/i.test(joined)) {
        const periodMatch = /(\d{2}\s+[A-Za-z]{3}\s+\d{4})\s*-\s*(\d{2}\s+[A-Za-z]{3}\s+\d{4})/.exec(joined);
        if (periodMatch) {
          currentWork.meta.periodStart = parseOpayDate(periodMatch[1]);
          currentWork.meta.periodEnd = parseOpayDate(periodMatch[2]);
        }
        continue;
      }

      if (inSectionSummaryBlock) {
        if (/Opening\s+Balance/i.test(joined) && /Total\s+Debit/i.test(joined)) {
          expectingOpeningRow = true;
          expectingClosingRow = false;
          continue;
        }
        if (expectingOpeningRow) {
          const vals = extractSummaryNumbersFromValueRow(row);
          if (vals.left) currentWork.meta.openingBalanceKobo = parseNairaToKobo(vals.left);
          if (vals.mid) currentWork.meta.expectedDebitsKobo = parseNairaToKobo(vals.mid);
          if (vals.right && /^\d+$/.test(vals.right.replace(/,/g, ''))) {
            currentWork.meta.expectedDebitCount = Number(vals.right.replace(/,/g, ''));
          }
          expectingOpeningRow = false;
          continue;
        }
        if (/Closing\s+Balance/i.test(joined) && /Total\s+Credit/i.test(joined)) {
          expectingClosingRow = true;
          expectingOpeningRow = false;
          continue;
        }
        if (expectingClosingRow) {
          const vals = extractSummaryNumbersFromValueRow(row);
          if (vals.left) currentWork.meta.closingBalanceKobo = parseNairaToKobo(vals.left);
          if (vals.mid) currentWork.meta.expectedCreditsKobo = parseNairaToKobo(vals.mid);
          if (vals.right && /^\d+$/.test(vals.right.replace(/,/g, ''))) {
            currentWork.meta.expectedCreditCount = Number(vals.right.replace(/,/g, ''));
          }
          expectingClosingRow = false;
          continue;
        }
        if (/Trans\.\s*Time/i.test(joined) && /Transaction\s*Reference/i.test(joined)) {
          cols = calibrateColumns(row.items);
          inSectionSummaryBlock = false;
          continue;
        }
        continue;
      }

      // Skip repeated table headers if present on later pages
      if (/Trans\.\s*Time/i.test(joined) && /Transaction\s*Reference/i.test(joined)) {
        cols = calibrateColumns(row.items);
        continue;
      }

      // Also skip Period row if it slightly precedes section banner due to y-rounding (-2pt vs +2pt)
      if (/^Period:\s+\d{2}\s+[A-Za-z]{3}\s+\d{4}/i.test(joined)) {
        // Peek next row: if next row is Wallet/Savings Account, grab period and skip
        const nextRow = pg.rows[rIdx + 1];
        const nextFirst = nextRow?.items[0];
        if (nextFirst && /^(Wallet Account|Savings Account)$/i.test(nextFirst.text.trim())) {
          continue;
        }
      }

      const baseStreamY = (pg.page - 1) * 1000 + (pageTopY - row.y);
      currentWork.lastStreamY = baseStreamY;

      const anchorTimeItem = row.items.find((i) => i.x < cols.valueDateMinX && DATE_TIME_RE.test(i.text.trim()));
      const descText = row.items
        .filter((i) => i.x >= cols.descMinX && i.x < cols.debitMinX)
        .map((i) => i.text.trim())
        .join(' ')
        .trim();

      if (descText) {
        currentWork.descLines.push({ streamY: baseStreamY, text: descText });
      }

      if (anchorTimeItem) {
        let debitStr: string | null = null;
        let creditStr: string | null = null;
        let balanceStr: string | null = null;
        let channel: string | null = null;
        const refParts: string[] = [];

        for (const item of row.items) {
          if (item === anchorTimeItem) continue;
          const txt = item.text.trim();
          if (item.x >= cols.debitMinX && item.x < cols.creditMinX && MONEY_OR_DASH_RE.test(txt)) {
            debitStr = txt;
          } else if (item.x >= cols.creditMinX && item.x < cols.balanceMinX && MONEY_OR_DASH_RE.test(txt)) {
            creditStr = txt;
          } else if (item.x >= cols.balanceMinX && item.x < cols.channelMinX && MONEY_OR_DASH_RE.test(txt)) {
            balanceStr = txt;
          } else if (item.x >= cols.channelMinX && item.x < cols.refMinX) {
            channel = txt;
          } else if (item.x >= cols.refMinX) {
            refParts.push(txt);
          }
        }

        currentWork.anchors.push({
          page: pg.page,
          streamY: baseStreamY,
          transTime: anchorTimeItem.text.trim(),
          debitStr,
          creditStr,
          balanceStr,
          channel,
          reference: refParts.join(''),
          sameRowDesc: descText,
        });
        continue;
      }

      // Variant guard: if a row has money tokens + DATE_ONLY at x < valueDateMinX with TIME_ONLY right beneath
      const dateOnlyItem = row.items.find((i) => i.x < cols.valueDateMinX && DATE_ONLY_RE.test(i.text.trim()));
      const hasDebitOrCredit = row.items.some(
        (i) => i.x >= cols.debitMinX && i.x < cols.balanceMinX && MONEY_OR_DASH_RE.test(i.text.trim()),
      );
      if (dateOnlyItem && hasDebitOrCredit) {
        const nextRow = pg.rows[rIdx + 1];
        const nextTime = nextRow?.items.find((i) => i.x < cols.valueDateMinX && TIME_ONLY_RE.test(i.text.trim()));
        const combinedTime = `${dateOnlyItem.text.trim()} ${nextTime ? nextTime.text.trim() : '00:00:00'}`;
        let debitStr: string | null = null;
        let creditStr: string | null = null;
        let balanceStr: string | null = null;
        let channel: string | null = null;
        const refParts: string[] = [];

        for (const item of row.items) {
          if (item === dateOnlyItem) continue;
          const txt = item.text.trim();
          if (item.x >= cols.debitMinX && item.x < cols.creditMinX && MONEY_OR_DASH_RE.test(txt)) debitStr = txt;
          else if (item.x >= cols.creditMinX && item.x < cols.balanceMinX && MONEY_OR_DASH_RE.test(txt)) creditStr = txt;
          else if (item.x >= cols.balanceMinX && item.x < cols.channelMinX && MONEY_OR_DASH_RE.test(txt)) balanceStr = txt;
          else if (item.x >= cols.channelMinX && item.x < cols.refMinX) channel = txt;
          else if (item.x >= cols.refMinX) refParts.push(txt);
        }

        currentWork.anchors.push({
          page: pg.page,
          streamY: baseStreamY,
          transTime: combinedTime,
          debitStr,
          creditStr,
          balanceStr,
          channel,
          reference: refParts.join(''),
          sameRowDesc: descText,
        });
      }
    }
  }

  if (sectionWorks.length === 0) {
    throw new Error('Could not find Wallet Account or Savings Account summary headers in OPay PDF.');
  }

  const allTransactions: Array<Transaction & { _secOrder: number; _chronoSeq: number }> = [];
  const sectionChecksums: SectionChecksum[] = [];

  for (let sIdx = 0; sIdx < sectionWorks.length; sIdx++) {
    const work = sectionWorks[sIdx];
    const narrations = assignDescriptionsToAnchors(work.anchors, work.descLines);

    let secDebitsKobo = 0;
    let secCreditsKobo = 0;
    let secDebitCount = 0;
    let secCreditCount = 0;

    // Infer whether section rows run chronologically or reverse-chronologically
    const firstIso = work.anchors.length > 0 ? parseOpayDateTime(work.anchors[0].transTime) : '';
    const lastIso = work.anchors.length > 0 ? parseOpayDateTime(work.anchors[work.anchors.length - 1].transTime) : '';
    const isReverseChrono = firstIso > lastIso;

    for (let i = 0; i < work.anchors.length; i++) {
      const a = work.anchors[i];
      const narration = narrations[i] || a.sameRowDesc || 'OPay Transaction';
      const debitKobo = parseMoneyOrDash(a.debitStr);
      const creditKobo = parseMoneyOrDash(a.creditStr);
      const balanceAfterKobo = parseMoneyOrDash(a.balanceStr);

      if (debitKobo > 0) {
        secDebitsKobo += debitKobo;
        secDebitCount++;
      }
      if (creditKobo > 0) {
        secCreditsKobo += creditKobo;
        secCreditCount++;
      }

      const classified = classifyOpayTransaction(narration, debitKobo, creditKobo, accountHolderName);
      const reference = a.reference || `OPAY-${work.meta.section}-${i + 1}`;

      allTransactions.push({
        id: `${work.meta.section}-${i + 1}-${reference}`,
        timestamp: parseOpayDateTime(a.transTime),
        narration,
        reference,
        baseReference: reference,
        debitKobo,
        creditKobo,
        balanceAfterKobo,
        direction: classified.direction,
        category: classified.category,
        counterparty: classified.counterparty,
        isSelfTransfer: classified.isSelfTransfer,
        isInternalSavingsSweep: classified.isInternalSavingsSweep,
        isGateway: classified.isGateway,
        isReversal: classified.isReversal,
        hasBundledTransferFee: false,
        accountSection: work.meta.section,
        channel: a.channel ?? undefined,
        _secOrder: sIdx,
        _chronoSeq: isReverseChrono ? work.anchors.length - 1 - i : i,
      });
    }

    const countsMatch =
      (work.meta.expectedDebitCount === undefined || secDebitCount === work.meta.expectedDebitCount) &&
      (work.meta.expectedCreditCount === undefined || secCreditCount === work.meta.expectedCreditCount);
    const amountsMatch =
      secDebitsKobo === work.meta.expectedDebitsKobo && secCreditsKobo === work.meta.expectedCreditsKobo;
    const sectionMatches = amountsMatch && countsMatch;

    if (!sectionMatches) {
      warnings.push(
        `${work.meta.label} checksum delta: debits ${formatKoboToNaira(secDebitsKobo - work.meta.expectedDebitsKobo)}, credits ${formatKoboToNaira(secCreditsKobo - work.meta.expectedCreditsKobo)}.`,
      );
    }

    sectionChecksums.push({
      section: work.meta.section,
      label: work.meta.label,
      openingBalanceKobo: work.meta.openingBalanceKobo,
      closingBalanceKobo: work.meta.closingBalanceKobo,
      expectedDebitsKobo: work.meta.expectedDebitsKobo,
      expectedCreditsKobo: work.meta.expectedCreditsKobo,
      parsedDebitsKobo: secDebitsKobo,
      parsedCreditsKobo: secCreditsKobo,
      expectedDebitCount: work.meta.expectedDebitCount,
      expectedCreditCount: work.meta.expectedCreditCount,
      parsedDebitCount: secDebitCount,
      parsedCreditCount: secCreditCount,
      matchesSummary: sectionMatches,
    });
  }

  // Sort chronologically across merged sections while keeping intra-ledger execution sequence
  allTransactions.sort((a, b) => {
    if (a.timestamp !== b.timestamp) return a.timestamp < b.timestamp ? -1 : 1;
    if (a._secOrder !== b._secOrder) return a._secOrder - b._secOrder;
    return a._chronoSeq - b._chronoSeq;
  });

  const transactions: Transaction[] = allTransactions.map(({ _secOrder: _s, _chronoSeq: _c, ...tx }) => tx);

  // Pair reversals if any credit reversal matches a debit of identical amount
  const reversalCredits = transactions.filter((t) => t.isReversal && t.creditKobo > 0);
  if (reversalCredits.length > 0) {
    const usedDebitIds = new Set<string>();
    for (const rev of reversalCredits) {
      const candidate = transactions.find(
        (t) =>
          !t.isReversal &&
          t.direction === 'DEBIT' &&
          !usedDebitIds.has(t.id) &&
          t.debitKobo === rev.creditKobo &&
          (t.accountSection === rev.accountSection || t.baseReference === rev.baseReference),
      );
      if (candidate) {
        rev.pairedReversalId = candidate.id;
        usedDebitIds.add(candidate.id);
      }
    }
  }

  const parsedDebitsKobo = sectionChecksums.reduce((s, c) => s + c.parsedDebitsKobo, 0);
  const parsedCreditsKobo = sectionChecksums.reduce((s, c) => s + c.parsedCreditsKobo, 0);
  const expectedDebitsKobo = sectionChecksums.reduce((s, c) => s + c.expectedDebitsKobo, 0);
  const expectedCreditsKobo = sectionChecksums.reduce((s, c) => s + c.expectedCreditsKobo, 0);
  const openingBalanceKobo = sectionChecksums.reduce((s, c) => s + c.openingBalanceKobo, 0);
  const closingBalanceKobo = sectionChecksums.reduce((s, c) => s + c.closingBalanceKobo, 0);

  const periodStarts = sectionWorks
    .map((w) => w.meta.periodStart)
    .filter((v): v is string => Boolean(v))
    .sort();
  const periodEnds = sectionWorks
    .map((w) => w.meta.periodEnd)
    .filter((v): v is string => Boolean(v))
    .sort();

  const summary: StatementSummary = {
    bank: 'opay',
    accountHolderName,
    currency: 'NGN',
    periodStart: periodStarts[0] ?? (transactions[0]?.timestamp.slice(0, 10) || '2026-01-01'),
    periodEnd:
      periodEnds[periodEnds.length - 1] ?? (transactions[transactions.length - 1]?.timestamp.slice(0, 10) || '2026-12-31'),
    openingBalanceKobo,
    totalDebitsKobo: expectedDebitsKobo,
    totalCreditsKobo: expectedCreditsKobo,
    closingBalanceKobo,
  };

  const deltaDebitsKobo = parsedDebitsKobo - expectedDebitsKobo;
  const deltaCreditsKobo = parsedCreditsKobo - expectedCreditsKobo;
  const matchesSummary = deltaDebitsKobo === 0 && deltaCreditsKobo === 0 && sectionChecksums.every((s) => s.matchesSummary);

  const checksum: ParseChecksum = {
    parsedDebitsKobo,
    parsedCreditsKobo,
    matchesSummary,
    deltaDebitsKobo,
    deltaCreditsKobo,
    sectionChecksums,
  };

  return {
    summary,
    transactions,
    checksum,
    warnings,
  };
}
