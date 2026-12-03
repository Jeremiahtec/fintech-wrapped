import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';

export function TaxmanCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);

  const lines: Array<{ label: string; value: string }> = [
    {
      label: `EMTL LEVIES (${report.emtlCount}×)`,
      value: formatMoney(report.emtlKobo, stealth),
    },
    {
      label: `STAMP DUTY (${report.stampDutyCount}×)`,
      value: formatMoney(report.stampDutyKobo, stealth),
    },
    {
      label: `VAT ON TRANSFERS (${report.vatCount}×)`,
      value: formatMoney(report.vatKobo, stealth),
    },
    {
      label: `EST. BUNDLED FEES (${report.bundledTransferFeeCount}×)`,
      value: formatMoney(report.estimatedBundledFeesKobo, stealth),
    },
  ];

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#E63218] px-5 pb-4 pt-2 text-white">
      {/* Faint Oversized Background Watermark: CBN */}
      <svg
        aria-hidden="true"
        viewBox="0 0 390 220"
        className="pointer-events-none absolute inset-x-0 top-14 h-auto w-full select-none text-[#0F0F11] opacity-15"
      >
        <text
          x="195"
          y="185"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Barlow Condensed, sans-serif"
          fontWeight="800"
          fontSize="210"
          letterSpacing="-6"
        >
          CBN
        </text>
      </svg>

      {/* Top Kicker & Counter Stamp */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span className="inline-block bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
          {copy.taxman.kicker}
        </span>
        <span className="shrink-0 bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
          03 / 09
        </span>
      </motion.div>

      {/* Centerpiece: Tilted Off-White Serrated Thermal Bank Receipt */}
      <motion.article
        initial={prefersReduced ? false : { opacity: 0, y: 44 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: prefersReduced ? 0 : 0.08, ease: [0.2, 0, 0, 1] }}
        className="relative z-10 mx-auto my-auto w-full max-w-[300px] -rotate-2 border-2 border-[#0F0F11] bg-[#FEFCF8] text-[#0F0F11] print-shadow-md"
      >
        {/* Serrated Zig-Zag Top Edge */}
        <svg
          className="-mt-px block h-2.5 w-full text-[#0F0F11]"
          viewBox="0 0 280 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            points="0,12 10,0 20,12 30,0 40,12 50,0 60,12 70,0 80,12 90,0 100,12 110,0 120,12 130,0 140,12 150,0 160,12 170,0 180,12 190,0 200,12 210,0 220,12 230,0 240,12 250,0 260,12 270,0 280,12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>

        <div className="flex flex-col gap-2.5 px-4 py-3">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#0F0F11] pb-2">
            <span className="font-headline text-[20px] uppercase tracking-wider text-[#0F0F11]">
              {theme.label} // 2026
            </span>
            <span className="shrink-0 tabular-nums text-[10px] font-bold uppercase text-[#484740]">
              REF #NG-CBN
            </span>
          </div>

          <div className="flex flex-col gap-1.5 tabular-nums text-[12px]">
            {lines.map((line, i) => (
              <motion.div
                key={line.label}
                initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.18, delay: prefersReduced ? 0 : 0.2 + i * 0.05 }}
                className="flex items-center justify-between gap-2"
              >
                <span className="truncate text-[#484740]">{line.label}</span>
                <span className="shrink-0 font-semibold text-[#0F0F11]">{line.value}</span>
              </motion.div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 border-t-2 border-dashed border-[#0F0F11] pt-2.5 tabular-nums">
            <span className="font-headline text-[16px] uppercase text-[#0F0F11]">
              {copy.taxman.headline}
            </span>
            <span className="font-display text-[28px] leading-none text-[#0F0F11]">
              {formatMoney(report.confirmedChargesKobo, stealth)}
            </span>
          </div>

          {/* Slammed Rotated Red Ink Rubber Stamp */}
          <div className="flex justify-end pt-1">
            <motion.span
              initial={prefersReduced ? false : { opacity: 0, scale: 1.85, rotate: -16 }}
              animate={{ opacity: 1, scale: 1, rotate: -6 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 18,
                delay: prefersReduced ? 0 : 0.42,
              }}
              className="inline-block border-2 border-[#E63218] px-2.5 py-0.5 font-headline text-[18px] uppercase tracking-widest text-[#E63218]"
            >
              {copy.taxman.receiptStamp}
            </motion.span>
          </div>
        </div>

        {/* Serrated Zig-Zag Bottom Edge */}
        <svg
          className="-mb-px block h-2.5 w-full text-[#0F0F11]"
          viewBox="0 0 280 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            points="0,0 10,12 20,0 30,12 40,0 50,12 60,0 70,12 80,0 90,12 100,0 110,12 120,0 130,12 140,0 150,12 160,0 170,12 180,0 190,12 200,0 210,12 220,0 230,12 240,0 250,12 260,0 270,12 280,0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </motion.article>

      {/* Bottom Deadpan Editorial Punchline */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: prefersReduced ? 0 : 0.2 }}
        className="relative z-10 space-y-1"
      >
        <p className="font-headline text-[24px] uppercase leading-[1.06] text-white sm:text-[26px]">
          {copy.taxman.roast}
        </p>
        {copy.taxman.bundledFeeLine && (
          <p className="text-[11px] font-medium text-[#FFEDE9]/90">{copy.taxman.bundledFeeLine}</p>
        )}
      </motion.div>
    </div>
  );
}
