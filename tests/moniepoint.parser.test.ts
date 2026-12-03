import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectBankAdapter } from '../src/adapters/detector.ts';
import type { PdfPageTokens } from '../src/adapters/types.ts';
import { formatKoboToNaira, parseNairaToKobo } from '../src/core/kobo.ts';

const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/moniepoint.synthetic.json');
const syntheticPages = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as PdfPageTokens[];

describe('kobo currency math', () => {
  it('converts Naira strings to exact integer kobo without float drift', () => {
    expect(parseNairaToKobo('0.00')).toBe(0);
    expect(parseNairaToKobo('0.75')).toBe(75);
    expect(parseNairaToKobo('1,010.00')).toBe(101000);
    expect(parseNairaToKobo('22,521.50')).toBe(2252150);
    expect(formatKoboToNaira(3897850)).toBe('₦38,978.50');
  });
});

describe('Moniepoint adapter against synthetic multi-page fixture', () => {
  it('fingerprints Page 1 as moniepoint', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    expect(adapter.id).toBe('moniepoint');
  });

  it('parses all 16 rows with exact kobo checksum match (checksum.matchesSummary === true)', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    expect(result.summary.bank).toBe('moniepoint');
    expect(result.summary.currency).toBe('NGN');
    expect(result.summary.periodStart).toBe('2025-06-01');
    expect(result.summary.periodEnd).toBe('2026-05-31');
    expect(result.summary.openingBalanceKobo).toBe(500000);
    expect(result.summary.totalDebitsKobo).toBe(2252150);
    expect(result.summary.totalCreditsKobo).toBe(5650000);
    expect(result.summary.closingBalanceKobo).toBe(3897850);

    expect(result.transactions.length).toBe(16);
    expect(result.checksum.deltaDebitsKobo).toBe(0);
    expect(result.checksum.deltaCreditsKobo).toBe(0);
    expect(result.checksum.matchesSummary).toBe(true);
    expect(result.warnings).toEqual([]);
  });

  it('stitches split rows across page breaks (Page 1 -> Page 2) and normalizes :00 omitted timestamps', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const stitched = result.transactions.find((t) => t.timestamp === '2025-06-13T10:42:25');
    expect(stitched).toBeDefined();
    expect(stitched?.narration).toBe('SAMPLE POS AGENT');
    expect(stitched?.debitKobo).toBe(400000);
    expect(stitched?.category).toBe('POS_AGENT_CASHOUT');

    const omittedSeconds = result.transactions.find((t) => t.timestamp === '2025-07-18T20:05:00');
    expect(omittedSeconds).toBeDefined();
    expect(omittedSeconds?.category).toBe('AIRTIME');
  });

  it('pairs _RVSL credits back to their failed _DEBIT_0 transactions', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const reversals = result.transactions.filter((t) => t.isReversal);
    expect(reversals.length).toBe(1);
    expect(reversals[0].pairedReversalId).toBeDefined();
  });

  it('enforces canonical execution order on equal-timestamp rows (_DEBIT_0 before _DEBIT_1 before _DEBIT_2)', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const group = result.transactions.filter((t) => t.timestamp === '2026-04-20T17:31:24');
    expect(group.length).toBe(3);
    expect(group[0].reference).toMatch(/_DEBIT_0$/);
    expect(group[1].reference).toMatch(/_DEBIT_1$/);
    expect(group[1].category).toBe('FEE_VAT');
    expect(group[2].reference).toMatch(/_DEBIT_2$/);
    expect(group[2].category).toBe('FEE_STAMP_DUTY');
  });

  it('extracts line-wrapped MFDS counterparties and strips trailing dashes on POS Transfer names', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const mfds = result.transactions.find((t) => t.reference.startsWith('MFDS'));
    expect(mfds?.counterparty).toBe('Zainab Sulaimon');

    const posDash = result.transactions.find((t) => t.timestamp === '2026-04-21T11:26:55');
    expect(posDash?.counterparty).toBe('Tola Adekunle');
    expect(posDash?.category).toBe('POS_AGENT_CASHOUT');
  });

  it('detects self-transfers accurately without false-positives on inbound transfers to owner', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const selfTransfers = result.transactions.filter((t) => t.isSelfTransfer);
    expect(selfTransfers.length).toBe(1);
    expect(selfTransfers[0].category).toBe('SELF_TRANSFER');

    const nipInflow = result.transactions.find((t) => /^NIP Transfer to/i.test(t.narration));
    expect(nipInflow).toBeDefined();
    expect(nipInflow?.isSelfTransfer).toBe(false);
    expect(nipInflow?.category).toBe('TRANSFER_IN');
  });
});
