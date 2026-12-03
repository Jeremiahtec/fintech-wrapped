import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';
import { RollingNumber } from './RollingNumber.tsx';

export function MidnightCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);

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
          style={{ backgroundColor: theme.accent }}
        >
          {copy.midnight.kicker}
        </span>
        <span className="border border-[#31302B] bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#E6E2D9]">
          05 / 09
        </span>
      </motion.div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[42px] leading-[0.9] text-[#F3EFE6] sm:text-[46px]">
          {copy.midnight.headline}
        </h2>
        <p className="font-editorial mt-1.5 text-[18px] italic leading-snug text-[#E6E2D9]">
          {copy.midnight.subCopy}
        </p>
      </motion.div>

      {/* Geometric Print 24h Clock Dial */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg viewBox="0 0 180 180" className="h-full w-full">
            <circle cx="90" cy="90" r="82" fill="none" stroke="#31302B" strokeWidth="2" />
            <circle cx="90" cy="90" r="56" fill="none" stroke="#31302B" strokeWidth="1.2" />
            <line x1="90" y1="8" x2="90" y2="172" stroke="#31302B" strokeWidth="1" />
            <line x1="8" y1="90" x2="172" y2="90" stroke="#31302B" strokeWidth="1" />
            {/* 00:00 - 04:59 Cobalt Arc */}
            <path
              d="M 90 90 L 90 8 A 82 82 0 0 1 169 68 Z"
              fill={theme.accent}
              fillOpacity="0.45"
              stroke={theme.accentTint}
              strokeWidth="2"
            />
            <motion.line
              x1="90"
              y1="90"
              x2="90"
              y2="10"
              stroke="#F3EFE6"
              strokeWidth="2"
              style={{ transformOrigin: '90px 90px' }}
              animate={prefersReduced ? undefined : { rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />
          </svg>
          <div className="absolute text-center">
            <p className="font-display text-[42px] leading-none text-[#F3EFE6]">
              <RollingNumber value={report.midnightDebitCount} format={(v) => `${v}`} className="!font-display" />
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.accentTint }}>
              {report.midnightDebitSharePct}% OF DEBITS
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Ticket Slab */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.14 }}
        className={`relative z-10 space-y-2 border-2 border-[#F3EFE6] bg-[#FEFCF8] p-3 text-[#0F0F11] ${theme.shadowClass}`}
      >
        <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[#0F0F11] pb-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            MIDNIGHT TOTAL
          </span>
          <span
            className="font-display tabular-nums text-[24px] leading-none"
            style={{ color: theme.accent }}
          >
            {formatMoney(report.midnightSpendKobo, stealth)}
          </span>
        </div>
        {report.wildestMidnightTx && copy.midnight.highlightTag ? (
          <div>
            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#E63218]">
              {copy.midnight.highlightTag}
            </p>
            <p className="font-display mt-0.5 tabular-nums text-[22px] leading-none text-[#0F0F11]">
              {formatMoney(report.wildestMidnightTx.debitKobo, stealth)}
            </p>
          </div>
        ) : (
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F0F11]">
            00:00–04:59 CLEAN • NO LATE-NIGHT DEBITS
          </p>
        )}
      </motion.div>
    </div>
  );
}
