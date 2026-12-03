import { useCallback, useEffect, useRef, useState } from 'react';
import { computeWrappedReport, type WrappedReport } from './core/analytics.ts';
import { createDemoParseResult, createOpayDemoParseResult } from './core/demoData.ts';
import { DropZone } from './ui/DropZone.tsx';
import { ParseProgress } from './ui/ParseProgress.tsx';
import { StealthToggle } from './ui/StealthToggle.tsx';
import { StoryPlayer } from './ui/StoryPlayer.tsx';
import type { WorkerInboundMessage, WorkerOutboundMessage } from './workers/pdf.worker.ts';
import {
  acquirePdfWorker,
  disposePdfWorker,
  disposePrewarmedWorker,
  prewarmPdfWorker,
} from './workers/workerClient.ts';

type AppState =
  | { stage: 'IDLE' }
  | { stage: 'PARSING'; fileName: string; page: number; totalPages: number }
  | { stage: 'READY'; report: WrappedReport };

export function App() {
  const [state, setState] = useState<AppState>({ stage: 'IDLE' });
  const [stealth, setStealth] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDebugLayout, setErrorDebugLayout] = useState<string | null>(null);
  const [passwordRequest, setPasswordRequest] = useState<{
    file: File;
    reason: 'NEED_PASSWORD' | 'INCORRECT_PASSWORD';
  } | null>(null);

  const workerRef = useRef<Worker | null>(null);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      disposePdfWorker(workerRef.current);
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const accent =
      state.stage === 'READY' && state.report.summary.bank === 'opay' ? '#00A86B' : '#0047FF';
    document.documentElement.style.setProperty('--bank-accent', accent);
  }, [state]);

  useEffect(() => {
    prewarmPdfWorker();
    return () => {
      terminateWorker();
      disposePrewarmedWorker();
    };
  }, [terminateWorker]);

  const startParse = useCallback(
    async (file: File, password?: string) => {
      terminateWorker();
      setErrorMessage(null);
      setErrorDebugLayout(null);
      setPasswordRequest(null);

      const fileName = file.name;
      let retryFile: File | null = file;
      setState({ stage: 'PARSING', fileName, page: 0, totalPages: 0 });

      const buffer = await file.arrayBuffer();
      const worker = acquirePdfWorker();
      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
        const msg = event.data;
        if (msg.type === 'PROGRESS') {
          setState({
            stage: 'PARSING',
            fileName,
            page: msg.page,
            totalPages: msg.totalPages,
          });
        } else if (msg.type === 'NEED_PASSWORD') {
          const fileForRetry = retryFile;
          retryFile = null;
          terminateWorker();
          setState({ stage: 'IDLE' });
          if (fileForRetry) {
            setPasswordRequest({ file: fileForRetry, reason: msg.reason });
          }
        } else if (msg.type === 'DONE') {
          retryFile = null;
          terminateWorker();
          const report = computeWrappedReport(msg.result);
          setState({ stage: 'READY', report });
        } else if (msg.type === 'ERROR') {
          retryFile = null;
          terminateWorker();
          setState({ stage: 'IDLE' });
          setErrorMessage(msg.message);
          setErrorDebugLayout(msg.debugLayout ?? null);
        }
      };

      worker.onerror = () => {
        retryFile = null;
        terminateWorker();
        setState({ stage: 'IDLE' });
        setErrorMessage('Web Worker failed to parse this PDF.');
        setErrorDebugLayout(null);
      };

      const payload: WorkerInboundMessage = { type: 'PARSE_PDF', buffer, password };
      worker.postMessage(payload, [buffer]);
    },
    [terminateWorker],
  );

  const handleLaunchDemo = (bank: 'moniepoint' | 'opay' = 'moniepoint') => {
    setErrorMessage(null);
    setErrorDebugLayout(null);
    setPasswordRequest(null);
    const demoParsed = bank === 'opay' ? createOpayDemoParseResult() : createDemoParseResult();
    setState({ stage: 'READY', report: computeWrappedReport(demoParsed) });
  };

  if (state.stage === 'IDLE') {
    return (
      <div className="relative flex min-h-dvh flex-col bg-[#F3EFE6] text-[#0F0F11]">
        <div
          className="bg-paper-grain pointer-events-none fixed inset-0 z-40 opacity-[0.18]"
          aria-hidden="true"
        />

        {/* Hidden DOM font-warm strip so all Card/Canvas @fontsource weights load on initial landing */}
        <div className="sr-only" aria-hidden="true">
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>₦09</span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800 }}>₦09</span>
          <span style={{ fontFamily: 'var(--font-editorial)', fontWeight: 500 }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-editorial)', fontWeight: 500, fontStyle: 'italic' }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-editorial)', fontWeight: 600, fontStyle: 'italic' }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-body)', fontWeight: 400 }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-body)', fontWeight: 600 }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-body)', fontWeight: 700 }}>₦•</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>₦09</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₦09</span>
        </div>

        <main className="relative z-10 flex-1">
          <DropZone
            onSelectFile={(file) => void startParse(file)}
            onLaunchDemo={handleLaunchDemo}
            passwordRequest={passwordRequest}
            onSubmitPassword={(pw) => {
              if (passwordRequest) {
                void startParse(passwordRequest.file, pw);
              }
            }}
            onCancelPassword={() => setPasswordRequest(null)}
            errorMessage={errorMessage}
            errorDebugLayout={errorDebugLayout}
          />
        </main>

        <footer className="relative z-10 flex flex-col items-start justify-between gap-2 border-t border-[#0F0F11] bg-[#F3EFE6] px-6 py-4 text-[13px] text-[#0F0F11] sm:flex-row sm:items-center lg:px-12">
          <p className="font-semibold">Moniepoint &amp; OPay Live • Kuda &amp; PalmPay Next</p>
          <p className="text-[#484740]">
            Unofficial community tool • Not affiliated with Moniepoint or OPay • 100% Offline
          </p>
        </footer>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#F3EFE6] px-3 py-2.5 text-[#0F0F11] sm:px-8 sm:py-5">
      <div
        className="bg-paper-grain pointer-events-none fixed inset-0 z-40 opacity-[0.18]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3">
        {state.stage === 'PARSING' && (
          <>
            <StealthToggle stealth={stealth} onToggle={() => setStealth((s) => !s)} />
            <div className="my-auto py-8">
              <ParseProgress
                fileName={state.fileName}
                page={state.page}
                totalPages={state.totalPages}
              />
            </div>
          </>
        )}

        {state.stage === 'READY' && (
          <StoryPlayer
            report={state.report}
            stealth={stealth}
            onToggleStealth={() => setStealth((s) => !s)}
            onReset={() => {
              terminateWorker();
              prewarmPdfWorker();
              setErrorMessage(null);
              setErrorDebugLayout(null);
              setState({ stage: 'IDLE' });
            }}
          />
        )}
      </div>

      <footer className="relative z-10 mx-auto mt-3 hidden w-full max-w-5xl flex-col items-start justify-between gap-2 border-t border-[#0F0F11] pt-3 text-[12px] text-[#484740] sm:flex sm:flex-row sm:items-center">
        <span className="font-semibold text-[#0F0F11]">EDITION 2026 // LOCAL PARSER</span>
        <span>Unofficial open-source tool • Zero data leaves your device</span>
      </footer>
    </div>
  );
}
