import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';
import { RollingNumber } from './RollingNumber.tsx';

export function ReversalsOrRhythmCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);
  const hasReversals = copy.reversalsOrRhythm.variant === 'reversals';
  const maxDayCount = Math.max(...report.dayOfWeekCounts.map((d) => d.count), 1);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#0F0F11] px-5 pb-5 pt-2 text-[#F3EFE6]">
      {/* Header Strip */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span
          className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white"
          style={{ backgroundColor: hasReversals ? '#E63218' : theme.accent }}
        >
          {copy.reversalsOrRhythm.kicker}
        </span>
        <span className="border border-[#31302B] bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#E6E2D9]">
          08 / 09
        </span>
      </motion.div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[42px] leading-[0.9] text-[#F3EFE6] sm:text-[46px]">
          {copy.reversalsOrRhythm.headline}
        </h2>
      </motion.div>

      {/* Variant A: Reversal Ticket OR Variant B: 7-Day Density Bars */}
      {hasReversals ? (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
          className="relative z-10 border-2 border-[#F3EFE6] bg-[#FEFCF8] p-4 text-[#0F0F11] print-shadow-red"
        >
          <span className="inline-block border-2 border-[#E63218] bg-[#FFEDE9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#E63218]">
            RESCUED BACK TO BALANCE
          </span>
          <p className="font-display mt-3 tabular-nums text-[54px] leading-none text-[#0F0F11]">
            <RollingNumber value={report.reversalsCount} format={(v) => `${v}×`} className="!font-display" />
          </p>
          <p className="font-display mt-1 tabular-nums text-[28px] leading-none" style={{ color: theme.accent }}>
            {formatMoney(report.reversalsRescuedKobo, stealth)}
          </p>
          <p className="font-editorial mt-2.5 border-t border-dashed border-[#0F0F11] pt-2 text-[17px] italic leading-snug text-[#0F0F11]">
            {copy.reversalsOrRhythm.subCopy}
          </p>
        </motion.div>
      ) : (
        <div className={`relative z-10 space-y-3 border-2 border-[#F3EFE6] bg-[#FEFCF8] p-4 text-[#0F0F11] ${theme.shadowClass}`}>
          <p className="font-editorial text-[17px] italic leading-snug text-[#0F0F11]">
            {copy.reversalsOrRhythm.subCopy}
          </p>
          <div className="grid grid-cols-7 gap-2 border-t border-[#CAC6BE] pt-3">
            {report.dayOfWeekCounts.map((d, idx) => {
              const intensity = d.count / maxDayCount;
              return (
                <motion.div
                  key={d.day}
                  initial={prefersReduced ? false : { opacity: 0, scaleY: 0.2 }}
                  animate={{ opacity: 1, scaleY: 1 }}
                  transition={{ duration: 0.25, delay: prefersReduced ? 0 : idx * 0.04 }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="flex h-20 w-full items-end border border-[#0F0F11] bg-[#E6E2D9] p-0.5">
                    <div
                      className="w-full"
                      style={{
                        height: `${Math.max(14, Math.round(intensity * 100))}%`,
                        backgroundColor: theme.accent,
                      }}
                    />
                  </div>
                  <span className="tabular-nums text-[10px] font-bold uppercase text-[#0F0F11]">
                    {d.day.toUpperCase()}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Busiest Day & Peak Window Footer Grid */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.14 }}
        className="relative z-10 grid grid-cols-2 border-t-2 border-l-2 border-[#31302B] bg-[#FEFCF8] text-[#0F0F11]"
      >
        <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#484740]">
            BUSIEST DAY
          </p>
          <p className="font-headline mt-1 tabular-nums text-[20px] leading-none text-[#0F0F11]">
            {copy.reversalsOrRhythm.busiestDayFull}{' '}
            <span style={{ color: theme.accent }}>({report.busiestDay.count}×)</span>
          </p>
        </div>
        <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#484740]">
            PEAK WINDOW
          </p>
          <p className="font-headline mt-1 tabular-nums text-[18px] leading-none" style={{ color: theme.accent }}>
            {copy.reversalsOrRhythm.peakHourWindow}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
