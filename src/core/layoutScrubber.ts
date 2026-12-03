import type { PdfPageTokens, PdfToken } from '../adapters/types.ts';

const SAFE_LAYOUT_KEYWORDS = new Set([
  'account',
  'statement',
  'summary',
  'business',
  'name',
  'number',
  'currency',
  'ngn',
  'date',
  'period',
  'opening',
  'closing',
  'balance',
  'total',
  'debit',
  'debits',
  'credit',
  'credits',
  'money',
  'in',
  'out',
  'narration',
  'description',
  'reference',
  'transaction',
  'trans',
  'time',
  'value',
  'after',
  'channel',
  'wallet',
  'savings',
  'count',
  'moniepoint',
  'opay',
  'page',
]);

function scrubWord(segment: string): string {
  const trimmed = segment.trim();
  if (!trimmed) return '';

  // Any segment containing digits (amounts, account numbers, phones, dates, refs) -> [NUM]
  if (/\d/.test(trimmed)) {
    return '[NUM]';
  }

  // Structural separators
  if (/^[&:/|—–-]+$/.test(trimmed)) {
    return trimmed;
  }

  const core = trimmed.replace(/^[^A-Za-z₦]+|[^A-Za-z]+$/g, '');
  if (!core) {
    return /^₦$/.test(trimmed) ? '₦' : '[TEXT]';
  }

  if (/^[A-Za-z]+$/.test(core) && SAFE_LAYOUT_KEYWORDS.has(core.toLowerCase())) {
    return core;
  }

  return '[TEXT]';
}

export function scrubTextForDebug(raw: string): string {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  return parts.map(scrubWord).join(' ');
}

function groupByY(tokens: PdfToken[], tolerance = 3): Array<{ y: number; items: PdfToken[] }> {
  const buckets = new Map<number, PdfToken[]>();
  for (const t of tokens) {
    const key = Math.round(t.y / tolerance) * tolerance;
    const arr = buckets.get(key);
    if (arr) arr.push(t);
    else buckets.set(key, [t]);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([y, items]) => ({
      y,
      items: items.slice().sort((a, b) => a.x - b.x),
    }));
}

/**
 * Produces a strictly anonymized Page 1 layout snapshot (coordinates + allowlisted
 * structural headers only) so users can safely share parsing diagnostics.
 */
export function scrubPageLayoutForDebug(page1: PdfPageTokens): string {
  const dims =
    page1.width && page1.height ? `${page1.width}x${page1.height}` : 'unknown-size';
  const lines = groupByY(page1.tokens, 3).slice(0, 40);
  const formattedLines = lines.map((line) => {
    const items = line.items
      .map((t) => `[x=${Math.round(t.x)}] ${scrubTextForDebug(t.text)}`)
      .join(' | ');
    return `y=${line.y}: ${items}`;
  });

  return [`Page 1: ${dims} (${page1.tokens.length} tokens)`, ...formattedLines].join('\n');
}
