import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { detectBankAdapter } from '../src/adapters/detector.ts';
import type { PdfPageTokens } from '../src/adapters/types.ts';
import { computeWrappedReport, getTaxReceiptBreakdown } from '../src/core/analytics.ts';
import { formatStealthHourWindow, getWrappedCopy } from '../src/core/copy.ts';
import { createDemoParseResult, createOpayDemoParseResult } from '../src/core/demoData.ts';

const fixturePath = path.resolve(process.cwd(), 'tests/fixtures/moniepoint.synthetic.json');
const syntheticPages = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as PdfPageTokens[];
const opayFixturePath = path.resolve(process.cwd(), 'tests/fixtures/opay.synthetic.json');
const opaySyntheticPages = JSON.parse(fs.readFileSync(opayFixturePath, 'utf8')) as PdfPageTokens[];

describe('Wrapped analytics engine', () => {
  it('computes net-of-reversal, taxman, telecom, and archetype metrics for the synthetic fixture', () => {
    const adapter = detectBankAdapter(syntheticPages[0].tokens);
    const parsed = adapter.parse(syntheticPages);
    const report = computeWrappedReport(parsed);

    expect(report.checksum.matchesSummary).toBe(true);
    expect(report.reversalsCount).toBe(1);
    expect(report.reversalsRescuedKobo).toBe(100000);
    expect(report.selfTransferCount).toBe(1);
    expect(report.selfTransferVolumeKobo).toBe(501000);

    // Excluded 1 reversal + 1 paired debit + 1 self-transfer from 16 raw rows => 13 active rows
    expect(report.activeTxCount).toBe(13);

    expect(report.emtlCount).toBe(1);
    expect(report.vatCount).toBe(1);
    expect(report.stampDutyCount).toBe(1);
    expect(report.cardFeeCount).toBe(2);
    expect(report.confirmedChargesKobo).toBe(5000 + 75 + 5000 + 20000 + 1500);

    expect(report.topBeneficiary?.name).toBe('Bola Tinubu Test');
    expect(report.topSponsor?.name).toBe('Chidi Okonkwo');
    expect(report.peakBallerMonth?.month).toBe('2025-06');
    expect(report.archetype.title.length).toBeGreaterThan(0);
  });

  it('computes valid demo report for 1-click preview', () => {
    const demo = createDemoParseResult();
    const report = computeWrappedReport(demo);

    expect(report.checksum.matchesSummary).toBe(true);
    expect(report.activeTxCount).toBeGreaterThanOrEqual(340);
    expect(report.netInflowKobo).toBeGreaterThanOrEqual(400_000_000);
    expect(report.emtlCount + report.stampDutyCount).toBeGreaterThanOrEqual(35);
    expect(report.confirmedChargesKobo).toBeGreaterThanOrEqual(300_000);
    expect(report.reversalsCount).toBe(2);
    expect(report.selfTransferCount).toBeGreaterThanOrEqual(10);
    expect(report.midnightDebitCount).toBeGreaterThanOrEqual(20);
    expect(report.topBeneficiary?.name).toBe('Aminat Bello');
    expect(report.topBeneficiary?.count).toBeGreaterThanOrEqual(25);

    const copy = getWrappedCopy(report, false);
    expect(copy.intro.headline).toBe('THE RECEIPTS ARE IN.');
    expect(copy.intro.statusPill).toBe('100% CHECKSUM VERIFIED • OFFLINE');
    expect(copy.taxman.receiptStamp).toBe('PAID TO CBN');
    expect(copy.midnight.headline).toBe('AFTER-HOURS MOVES.');
    expect(copy.reversalsOrRhythm.headline).toBe('BACK FROM THE DEAD.');

    const stealthCopy = getWrappedCopy(report, true);
    expect(stealthCopy.ballerSapa.troughPinCopy).toContain('The exact figure stays offline.');
  });

  it('applies Business Mode voice swaps and THE VOLUME ENGINE archetype', () => {
    const demo = createDemoParseResult();
    const report = computeWrappedReport(demo);
    const bizReport = {
      ...report,
      businessMode: { ...report.businessMode, enabled: true },
      archetype: {
        id: 'VOLUME_ENGINE' as const,
        title: 'THE VOLUME ENGINE',
        tagline: 'Relentless daily turnover.',
        badge: 'MERCHANT TIER',
      },
      reversalsCount: 0,
    };

    const bizCopy = getWrappedCopy(bizReport, false);
    expect(bizCopy.flow.headline).toBe('VOLUME PROCESSED.');
    expect(bizCopy.ballerSapa.headline).toBe('PEAK VS. QUIET.');
    expect(bizCopy.ballerSapa.peakPinLabel).toContain('BIGGEST SALES MONTH');
    expect(bizCopy.ballerSapa.troughPinLabel).toContain('SLOWEST MONTH');
    expect(bizCopy.leaderboard.headline).toBe('TOP REPEAT CLIENT.');
    expect(bizCopy.reversalsOrRhythm.headline).toBe('YOUR PEAK WINDOW.');
    expect(bizCopy.archetype.title).toBe('THE VOLUME ENGINE');
    expect(bizCopy.archetype.badge).toBe('MERCHANT TIER');
  });

  it('deduplicates OWealth sweeps, computes combined liquid Peak Sapa, and awards OWEALTH_RECYCLER on OPay data', () => {
    const opayAdapter = detectBankAdapter(opaySyntheticPages[0].tokens);
    const opayParsed = opayAdapter.parse(opaySyntheticPages);
    const opayReport = computeWrappedReport(opayParsed);

    expect(opayReport.owealth.hasSavingsLedger).toBe(true);
    expect(opayReport.owealth.sweepCount).toBe(2); // 4 paired rows deduplicated to 2 sweeps
    expect(opayReport.owealth.interestDaysCount).toBe(2);
    expect(opayReport.owealth.totalInterestEarnedKobo).toBe(25050);
    // Excluded 4 sweep rows + 1 self-transfer + 2 interest credits from 14 raw rows => 7 active rows
    expect(opayReport.activeTxCount).toBe(7);
    // OWealth interest credits (06:00 AM) must not pollute activity rhythm counters
    expect(opayReport.hourCounts[6]).toBe(0);
    // Peak Sapa uses combined Wallet + Savings balance (₦300 + ₦6,125.25 = ₦6,425.25 = 642,525 kobo), NOT standalone Wallet ₦300
    expect(opayReport.peakSapaMoment.balanceKobo).toBe(642525);

    const opayDemo = createOpayDemoParseResult();
    const demoReport = computeWrappedReport(opayDemo);
    expect(demoReport.checksum.matchesSummary).toBe(true);
    expect(demoReport.owealth.sweepCount).toBe(44);
    expect(demoReport.owealth.interestDaysCount).toBe(35);
    expect(demoReport.owealth.totalInterestEarnedKobo).toBe(35 * 4250);
    expect(demoReport.hourCounts[6]).toBe(0);
    expect(demoReport.archetype.id).toBe('OWEALTH_RECYCLER');

    const opayCopy = getWrappedCopy(demoReport, false);
    expect(opayCopy.wrappedHeader).toBe('OPAY WRAPPED • 2026');
    expect(opayCopy.archetype.title).toBe('OWEALTH RECYCLER');
    expect(opayCopy.archetype.badge).toBe('AUTO-SWEEP VETERAN');
    expect(opayCopy.flow.owealthFootnote).toContain('44 OWealth internal sweeps');
  });

  it('reconciles all Taxman receipt rows to THE SILENT BILL total with 0 kobo delta for both Moniepoint and OPay', () => {
    const mpReport = computeWrappedReport(createDemoParseResult());
    const mpReceipt = getTaxReceiptBreakdown(mpReport);
    const mpRowSum = mpReceipt.items.reduce((s, row) => s + row.amountKobo, 0);
    expect(mpReceipt.items.some((r) => r.label.startsWith('CARD & ACCOUNT FEES'))).toBe(true);
    expect(mpRowSum).toBe(mpReceipt.totalKobo);
    expect(mpReceipt.totalKobo).toBe(mpReport.confirmedChargesKobo + mpReport.estimatedBundledFeesKobo);

    const opayReport = computeWrappedReport(createOpayDemoParseResult());
    const opayReceipt = getTaxReceiptBreakdown(opayReport);
    const opayRowSum = opayReceipt.items.reduce((s, row) => s + row.amountKobo, 0);
    expect(opayRowSum).toBe(opayReceipt.totalKobo);
    expect(opayReceipt.totalKobo).toBe(opayReport.confirmedChargesKobo + opayReport.estimatedBundledFeesKobo);
  });

  it('masks Card 4 trough dates and Card 5 late-night timestamps into hour windows in Stealth Mode', () => {
    expect(formatStealthHourWindow('00:00')).toBe('00:00–01:00 WAT');
    expect(formatStealthHourWindow('2026-01-09T00:45:00')).toBe('00:00–01:00 WAT');
    expect(formatStealthHourWindow('01:22 WAT')).toBe('01:00–02:00 WAT');
    expect(formatStealthHourWindow('02:14')).toBe('02:00–03:00 WAT');
    expect(formatStealthHourWindow('03:05')).toBe('03:00–04:00 WAT');
    expect(formatStealthHourWindow('2026-04-12T04:59:59')).toBe('04:00–05:00 WAT');

    for (const report of [
      computeWrappedReport(createDemoParseResult()),
      computeWrappedReport(createOpayDemoParseResult()),
    ]) {
      const normal = getWrappedCopy(report, false);
      const stealth = getWrappedCopy(report, true);

      expect(normal.midnight.wildestTime).toMatch(/^\d{2}:\d{2} WAT$/);
      expect(stealth.midnight.wildestTime).toMatch(/^\d{2}:00–\d{2}:00 WAT$/);
      expect(stealth.midnight.wildestTime).not.toBe(normal.midnight.wildestTime);
      expect(stealth.midnight.highlightTag).toContain(stealth.midnight.wildestTime);
      expect(stealth.midnight.highlightTag).not.toMatch(/\b\d{1,2}\s+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/);

      if (report.peakSapaMoment && !report.businessMode.enabled) {
        expect(stealth.ballerSapa.troughPinLabel).toBe(`LOWEST POINT • ${report.peakSapaMoment.monthLabel}`);
        expect(stealth.ballerSapa.troughPinLabel).not.toMatch(/LOWEST POINT • \d{2} /);
      }
    }
  });
});
