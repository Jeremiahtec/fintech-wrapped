import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { firstNameOnly, getBankTheme } from './cardTypes.ts';
import { RollingNumber } from './RollingNumber.tsx';

export function IntroCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);
  const holder = stealth
    ? firstNameOnly(report.summary.accountHolderName)
    : report.summary.accountHolderName;

  const statusPillText = report.checksum.matchesSummary
    ? '100% CHECKSUM VERIFIED • LOCAL'
    : report.checksum.summaryFound === false
      ? 'PARSED LOCALLY • ZERO UPLOADS'
      : copy.intro.statusPill;
  const isChecksumWarning = !report.checksum.matchesSummary && report.checksum.summaryFound !== false;

  return (
    <div className="print-grid relative flex h-full flex-col justify-between overflow-hidden bg-[#F3EFE6] px-5 pb-5 pt-2 text-[#0F0F11]">
      {/* Faint Oversized Background Watermark */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 150"
        className="pointer-events-none absolute -right-4 top-10 h-auto w-72 select-none text-[#E6E2D9]"
      >
        <text
          x="10"
          y="135"
          fill="currentColor"
          fontFamily="Barlow Condensed, sans-serif"
          fontWeight="800"
          fontSize="155"
          letterSpacing="-6"
        >
          2026
        </text>
      </svg>

      {/* Top Stamp & Issue Index */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span className="inline-block truncate bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#F3EFE6]">
          {copy.intro.kicker}
        </span>
        <span className="shrink-0 bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
          01 / 09
        </span>
      </motion.div>

      {/* Hero Headline & Editorial Copy */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: prefersReduced ? 0 : 0.06 }}
        className="relative z-10 my-auto"
      >
        <h2 className="font-display text-[46px] leading-[0.9] text-[#0F0F11] sm:text-[52px]">
          {copy.intro.headline}
        </h2>
        <p
          className="mt-2.5 truncate font-headline text-[20px] uppercase tracking-wide"
          style={{ color: theme.accent }}
        >
          {holder}
        </p>
        <p className="font-editorial mt-2 text-[20px] italic leading-[1.25] text-[#0F0F11]">
          {copy.intro.subCopy}
        </p>
      </motion.div>

      {/* Hairline Ledger Grid + Checksum Stamp */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.12 }}
        className="relative z-10 space-y-2.5"
      >
        <div className="grid grid-cols-2 border-t-2 border-l-2 border-[#0F0F11] bg-[#FEFCF8] print-shadow-sm">
          <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
              RAW LEDGER ROWS
            </p>
            <p className="font-display mt-1 text-[32px] leading-none text-[#0F0F11]">
              <RollingNumber
                value={report.totalRawTxCount}
                format={(v) => v.toLocaleString('en-NG')}
                className="!font-display"
              />
            </p>
          </div>
          <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
              NET ACTIVE TXNS
            </p>
            <p className="font-display mt-1 text-[32px] leading-none" style={{ color: theme.accent }}>
              <RollingNumber
                value={report.activeTxCount}
                format={(v) => v.toLocaleString('en-NG')}
                className="!font-display"
              />
            </p>
          </div>
        </div>

        <div
          className={`flex items-center justify-between border-2 border-[#0F0F11] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.08em] ${
            isChecksumWarning ? 'bg-[#E63218] text-white' : 'bg-[#0F0F11] text-[#F3EFE6]'
          }`}
        >
          <span>{statusPillText}</span>
          <span className="tabular-nums" style={{ color: theme.accentTint }}>
            0 KB UPLOADED
          </span>
        </div>
      </motion.div>
    </div>
  );
}
