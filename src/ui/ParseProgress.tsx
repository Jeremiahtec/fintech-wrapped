import { CheckCircle2, Loader2 } from 'lucide-react';

interface ParseProgressProps {
  fileName: string;
  page: number;
  totalPages: number;
}

export function ParseProgress({ fileName, page, totalPages }: ParseProgressProps) {
  const pct = totalPages > 0 ? Math.min(100, Math.round((page / totalPages) * 100)) : 8;

  return (
    <div className="mx-auto max-w-lg border-2 border-[#0F0F11] bg-[#FEFCF8] p-8 text-center text-[#0F0F11] print-shadow-md">
      <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-[#0F0F11] bg-[#0047FF] text-white">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <h2 className="font-display mt-4 text-[36px] leading-none text-[#0F0F11]">
        DECODING LEDGER
      </h2>
      <p className="mt-2 truncate font-mono-num text-xs font-bold text-[#484740]">{fileName}</p>

      <div className="mt-6 h-4 w-full border-2 border-[#0F0F11] bg-[#E6E2D9]">
        <div
          className="h-full bg-[#0047FF] transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between tabular-nums text-xs font-bold uppercase tracking-wider text-[#0F0F11]">
        <span>{totalPages > 0 ? `PAGE ${page} / ${totalPages}` : 'WARMING WORKER…'}</span>
        <span className="text-[#0047FF]">{pct}%</span>
      </div>

      <div className="mt-5 inline-flex items-center gap-1.5 border border-[#0F0F11] bg-[#F3EFE6] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F0F11]">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#0047FF]" />
        <span>Verifying integer kobo checksum on completion</span>
      </div>
    </div>
  );
}
