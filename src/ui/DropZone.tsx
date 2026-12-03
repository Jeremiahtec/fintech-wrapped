import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, FileUp, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../core/useOnlineStatus.ts';

interface DropZoneProps {
  onSelectFile: (file: File) => void;
  onLaunchDemo: (bank: 'moniepoint' | 'opay') => void;
  passwordRequest: { file: File; reason: 'NEED_PASSWORD' | 'INCORRECT_PASSWORD' } | null;
  onSubmitPassword: (password: string) => void;
  onCancelPassword: () => void;
  errorMessage: string | null;
  errorDebugLayout?: string | null;
}

const BARCODE_BARS = [
  { x: 0, w: 2 },
  { x: 4, w: 1 },
  { x: 7, w: 3 },
  { x: 13, w: 1 },
  { x: 17, w: 4 },
  { x: 24, w: 2 },
  { x: 29, w: 1 },
  { x: 33, w: 3 },
  { x: 39, w: 2 },
  { x: 44, w: 4 },
  { x: 51, w: 1 },
  { x: 55, w: 3 },
  { x: 61, w: 2 },
  { x: 66, w: 1 },
  { x: 70, w: 3 },
  { x: 76, w: 2 },
];

export function DropZone({
  onSelectFile,
  onLaunchDemo,
  passwordRequest,
  onSubmitPassword,
  onCancelPassword,
  errorMessage,
  errorDebugLayout,
}: DropZoneProps) {
  const isOnline = useOnlineStatus();
  const prefersReduced = useReducedMotion();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [cspExpanded, setCspExpanded] = useState(false);
  const [guideTab, setGuideTab] = useState<'moniepoint' | 'opay'>('moniepoint');
  const [copiedLayout, setCopiedLayout] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  useEffect(() => {
    setCopiedLayout(false);
  }, [errorDebugLayout]);
  const [topCard, setTopCard] = useState<'flow' | 'receipt' | 'opay'>('opay');
  const [zOrder, setZOrder] = useState({ flow: 10, receipt: 20, opay: 30 });
  const zCounterRef = useRef(31);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    onSelectFile(file);
  };

  const bringToFront = (card: 'flow' | 'receipt' | 'opay') => {
    const nextZ = zCounterRef.current++;
    setTopCard(card);
    setZOrder((prev) => ({ ...prev, [card]: nextZ }));
  };

  return (
    <div className="grid min-h-[calc(100dvh-58px)] grid-cols-1 lg:grid-cols-12">
      {/* LEFT COLUMN: Warm Bone Poster Spread */}
      <section className="relative flex flex-col justify-between gap-7 overflow-hidden border-b border-[#0F0F11] bg-[#F3EFE6] px-6 py-8 text-[#0F0F11] lg:col-span-7 lg:border-b-0 lg:border-r lg:px-12 lg:py-9">
        {/* Top Pill Stamp + Supported Banks Strip */}
        <header className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCspExpanded((v) => !v)}
            aria-expanded={cspExpanded}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors duration-150 ${
              isOnline
                ? 'border-[#0F0F11] bg-[#0F0F11] text-[#F3EFE6] hover:bg-[#31302B]'
                : 'border-emerald-900 bg-emerald-900 text-[#F3EFE6]'
            }`}
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isOnline ? 'bg-[#00A86B]' : 'bg-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span>
              {isOnline ? 'OFFLINE MODE READY • ZERO UPLOADS' : 'OFFLINE CONFIRMED • 100% LOCAL'}
            </span>
          </button>

          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em]">
            <span className="border border-[#0F0F11] bg-[#0047FF] px-2 py-0.5 text-white">
              MONIEPOINT
            </span>
            <span className="border border-[#0F0F11] bg-[#00A86B] px-2 py-0.5 text-white">
              OPAY + OWEALTH
            </span>
          </div>

          {cspExpanded && (
            <div className="w-full border-2 border-[#0F0F11] bg-[#FEFCF8] p-3.5 text-xs leading-relaxed text-[#0F0F11] print-shadow-sm">
              <strong className="font-bold uppercase tracking-wider text-[#0047FF]">
                CSP Strict Lock (`connect-src &apos;none&apos;`):
              </strong>{' '}
              Zero network calls are allowed at runtime. Your Moniepoint or OPay statement PDF is
              decoded inside an inlined browser Web Worker. Turn on Airplane Mode anytime before
              dropping your file.
            </div>
          )}
        </header>

        {/* Massive Poster Headline with Cropped "2026" in Background */}
        <div className="relative py-2 lg:py-3">
          <svg
            aria-hidden="true"
            viewBox="0 0 600 180"
            className="pointer-events-none -ml-2 -mt-4 h-auto w-full max-w-xl select-none text-[#E6E2D9] lg:-mt-8"
          >
            <text
              x="0"
              y="155"
              fill="currentColor"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontSize="185"
              letterSpacing="-6"
            >
              2026
            </text>
          </svg>

          <div className="relative z-10 -mt-12 flex flex-col gap-3 sm:-mt-20 lg:-mt-24">
            <h1 className="font-display text-[54px] leading-[0.9] tracking-[-0.025em] text-[#0F0F11] sm:text-[74px] lg:text-[88px]">
              THE RECEIPTS
              <br />
              ARE IN.
            </h1>

            <p className="font-editorial max-w-lg text-[21px] font-medium italic leading-[1.3] text-[#0F0F11] sm:text-[24px]">
              Your year in alerts, OWealth sweeps, levies, and 2 AM decisions.
            </p>
          </div>
        </div>

        {/* Drop Zone Slab + Dual-Bank Demo Actions + Tabbed 3-Step Export Guide */}
        <div className="relative z-10 flex max-w-xl flex-col gap-4">
          <article
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`border-2 border-[#0F0F11] p-5 sm:p-6 print-shadow-md transition-colors duration-150 ${
              dragging ? 'bg-[#DDE1FF]' : 'bg-[#FEFCF8]'
            }`}
          >
            <div
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              className="flex cursor-pointer items-start justify-between gap-4 border-b border-dashed border-[#0F0F11] pb-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0047FF]"
            >
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[22px] uppercase text-[#0F0F11]">
                  DROP YOUR MONIEPOINT OR OPAY PDF
                </h2>
                <p className="text-[13px] leading-[18px] text-[#484740]">
                  Auto-detects Moniepoint MFB &amp; OPay (Wallet + OWealth Savings) locally. Click
                  or drag statement PDF here.
                </p>
              </div>
              <FileUp className="h-6 w-6 shrink-0 text-[#0F0F11]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 space-y-2 border-2 border-[#E63218] bg-[#FFEDE9] px-3 py-2.5 text-xs font-semibold text-[#0F0F11]"
              >
                <p>{errorMessage}</p>
                {errorDebugLayout && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.clipboard) {
                          void navigator.clipboard.writeText(errorDebugLayout).then(() => {
                            setCopiedLayout(true);
                          });
                        }
                      }}
                      className="cursor-pointer border border-[#0F0F11] bg-[#FEFCF8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F0F11] hover:bg-[#E6E2D9]"
                    >
                      {copiedLayout
                        ? 'Copied safe layout info — send to dev'
                        : 'Copy Anonymous Layout Info (No Data)'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onLaunchDemo('moniepoint')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-2 border-[#0F0F11] bg-[#0047FF] px-4 py-2.5 font-headline text-[16px] uppercase tracking-[0.04em] text-white print-shadow-sm transition-all duration-150 ease-out hover:bg-[#00228A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <span>MONIEPOINT DEMO →</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchDemo('opay')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 border-2 border-[#0F0F11] bg-[#00A86B] px-4 py-2.5 font-headline text-[16px] uppercase tracking-[0.04em] text-white print-shadow-sm transition-all duration-150 ease-out hover:bg-[#007348] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <span>OPAY DEMO →</span>
                </button>
              </div>

              <span className="tabular-nums text-[11px] font-bold uppercase tracking-[0.08em] text-[#484740]">
                0 KB SENT TO CLOUD
              </span>
            </footer>
          </article>

          {/* Expandable Tabbed 3-Step Export Guide */}
          <details className="group border-t border-b border-[#0F0F11] py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13px] font-semibold text-[#0F0F11] hover:text-[#0047FF]">
              <span>How to export your Moniepoint or OPay PDF in 3 steps</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>

            <div className="pt-3 pb-1">
              <div className="mb-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setGuideTab('moniepoint')}
                  className={`cursor-pointer border border-[#0F0F11] px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    guideTab === 'moniepoint'
                      ? 'bg-[#0047FF] text-white'
                      : 'bg-[#FEFCF8] text-[#0F0F11] hover:bg-[#DDE1FF]'
                  }`}
                >
                  Moniepoint
                </button>
                <button
                  type="button"
                  onClick={() => setGuideTab('opay')}
                  className={`cursor-pointer border border-[#0F0F11] px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                    guideTab === 'opay'
                      ? 'bg-[#00A86B] text-white'
                      : 'bg-[#FEFCF8] text-[#0F0F11] hover:bg-[#D6F5E7]'
                  }`}
                >
                  OPay
                </button>
              </div>

              {guideTab === 'moniepoint' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#0F0F11] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      01
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Open the Moniepoint Personal or Business app and go to <strong>Statements</strong>.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#0F0F11] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      02
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Select your 2026 date range and choose <strong>PDF</strong> format.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#0F0F11] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      03
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Export the file and drop it above — works cleanly in Airplane Mode.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#007348] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      01
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Open OPay → <strong>Me</strong> → <strong>Account Statement</strong>.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#007348] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      02
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Pick your 2026 range covering both Wallet and OWealth as <strong>PDF</strong>.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center bg-[#007348] tabular-nums text-[11px] font-bold text-[#F3EFE6]">
                      03
                    </span>
                    <p className="text-[13px] leading-[18px] text-[#0F0F11]">
                      Drop the PDF above — sweeps &amp; interest match down to the exact kobo.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </details>
        </div>
      </section>

      {/* RIGHT COLUMN: Ink Black Dual-Bank Poster Stack Stage */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden bg-[#0F0F11] px-6 py-10 text-[#F3EFE6] lg:col-span-5 lg:px-8 lg:py-9">
        {/* Corner Index */}
        <div className="mb-6 flex w-full items-center justify-between border-b border-[#31302B] pb-2 text-[11px] font-bold uppercase tracking-[0.12em]">
          <span className="text-[#E6E2D9]">PREVIEW STACK // DUAL BANK</span>
          <span className={topCard === 'opay' ? 'text-[#D6F5E7]' : 'text-[#DDE1FF]'}>
            {topCard === 'flow'
              ? 'MONIEPOINT // MONEY FLOW'
              : topCard === 'receipt'
                ? 'LEDGER // TAXMAN RECEIPT'
                : 'OPAY // OWEALTH RECYCLER'}
          </span>
        </div>

        {/* Tilted, Overlapping Physical Stack of 3 Dual-Bank Mini Posters */}
        <div className="relative my-2 flex min-h-[540px] w-full max-w-[390px] items-center justify-center sm:min-h-[600px]">
          {/* POSTER A (Top-Right): Bold Moniepoint Cobalt Money Flow Poster */}
          <motion.article
            style={{ zIndex: zOrder.flow }}
            whileHover={prefersReduced ? undefined : { y: -4, rotate: 2 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            onClick={() => bringToFront('flow')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                bringToFront('flow');
              }
            }}
            tabIndex={0}
            role="button"
            aria-label="Preview Moniepoint Money Flow Poster"
            className="absolute right-0 top-0 w-60 rotate-3 cursor-pointer border-2 border-[#F3EFE6] bg-[#0047FF] p-4 text-white print-shadow-cobalt-dark sm:w-64"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/40 pb-2 text-[10px] font-bold uppercase tracking-[0.12em]">
              <span>MONIEPOINT // 2026</span>
              <span className="tabular-nums">NGN</span>
            </div>

            <h3 className="font-display mb-3 text-[34px] leading-[0.95] text-white">
              ₦6.84M IN.
              <br />
              ₦6.41M OUT.
            </h3>

            <div className="mb-3 flex flex-col gap-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tabular-nums">
                  <span>INFLOW</span>
                  <span>100%</span>
                </div>
                <div className="h-3 w-full border border-[#F3EFE6] bg-[#00228A]">
                  <div className="h-full w-full bg-[#F3EFE6]" />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tabular-nums">
                  <span>OUTFLOW</span>
                  <span>93.7%</span>
                </div>
                <div className="h-3 w-full border border-[#F3EFE6] bg-[#00228A]">
                  <div className="h-full w-11/12 bg-[#F3EFE6]" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/40 pt-2">
              <span className="font-editorial text-[15px] italic">Peak Friday 11:40 PM</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </div>
          </motion.article>

          {/* POSTER B (Middle-Left): Serrated Thermal Bank Receipt Stamped PAID TO CBN */}
          <motion.article
            style={{ zIndex: zOrder.receipt }}
            whileHover={prefersReduced ? undefined : { y: -4, rotate: -2 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            onClick={() => bringToFront('receipt')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                bringToFront('receipt');
              }
            }}
            tabIndex={0}
            role="button"
            aria-label="Preview Thermal Taxman Receipt"
            className="absolute left-0 top-44 w-60 -rotate-3 cursor-pointer border-2 border-[#0F0F11] bg-[#FEFCF8] text-[#0F0F11] print-shadow-red sm:w-64"
          >
            <svg
              className="block h-2.5 w-full text-[#0F0F11]"
              viewBox="0 0 280 10"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polyline
                points="0,10 10,0 20,10 30,0 40,10 50,0 60,10 70,0 80,10 90,0 100,10 110,0 120,10 130,0 140,10 150,0 160,10 170,0 180,10 190,0 200,10 210,0 220,10 230,0 240,10 250,0 260,10 270,0 280,10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>

            <div className="flex flex-col gap-2 px-4 py-3.5">
              <div className="flex items-center justify-between border-b border-[#0F0F11] pb-1.5">
                <span className="font-headline text-[20px] uppercase tracking-wider">
                  TAXMAN LEDGER
                </span>
                <span className="tabular-nums text-[10px] font-bold uppercase text-[#484740]">
                  #2026-NG
                </span>
              </div>

              <div className="flex flex-col gap-1 tabular-nums text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#484740]">EMTL &amp; STAMP DUTY</span>
                  <span className="font-semibold">₦14,850.00</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#484740]">NIP TRANSFER FEES</span>
                  <span className="font-semibold">₦9,410.00</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#484740]">VAT &amp; ALERT FEES</span>
                  <span className="font-semibold">₦2,160.00</span>
                </div>
              </div>

              <div className="my-1 w-full border-t border-dashed border-[#0F0F11]" />

              <div className="flex items-center justify-between tabular-nums">
                <span className="font-headline text-[16px] uppercase">TOTAL LEVIES</span>
                <span className="font-display text-[32px] leading-none">₦26,420</span>
              </div>

              <div className="my-1 flex justify-start">
                <span className="inline-block -rotate-6 border-2 border-[#E63218] px-2 py-0.5 font-headline text-[18px] uppercase tracking-widest text-[#E63218]">
                  PAID TO CBN
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#CAC6BE] pt-1.5">
                <span className="tabular-nums text-[10px] font-bold uppercase text-[#484740]">
                  412 ALERTS
                </span>
                <svg className="h-4 w-20 text-[#0F0F11]" viewBox="0 0 80 20" aria-hidden="true">
                  {BARCODE_BARS.map((bar) => (
                    <rect key={bar.x} x={bar.x} y="0" width={bar.w} height="20" fill="currentColor" />
                  ))}
                </svg>
              </div>
            </div>
          </motion.article>

          {/* POSTER C (Bottom-Right): OPay Emerald OWealth Recycler Poster */}
          <motion.article
            style={{ zIndex: zOrder.opay }}
            whileHover={prefersReduced ? undefined : { y: -4, rotate: -1 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            onClick={() => bringToFront('opay')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                bringToFront('opay');
              }
            }}
            tabIndex={0}
            role="button"
            aria-label="Preview OPay OWealth Recycler Poster"
            className="absolute bottom-2 right-1 w-60 -rotate-2 cursor-pointer border-2 border-[#F3EFE6] bg-[#00A86B] p-4 text-white print-shadow-emerald-dark sm:w-64"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/35 pb-2">
              <span className="bg-[#0F0F11] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F3EFE6]">
                OPAY // OWEALTH
              </span>
              <span className="tabular-nums text-[10px] font-bold uppercase text-[#D6F5E7]">
                #09 EDITION
              </span>
            </div>

            <h3 className="font-display mb-2 text-[34px] leading-[0.94] text-white">
              OWEALTH RECYCLER
            </h3>

            <p className="font-editorial mb-3 text-[15px] italic leading-snug text-[#F3EFE6]">
              “218 auto-sweeps and 361 daily interest credits. Not even ₦50 sits idle in your wallet.”
            </p>

            <div className="grid grid-cols-2 gap-3 border-t border-white/35 pt-2.5 tabular-nums">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#D6F5E7]">
                  INTERNAL SWEEPS
                </span>
                <span className="font-headline text-[20px] text-white">218× DEDUPED</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#D6F5E7]">
                  DAILY INTEREST
                </span>
                <span className="font-headline text-[20px] text-[#0F0F11]">361 DAYS</span>
              </div>
            </div>
          </motion.article>
        </div>
      </section>

      {/* Password Prompt Modal (Sharp Editorial Print Slab) */}
      {passwordRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F11]/85 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passwordInput) {
                onSubmitPassword(passwordInput);
                setPasswordInput('');
              }
            }}
            className="w-full max-w-md border-2 border-[#0F0F11] bg-[#FEFCF8] p-6 text-[#0F0F11] print-shadow-md"
          >
            <div className="flex items-center gap-3 border-b border-[#0F0F11] pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0F0F11] bg-[#0047FF] text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-headline text-[22px] uppercase leading-none">
                  STATEMENT PASSWORD REQUIRED
                </h2>
                <p className="mt-1 truncate text-xs text-[#484740]">{passwordRequest.file.name}</p>
              </div>
            </div>

            {passwordRequest.reason === 'INCORRECT_PASSWORD' && (
              <p className="mt-3 border border-[#E63218] bg-[#FFEDE9] px-3 py-2 text-xs font-semibold text-[#E63218]">
                Incorrect password. Please try again.
              </p>
            )}

            <input
              type="password"
              autoFocus
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter PDF password (e.g., phone or DOB)"
              className="mt-4 w-full border-2 border-[#0F0F11] bg-[#F3EFE6] px-3.5 py-2.5 text-sm text-[#0F0F11] placeholder:text-[#484740] focus:bg-white focus:outline-none"
            />

            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setPasswordInput('');
                  onCancelPassword();
                }}
                className="cursor-pointer border border-[#0F0F11] bg-[#F3EFE6] px-4 py-2 font-headline text-[14px] uppercase tracking-wider text-[#0F0F11] hover:bg-[#E6E2D9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer border-2 border-[#0F0F11] bg-[#0047FF] px-5 py-2 font-headline text-[15px] uppercase tracking-wider text-white print-shadow-sm hover:bg-[#00228A]"
              >
                Unlock PDF
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
