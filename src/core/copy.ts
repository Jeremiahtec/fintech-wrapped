import type { BankId } from '../adapters/types';
import type { ArchetypeId, WrappedReport } from './analytics';
import { formatKoboToNaira } from './kobo';

export interface WrappedCopy {
  bank: BankId;
  bankLabel: string;
  wrappedHeader: string;
  intro: {
    kicker: string;
    headline: string;
    subCopy: string;
    statusPill: string;
    periodRange: string;
  };
  flow: {
    kicker: string;
    headline: string;
    subCopy: string;
    selfTransferFootnote: string | null;
    owealthFootnote: string | null;
    isNetPositive: boolean;
    isBusiness: boolean;
  };
  taxman: {
    kicker: string;
    headline: string;
    receiptStamp: string;
    roast: string;
    bundledFeeLine: string | null;
    levyCount: number;
  };
  ballerSapa: {
    kicker: string;
    headline: string;
    peakPinLabel: string;
    peakPinCopy: string;
    troughPinLabel: string;
    troughPinCopy: string;
    isBusiness: boolean;
  };
  midnight: {
    kicker: string;
    headline: string;
    subCopy: string;
    highlightTag: string | null;
    wildestTime: string | null;
    wildestLabel: string | null;
  };
  leaderboard: {
    kicker: string;
    headline: string;
    beneficiaryRoast: string;
    sponsorLabel: string | null;
    sponsorCopy: string | null;
    businessSubCopy: string | null;
    isBusiness: boolean;
  };
  lifestyle: {
    kicker: string;
    headline: string;
    telecomRoast: string;
    posCallout: string | null;
    checkoutCallout: string | null;
    topTelco: string | null;
    topTelcoPct: number;
    telecomCount: number;
  };
  reversalsOrRhythm: {
    variant: 'reversals' | 'rhythm';
    kicker: string;
    headline: string;
    subCopy: string;
    busiestDayFull: string;
    peakHourWindow: string;
  };
  archetype: {
    id: ArchetypeId;
    title: string;
    badge: string;
    verdictLabel: string;
    roast: string;
  };
}

export const ARCHETYPE_LABELS: Record<ArchetypeId, { title: string; badge: string }> = {
  MIDNIGHT_MENACE: { title: '2 AM OPERATOR', badge: 'NOCTURNAL FLOW' },
  TELECOM_SPONSOR: { title: 'TELECOM SPONSOR', badge: 'NETWORK BACKBONE' },
  POS_COMMANDER: { title: 'CASH LOYALIST', badge: 'POS REGULAR' },
  WALLET_TELEPORTER: { title: 'WALLET TELEPORTER', badge: 'SELF-SHUFFLER' },
  CBN_TAXPAYER: { title: "CBN'S TOP DONOR", badge: 'LEVY CHAMPION' },
  OWEALTH_RECYCLER: { title: 'OWEALTH RECYCLER', badge: 'AUTO-SWEEP VETERAN' },
  SMOOTH_OPERATOR: { title: 'QUIET OPERATOR', badge: 'CLEAN BOOKS' },
  VOLUME_ENGINE: { title: 'THE VOLUME ENGINE', badge: 'MERCHANT TIER' },
};

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const FULL_DAY_NAMES: Record<string, string> = {
  Sun: 'Sunday',
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

function parseIsoDateParts(iso: string): { year: string; monthIdx: number; day: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return null;
  return { year: match[1], monthIdx, day: match[3] };
}

export function formatPeriodRange(periodStart: string, periodEnd: string): string {
  const start = parseIsoDateParts(periodStart);
  const end = parseIsoDateParts(periodEnd);
  if (!start || !end) return '2026 STATEMENT';
  const startLabel = `${start.day} ${MONTHS_SHORT[start.monthIdx]}`;
  const endLabel = `${end.day} ${MONTHS_SHORT[end.monthIdx]} ${end.year}`;
  if (start.year !== end.year) {
    return `${startLabel} ${start.year} — ${endLabel}`;
  }
  return `${startLabel} — ${endLabel}`;
}

export function formatShortDayMonth(iso: string): string {
  const parts = parseIsoDateParts(iso);
  if (!parts) return 'N/A';
  return `${parts.day} ${MONTHS_SHORT[parts.monthIdx]}`;
}

export function formatTimeWat(iso: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  if (!match) return '00:00 WAT';
  return `${match[1]}:${match[2]} WAT`;
}

export function formatHourWindow(hour: number): string {
  const startH = ((Math.floor(hour) % 24) + 24) % 24;
  const endH = (startH + 1) % 24;
  return `${String(startH).padStart(2, '0')}:00–${String(endH).padStart(2, '0')}:00 WAT`;
}

export function formatStealthHourWindow(isoOrTime: string): string {
  const trimmed = isoOrTime.trim();
  const isoMatch = /T(\d{2}):(\d{2})/.exec(trimmed);
  const timeMatch = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  const rawHour = isoMatch ? Number(isoMatch[1]) : timeMatch ? Number(timeMatch[1]) : 0;
  return formatHourWindow(Number.isFinite(rawHour) ? rawHour : 0);
}

export function maskPersonName(name: string | null, stealth: boolean): string {
  if (!name) return 'N/A';
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) return 'N/A';
  if (!stealth) return clean;
  const parts = clean.split(' ');
  const first = parts[0];
  if (first.length <= 2) return `${first[0] ?? '*'}***`;
  return `${first.slice(0, 3).toUpperCase()}•••`;
}

function plural(count: number, singular: string, pluralWord = `${singular}s`): string {
  return count === 1 ? singular : pluralWord;
}

function formatTelcoName(raw: string | null | undefined): string {
  if (!raw) return 'Your network';
  const upper = raw.trim().toUpperCase();
  if (upper === 'MTN') return 'MTN';
  if (upper === 'AIRTEL') return 'Airtel';
  if (upper === 'GLO') return 'Glo';
  if (upper === '9MOBILE') return '9mobile';
  return raw.trim();
}

export function getArchetypeRoast(
  id: ArchetypeId,
  params: {
    midnightDebitSharePct: number;
    telecomSharePct: number;
    topTelcoName: string;
    selfTransferCount: number;
    levyCount: number;
    activeTxCount: number;
    owealthSweepCount?: number;
    owealthInterestCount?: number;
  },
): string {
  const telcoDisplay = formatTelcoName(params.topTelcoName);
  switch (id) {
    case 'MIDNIGHT_MENACE':
      return `Over ${Math.max(1, Math.round(params.midnightDebitSharePct))}% of your debits hit after midnight. Your transfer PIN works night shift.`;
    case 'TELECOM_SPONSOR':
      return `${Math.round(params.telecomSharePct)}% of your debits went to airtime and data. ${telcoDisplay} owes you a Christmas hamper.`;
    case 'POS_COMMANDER':
      return 'Digital bank, analog instincts. You kept local POS terminals warm all year.';
    case 'WALLET_TELEPORTER':
      return `${params.selfTransferCount.toLocaleString('en-NG')} ${plural(params.selfTransferCount, 'self-transfer')}. Moving the same money between apps until it feels like new income.`;
    case 'CBN_TAXPAYER':
      return `${params.levyCount.toLocaleString('en-NG')} ${plural(params.levyCount, 'statutory levy', 'statutory levies')} paid. You personally funded at least one federal traffic light.`;
    case 'OWEALTH_RECYCLER':
      return `${(params.owealthSweepCount ?? 0).toLocaleString('en-NG')} OWealth auto-sweeps and ${(params.owealthInterestCount ?? 0).toLocaleString('en-NG')} daily interest alerts. Not even ₦50 sits idle in your wallet.`;
    case 'VOLUME_ENGINE':
      return `Relentless daily turnover across ${params.activeTxCount.toLocaleString('en-NG')} ${plural(params.activeTxCount, 'entry', 'entries')}. Your account barely cooled down.`;
    case 'SMOOTH_OPERATOR':
    default:
      return 'Steady flow, low drama, balanced margins. You move money like someone who reads terms and conditions.';
  }
}

export function getWrappedCopy(report: WrappedReport, stealth: boolean): WrappedCopy {
  const bank = report.summary.bank;
  const isOpay = bank === 'opay';
  const bankLabel = isOpay ? 'OPay' : 'Moniepoint';
  const wrappedHeader = isOpay ? 'OPAY WRAPPED • 2026' : 'MONIEPOINT WRAPPED • 2026';
  const activeTxFormatted = report.activeTxCount.toLocaleString('en-NG');
  const periodRange = formatPeriodRange(report.summary.periodStart, report.summary.periodEnd);
  const isBusiness = report.businessMode.enabled;

  // Card 1: Intro
  const intro = {
    kicker: `${isOpay ? 'OPAY STATEMENT' : 'MONIEPOINT STATEMENT'} • ${periodRange}`,
    headline: 'THE RECEIPTS ARE IN.',
    subCopy: isOpay && report.owealth.hasSavingsLedger
      ? `${activeTxFormatted} real ${plural(report.activeTxCount, 'transaction')} across Wallet & OWealth. Zero uploads. Every kobo matched.`
      : `${activeTxFormatted} real ${plural(report.activeTxCount, 'transaction')}. Zero uploads. Every kobo matched to your statement.`,
    statusPill: report.checksum.matchesSummary
      ? '100% CHECKSUM VERIFIED • OFFLINE'
      : 'PARSED LOCALLY • OFFLINE',
    periodRange,
  };

  // Card 2: Money Flow
  const isNearZero = Math.abs(report.netFlowDeltaKobo) < 100_000 && report.netInflowKobo >= 1_000_000;
  const isNetPositive = report.netFlowDeltaKobo > 0 && !isNearZero;
  const selfTransferVolume = formatKoboToNaira(report.selfTransferVolumeKobo, { compact: true, stealth });
  const flow = {
    kicker: 'ANNUAL MOVEMENT',
    headline: isBusiness ? 'VOLUME PROCESSED.' : isNetPositive ? 'YOU ENDED UP.' : 'TRANSIT LOUNGE.',
    subCopy: isBusiness
      ? `Total inflow and outflow across ${activeTxFormatted} verified ${plural(report.activeTxCount, 'entry', 'entries')}.`
      : isNetPositive
        ? 'More landed than left. Quiet discipline.'
        : isOpay && report.owealth.hasSavingsLedger
          ? 'Money entered, bounced through OWealth, and kept moving.'
          : 'Money entered, paused for air, and kept moving.',
    selfTransferFootnote:
      report.selfTransferCount >= 1
        ? `Excluded ${report.selfTransferCount.toLocaleString('en-NG')} ${plural(report.selfTransferCount, 'self-transfer')} (${selfTransferVolume}) so you don't count the same money twice.`
        : null,
    owealthFootnote:
      report.owealth.sweepCount >= 1
        ? `Excluded ${report.owealth.sweepCount.toLocaleString('en-NG')} OWealth internal ${plural(report.owealth.sweepCount, 'sweep')} so Wallet ↔ Savings bounces aren't double-counted.`
        : null,
    isNetPositive,
    isBusiness,
  };

  // Card 3: The Taxman
  const levyCount = report.emtlCount + report.stampDutyCount;
  const confirmedCharges = formatKoboToNaira(report.confirmedChargesKobo, { stealth });
  let taxRoast: string;
  if (levyCount >= 60) {
    taxRoast = `₦50 doesn't look like money until you pay it ${levyCount.toLocaleString('en-NG')} times.`;
  } else if (levyCount >= 15) {
    taxRoast = `EMTL, Stamp Duty, and ₦0.75 VAT quietly cleared ${confirmedCharges} off the top.`;
  } else {
    taxRoast = 'Light tax year. Barely left a tip for the federation.';
  }
  const estTransferFees = formatKoboToNaira(report.estimatedBundledFeesKobo, { compact: true, stealth });
  const taxman = {
    kicker: 'STATUTORY DEDUCTIONS',
    headline: 'THE SILENT BILL.',
    receiptStamp: 'PAID TO CBN',
    roast: taxRoast,
    bundledFeeLine:
      report.bundledTransferFeeCount > 0 || report.estimatedBundledFeesKobo > 0
        ? `Includes ~${estTransferFees} est. across ${report.bundledTransferFeeCount.toLocaleString('en-NG')} interbank transfers.`
        : null,
    levyCount,
  };

  // Card 4: Peak Baller vs. Peak Sapa
  const peakMonth = report.peakBallerMonth?.label ?? 'N/A';
  const peakInflow = formatKoboToNaira(report.peakBallerMonth?.inflowKobo ?? 0, { compact: true, stealth });
  const slowestMonthly =
    report.monthly.length > 0
      ? report.monthly.reduce((min, m) => (m.inflowKobo < min.inflowKobo ? m : min), report.monthly[0])
      : null;
  const slowestMonth = slowestMonthly?.label ?? (report.peakSapaMoment.monthLabel || 'N/A');
  const sapaDate = formatShortDayMonth(report.peakSapaMoment.timestamp);
  const sapaMonth = report.peakSapaMoment.monthLabel || 'that month';
  const lowestBalance = formatKoboToNaira(report.peakSapaMoment.balanceKobo, { stealth });

  let troughPinCopy: string;
  if (stealth) {
    troughPinCopy = `Lowest floor hit in ${sapaMonth}. The exact figure stays offline.`;
  } else if (report.peakSapaMoment.balanceKobo < 100_000) {
    troughPinCopy = `Balance touched ${lowestBalance}. Pure faith and transfer retries.`;
  } else if (report.peakSapaMoment.balanceKobo <= 1_000_000) {
    troughPinCopy = `Dipped to ${lowestBalance}. Tight margins, clean survival.`;
  } else {
    troughPinCopy = `Lowest floor all year was ${lowestBalance}. Comfortable trenches.`;
  }

  const ballerSapa = {
    kicker: 'THE BALANCE CURVE',
    headline: isBusiness ? 'PEAK VS. QUIET.' : 'HIGH TIDE. LOW TIDE.',
    peakPinLabel: isBusiness ? `BIGGEST SALES MONTH • ${peakMonth}` : `PEAK MONTH • ${peakMonth}`,
    peakPinCopy: `Highest net inflow (${peakInflow}). Zero hesitation at checkout.`,
    troughPinLabel: isBusiness
      ? `SLOWEST MONTH • ${slowestMonth}`
      : `LOWEST POINT • ${stealth ? sapaMonth : sapaDate}`,
    troughPinCopy,
    isBusiness,
  };

  // Card 5: Midnight Activity
  const midnightCount = report.midnightDebitCount;
  let midnightSubCopy: string;
  if (midnightCount >= 25) {
    midnightSubCopy = `${midnightCount.toLocaleString('en-NG')} debits while normal people were asleep. Your bank app never rests.`;
  } else if (midnightCount >= 1) {
    midnightSubCopy = `${midnightCount.toLocaleString('en-NG')} late-night ${plural(midnightCount, 'debit')}. Nothing essential ever costs money at 2 AM.`;
  } else {
    midnightSubCopy = "Zero midnight debits all year. You actually sleep when it's dark.";
  }

  const wildestTime = report.wildestMidnightTx
    ? stealth
      ? formatStealthHourWindow(report.wildestMidnightTx.timestamp)
      : formatTimeWat(report.wildestMidnightTx.timestamp)
    : null;
  const wildestRawLabel = report.wildestMidnightTx
    ? report.wildestMidnightTx.counterparty ?? report.wildestMidnightTx.narration
    : null;
  const wildestLabel = wildestRawLabel
    ? stealth
      ? 'REDACTED MERCHANT'
      : wildestRawLabel.length > 28
        ? `${wildestRawLabel.slice(0, 26).trim()}…`
        : wildestRawLabel
    : null;

  const midnight = {
    kicker: '00:00 — 04:59 WAT',
    headline: midnightCount >= 1 ? 'AFTER-HOURS MOVES.' : 'PEACE OF MIND.',
    subCopy: midnightSubCopy,
    highlightTag:
      wildestTime && wildestLabel ? `WILDEST LATE-NIGHT DEBIT • ${wildestTime} • ${wildestLabel}` : null,
    wildestTime,
    wildestLabel,
  };

  // Card 6: #1 Beneficiary & #1 Sponsor
  let beneficiaryRoast = 'No repeat outbound recipients recorded.';
  if (report.topBeneficiary) {
    const count = report.topBeneficiary.count;
    const countFormatted = count.toLocaleString('en-NG');
    if (count >= 30) {
      beneficiaryRoast = `${countFormatted} alerts sent. At this point, put them on your board of directors.`;
    } else if (count >= 12) {
      beneficiaryRoast = `${countFormatted} transfers. Their account number lives in your muscle memory.`;
    } else {
      beneficiaryRoast = `Your most frequent outbound stop of the year (${countFormatted} ${plural(count, 'transfer')}).`;
    }
  }

  const topSponsorName = report.topSponsor ? maskPersonName(report.topSponsor.name, stealth) : null;
  const sponsorRawCount = report.topSponsor?.count ?? 0;
  const sponsorCount = report.topSponsor ? sponsorRawCount.toLocaleString('en-NG') : null;
  const leaderboard = {
    kicker: 'INNER CIRCLE',
    headline: isBusiness ? 'TOP REPEAT CLIENT.' : 'ON YOUR PAYROLL.',
    beneficiaryRoast,
    sponsorLabel: topSponsorName ? `TOP SENDER • ${topSponsorName}` : null,
    sponsorCopy: sponsorCount
      ? `${sponsorCount} ${plural(sponsorRawCount, 'credit')}. The reason your balance kept breathing.`
      : null,
    businessSubCopy:
      isBusiness && topSponsorName && sponsorCount
        ? `${sponsorCount} incoming ${plural(sponsorRawCount, 'payment')} from ${topSponsorName}. Real loyalty.`
        : null,
    isBusiness,
  };

  // Card 7: Lifestyle & Telecom Burn
  const telecomCount = report.airtimeCount + report.dataCount;
  const topTelcoObj = report.telecomByNetwork[0] ?? null;
  const topTelcoName = topTelcoObj ? formatTelcoName(topTelcoObj.network) : null;
  const topTelcoPct = topTelcoObj ? Math.round(topTelcoObj.sharePct) : 0;
  const lifestyle = {
    kicker: 'DATA, AIRTIME & STREETS',
    headline: 'KEEPING THE SIM ALIVE.',
    telecomRoast:
      telecomCount > 0 && topTelcoName
        ? `${topTelcoName} took ${topTelcoPct}% of your telecom spend across ${telecomCount.toLocaleString('en-NG')} ${plural(telecomCount, 'recharge')}.`
        : 'Zero SIM recharges charged to this account.',
    posCallout:
      report.posCashoutCount >= 1
        ? `${report.posCashoutCount.toLocaleString('en-NG')} POS ${plural(report.posCashoutCount, 'cashout')} — digital bank, cash-in-hand habits.`
        : null,
    checkoutCallout:
      report.onlineCheckoutCount >= 1
        ? `${report.onlineCheckoutCount.toLocaleString('en-NG')} online ${plural(report.onlineCheckoutCount, 'checkout')} via Paystack, Monnify & co.`
        : null,
    topTelco: topTelcoName,
    topTelcoPct,
    telecomCount,
  };

  // Card 8: Conditional Reversals OR Peak Rhythm
  const busiestDayFull = FULL_DAY_NAMES[report.busiestDay.day] ?? report.busiestDay.day;
  const peakHourWindow = formatHourWindow(report.peakHour.hour);
  const reversalsOrRhythm =
    report.reversalsCount >= 1
      ? {
          variant: 'reversals' as const,
          kicker: 'NETWORK SURVIVOR',
          headline: 'BACK FROM THE DEAD.',
          subCopy: `${report.reversalsCount.toLocaleString('en-NG')} failed ${plural(report.reversalsCount, 'debit')} reversed (${formatKoboToNaira(report.reversalsRescuedKobo, { compact: true, stealth })}). Nothing hits like getting back money you already wrote off.`,
          busiestDayFull,
          peakHourWindow,
        }
      : {
          variant: 'rhythm' as const,
          kicker: 'SPENDING CLOCK',
          headline: 'YOUR PEAK WINDOW.',
          subCopy: `Most of your alerts flew on ${busiestDayFull}s between ${peakHourWindow}. Predictable, yet unstoppable.`,
          busiestDayFull,
          peakHourWindow,
        };

  // Card 9: Financial Archetype
  const archetypeMeta = ARCHETYPE_LABELS[report.archetype.id];
  const archetype = {
    id: report.archetype.id,
    title: archetypeMeta.title,
    badge: archetypeMeta.badge,
    verdictLabel: 'FINAL VERDICT',
    roast: getArchetypeRoast(report.archetype.id, {
      midnightDebitSharePct: report.midnightDebitSharePct,
      telecomSharePct: report.telecomSharePct,
      topTelcoName: topTelcoObj?.network ?? 'Your network',
      selfTransferCount: report.selfTransferCount,
      levyCount,
      activeTxCount: report.activeTxCount,
      owealthSweepCount: report.owealth.sweepCount,
      owealthInterestCount: report.owealth.interestDaysCount,
    }),
  };

  return {
    bank,
    bankLabel,
    wrappedHeader,
    intro,
    flow,
    taxman,
    ballerSapa,
    midnight,
    leaderboard,
    lifestyle,
    reversalsOrRhythm,
    archetype,
  };
}
