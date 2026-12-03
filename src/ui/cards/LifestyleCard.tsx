import { motion, useReducedMotion } from 'framer-motion';
import { getWrappedCopy } from '../../core/copy.ts';
import type { StoryCardProps } from './cardTypes.ts';
import { formatMoney, getBankTheme } from './cardTypes.ts';

function telcoStyle(network: string): { bg: string; text: string } {
  const n = network.toUpperCase();
  if (n.includes('MTN')) return { bg: '#FFCC00', text: '#0F0F11' };
  if (n.includes('AIRTEL')) return { bg: '#E63218', text: '#FFFFFF' };
  if (n.includes('GLO')) return { bg: '#009E38', text: '#FFFFFF' };
  return { bg: '#0047FF', text: '#FFFFFF' };
}

export function LifestyleCard({ report, stealth }: StoryCardProps) {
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
          {copy.lifestyle.kicker}
        </span>
        <span className="border border-[#31302B] bg-[#0F0F11] px-2 py-1 tabular-nums text-[10px] font-bold uppercase text-[#E6E2D9]">
          07 / 09
        </span>
      </motion.div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10"
      >
        <h2 className="font-display text-[40px] leading-[0.9] text-[#F3EFE6] sm:text-[44px]">
          {copy.lifestyle.headline}
        </h2>
        <p className="font-display mt-2 tabular-nums text-[30px] leading-none" style={{ color: theme.accentTint }}>
          {formatMoney(report.telecomSpendKobo, stealth)}
        </p>
        <p className="font-editorial mt-1.5 text-[17px] italic leading-snug text-[#E6E2D9]">
          {copy.lifestyle.telecomRoast}
        </p>
      </motion.div>

      {/* Sharp Rectangular Swiss Carrier Ink Blocks */}
      <div className="relative z-10 space-y-2">
        {report.telecomByNetwork.length > 0 ? (
          report.telecomByNetwork.slice(0, 3).map((item, i) => {
            const palette = telcoStyle(item.network);
            const widthPct = Math.max(36, item.sharePct);
            return (
              <motion.div
                key={item.network}
                initial={prefersReduced ? false : { width: '32%', opacity: 0 }}
                animate={{ width: `${widthPct}%`, opacity: 1 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReduced ? 0 : 0.08 + i * 0.06,
                  ease: [0.2, 0, 0, 1],
                }}
                style={{ backgroundColor: palette.bg, color: palette.text }}
                className="flex min-w-[175px] items-center justify-between border-2 border-[#F3EFE6] px-3 py-2"
              >
                <span className="font-headline text-[18px] tracking-wide">
                  {item.network.toUpperCase()}
                </span>
                <span className="tabular-nums text-xs font-bold">
                  {item.sharePct}% ({item.count}×)
                </span>
              </motion.div>
            );
          })
        ) : (
          <div className="border border-[#31302B] bg-[#18181B] p-3 text-xs font-semibold text-[#E6E2D9]">
            No airtime or data purchases detected.
          </div>
        )}
      </div>

      {/* POS Cashouts & Online Checkouts Ledger Cells */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.16 }}
        className="relative z-10 space-y-2"
      >
        <div className="grid grid-cols-2 border-t-2 border-l-2 border-[#31302B] bg-[#FEFCF8] text-[#0F0F11]">
          <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#484740]">
              POS CASHOUT ({report.posCashoutCount}×)
            </p>
            <p className="font-display mt-1 tabular-nums text-[22px] leading-none text-[#0F0F11]">
              {formatMoney(report.posCashoutKobo, stealth)}
            </p>
          </div>
          <div className="border-r-2 border-b-2 border-[#0F0F11] p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#484740]">
              {report.foodMerchantCount > 0 ? `FOOD / DELIVERY (${report.foodMerchantCount}×)` : `CHECKOUTS (${report.onlineCheckoutCount}×)`}
            </p>
            <p className="font-display mt-1 tabular-nums text-[22px] leading-none" style={{ color: theme.accent }}>
              {formatMoney(
                report.foodMerchantCount > 0 ? report.foodMerchantKobo : report.onlineCheckoutKobo,
                stealth,
              )}
            </p>
          </div>
        </div>

        {(copy.lifestyle.posCallout || copy.lifestyle.checkoutCallout) && (
          <div className="space-y-0.5 text-[11px] leading-snug text-[#E6E2D9]">
            {copy.lifestyle.posCallout && <p>{copy.lifestyle.posCallout}</p>}
            {copy.lifestyle.checkoutCallout && <p>{copy.lifestyle.checkoutCallout}</p>}
          </div>
        )}
      </motion.div>
    </div>
  );
}
