import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';

export function BallerSapaCard({ report, stealth }: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const copy = getWrappedCopy(report, stealth);
  const theme = getBankTheme(report.summary.bank);

  const points =
    report.monthly.length >= 2
      ? report.monthly.map((m) => m.avgBalanceKobo)
      : [100, 180, 140, 260, 80, 210];

  const minVal = Math.min(...points);
  const maxVal = Math.max(...points, minVal + 1);
  const w = 320;
  const h = 104;
  const coords = points.map((v, i) => {
    const x = Math.round((i / (points.length - 1)) * (w - 28) + 14);
    const y = Math.round(h - 14 - ((v - minVal) / (maxVal - minVal)) * (h - 28));
    return { x, y };
  });

  const pathD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const peakIdx = points.indexOf(Math.max(...points));
  const troughIdx = points.indexOf(Math.min(...points));
  const peakPt = coords[peakIdx] ?? coords[0];
  const troughPt = coords[troughIdx] ?? coords[coords.length - 1];

  return (
    <div className="print-grid relative flex h-full flex-col justify-between overflow-hidden bg-[#F3EFE6] px-5 pb-5 pt-2 text-[#0F0F11]">
      {/* Header Strip */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex items-center justify-between gap-2"
      >
        <span className="bg-[#0F0F11] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
          {copy.ballerSapa.kicker}
        </span>
        <span className="bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#F3EFE6]">
          04 / 09
        </span>
      </motion.div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[40px] leading-[0.92] text-[#0F0F11] sm:text-[44px]">
          {copy.ballerSapa.headline}
        </h2>
      </motion.div>

      {/* Crisp Print Ink Balance Curve */}
      <div className="relative z-10 border-2 border-[#0F0F11] bg-[#FEFCF8] p-3 print-shadow-sm">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-24 w-full overflow-visible">
          <line x1="8" y1={h / 2} x2={w - 8} y2={h / 2} stroke="#CAC6BE" strokeDasharray="4 4" strokeWidth="1" />
          <motion.path
            d={pathD}
            fill="none"
            stroke={theme.accent}
            strokeWidth="3.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
            initial={prefersReduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, ease: [0.2, 0, 0, 1] }}
          />
          <rect
            x={peakPt.x - 5}
            y={peakPt.y - 5}
            width="10"
            height="10"
            fill={theme.accent}
            stroke="#0F0F11"
            strokeWidth="2"
          />
          <rect
            x={troughPt.x - 5}
            y={troughPt.y - 5}
            width="10"
            height="10"
            fill="#E63218"
            stroke="#0F0F11"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Peak & Trough Ink Slabs */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.16 }}
        className="relative z-10 space-y-2.5"
      >
        <div
          className="border-2 border-[#0F0F11] p-3 print-shadow-sm"
          style={{ backgroundColor: theme.accentTint }}
        >
          <p
            className="text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{ color: theme.accentDark }}
          >
            {copy.ballerSapa.peakPinLabel}
          </p>
          <p className="font-display mt-1 tabular-nums text-[26px] leading-none text-[#0F0F11]">
            {formatMoney(report.peakBallerMonth?.inflowKobo ?? 0, stealth)}
          </p>
          <p className="font-editorial mt-1 text-[16px] italic leading-tight text-[#0F0F11]">
            {copy.ballerSapa.peakPinCopy}
          </p>
        </div>

        <div className="border-2 border-[#0F0F11] bg-[#FFEDE9] p-3 print-shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#E63218]">
            {copy.ballerSapa.troughPinLabel}
          </p>
          <p className="mt-1 text-[13px] font-semibold leading-snug text-[#0F0F11]">
            {copy.ballerSapa.troughPinCopy}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
