import { Eye, EyeOff, ShieldCheck, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus } from '../core/useOnlineStatus.ts';

interface StealthToggleProps {
  stealth: boolean;
  onToggle: () => void;
}

export function StealthToggle({ stealth, onToggle }: StealthToggleProps) {
  const isOnline = useOnlineStatus();
  const [showCspNote, setShowCspNote] = useState(false);

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#0F0F11] pb-3">
      <button
        type="button"
        onClick={() => setShowCspNote((v) => !v)}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors duration-150 ${
          isOnline
            ? 'border-[#0F0F11] bg-[#0F0F11] text-[#F3EFE6] hover:bg-[#31302B]'
            : 'border-emerald-900 bg-emerald-900 text-[#F3EFE6]'
        }`}
      >
        {isOnline ? (
          <ShieldCheck className="h-3.5 w-3.5 text-[#DDE1FF]" />
        ) : (
          <WifiOff className="h-3.5 w-3.5 text-emerald-300" />
        )}
        <span>
          {isOnline ? 'OFFLINE MODE READY • ZERO UPLOADS' : 'OFFLINE CONFIRMED • 100% LOCAL'}
        </span>
      </button>

      <button
        type="button"
        onClick={onToggle}
        aria-pressed={stealth}
        className={`inline-flex cursor-pointer items-center gap-2 border-2 border-[#0F0F11] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors duration-150 ${
          stealth
            ? 'bg-[#0F0F11] text-[#F3EFE6]'
            : 'bg-[#FEFCF8] text-[#0F0F11] hover:bg-[#DDE1FF]'
        }`}
      >
        {stealth ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        <span>{stealth ? 'STEALTH MODE ON' : 'STEALTH MODE OFF'}</span>
      </button>

      {showCspNote && (
        <div className="absolute left-0 top-11 z-40 max-w-md border-2 border-[#0F0F11] bg-[#FEFCF8] p-4 text-xs text-[#0F0F11] print-shadow-sm">
          <p className="font-headline text-[16px] uppercase text-[#0047FF]">
            ZERO-TRUST LOCAL EXECUTION
          </p>
          <p className="mt-1 leading-relaxed text-[#484740]">
            This page enforces <code className="font-bold text-[#0F0F11]">connect-src &apos;none&apos;</code>.
            Your PDF never leaves RAM, and all fonts &amp; Web Workers are bundled locally under{' '}
            <code className="font-bold text-[#0F0F11]">&apos;self&apos;</code>.
          </p>
        </div>
      )}
    </div>
  );
}
