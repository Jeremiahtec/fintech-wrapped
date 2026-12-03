import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectBankAdapter } from '../src/adapters/detector.ts';
import type { PdfPageTokens } from '../src/adapters/types.ts';
import { formatKoboToNaira, parseNairaToKobo } from '../src/core/kobo.ts';
import { scrubPageLayoutForDebug } from '../src/core/layoutScrubber.ts';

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

  it('parses Portrait A4 Moniepoint Personal headers with stacked x < 350 summary values and ₦ prefixes', () => {
    const portraitPages: PdfPageTokens[] = [
      {
        page: 1,
        width: 595,
        height: 842,
        tokens: [
          { page: 1, x: 40, y: 790, text: 'MONIEPOINT MICROFINANCE BANK' },
          { page: 1, x: 40, y: 770, text: 'Account Statement' },
          { page: 1, x: 40, y: 748, text: 'Account Summary' },
          { page: 1, x: 40, y: 726, text: 'Account Name' },
          { page: 1, x: 40, y: 710, text: 'TEMITOPE BOLA ADEYEMI' },
          // Stacked summary labels & values all positioned at x < 350 with ₦ prefixes
          { page: 1, x: 40, y: 682, text: 'Opening Balance' },
          { page: 1, x: 165, y: 682, text: 'Total Debit' },
          { page: 1, x: 265, y: 682, text: 'Total Credit' },
          { page: 1, x: 350, y: 682, text: 'Closing Balance' },
          { page: 1, x: 40, y: 666, text: '₦2,648.00' },
          { page: 1, x: 165, y: 666, text: '₦1,200.00' },
          { page: 1, x: 265, y: 666, text: '₦5,000.00' },
          { page: 1, x: 350, y: 666, text: '₦6,448.00' },
          // Table Header
          { page: 1, x: 40, y: 630, text: 'Date' },
          { page: 1, x: 130, y: 630, text: 'Narration' },
          { page: 1, x: 290, y: 630, text: 'Reference' },
          { page: 1, x: 410, y: 630, text: 'Debit' },
          { page: 1, x: 465, y: 630, text: 'Credit' },
          { page: 1, x: 520, y: 630, text: 'Balance' },
          // Row 1
          { page: 1, x: 40, y: 596, text: '2026-02-10T10:15:00' },
          { page: 1, x: 130, y: 596, text: 'Transfer from CHIDI TEST' },
          { page: 1, x: 290, y: 596, text: 'MIT|2MPT|P001_CREDIT_0' },
          { page: 1, x: 410, y: 596, text: '0.00' },
          { page: 1, x: 465, y: 596, text: '5,000.00' },
          { page: 1, x: 520, y: 596, text: '7,648.00' },
          // Row 2
          { page: 1, x: 40, y: 564, text: '2026-03-14T18:22:00' },
          { page: 1, x: 130, y: 564, text: 'TRANSFER TO AMINA TEST OPay' },
          { page: 1, x: 290, y: 564, text: 'TRF|2MPT|P002_DEBIT_0' },
          { page: 1, x: 410, y: 564, text: '1,200.00' },
          { page: 1, x: 465, y: 564, text: '0.00' },
          { page: 1, x: 520, y: 564, text: '6,448.00' },
        ],
      },
    ];

    const adapter = detectBankAdapter(portraitPages[0].tokens);
    expect(adapter.id).toBe('moniepoint');
    const result = adapter.parse(portraitPages);

    expect(result.summary.accountHolderName).toBe('TEMITOPE BOLA ADEYEMI');
    expect(result.summary.periodStart).toBe('2026-02-10');
    expect(result.summary.periodEnd).toBe('2026-03-14');
    expect(result.summary.openingBalanceKobo).toBe(264800);
    expect(result.summary.totalDebitsKobo).toBe(120000);
    expect(result.summary.totalCreditsKobo).toBe(500000);
    expect(result.summary.closingBalanceKobo).toBe(644800);
    expect(result.checksum.matchesSummary).toBe(true);
    expect(result.checksum.summaryFound).toBe(true);
  });

  it('derives fallback summary totals without throwing when Page 1 summary numbers are absent', () => {
    const fallbackPages: PdfPageTokens[] = [
      {
        page: 1,
        tokens: [
          { page: 1, x: 40, y: 780, text: 'MONIEPOINT MICROFINANCE BANK' },
          { page: 1, x: 40, y: 755, text: 'Account Statement' },
          { page: 1, x: 40, y: 735, text: 'Account Summary' },
          { page: 1, x: 40, y: 710, text: 'Business Name' },
          { page: 1, x: 140, y: 710, text: 'SAMPLE ENTERPRISE' },
          // Table Header (summary totals intentionally omitted)
          { page: 1, x: 40, y: 650, text: 'Date' },
          { page: 1, x: 130, y: 650, text: 'Narration' },
          { page: 1, x: 290, y: 650, text: 'Reference' },
          { page: 1, x: 410, y: 650, text: 'Debit' },
          { page: 1, x: 465, y: 650, text: 'Credit' },
          { page: 1, x: 520, y: 650, text: 'Balance' },
          // Row 1: opening before row 1 = 3,500 + 0 - 2,000 = 1,500.00 (150,000 kobo)
          { page: 1, x: 40, y: 616, text: '2026-05-01T09:00:00' },
          { page: 1, x: 130, y: 616, text: 'Transfer from CLIENT ALPHA' },
          { page: 1, x: 290, y: 616, text: 'MIT|2MPT|F001_CREDIT_0' },
          { page: 1, x: 410, y: 616, text: '0.00' },
          { page: 1, x: 465, y: 616, text: '2,000.00' },
          { page: 1, x: 520, y: 616, text: '3,500.00' },
          // Row 2
          { page: 1, x: 40, y: 586, text: '2026-05-02T14:30:00' },
          { page: 1, x: 130, y: 586, text: 'AIRTIME TO 08000000001 MTN' },
          { page: 1, x: 290, y: 586, text: 'ATP|2MPT|F002_DEBIT_0' },
          { page: 1, x: 410, y: 586, text: '500.00' },
          { page: 1, x: 465, y: 586, text: '0.00' },
          { page: 1, x: 520, y: 586, text: '3,000.00' },
        ],
      },
    ];

    const adapter = detectBankAdapter(fallbackPages[0].tokens);
    const result = adapter.parse(fallbackPages);

    expect(result.transactions.length).toBe(2);
    expect(result.summary.openingBalanceKobo).toBe(150000);
    expect(result.summary.totalCreditsKobo).toBe(200000);
    expect(result.summary.totalDebitsKobo).toBe(50000);
    expect(result.summary.closingBalanceKobo).toBe(300000);
    expect(result.checksum.matchesSummary).toBe(false);
    expect(result.checksum.summaryFound).toBe(false);
    expect(result.warnings.length).toBeGreaterThanOrEqual(1);
  });

  it('scrubs all personal names, addresses, account numbers, and Naira figures via strict allowlist', () => {
    const piiPage: PdfPageTokens = {
      page: 1,
      width: 595,
      height: 842,
      tokens: [
        { page: 1, x: 40, y: 780, text: 'Moniepoint Account Statement' },
        { page: 1, x: 40, y: 750, text: 'Account Name: OLUMIDE ADEKOLA' },
        { page: 1, x: 40, y: 730, text: 'Account Number: 8123456789' },
        { page: 1, x: 40, y: 710, text: 'No. 42 Bourdillon Road, Ikoyi, Lagos' },
        { page: 1, x: 40, y: 690, text: 'Opening Balance ₦1,450,820.55' },
        { page: 1, x: 40, y: 670, text: 'olumide@privatebank.ng' },
      ],
    };

    const scrubbed = scrubPageLayoutForDebug(piiPage);
    expect(scrubbed).toContain('Page 1: 595x842 (6 tokens)');
    expect(scrubbed).toContain('Moniepoint Account Statement');
    expect(scrubbed).toContain('Opening Balance [NUM]');
    expect(scrubbed).toContain('Account Name');
    expect(scrubbed).toContain('Account Number');

    // Zero PII leaks
    expect(scrubbed).not.toMatch(/OLUMIDE|ADEKOLA|Bourdillon|Ikoyi|Lagos|privatebank/i);
    expect(scrubbed).not.toMatch(/8123456789|1,450,820|\b42\b/);
  });
});
