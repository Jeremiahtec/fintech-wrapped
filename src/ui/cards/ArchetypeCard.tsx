import { motion, useReducedMotion } from 'framer-motion';
import { getTaxReceiptBreakdown } from '../../core/analytics.ts';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { firstNameOnly, formatMoney, getBankTheme } from './cardTypes.ts';

const BARCODE_RECTS = [
  { x: 0, w: 3 },
  { x: 5, w: 1 },
  { x: 8, w: 4 },
  { x: 15, w: 2 },
  { x: 20, w: 1 },
  { x: 24, w: 5 },
  { x: 32, w: 2 },
  { x: 37, w: 1 },
  { x: 41, w: 3 },
  { x: 47, w: 2 },
  { x: 52, w: 4 },
  { x: 59, w: 1 },
  { x: 63, w: 3 },
  { x: 69, w: 2 },
  { x: 74, w: 5 },
  { x: 82, w: 1 },
  { x: 86, w: 3 },
  { x: 92, w: 2 },
  { x: 97, w: 4 },
  { x: 104, w: 2 },
  { x: 109, w: 1 },
  { x: 113, w: 3 },
  { x: 119, w: 2 },
  { x: 124, w: 4 },
];

export function ArchetypeCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);
  const isOpay = report.summary.bank === 'opay';

  const silentBillText = stealth
    ? '₦•,•••'
    : formatMoney(getTaxReceiptBreakdown(report).totalKobo, false, true);

  const cell1Label = isOpay && report.owealth.hasSavingsLedger ? 'ACTIVE ENTRIES' : 'TRANSACTIONS';
  const cell1Value = report.activeTxCount.toLocaleString('en-NG');

  const cell2Label = isOpay && report.owealth.hasSavingsLedger ? 'INTEREST DAYS' : 'PEAK MONTH';
  const cell2Value =
    isOpay && report.owealth.hasSavingsLedger
      ? `${report.owealth.interestDaysCount.toLocaleString('en-NG')} DAYS`
      : (report.peakBallerMonth?.label ?? 'N/A');

  const cell3Label = isOpay && report.owealth.hasSavingsLedger ? 'TOP MERCHANT' : 'TOP BENEFICIARY';
  const cell3Value = `${firstNameOnly(report.topBeneficiary?.name ?? null)} (${report.topBeneficiary?.count ?? 0}×)`;

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#F3EFE6] px-5 pb-4 pt-2 text-[#0F0F11]">
      {/* TOP HEADER STRIP: Hairline Box + STEALTH Stamp */}
      <header className="relative z-10 flex items-center justify-between gap-1.5 border-2 border-[#0F0F11] bg-[#FEFCF8] px-2 py-1.5">
        <span className="whitespace-nowrap text-[9.5px] font-bold uppercase tracking-[0.04em] text-[#0F0F11]">
          {copy.wrappedHeader}
        </span>
        <span className="shrink-0 bg-[#0F0F11] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#F3EFE6]">
          {stealth ? 'STEALTH MODE ON' : '09 / 09'}
        </span>
      </header>

      {/* HERO CENTER: Bank Accent Hero Box + Editorial Roast */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative z-10 border-2 border-[#0F0F11] p-4 text-white"
        style={{ backgroundColor: theme.accent }}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-block -rotate-3 border-2 border-[#0F0F11] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${
              isOpay ? 'bg-[#0F0F11] text-[#F3EFE6]' : 'bg-[#F3EFE6] text-[#0F0F11]'
            }`}
          >
            {copy.archetype.badge}
          </span>
          <span
            className="font-mono-num text-[10px] font-bold uppercase tracking-[0.12em]"
            style={{ color: theme.accentTint }}
          >
            {copy.archetype.verdictLabel}
          </span>
        </div>

        <h2 className="font-display mb-2.5 text-[38px] leading-[0.9] text-white sm:text-[42px]">
          {copy.archetype.title}
        </h2>

        <p className="font-editorial border-t border-white/40 pt-2.5 text-[18.5px] italic leading-snug text-white">
          “{copy.archetype.roast}”
        </p>
      </motion.section>

      {/* STATS GRID: Print-Style 2x2 Hairline Table */}
      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: prefersReduced ? 0 : 0.1 }}
        aria-label="2026 Wrapped Summary Metrics"
        className="relative z-10 grid grid-cols-2 border-t-2 border-l-2 border-[#0F0F11] bg-[#FEFCF8]"
      >
        <div className="flex flex-col gap-1 border-r-2 border-b-2 border-[#0F0F11] p-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            {cell1Label}
          </span>
          <span className="font-headline tabular-nums text-[26px] leading-none text-[#0F0F11]">
            {cell1Value}
          </span>
        </div>

        <div className="flex flex-col gap-1 border-r-2 border-b-2 border-[#0F0F11] p-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            {cell2Label}
          </span>
          <span className="font-headline truncate text-[24px] leading-none text-[#0F0F11]">
            {cell2Value}
          </span>
        </div>

        <div className="flex flex-col gap-1 border-r-2 border-b-2 border-[#0F0F11] p-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            {cell3Label}
          </span>
          <span className="font-headline truncate tabular-nums text-[20px] leading-none text-[#0F0F11]">
            {cell3Value}
          </span>
        </div>

        <div className="flex flex-col gap-1 border-r-2 border-b-2 border-[#0F0F11] p-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#484740]">
            SILENT BILL
          </span>
          <div>
            {stealth ? (
              <span
                className="inline-block bg-[#0F0F11] px-2 py-0.5 font-headline tabular-nums text-[20px] leading-none text-[#F3EFE6]"
                aria-label="Redacted amount"
              >
                {silentBillText}
              </span>
            ) : (
              <span
                className="font-headline tabular-nums text-[22px] leading-none"
                style={{ color: isOpay ? theme.accentDark : theme.accent }}
              >
                {silentBillText}
              </span>
            )}
          </div>
        </div>
      </motion.section>

      {/* BOTTOM: Minimalist Barcode Graphic + Unified Print Footer */}
      <footer className="relative z-10 flex flex-col gap-1.5 border-t-2 border-[#0F0F11] pt-2.5">
        <div className="flex items-center justify-between gap-4">
          <svg className="h-6 w-28 text-[#0F0F11]" viewBox="0 0 128 28" aria-hidden="true">
            {BARCODE_RECTS.map((rect) => (
              <rect key={rect.x} x={rect.x} y="0" width={rect.w} height="28" fill="currentColor" />
            ))}
          </svg>
          <span className="font-headline text-[20px] uppercase tracking-wider text-[#E63218]">
            EDITION 2026
          </span>
        </div>

        <p className="text-[9.5px] font-bold uppercase tracking-[0.09em] text-[#484740]">
          UNOFFICIAL • ZERO UPLOADS • RUNS ON YOUR DEVICE
        </p>
      </footer>
    </div>
  );
}
