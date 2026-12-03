import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectBankAdapter } from '../src/adapters/detector.ts';
import type { PdfPageTokens } from '../src/adapters/types.ts';

const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/opay.synthetic.json');
const syntheticPages = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as PdfPageTokens[];

describe('OPay dual-section adapter against synthetic multi-page fixture', () => {
  it('fingerprints Page 1 as opay', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    expect(adapter.id).toBe('opay');
  });

  it('parses Wallet + Savings sections with 0 kobo delta and 0 count delta across mid-page transition', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    expect(result.summary.bank).toBe('opay');
    expect(result.summary.accountHolderName).toBe('TOLULOPE CHIDI ADAMU');
    expect(result.summary.periodStart).toBe('2026-01-01');
    expect(result.summary.periodEnd).toBe('2026-11-30');
    expect(result.summary.openingBalanceKobo).toBe(150000);
    expect(result.summary.totalDebitsKobo).toBe(2920000);
    expect(result.summary.totalCreditsKobo).toBe(3425050);
    expect(result.summary.closingBalanceKobo).toBe(655050);

    expect(result.transactions.length).toBe(14);
    expect(result.checksum.matchesSummary).toBe(true);
    expect(result.checksum.deltaDebitsKobo).toBe(0);
    expect(result.checksum.deltaCreditsKobo).toBe(0);
    expect(result.warnings).toEqual([]);

    const sections = result.checksum.sectionChecksums;
    expect(sections).toHaveLength(2);
    expect(sections?.[0]).toMatchObject({
      section: 'WALLET',
      parsedDebitCount: 6,
      parsedCreditCount: 4,
      expectedDebitCount: 6,
      expectedCreditCount: 4,
      parsedDebitsKobo: 2820000,
      parsedCreditsKobo: 2900000,
      matchesSummary: true,
    });
    expect(sections?.[1]).toMatchObject({
      section: 'SAVINGS',
      parsedDebitCount: 1,
      parsedCreditCount: 3,
      expectedDebitCount: 1,
      expectedCreditCount: 3,
      parsedDebitsKobo: 100000,
      parsedCreditsKobo: 525050,
      matchesSummary: true,
    });
  });

  it('stitches vertically centered descriptions, cross-page rows, strips footers, and classifies OPay categories', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const result = adapter.parse(syntheticPages);

    const chowdeck = result.transactions.find((t) => t.reference === 'OPW-003');
    expect(chowdeck?.narration).toBe('Transfer to CHOWDECK | Paystack | Jollof Bowl');
    expect(chowdeck?.category).toBe('FOOD_MERCHANT');
    expect(chowdeck?.counterparty).toBe('Chowdeck');

    const sporty = result.transactions.find((t) => t.reference === 'OPW-007');
    expect(sporty?.accountSection).toBe('WALLET');
    expect(sporty?.narration).toBe('Transfer to SPORTYBET | Gaming Wallet Funding');
    expect(sporty?.category).toBe('BETTING');
    expect(sporty?.counterparty).toBe('SportyBet');

    const selfTransfer = result.transactions.find((t) => t.reference === 'OPW-006');
    expect(selfTransfer?.category).toBe('SELF_TRANSFER');
    expect(selfTransfer?.isSelfTransfer).toBe(true);

    const sweepRows = result.transactions.filter((t) => t.category === 'OWEALTH_SWEEP');
    expect(sweepRows).toHaveLength(4);
    expect(sweepRows.every((t) => t.isInternalSavingsSweep === true)).toBe(true);

    const interestRows = result.transactions.filter((t) => t.category === 'OWEALTH_INTEREST');
    expect(interestRows).toHaveLength(2);
    expect(interestRows.reduce((s, t) => s + t.creditKobo, 0)).toBe(25050);

    // Ensure legal footer stamp tokens never polluted narrations
    expect(result.transactions.some((t) => /CERTIFIED TRUE COPY|opayweb\.com/i.test(t.narration))).toBe(false);
  });
});
