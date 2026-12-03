import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { firstNameOnly, formatMoney, getBankTheme } from './cardTypes.ts';
import { RollingNumber } from './RollingNumber.tsx';

export function LeaderboardCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);
  const benName = stealth
    ? firstNameOnly(report.topBeneficiary?.name ?? null)
    : (report.topBeneficiary?.name ?? 'N/A');
  const spName = stealth
    ? firstNameOnly(report.topSponsor?.name ?? null)
    : (report.topSponsor?.name ?? 'N/A');

  const benCount = report.topBeneficiary?.count ?? 0;

  return (
    <div className="print-grid relative flex h-full flex-col justify-between overflow-hidden bg-[#F3EFE6] px-5 pb-5 pt-2 text-[#0F0F11]">
      {/* Header Strip */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span className="bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
          {copy.leaderboard.kicker}
        </span>
        <span className="bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
          06 / 09
        </span>
      </motion.div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[42px] leading-[0.9] text-[#0F0F11] sm:text-[46px]">
          {copy.leaderboard.headline}
        </h2>
        {copy.leaderboard.businessSubCopy && (
          <p className="font-editorial mt-1.5 text-[18px] italic leading-snug text-[#0F0F11]">
            {copy.leaderboard.businessSubCopy}
          </p>
        )}
      </motion.div>

      {/* #1 Beneficiary Accent Spotlight Block */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: prefersReduced ? 0 : 0.08 }}
        className="relative z-10 border-2 border-[#0F0F11] p-3.5 text-white print-shadow-sm"
        style={{ backgroundColor: theme.accent }}
      >
        <div className="flex items-baseline justify-between gap-2 border-b border-white/40 pb-2">
          <span className="bg-[#F3EFE6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#0F0F11]">
            #1 BENEFICIARY
          </span>
          <span className="font-display tabular-nums text-[32px] leading-none text-white">
            <RollingNumber value={benCount} format={(v) => `${v}×`} className="!font-display" />
          </span>
        </div>
        <p className="font-headline mt-2 truncate text-[24px] uppercase leading-tight text-white">
          {benName}
        </p>
        <p
          className="mt-0.5 tabular-nums text-xs font-bold uppercase tracking-wider"
          style={{ color: theme.accentTint }}
        >
          {formatMoney(report.topBeneficiary?.totalKobo ?? 0, stealth)} sent
        </p>
        <p className="font-editorial mt-1.5 text-[16px] italic leading-snug text-white">
          {copy.leaderboard.beneficiaryRoast}
        </p>
      </motion.div>

      {/* #1 Sponsor Hairline Block */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: prefersReduced ? 0 : 0.16 }}
        className="relative z-10 border-2 border-[#0F0F11] bg-[#FEFCF8] p-3.5 text-[#0F0F11] print-shadow-sm"
      >
        <div className="flex items-baseline justify-between gap-2 border-b border-[#CAC6BE] pb-1.5">
          <span
            className="truncate text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{ color: theme.accent }}
          >
            {copy.leaderboard.sponsorLabel ?? 'TOP SENDER • N/A'}
          </span>
          <span className="shrink-0 font-headline tabular-nums text-[18px] text-[#0F0F11]">
            {report.topSponsor?.count ?? 0}×
          </span>
        </div>
        <p className="font-headline mt-1.5 truncate text-[22px] uppercase leading-tight text-[#0F0F11]">
          {spName}
        </p>
        <p className="mt-0.5 tabular-nums text-xs font-bold uppercase tracking-wider text-[#484740]">
          {formatMoney(report.topSponsor?.totalKobo ?? 0, stealth)} received
        </p>
        {copy.leaderboard.sponsorCopy && (
          <p className="mt-1 text-xs leading-snug text-[#484740]">
            {copy.leaderboard.sponsorCopy}
          </p>
        )}
      </motion.div>
    </div>
  );
}
