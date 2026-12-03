import { parseNairaToKobo, tryParseNairaToKobo } from '../../core/kobo.ts';
import type { ParseResult, PdfPageTokens, PdfToken, StatementSummary, Transaction } from '../types.ts';
import {
  classifyMoniepointRow,
  extractBaseReference,
  flagBundledTransferFees,
  pairReversals,
  refExecutionPriority,
} from './classifier.ts';

interface HeaderPositions {
  headerY: number;
  dateX: number;
  narrationX: number;
  referenceX: number;
  debitX: number;
  creditX: number;
  balanceX: number;
}

interface StreamToken extends PdfToken {
  streamY: number;
}

type ColumnName = 'DATE' | 'NARRATION' | 'REFERENCE' | 'DEBIT' | 'CREDIT' | 'BALANCE';

const CURRENCY_TOKEN_REGEX = /^[\d,]+\.\d{2}$/;

function groupByY(tokens: PdfToken[], tolerance = 3): Array<{ y: number; items: PdfToken[] }> {
  const buckets = new Map<number, PdfToken[]>();
  for (const t of tokens) {
    const key = Math.round(t.y / tolerance) * tolerance;
    let arr = buckets.get(key);
    if (!arr) {
      arr = [];
      buckets.set(key, arr);
    }
    arr.push(t);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([y, items]) => ({
      y,
      items: items.sort((a, b) => a.x - b.x),
    }));
}

function findTableHeader(page1Tokens: PdfToken[]): HeaderPositions {
  const lines = groupByY(page1Tokens, 3);
  for (const line of lines) {
    const byText = new Map<string, PdfToken>();
    for (const item of line.items) {
      const normalized = item.text.trim().toLowerCase();
      if (!byText.has(normalized)) {
        byText.set(normalized, item);
      }
    }
    const date = byText.get('date');
    const narration = byText.get('narration');
    const reference = byText.get('reference');
    const debit = byText.get('debit');
    const credit = byText.get('credit');
    const balance = byText.get('balance');

    if (date && narration && reference && debit && credit && balance) {
      return {
        headerY: line.y,
        dateX: date.x,
        narrationX: narration.x,
        referenceX: reference.x,
        debitX: debit.x,
        creditX: credit.x,
        balanceX: balance.x,
      };
    }
  }
  throw new Error('Could not locate Moniepoint table header row on Page 1');
}

function classifyColumn(x: number, header: HeaderPositions): ColumnName {
  if (x < header.narrationX - 10) return 'DATE';
  if (x < header.referenceX - 10) return 'NARRATION';
  if (x < header.debitX - 10) return 'REFERENCE';
  if (x < header.creditX - 8) return 'DEBIT';
  if (x < header.balanceX - 8) return 'CREDIT';
  return 'BALANCE';
}

function ddmmyyyyToIso(raw: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw.trim());
  if (!m) return raw.trim();
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function parseAccountSummary(page1Tokens: PdfToken[], headerY: number): StatementSummary {
  const headerTokens = page1Tokens.filter((t) => t.y > headerY + 5);
  const leftTokens = headerTokens.filter((t) => t.x < 400);
  const rightTokens = headerTokens.filter((t) => t.x >= 400);

  const leftLines = groupByY(leftTokens, 4).map((g) => g.items.map((i) => i.text).join(' ').trim());
  const rightLines = groupByY(rightTokens, 4).map((g) => g.items.map((i) => i.text).join(' ').trim());

  const leftJoined = leftLines.join('\n');
  const rightJoined = rightLines.join('\n');

  let accountHolderName = 'Moniepoint Account';
  const nameMatch = /(?:Business Name|Account Name)\s+([^\n]+)/i.exec(leftJoined);
  if (nameMatch) {
    accountHolderName = nameMatch[1].trim();
  }

  let currency = 'NGN';
  const currencyMatch = /Currency\s+([A-Z]{3})/i.exec(leftJoined);
  if (currencyMatch) {
    currency = currencyMatch[1].toUpperCase();
  }

  let periodStart = '';
  let periodEnd = '';
  const dateRangeMatch = /Date\s+(\d{2}\/\d{2}\/\d{4})\s*-\s*(\d{2}\/\d{2}\/\d{4})/i.exec(leftJoined);
  if (dateRangeMatch) {
    periodStart = ddmmyyyyToIso(dateRangeMatch[1]);
    periodEnd = ddmmyyyyToIso(dateRangeMatch[2]);
  }

  const openingMatch = /Opening Balance\s+([\d,]+\.\d{2})/i.exec(rightJoined);
  const debitsMatch = /Total Debits\s+([\d,]+\.\d{2})/i.exec(rightJoined);
  const creditsMatch = /Total Credits\s+([\d,]+\.\d{2})/i.exec(rightJoined);
  const closingMatch = /Closing Balance\s+([\d,]+\.\d{2})/i.exec(rightJoined);

  if (!openingMatch || !debitsMatch || !creditsMatch || !closingMatch) {
    throw new Error('Could not extract Moniepoint Account Summary totals from Page 1');
  }

  return {
    bank: 'moniepoint',
    accountHolderName,
    currency,
    periodStart,
    periodEnd,
    openingBalanceKobo: parseNairaToKobo(openingMatch[1]),
    totalDebitsKobo: parseNairaToKobo(debitsMatch[1]),
    totalCreditsKobo: parseNairaToKobo(creditsMatch[1]),
    closingBalanceKobo: parseNairaToKobo(closingMatch[1]),
  };
}

function normalizeTimestamp(rawTokens: StreamToken[]): { timestamp: string; valid: boolean } {
  const joined = rawTokens
    .slice()
    .sort((a, b) => a.streamY - b.streamY || a.x - b.x)
    .map((t) => t.text.trim())
    .join('')
    .replace(/\s+/g, '');

  // Full ISO: 2025-06-13T10:42:25
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(joined)) {
    return { timestamp: joined, valid: true };
  }
  // Moniepoint omits :00 when seconds == 0 (e.g. 2025-07-18T20:05)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(joined)) {
    return { timestamp: `${joined}:00`, valid: true };
  }
  return { timestamp: joined, valid: false };
}

export function detectMoniepoint(page1Tokens: PdfToken[]): boolean {
  const joined = page1Tokens.map((t) => t.text).join(' ');
  const hasStatementAndSummary =
    /Account\s+Statement/i.test(joined) && /Account\s+Summary/i.test(joined);
  if (!hasStatementAndSummary) return false;

  const hasHeader =
    /\bDate\b/.test(joined) &&
    /\bNarration\b/.test(joined) &&
    /\bReference\b/.test(joined) &&
    /\bDebit\b/.test(joined) &&
    /\bCredit\b/.test(joined) &&
    /\bBalance\b/.test(joined);
  if (!hasHeader) return false;

  const hasMoniepointSignature =
    /MONIEPOINT|2MPT/i.test(joined) ||
    (/Business\s+Name/i.test(joined) && /Opening\s+Balance/i.test(joined) && /Total\s+Debits/i.test(joined));

  return hasMoniepointSignature;
}

export function parseMoniepoint(pages: PdfPageTokens[]): ParseResult {
  if (pages.length === 0) {
    throw new Error('Cannot parse empty PDF pages');
  }

  const page1Tokens = pages[0].tokens;
  const header = findTableHeader(page1Tokens);
  const summary = parseAccountSummary(page1Tokens, header.headerY);
  const warnings: string[] = [];

  // 1. Build compacted continuous vertical coordinate streamY across all pages
  const streamTokens: StreamToken[] = [];
  let cursorY = 0;

  for (const pageObj of pages) {
    const kept =
      pageObj.page === 1
        ? pageObj.tokens.filter((t) => t.y < header.headerY - 5)
        : pageObj.tokens.filter((t) => t.text.trim().length > 0);

    if (kept.length === 0) continue;

    let pageTopY = -Infinity;
    let pageBottomY = Infinity;
    for (const t of kept) {
      if (t.y > pageTopY) pageTopY = t.y;
      if (t.y < pageBottomY) pageBottomY = t.y;
    }

    for (const t of kept) {
      streamTokens.push({
        ...t,
        streamY: cursorY + (pageTopY - t.y),
      });
    }

    // 38pt inter-page gap keeps trailing lines (<=36pt below page's last anchor)
    // on the current page while stitching split rows (~55-80pt below) onto the next page.
    cursorY += pageTopY - pageBottomY + 38;
  }

  // 2. Group by streamY (3pt tolerance) to find Anchor Rows
  const streamBuckets = new Map<number, StreamToken[]>();
  for (const t of streamTokens) {
    const key = Math.round(t.streamY / 3) * 3;
    let arr = streamBuckets.get(key);
    if (!arr) {
      arr = [];
      streamBuckets.set(key, arr);
    }
    arr.push(t);
  }

  interface AnchorRow {
    streamY: number;
    reference: string;
    debitKobo: number;
    creditKobo: number;
    balanceAfterKobo: number;
    dateTokens: StreamToken[];
    narrationTokens: StreamToken[];
  }

  const anchors: AnchorRow[] = [];
  const unassignedTokens: Array<{ col: ColumnName; token: StreamToken }> = [];

  const sortedBucketEntries = [...streamBuckets.entries()].sort((a, b) => a[0] - b[0]);

  for (const [bucketY, items] of sortedBucketEntries) {
    const refItems: StreamToken[] = [];
    const debitItems: StreamToken[] = [];
    const creditItems: StreamToken[] = [];
    const balanceItems: StreamToken[] = [];
    const dateItems: StreamToken[] = [];
    const narrationItems: StreamToken[] = [];

    for (const item of items) {
      const col = classifyColumn(item.x, header);
      switch (col) {
        case 'REFERENCE':
          refItems.push(item);
          break;
        case 'DEBIT':
          debitItems.push(item);
          break;
        case 'CREDIT':
          creditItems.push(item);
          break;
        case 'BALANCE':
          balanceItems.push(item);
          break;
        case 'DATE':
          dateItems.push(item);
          break;
        case 'NARRATION':
          narrationItems.push(item);
          break;
      }
    }

    const debitText = debitItems.map((i) => i.text).join('').trim();
    const creditText = creditItems.map((i) => i.text).join('').trim();
    const balanceText = balanceItems.map((i) => i.text).join('').trim();
    const refText = refItems
      .sort((a, b) => a.x - b.x)
      .map((i) => i.text.trim())
      .join(' ')
      .trim();

    const isAnchor =
      refText.length > 0 &&
      CURRENCY_TOKEN_REGEX.test(debitText) &&
      CURRENCY_TOKEN_REGEX.test(creditText) &&
      CURRENCY_TOKEN_REGEX.test(balanceText);

    if (isAnchor) {
      const debitKobo = tryParseNairaToKobo(debitText);
      const creditKobo = tryParseNairaToKobo(creditText);
      const balanceAfterKobo = tryParseNairaToKobo(balanceText);

      if (debitKobo !== null && creditKobo !== null && balanceAfterKobo !== null) {
        anchors.push({
          streamY: bucketY,
          reference: refText,
          debitKobo,
          creditKobo,
          balanceAfterKobo,
          dateTokens: [...dateItems],
          narrationTokens: [...narrationItems],
        });
        continue;
      }
    }

    for (const item of dateItems) {
      unassignedTokens.push({ col: 'DATE', token: item });
    }
    for (const item of narrationItems) {
      unassignedTokens.push({ col: 'NARRATION', token: item });
    }
  }

  // 3. Nearest-anchor assignment for wrapped DATE & NARRATION tokens
  // Binary search since anchors are sorted ascending by streamY
  for (const { col, token } of unassignedTokens) {
    if (anchors.length === 0) break;

    let lo = 0;
    let hi = anchors.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (anchors[mid].streamY < token.streamY) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    let bestIdx = lo;
    if (lo > 0) {
      const dCurr = Math.abs(anchors[lo].streamY - token.streamY);
      const dPrev = Math.abs(anchors[lo - 1].streamY - token.streamY);
      if (dPrev < dCurr) {
        bestIdx = lo - 1;
      }
    }

    if (col === 'DATE') {
      anchors[bestIdx].dateTokens.push(token);
    } else if (col === 'NARRATION') {
      anchors[bestIdx].narrationTokens.push(token);
    }
  }

  // 4. Materialize Transactions
  let parsedDebitsKobo = 0;
  let parsedCreditsKobo = 0;

  const rawTransactions: Array<Transaction & { _seq: number }> = anchors.map((anchor, idx) => {
    const { timestamp, valid } = normalizeTimestamp(anchor.dateTokens);
    if (!valid) {
      warnings.push(`Row ${idx + 1} (${anchor.reference}): irregular timestamp "${timestamp}"`);
    }

    const narration = anchor.narrationTokens
      .slice()
      .sort((a, b) => a.streamY - b.streamY || a.x - b.x)
      .map((t) => t.text.trim())
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    parsedDebitsKobo += anchor.debitKobo;
    parsedCreditsKobo += anchor.creditKobo;

    const baseReference = extractBaseReference(anchor.reference);
    const classified = classifyMoniepointRow(
      narration,
      anchor.reference,
      anchor.debitKobo,
      anchor.creditKobo,
      summary.accountHolderName,
    );

    return {
      id: `${idx}-${anchor.reference}`,
      timestamp,
      narration,
      reference: anchor.reference,
      baseReference,
      debitKobo: anchor.debitKobo,
      creditKobo: anchor.creditKobo,
      balanceAfterKobo: anchor.balanceAfterKobo,
      direction: classified.direction,
      category: classified.category,
      counterparty: classified.counterparty,
      isSelfTransfer: classified.isSelfTransfer,
      isGateway: classified.isGateway,
      isReversal: classified.isReversal,
      hasBundledTransferFee: false,
      _seq: idx,
    };
  });

  // 5. Equal-Timestamp Ordering Fix
  rawTransactions.sort((a, b) => {
    if (a.timestamp !== b.timestamp) {
      return a.timestamp < b.timestamp ? -1 : 1;
    }
    if (a.baseReference === b.baseReference) {
      const pa = refExecutionPriority(a.reference);
      const pb = refExecutionPriority(b.reference);
      if (pa !== pb) return pa - pb;
    }
    return a._seq - b._seq;
  });

  const transactions: Transaction[] = rawTransactions.map(({ _seq: _drop, ...tx }) => tx);

  // 6. Post-process Reversal Pairing + Bundled Transfer Fee Flags
  pairReversals(transactions);
  flagBundledTransferFees(transactions);

  const deltaDebitsKobo = parsedDebitsKobo - summary.totalDebitsKobo;
  const deltaCreditsKobo = parsedCreditsKobo - summary.totalCreditsKobo;
  const matchesSummary =
    deltaDebitsKobo === 0 &&
    deltaCreditsKobo === 0 &&
    summary.openingBalanceKobo - parsedDebitsKobo + parsedCreditsKobo === summary.closingBalanceKobo;

  return {
    summary,
    transactions,
    checksum: {
      parsedDebitsKobo,
      parsedCreditsKobo,
      matchesSummary,
      deltaDebitsKobo,
      deltaCreditsKobo,
    },
    warnings,
  };
}
