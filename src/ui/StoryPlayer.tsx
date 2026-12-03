import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { downloadPng, shareOrDownloadPng } from '../canvas/share.ts';
import {
  getStorySlides,
  renderStoryCardToPngBlob,
  type StoryCardId,
} from '../canvas/storyRenderer.ts';
import type { WrappedReport } from '../core/analytics.ts';
import { ArchetypeCard } from './cards/ArchetypeCard.tsx';
import { BallerSapaCard } from './cards/BallerSapaCard.tsx';
import { IntroCard } from './cards/IntroCard.tsx';
import { LeaderboardCard } from './cards/LeaderboardCard.tsx';
import { LifestyleCard } from './cards/LifestyleCard.tsx';
import { MidnightCard } from './cards/MidnightCard.tsx';
import { MoneyFlowCard } from './cards/MoneyFlowCard.tsx';
import { ReversalsOrRhythmCard } from './cards/ReversalsOrRhythmCard.tsx';
import { TaxmanCard } from './cards/TaxmanCard.tsx';

interface StoryPlayerProps {
  report: WrappedReport;
  stealth: boolean;
  onToggleStealth: () => void;
  onReset: () => void;
}

const CARD_DURATION_MS = 7500;

function isLightCardBg(cardId: StoryCardId): boolean {
  return (
    cardId === 'INTRO' ||
    cardId === 'BALLER_SAPA' ||
    cardId === 'LEADERBOARD' ||
    cardId === 'ARCHETYPE'
  );
}

export function StoryPlayer({
  report,
  stealth,
  onToggleStealth,
  onReset,
}: StoryPlayerProps) {
  const prefersReduced = useReducedMotion();
  const slides = useMemo(() => getStorySlides(report), [report]);
  const [index, setIndex] = useState(0);
  const [navDir, setNavDir] = useState<'next' | 'prev'>('next');
  const [isPaused, setIsPaused] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState<'download' | 'share' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const pointerDownTimeRef = useRef(0);
  const holdPausedRef = useRef(false);

  const current = slides[index] ?? slides[0];
  const effectivePaused = isPaused || isHolding || Boolean(prefersReduced);
  const lightSurface = isLightCardBg(current.id);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const goPrev = useCallback(() => {
    elapsedRef.current = 0;
    setProgress(0);
    setNavDir('prev');
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    elapsedRef.current = 0;
    setProgress(0);
    setNavDir('next');
    setIndex((i) => {
      if (i >= slides.length - 1) return i;
      return i + 1;
    });
  }, [slides.length]);

  const jumpTo = useCallback(
    (targetIdx: number) => {
      elapsedRef.current = 0;
      setProgress(0);
      setNavDir(targetIdx >= index ? 'next' : 'prev');
      setIndex(Math.max(0, Math.min(slides.length - 1, targetIdx)));
    },
    [index, slides.length],
  );

  // Auto-advance timer (7.5s per card, pauses on hold or prefers-reduced-motion)
  useEffect(() => {
    if (effectivePaused || index >= slides.length - 1) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      elapsedRef.current += dt;
      const ratio = Math.min(1, elapsedRef.current / CARD_DURATION_MS);
      setProgress(ratio);

      if (elapsedRef.current >= CARD_DURATION_MS) {
        elapsedRef.current = 0;
        setProgress(0);
        setNavDir('next');
        setIndex((prev) => Math.min(slides.length - 1, prev + 1));
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [effectivePaused, index, slides.length]);

  // Keyboard navigation: Left / Right arrows, Space to pause/resume, S for stealth
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        onToggleStealth();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onToggleStealth]);

  const handlePointerDown = () => {
    pointerDownTimeRef.current = performance.now();
    holdPausedRef.current = true;
    setIsHolding(true);
  };

  const handlePointerUp = () => {
    setIsHolding(false);
    holdPausedRef.current = false;
  };

  const handleCardSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (performance.now() - pointerDownTimeRef.current > 240) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    if (ratio < 0.3) {
      goPrev();
    } else {
      goNext();
    }
  };

  const isOpay = report.summary.bank === 'opay';
  const filePrefix = isOpay ? 'opay-wrapped' : 'moniepoint-wrapped';

  const handleDownload = async () => {
    setExporting('download');
    try {
      const blob = await renderStoryCardToPngBlob(report, current.id, stealth);
      downloadPng(blob, `${filePrefix}-${current.id.toLowerCase()}.png`);
      showToast('Saved 1080×1920 PNG');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(null);
    }
  };

  const handleShare = async () => {
    setExporting('share');
    try {
      const blob = await renderStoryCardToPngBlob(report, current.id, stealth);
      const outcome = await shareOrDownloadPng(
        blob,
        `${filePrefix}-${current.id.toLowerCase()}.png`,
      );
      if (outcome === 'shared') {
        showToast('Opened share sheet');
      } else if (outcome === 'downloaded') {
        showToast('Saved 1080×1920 PNG');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Share failed');
    } finally {
      setExporting(null);
    }
  };

  const cardBgClass =
    current.id === 'TAXMAN'
      ? 'bg-[#E63218]'
      : current.id === 'FLOW'
        ? isOpay
          ? 'bg-[#00A86B]'
          : 'bg-[#0047FF]'
        : lightSurface
          ? 'bg-[#F3EFE6]'
          : 'bg-[#0F0F11]';

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-2 sm:gap-3">
      {/* Compact Top Row: Card Counter + Zero Uploads Status + New PDF */}
      <div className="flex w-full max-w-[420px] items-center justify-between gap-2">
        <span className="border border-[#0F0F11] bg-[#FEFCF8] px-2 py-0.5 tabular-nums text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#0F0F11]">
          CARD {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#484740]">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: isOpay ? '#00A86B' : '#0047FF' }}
              aria-hidden="true"
            />
            <span>ZERO UPLOADS</span>
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1 border-2 border-[#0F0F11] bg-[#FEFCF8] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#0F0F11] transition-colors duration-150 hover:bg-[#DDE1FF]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>NEW PDF</span>
          </button>
        </div>
      </div>

      {/* Stage Frame: Crisp Print Poster Viewport + Desktop Chevrons */}
      <div className="relative flex w-full items-center justify-center">
        <button
          type="button"
          onClick={goPrev}
          disabled={index === 0}
          aria-label="Previous card"
          className="mr-4 hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 border-[#0F0F11] bg-[#FEFCF8] text-[#0F0F11] print-shadow-sm transition-colors duration-150 hover:bg-[#DDE1FF] disabled:cursor-not-allowed disabled:opacity-30 sm:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* 9:16 Print Story Viewport */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            if (isHolding) handlePointerUp();
          }}
          onClick={handleCardSurfaceClick}
          className={`relative aspect-[9/16] h-[min(640px,calc(100dvh-116px))] w-auto max-w-[420px] cursor-pointer select-none overflow-hidden border-4 border-[#0F0F11] print-shadow-md sm:h-[76dvh] sm:max-h-[760px] ${cardBgClass}`}
        >
          {/* Top Segmented 9-Bar Story Progress Strip */}
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute inset-x-0 top-0 z-30 grid grid-cols-9 gap-1 px-4 pt-3 pb-2 transition-opacity ${
              isHolding ? 'opacity-40' : 'opacity-100'
            }`}
          >
            {slides.map((s, i) => {
              const fillPct =
                i < index ? 100 : i === index ? Math.round(progress * 100) : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to card ${i + 1}: ${s.title}`}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => jumpTo(i)}
                  className="cursor-pointer py-1"
                >
                  <div
                    className={`h-1 w-full overflow-hidden ${
                      lightSurface ? 'bg-[#0F0F11]/20' : 'bg-[#0F0F11]/35'
                    }`}
                  >
                    <div
                      className={`h-full ${lightSurface ? 'bg-[#0F0F11]' : 'bg-[#F3EFE6]'}`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Editorial Print Card */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              initial={
                prefersReduced
                  ? false
                  : { opacity: 0, x: navDir === 'next' ? 24 : -24 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReduced
                  ? undefined
                  : { opacity: 0, x: navDir === 'next' ? -20 : 20 }
              }
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className="h-full w-full pt-7"
            >
              {renderBespokeCard(current.id, report, stealth)}
            </motion.div>
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={index === slides.length - 1}
          aria-label="Next card"
          className="ml-4 hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 border-[#0F0F11] bg-[#FEFCF8] text-[#0F0F11] print-shadow-sm transition-colors duration-150 hover:bg-[#DDE1FF] disabled:cursor-not-allowed disabled:opacity-30 sm:inline-flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Crisp Single-Row Bottom Utility Bar */}
      <div className="flex w-full max-w-[420px] items-center justify-between gap-1 border-2 border-[#0F0F11] bg-[#0F0F11] px-1.5 py-1.5 text-[#F3EFE6] print-shadow-sm sm:gap-2 sm:px-2.5 sm:py-2">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleStealth}
            aria-pressed={stealth}
            className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.04em] whitespace-nowrap transition-colors duration-150 sm:px-2.5 sm:py-1.5 sm:text-[11px] sm:tracking-wider ${
              stealth
                ? 'border-[#F3EFE6] bg-[#F3EFE6] text-[#0F0F11]'
                : 'border-[#31302B] bg-[#0F0F11] text-[#F3EFE6] hover:border-[#DDE1FF] hover:text-[#DDE1FF]'
            }`}
          >
            {stealth ? <EyeOff className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
            <span>{stealth ? 'Stealth: ON' : 'Stealth Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Resume story timer' : 'Pause story timer'}
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border border-[#31302B] bg-[#0F0F11] text-[#F3EFE6] transition-colors duration-150 hover:border-[#DDE1FF] sm:h-8 sm:w-8"
          >
            {isPaused ? <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <Pause className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={exporting !== null}
            className="inline-flex cursor-pointer items-center gap-1 border border-[#31302B] bg-[#0F0F11] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.04em] whitespace-nowrap text-[#F3EFE6] transition-colors duration-150 hover:border-[#DDE1FF] hover:text-[#DDE1FF] disabled:opacity-50 sm:px-2.5 sm:py-1.5 sm:text-[11px] sm:tracking-wider"
          >
            <Download className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>{exporting === 'download' ? 'Saving…' : 'Download PNG'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={exporting !== null}
            className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.04em] whitespace-nowrap text-white transition-colors duration-150 disabled:opacity-50 sm:px-3 sm:py-1.5 sm:text-[11px] sm:tracking-wider ${
              isOpay ? 'bg-[#00A86B] hover:bg-[#007348]' : 'bg-[#0047FF] hover:bg-[#00228A]'
            }`}
          >
            <Share2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>{exporting === 'share' ? 'Wait…' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Auto-dismissing Print Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 border-2 border-[#0F0F11] bg-[#FEFCF8] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0F0F11] print-shadow-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function renderBespokeCard(cardId: StoryCardId, report: WrappedReport, stealth: boolean) {
  switch (cardId) {
    case 'INTRO':
      return <IntroCard report={report} stealth={stealth} />;
    case 'FLOW':
      return <MoneyFlowCard report={report} stealth={stealth} />;
    case 'TAXMAN':
      return <TaxmanCard report={report} stealth={stealth} />;
    case 'BALLER_SAPA':
      return <BallerSapaCard report={report} stealth={stealth} />;
    case 'MIDNIGHT':
      return <MidnightCard report={report} stealth={stealth} />;
    case 'LEADERBOARD':
      return <LeaderboardCard report={report} stealth={stealth} />;
    case 'LIFESTYLE':
      return <LifestyleCard report={report} stealth={stealth} />;
    case 'SURVIVAL_CADENCE':
      return <ReversalsOrRhythmCard report={report} stealth={stealth} />;
    case 'ARCHETYPE':
      return <ArchetypeCard report={report} stealth={stealth} />;
  }
}
