import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';
import { RollingNumber } from './RollingNumber.tsx';

export function MoneyFlowCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);
  const isOpay = report.summary.bank === 'opay';

  const maxKobo = Math.max(report.netInflowKobo, report.netSpendKobo, 1);
  const inflowPct = Math.max(12, Math.round((report.netInflowKobo / maxKobo) * 100));
  const outflowPct = Math.max(12, Math.round((report.netSpendKobo / maxKobo) * 100));

  if (isOpay) {
    const totalMovedKobo = Math.max(report.netInflowKobo + report.netSpendKobo, 1);
    const inflowRatioPct = Math.max(18, Math.min(82, Math.round((report.netInflowKobo / totalMovedKobo) * 100)));
    const velocityPct =
      report.netInflowKobo > 0 ? Math.round((report.netSpendKobo / report.netInflowKobo) * 100) : 100;

    return (
      <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#00A86B] px-5 pb-4 pt-2 text-white">
        {/* Cropped Emerald #008F5B Background Watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 140"
          className="pointer-events-none absolute -right-8 top-12 h-auto w-[360px] select-none text-[#008F5B]"
        >
          <text
            x="0"
            y="120"
            fill="currentColor"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontSize="132"
            letterSpacing="-5"
          >
            OWEALTH
          </text>
        </svg>

        {/* Top Bar */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 flex items-center justify-between gap-2"
        >
          <span className="bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
            {copy.flow.kicker}
          </span>
          <span className="bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
            02 / 09
          </span>
        </motion.div>

        {/* Stacked Hero Money Figures */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="relative z-10"
        >
          <p className="font-display tabular-nums text-[44px] leading-[0.9] text-white sm:text-[48px]">
            {formatMoney(report.netInflowKobo, stealth, true)} IN.
          </p>
          <p className="font-display mt-1 tabular-nums text-[44px] leading-[0.9] text-[#0F0F11] sm:text-[48px]">
            {formatMoney(report.netSpendKobo, stealth, true)} OUT.
          </p>
        </motion.div>

        {/* Flat Ink Black & Warm Bone Split Velocity Ratio Bar */}
        <div className="relative z-10 space-y-1.5">
          <div className="flex h-4 w-full border-2 border-[#0F0F11] bg-[#F3EFE6]">
            <motion.div
              initial={prefersReduced ? false : { width: '50%' }}
              animate={{ width: `${inflowRatioPct}%` }}
              transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
              className="h-full border-r-2 border-[#0F0F11] bg-[#0F0F11]"
            />
          </div>
          <div className="flex items-center justify-between tabular-nums text-[11px] font-bold uppercase tracking-[0.08em] text-[#F3EFE6]">
            <span>NET FLOW: {formatMoney(report.netFlowDeltaKobo, stealth, true)}</span>
            <span className="bg-[#007348] px-1.5 py-0.5 text-white">{velocityPct}% VELOCITY</span>
          </div>
        </div>

        {/* Tilted OWealth Auto-Sweep Physical Paper Ticket */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: prefersReduced ? 0 : 0.14 }}
          className="relative z-10 -rotate-1 border-2 border-[#0F0F11] bg-[#F3EFE6] p-3.5 text-[#0F0F11] print-shadow-sm"
        >
          <div className="mb-2 flex items-center justify-between border-b-2 border-[#0F0F11] pb-1.5">
            <span className="font-headline text-[16px] uppercase tracking-wider text-[#0F0F11]">
              OWEALTH AUTO-SWEEP LOG
            </span>
            <span className="tabular-nums text-[10px] font-bold uppercase text-[#007348]">
              DUAL-LEDGER DEDUPED
            </span>
          </div>

          <div className="space-y-1 tabular-nums text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#484740]">INTERNAL SWEEPS EXCLUDED</span>
              <span className="font-bold text-[#0F0F11]">
                {report.owealth.sweepCount.toLocaleString('en-NG')}× ({formatMoney(report.owealth.sweepVolumeKobo, stealth, true)})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#484740]">DAILY INTEREST EARNED</span>
              <span className="font-bold text-[#007348]">
                {report.owealth.interestDaysCount.toLocaleString('en-NG')} DAYS (+
                {formatMoney(report.owealth.totalInterestEarnedKobo, stealth)})
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-dashed border-[#0F0F11] pt-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#484740]">
              SELF-TRANSFERS: {report.selfTransferCount}×
            </span>
            <span className="inline-block -rotate-6 border-2 border-[#007348] px-2 py-0.5 font-headline text-[14px] uppercase tracking-widest text-[#007348]">
              ZERO IDLE NAIRA
            </span>
          </div>
        </motion.div>

        {/* Bottom Punchline */}
        <p className="font-editorial relative z-10 text-[18px] italic leading-tight text-white">
          {copy.flow.subCopy}
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full flex-col justify-between overflow-hidden px-5 pb-5 pt-2 text-white"
      style={{ backgroundColor: theme.accent }}
    >
      {/* Top Bar */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span className="bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
          {copy.flow.kicker}
        </span>
        <span className="bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
          02 / 09
        </span>
      </motion.div>

      {/* Headline */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[44px] leading-[0.9] text-white sm:text-[48px]">
          {copy.flow.headline}
        </h2>
        <p className="font-editorial mt-1.5 text-[19px] italic leading-snug text-[#DDE1FF]">
          {copy.flow.subCopy}
        </p>
      </motion.div>

      {/* Hard-Ruled Inflow vs Outflow Print Bars */}
      <div className="relative z-10 space-y-4">
        <div>
          <div className="mb-1 flex items-baseline justify-between text-[11px] font-bold uppercase tracking-[0.1em]">
            <span className="text-[#F3EFE6]">NET INFLOW</span>
            <span className="text-[#DDE1FF]">EXCL. REVERSALS &amp; SELF</span>
          </div>
          <div className="h-4 w-full border-2 border-[#F3EFE6] bg-[#00228A]">
            <motion.div
              initial={prefersReduced ? false : { width: 0 }}
              animate={{ width: `${inflowPct}%` }}
              transition={{ duration: 0.55, ease: [0.2, 0, 0, 1] }}
              className="h-full bg-[#F3EFE6]"
            />
          </div>
          <p className="font-display mt-1.5 tabular-nums text-[32px] leading-none text-white">
            {stealth ? (
              formatMoney(report.netInflowKobo, true)
            ) : (
              <RollingNumber
                value={report.netInflowKobo}
                format={(v) => formatMoney(v, false)}
                className="!font-display"
              />
            )}
          </p>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between text-[11px] font-bold uppercase tracking-[0.1em]">
            <span className="text-[#DDE1FF]">NET OUTFLOW</span>
            <span className="text-[#DDE1FF]">TRUE SPEND</span>
          </div>
          <div className="h-4 w-full border-2 border-[#F3EFE6] bg-[#00228A]">
            <motion.div
              initial={prefersReduced ? false : { width: 0 }}
              animate={{ width: `${outflowPct}%` }}
              transition={{ duration: 0.55, delay: prefersReduced ? 0 : 0.1, ease: [0.2, 0, 0, 1] }}
              className="h-full bg-[#DDE1FF]"
            />
          </div>
          <p className="font-display mt-1.5 tabular-nums text-[32px] leading-none text-[#DDE1FF]">
            {stealth ? (
              formatMoney(report.netSpendKobo, true)
            ) : (
              <RollingNumber
                value={report.netSpendKobo}
                format={(v) => formatMoney(v, false)}
                className="!font-display"
              />
            )}
          </p>
        </div>
      </div>

      {/* Bottom Ledger Slab */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.18 }}
        className="relative z-10 border-2 border-[#0F0F11] bg-[#FEFCF8] p-3.5 text-[#0F0F11] print-shadow-sm"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            NET DELTA
          </span>
          <span className="font-display tabular-nums text-[24px] leading-none text-[#0F0F11]">
            {formatMoney(report.netFlowDeltaKobo, stealth)}
          </span>
        </div>
        {copy.flow.selfTransferFootnote && (
          <p className="mt-2 border-t border-dashed border-[#0F0F11] pt-2 text-[11px] leading-snug text-[#484740]">
            {copy.flow.selfTransferFootnote}
          </p>
        )}
      </motion.div>
    </div>
  );
}
