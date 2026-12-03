import type { ParseChecksum, ParseResult, StatementSummary, Transaction } from '../adapters/types.ts';

export type ArchetypeId =
  | 'MIDNIGHT_MENACE'
  | 'TELECOM_SPONSOR'
  | 'POS_COMMANDER'
  | 'WALLET_TELEPORTER'
  | 'CBN_TAXPAYER'
  | 'OWEALTH_RECYCLER'
  | 'SMOOTH_OPERATOR'
  | 'VOLUME_ENGINE';

export interface ArchetypeInfo {
  id: ArchetypeId;
  title: string;
  tagline: string;
  badge: string;
}

export interface CounterpartyStat {
  name: string;
  count: number;
  totalKobo: number;
}

export interface MonthlyStat {
  month: string; // YYYY-MM
  label: string; // e.g. Jun '25
  inflowKobo: number;
  spendKobo: number;
  avgBalanceKobo: number;
  minBalanceKobo: number;
}

export interface WrappedReport {
  summary: StatementSummary;
  checksum: ParseChecksum;
  totalRawTxCount: number;
  activeTxCount: number;

  // Money flow (net of paired reversals & self-transfers)
  netInflowKobo: number;
  netSpendKobo: number;
  netFlowDeltaKobo: number;
  selfTransferCount: number;
  selfTransferVolumeKobo: number;
  reversalsCount: number;
  reversalsRescuedKobo: number;

  // Taxman / Charges
  emtlCount: number;
  emtlKobo: number;
  stampDutyCount: number;
  stampDutyKobo: number;
  vatCount: number;
  vatKobo: number;
  cardFeeCount: number;
  cardFeeKobo: number;
  confirmedChargesKobo: number;
  bundledTransferFeeCount: number;
  estimatedBundledFeesKobo: number;

  // Peak Baller vs Peak Sapa
  monthly: MonthlyStat[];
  peakBallerMonth: MonthlyStat | null;
  peakSapaMoment: {
    timestamp: string;
    monthLabel: string;
    balanceKobo: number;
    lowestAvgMonth: MonthlyStat | null;
  };

  // Midnight Menace (00:00 - 04:59 WAT)
  midnightDebitCount: number;
  midnightDebitSharePct: number;
  midnightSpendKobo: number;
  wildestMidnightTx: Transaction | null;

  // Leaderboards (non-gateway, non-self, non-POS, non-fee)
  topBeneficiary: CounterpartyStat | null;
  topBeneficiaries: CounterpartyStat[];
  topSponsor: CounterpartyStat | null;
  topSponsors: CounterpartyStat[];

  // Lifestyle & Telecom
  airtimeKobo: number;
  airtimeCount: number;
  dataKobo: number;
  dataCount: number;
  telecomSpendKobo: number;
  telecomSharePct: number;
  telecomByNetwork: Array<{ network: string; count: number; totalKobo: number; sharePct: number }>;
  posCashoutKobo: number;
  posCashoutCount: number;
  onlineCheckoutKobo: number;
  onlineCheckoutCount: number;
  cardPosKobo: number;
  cardPosCount: number;
  foodMerchantKobo: number;
  foodMerchantCount: number;
  bettingKobo: number;
  bettingCount: number;

  // OWealth (OPay dual-ledger savings & interest)
  owealth: {
    hasSavingsLedger: boolean;
    sweepCount: number;
    autoSaveCount: number;
    withdrawalCount: number;
    sweepVolumeKobo: number;
    interestDaysCount: number;
    totalInterestEarnedKobo: number;
    closingSavingsBalanceKobo: number;
  };

  // Cadence
  dayOfWeekCounts: Array<{ day: string; count: number; spendKobo: number }>;
  hourCounts: number[];
  busiestDay: { day: string; count: number };
  peakHour: { hour: number; count: number };

  // Archetype & Business Mode
  archetype: ArchetypeInfo;
  businessMode: {
    enabled: boolean;
    reason: string | null;
    busiestSalesDay: string | null;
    peakCustomerHour: number | null;
    avgTicketKobo: number;
  };
}

export interface TaxReceiptLineItem {
  label: string;
  count: number;
  amountKobo: number;
}

/**
 * Single source of truth for the Taxman thermal receipt rows & total so
 * every displayed line adds up cleanly to THE SILENT BILL total (0 kobo delta).
 */
export function getTaxReceiptBreakdown(report: WrappedReport): {
  items: TaxReceiptLineItem[];
  totalKobo: number;
} {
  const items: TaxReceiptLineItem[] = [
    {
      label: `EMTL LEVIES (${report.emtlCount}×)`,
      count: report.emtlCount,
      amountKobo: report.emtlKobo,
    },
    {
      label: `STAMP DUTY (${report.stampDutyCount}×)`,
      count: report.stampDutyCount,
      amountKobo: report.stampDutyKobo,
    },
    {
      label: `VAT ON TRANSFERS (${report.vatCount}×)`,
      count: report.vatCount,
      amountKobo: report.vatKobo,
    },
  ];

  if (report.cardFeeCount > 0 || report.cardFeeKobo > 0) {
    items.push({
      label: `CARD & ACCOUNT FEES (${report.cardFeeCount}×)`,
      count: report.cardFeeCount,
      amountKobo: report.cardFeeKobo,
    });
  }

  if (report.bundledTransferFeeCount > 0 || report.estimatedBundledFeesKobo > 0) {
    items.push({
      label: `EST. BUNDLED FEES (${report.bundledTransferFeeCount}×)`,
      count: report.bundledTransferFeeCount,
      amountKobo: report.estimatedBundledFeesKobo,
    });
  }

  const totalKobo = items.reduce((sum, item) => sum + item.amountKobo, 0);
  return { items, totalKobo };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const mIdx = Number(m) - 1;
  const mon = MONTH_NAMES[mIdx] ?? ym;
  return `${mon} '${y.slice(-2)}`;
}

function getHour(ts: string): number {
  const h = Number(ts.slice(11, 13));
  return Number.isFinite(h) ? h : 0;
}

function getDayOfWeekIndex(ts: string): number {
  const d = new Date(`${ts.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? 0 : d.getUTCDay();
}

function isFeeCategory(cat: Transaction['category']): boolean {
  return cat === 'FEE_EMTL' || cat === 'FEE_STAMP_DUTY' || cat === 'FEE_VAT' || cat === 'FEE_CARD';
}

export function computeWrappedReport(parsed: ParseResult): WrappedReport {
  const { summary, transactions, checksum } = parsed;

  // Paired debit IDs to exclude alongside reversals
  const pairedDebitIds = new Set<string>();
  let reversalsCount = 0;
  let reversalsRescuedKobo = 0;
  for (const tx of transactions) {
    if (tx.isReversal && tx.pairedReversalId) {
      pairedDebitIds.add(tx.pairedReversalId);
      reversalsCount++;
      reversalsRescuedKobo += tx.creditKobo;
    } else if (tx.isReversal) {
      reversalsCount++;
      reversalsRescuedKobo += tx.creditKobo;
    }
  }

  let netInflowKobo = 0;
  let netSpendKobo = 0;
  let activeTxCount = 0;
  let selfTransferCount = 0;
  let selfTransferVolumeKobo = 0;

  let emtlCount = 0;
  let emtlKobo = 0;
  let stampDutyCount = 0;
  let stampDutyKobo = 0;
  let vatCount = 0;
  let vatKobo = 0;
  let cardFeeCount = 0;
  let cardFeeKobo = 0;
  let bundledTransferFeeCount = 0;

  let midnightDebitCount = 0;
  let midnightSpendKobo = 0;
  let wildestMidnightTx: Transaction | null = null;

  let airtimeKobo = 0;
  let airtimeCount = 0;
  let dataKobo = 0;
  let dataCount = 0;
  let posCashoutKobo = 0;
  let posCashoutCount = 0;
  let onlineCheckoutKobo = 0;
  let onlineCheckoutCount = 0;
  let cardPosKobo = 0;
  let cardPosCount = 0;
  let foodMerchantKobo = 0;
  let foodMerchantCount = 0;
  let bettingKobo = 0;
  let bettingCount = 0;

  // OWealth metrics (deduplicated internal savings sweeps + daily interest credits)
  const walletSection = checksum.sectionChecksums?.find((s) => s.section === 'WALLET');
  const savingsSection = checksum.sectionChecksums?.find((s) => s.section === 'SAVINGS');
  const hasSavingsLedger = Boolean(savingsSection) || transactions.some((t) => t.accountSection === 'SAVINGS');
  let sweepCount = 0;
  let autoSaveCount = 0;
  let withdrawalCount = 0;
  let sweepVolumeKobo = 0;
  let interestDaysCount = 0;
  let totalInterestEarnedKobo = 0;
  const seenSweepKeys = new Set<string>();
  const sweepKeyFreq = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.category === 'OWEALTH_SWEEP' || tx.isInternalSavingsSweep) {
      const amount = tx.direction === 'DEBIT' ? tx.debitKobo : tx.creditKobo;
      const key = tx.reference || `${tx.timestamp.slice(0, 16)}::${amount}`;
      sweepKeyFreq.set(key, (sweepKeyFreq.get(key) ?? 0) + 1);
    }
  }
  const seenSweepSettle = new Set<string>();
  let runningWalletBalKobo = walletSection?.openingBalanceKobo ?? summary.openingBalanceKobo;
  let runningSavingsBalKobo = savingsSection?.openingBalanceKobo ?? 0;

  let activeDebitCount = 0;
  let activeInboundCount = 0;
  let mfdsOrPosCreditCount = 0;

  const networkMap = new Map<string, { count: number; totalKobo: number }>();
  const beneficiaryMap = new Map<string, { count: number; totalKobo: number }>();
  const sponsorMap = new Map<string, { count: number; totalKobo: number }>();
  const monthlyAcc = new Map<
    string,
    { inflowKobo: number; spendKobo: number; balSumKobo: number; balCount: number; minBalKobo: number }
  >();

  const dayCounts = DAY_NAMES.map((day) => ({ day, count: 0, spendKobo: 0 }));
  const inboundDayCounts = DAY_NAMES.map((day) => ({ day, count: 0 }));
  const hourCounts = new Array<number>(24).fill(0);
  const inboundHourCounts = new Array<number>(24).fill(0);

  let lowestBalPoint: { timestamp: string; balanceKobo: number } | null = null;

  for (const tx of transactions) {
    if (hasSavingsLedger) {
      if (tx.accountSection === 'SAVINGS') {
        runningSavingsBalKobo = tx.balanceAfterKobo;
      } else {
        runningWalletBalKobo = tx.balanceAfterKobo;
      }
    }

    const isSweep = tx.category === 'OWEALTH_SWEEP' || Boolean(tx.isInternalSavingsSweep);
    const sweepAmount = tx.direction === 'DEBIT' ? tx.debitKobo : tx.creditKobo;
    const sweepKey = isSweep ? tx.reference || `${tx.timestamp.slice(0, 16)}::${sweepAmount}` : '';
    let isMidPairedSweep = false;
    if (isSweep && hasSavingsLedger) {
      const freq = sweepKeyFreq.get(sweepKey) ?? 1;
      if (freq >= 2 && !seenSweepSettle.has(sweepKey)) {
        seenSweepSettle.add(sweepKey);
        isMidPairedSweep = true;
      }
    }

    const effectiveBalanceKobo = hasSavingsLedger ? runningWalletBalKobo + runningSavingsBalKobo : tx.balanceAfterKobo;

    const ym = tx.timestamp.slice(0, 7);
    let mEntry = monthlyAcc.get(ym);
    if (!mEntry) {
      mEntry = {
        inflowKobo: 0,
        spendKobo: 0,
        balSumKobo: 0,
        balCount: 0,
        minBalKobo: effectiveBalanceKobo,
      };
      monthlyAcc.set(ym, mEntry);
    }
    if (!isMidPairedSweep) {
      mEntry.balSumKobo += effectiveBalanceKobo;
      mEntry.balCount++;
      if (effectiveBalanceKobo < mEntry.minBalKobo) {
        mEntry.minBalKobo = effectiveBalanceKobo;
      }
    }

    // Track paired reversals separately, exclude from net metrics & Peak Sapa dips
    if (tx.isReversal || pairedDebitIds.has(tx.id)) {
      continue;
    }

    if (!isMidPairedSweep && (!lowestBalPoint || effectiveBalanceKobo < lowestBalPoint.balanceKobo)) {
      lowestBalPoint = { timestamp: tx.timestamp, balanceKobo: effectiveBalanceKobo };
    }

    // Exclude double-entry OWealth savings sweeps from spend/inflow/active counts & deduplicate sweep ledger
    if (isSweep) {
      if (!seenSweepKeys.has(sweepKey)) {
        seenSweepKeys.add(sweepKey);
        sweepCount++;
        sweepVolumeKobo += sweepAmount;
        if (/^Withdrawal/i.test(tx.narration)) {
          withdrawalCount++;
        } else {
          autoSaveCount++;
        }
      }
      continue;
    }

    // Track self-transfers separately, exclude from net spend/inflow
    if (tx.category === 'SELF_TRANSFER' || tx.isSelfTransfer) {
      selfTransferCount++;
      selfTransferVolumeKobo += tx.direction === 'DEBIT' ? tx.debitKobo : tx.creditKobo;
      continue;
    }

    // Track daily OWealth interest credits exclusively in report.owealth (exclude from activeTxCount & rhythm)
    if (tx.category === 'OWEALTH_INTEREST') {
      interestDaysCount++;
      totalInterestEarnedKobo += tx.creditKobo;
      continue;
    }

    activeTxCount++;
    const hour = getHour(tx.timestamp);
    const dow = getDayOfWeekIndex(tx.timestamp);
    dayCounts[dow].count++;
    hourCounts[hour]++;

    if (tx.direction === 'CREDIT') {
      netInflowKobo += tx.creditKobo;
      mEntry.inflowKobo += tx.creditKobo;
      activeInboundCount++;
      inboundDayCounts[dow].count++;
      inboundHourCounts[hour]++;

      if (/^MFDS/i.test(tx.reference) || /POS/i.test(tx.narration)) {
        mfdsOrPosCreditCount++;
      }

      if (!isFeeCategory(tx.category) && !tx.isGateway && tx.counterparty) {
        const key = tx.counterparty;
        const curr = sponsorMap.get(key) ?? { count: 0, totalKobo: 0 };
        curr.count++;
        curr.totalKobo += tx.creditKobo;
        sponsorMap.set(key, curr);
      }
    } else {
      netSpendKobo += tx.debitKobo;
      mEntry.spendKobo += tx.debitKobo;
      dayCounts[dow].spendKobo += tx.debitKobo;
      activeDebitCount++;

      // Midnight Menace (00:00 - 04:59)
      if (hour >= 0 && hour <= 4) {
        midnightDebitCount++;
        midnightSpendKobo += tx.debitKobo;
        if (!wildestMidnightTx || tx.debitKobo > wildestMidnightTx.debitKobo) {
          wildestMidnightTx = tx;
        }
      }

      if (tx.hasBundledTransferFee) {
        bundledTransferFeeCount++;
      }

      switch (tx.category) {
        case 'FEE_EMTL':
          emtlCount++;
          emtlKobo += tx.debitKobo;
          break;
        case 'FEE_STAMP_DUTY':
          stampDutyCount++;
          stampDutyKobo += tx.debitKobo;
          break;
        case 'FEE_VAT':
          vatCount++;
          vatKobo += tx.debitKobo;
          break;
        case 'FEE_CARD':
          cardFeeCount++;
          cardFeeKobo += tx.debitKobo;
          break;
        case 'AIRTIME': {
          airtimeCount++;
          airtimeKobo += tx.debitKobo;
          const net = tx.counterparty ?? 'Other';
          const nStat = networkMap.get(net) ?? { count: 0, totalKobo: 0 };
          nStat.count++;
          nStat.totalKobo += tx.debitKobo;
          networkMap.set(net, nStat);
          break;
        }
        case 'DATA': {
          dataCount++;
          dataKobo += tx.debitKobo;
          const net = tx.counterparty ?? 'Other';
          const nStat = networkMap.get(net) ?? { count: 0, totalKobo: 0 };
          nStat.count++;
          nStat.totalKobo += tx.debitKobo;
          networkMap.set(net, nStat);
          break;
        }
        case 'POS_AGENT_CASHOUT':
          posCashoutCount++;
          posCashoutKobo += tx.debitKobo;
          break;
        case 'ONLINE_CHECKOUT':
          onlineCheckoutCount++;
          onlineCheckoutKobo += tx.debitKobo;
          break;
        case 'CARD_POS_PURCHASE':
          cardPosCount++;
          cardPosKobo += tx.debitKobo;
          break;
        case 'FOOD_MERCHANT':
          foodMerchantCount++;
          foodMerchantKobo += tx.debitKobo;
          break;
        case 'BETTING':
          bettingCount++;
          bettingKobo += tx.debitKobo;
          break;
        default:
          break;
      }

      if (
        !isFeeCategory(tx.category) &&
        !tx.isGateway &&
        tx.category !== 'POS_AGENT_CASHOUT' &&
        tx.category !== 'AIRTIME' &&
        tx.category !== 'DATA' &&
        tx.counterparty
      ) {
        const key = tx.counterparty;
        const curr = beneficiaryMap.get(key) ?? { count: 0, totalKobo: 0 };
        curr.count++;
        curr.totalKobo += tx.debitKobo;
        beneficiaryMap.set(key, curr);
      }
    }
  }

  const confirmedChargesKobo = emtlKobo + stampDutyKobo + vatKobo + cardFeeKobo;
  const estimatedBundledFeesKobo = bundledTransferFeeCount * 1000; // ₦10 = 1000 kobo

  const monthly: MonthlyStat[] = [...monthlyAcc.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([month, m]) => ({
      month,
      label: formatMonthLabel(month),
      inflowKobo: m.inflowKobo,
      spendKobo: m.spendKobo,
      avgBalanceKobo: m.balCount > 0 ? Math.round(m.balSumKobo / m.balCount) : 0,
      minBalanceKobo: m.minBalKobo,
    }));

  const peakBallerMonth =
    monthly.length > 0
      ? monthly.reduce((best, curr) => (curr.inflowKobo > best.inflowKobo ? curr : best))
      : null;

  const lowestAvgMonth =
    monthly.length > 0
      ? monthly.reduce((low, curr) => (curr.avgBalanceKobo < low.avgBalanceKobo ? curr : low))
      : null;

  const topBeneficiaries: CounterpartyStat[] = [...beneficiaryMap.entries()]
    .map(([name, stat]) => ({ name, ...stat }))
    .sort((a, b) => b.count - a.count || b.totalKobo - a.totalKobo)
    .slice(0, 5);

  const topSponsors: CounterpartyStat[] = [...sponsorMap.entries()]
    .map(([name, stat]) => ({ name, ...stat }))
    .sort((a, b) => b.count - a.count || b.totalKobo - a.totalKobo)
    .slice(0, 5);

  const telecomSpendKobo = airtimeKobo + dataKobo;
  const telecomCount = airtimeCount + dataCount;
  const telecomByNetwork = [...networkMap.entries()]
    .map(([network, stat]) => ({
      network,
      count: stat.count,
      totalKobo: stat.totalKobo,
      sharePct: telecomSpendKobo > 0 ? Math.round((stat.totalKobo / telecomSpendKobo) * 100) : 0,
    }))
    .sort((a, b) => b.totalKobo - a.totalKobo);

  const busiestDayObj = dayCounts.reduce((best, curr) => (curr.count > best.count ? curr : best), dayCounts[0]);
  let peakHourIdx = 0;
  for (let h = 1; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakHourIdx]) peakHourIdx = h;
  }

  const midnightDebitSharePct =
    activeDebitCount > 0 ? Math.round((midnightDebitCount / activeDebitCount) * 100) : 0;
  const telecomSharePct = activeDebitCount > 0 ? Math.round((telecomCount / activeDebitCount) * 100) : 0;
  const posSharePct = netSpendKobo > 0 ? (posCashoutKobo / netSpendKobo) * 100 : 0;

  // Business Mode Auto-Switch
  const inboundPct = activeTxCount > 0 ? (activeInboundCount / activeTxCount) * 100 : 0;
  const highVolumeBusiness = netInflowKobo >= 10_000_000_00 && inboundPct >= 40;
  const merchantCreditsBusiness = mfdsOrPosCreditCount >= 20;
  const businessEnabled = highVolumeBusiness || merchantCreditsBusiness;

  const normalizedTopTelco = (() => {
    const raw = telecomByNetwork[0]?.network;
    if (!raw) return 'Your network';
    const upper = raw.trim().toUpperCase();
    if (upper === 'MTN') return 'MTN';
    if (upper === 'AIRTEL') return 'Airtel';
    if (upper === 'GLO') return 'Glo';
    if (upper === '9MOBILE') return '9mobile';
    return raw.trim();
  })();

  // Financial Archetype Scoring
  const archetype = selectArchetype({
    businessEnabled,
    activeTxCount,
    midnightDebitSharePct,
    telecomSharePct,
    topTelcoName: normalizedTopTelco,
    posSharePct,
    selfTransferCount,
    taxEventCount: emtlCount + stampDutyCount,
    owealthSweepCount: sweepCount,
    owealthInterestCount: interestDaysCount,
  });

  const busiestInboundDay = inboundDayCounts.reduce(
    (best, curr) => (curr.count > best.count ? curr : best),
    inboundDayCounts[0],
  );
  let peakInboundHour = 0;
  for (let h = 1; h < 24; h++) {
    if (inboundHourCounts[h] > inboundHourCounts[peakInboundHour]) peakInboundHour = h;
  }

  return {
    summary,
    checksum,
    totalRawTxCount: transactions.length,
    activeTxCount,

    netInflowKobo,
    netSpendKobo,
    netFlowDeltaKobo: netInflowKobo - netSpendKobo,
    selfTransferCount,
    selfTransferVolumeKobo,
    reversalsCount,
    reversalsRescuedKobo,

    emtlCount,
    emtlKobo,
    stampDutyCount,
    stampDutyKobo,
    vatCount,
    vatKobo,
    cardFeeCount,
    cardFeeKobo,
    confirmedChargesKobo,
    bundledTransferFeeCount,
    estimatedBundledFeesKobo,

    monthly,
    peakBallerMonth,
    peakSapaMoment: {
      timestamp: lowestBalPoint?.timestamp ?? summary.periodStart,
      monthLabel: lowestBalPoint ? formatMonthLabel(lowestBalPoint.timestamp.slice(0, 7)) : '',
      balanceKobo: lowestBalPoint?.balanceKobo ?? summary.closingBalanceKobo,
      lowestAvgMonth,
    },

    midnightDebitCount,
    midnightDebitSharePct,
    midnightSpendKobo,
    wildestMidnightTx,

    topBeneficiary: topBeneficiaries[0] ?? null,
    topBeneficiaries,
    topSponsor: topSponsors[0] ?? null,
    topSponsors,

    airtimeKobo,
    airtimeCount,
    dataKobo,
    dataCount,
    telecomSpendKobo,
    telecomSharePct,
    telecomByNetwork,
    posCashoutKobo,
    posCashoutCount,
    onlineCheckoutKobo,
    onlineCheckoutCount,
    cardPosKobo,
    cardPosCount,
    foodMerchantKobo,
    foodMerchantCount,
    bettingKobo,
    bettingCount,

    owealth: {
      hasSavingsLedger,
      sweepCount,
      autoSaveCount,
      withdrawalCount,
      sweepVolumeKobo,
      interestDaysCount,
      totalInterestEarnedKobo,
      closingSavingsBalanceKobo: savingsSection?.closingBalanceKobo ?? (hasSavingsLedger ? runningSavingsBalKobo : 0),
    },

    dayOfWeekCounts: dayCounts,
    hourCounts,
    busiestDay: { day: busiestDayObj.day, count: busiestDayObj.count },
    peakHour: { hour: peakHourIdx, count: hourCounts[peakHourIdx] },

    archetype,
    businessMode: {
      enabled: businessEnabled,
      reason: merchantCreditsBusiness
        ? `${mfdsOrPosCreditCount} merchant/POS inflows detected`
        : highVolumeBusiness
          ? '₦10M+ inflow with 40%+ inbound cadence'
          : null,
      busiestSalesDay: businessEnabled ? busiestInboundDay.day : null,
      peakCustomerHour: businessEnabled ? peakInboundHour : null,
      avgTicketKobo: activeInboundCount > 0 ? Math.round(netInflowKobo / activeInboundCount) : 0,
    },
  };
}

function selectArchetype(metrics: {
  businessEnabled: boolean;
  activeTxCount: number;
  midnightDebitSharePct: number;
  telecomSharePct: number;
  topTelcoName: string;
  posSharePct: number;
  selfTransferCount: number;
  taxEventCount: number;
  owealthSweepCount: number;
  owealthInterestCount: number;
}): ArchetypeInfo {
  if (metrics.businessEnabled) {
    return {
      id: 'VOLUME_ENGINE',
      title: 'THE VOLUME ENGINE',
      tagline: `Relentless daily turnover across ${metrics.activeTxCount.toLocaleString('en-NG')} entries. Your account barely cooled down.`,
      badge: 'MERCHANT TIER',
    };
  }

  const candidates: Array<{ score: number; info: ArchetypeInfo }> = [];

  if (metrics.midnightDebitSharePct >= 15) {
    candidates.push({
      score: metrics.midnightDebitSharePct * 2,
      info: {
        id: 'MIDNIGHT_MENACE',
        title: '2 AM OPERATOR',
        tagline: `Over ${Math.max(1, Math.round(metrics.midnightDebitSharePct))}% of your debits hit after midnight. Your transfer PIN works night shift.`,
        badge: 'NOCTURNAL FLOW',
      },
    });
  }

  if (metrics.telecomSharePct >= 25) {
    candidates.push({
      score: metrics.telecomSharePct * 1.6,
      info: {
        id: 'TELECOM_SPONSOR',
        title: 'TELECOM SPONSOR',
        tagline: `${Math.round(metrics.telecomSharePct)}% of your debits went to airtime and data. ${metrics.topTelcoName} owes you a Christmas hamper.`,
        badge: 'NETWORK BACKBONE',
      },
    });
  }

  if (metrics.posSharePct >= 30) {
    candidates.push({
      score: metrics.posSharePct * 1.5,
      info: {
        id: 'POS_COMMANDER',
        title: 'CASH LOYALIST',
        tagline: 'Digital bank, analog instincts. You kept local POS terminals warm all year.',
        badge: 'POS REGULAR',
      },
    });
  }

  if (metrics.selfTransferCount >= 20) {
    candidates.push({
      score: metrics.selfTransferCount * 1.2,
      info: {
        id: 'WALLET_TELEPORTER',
        title: 'WALLET TELEPORTER',
        tagline: `${metrics.selfTransferCount.toLocaleString('en-NG')} self-transfers. Moving the same money between apps until it feels like new income.`,
        badge: 'SELF-SHUFFLER',
      },
    });
  }

  if (metrics.taxEventCount >= 60) {
    candidates.push({
      score: metrics.taxEventCount,
      info: {
        id: 'CBN_TAXPAYER',
        title: "CBN'S TOP DONOR",
        tagline: `${metrics.taxEventCount.toLocaleString('en-NG')} statutory levies paid. You personally funded at least one federal traffic light.`,
        badge: 'LEVY CHAMPION',
      },
    });
  }

  if (metrics.owealthSweepCount >= 40 && metrics.owealthInterestCount >= 30) {
    candidates.push({
      score: metrics.owealthSweepCount * 1.4,
      info: {
        id: 'OWEALTH_RECYCLER',
        title: 'OWEALTH RECYCLER',
        tagline: `${metrics.owealthSweepCount.toLocaleString('en-NG')} OWealth auto-sweeps and ${metrics.owealthInterestCount.toLocaleString('en-NG')} daily interest alerts. Not even ₦50 sits idle in your wallet.`,
        badge: 'AUTO-SWEEP VETERAN',
      },
    });
  }

  if (candidates.length === 0) {
    return {
      id: 'SMOOTH_OPERATOR',
      title: 'QUIET OPERATOR',
      tagline: 'Steady flow, low drama, balanced margins. You move money like someone who reads terms and conditions.',
      badge: 'CLEAN BOOKS',
    };
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].info;
}
