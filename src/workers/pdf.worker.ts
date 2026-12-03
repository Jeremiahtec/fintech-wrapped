import * as pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { detectBankAdapter } from '../adapters/detector.ts';
import type { ParseResult } from '../adapters/types.ts';
import { extractPdfPages, PdfPasswordRequiredError } from '../core/pdfStream.ts';

// Bind pdfjsWorker inside this worker scope so PDF.js executes in-worker with zero nested spawns or fetches.
(globalThis as unknown as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

export type WorkerInboundMessage = {
  type: 'PARSE_PDF';
  buffer: ArrayBuffer;
  password?: string;
};

export type WorkerOutboundMessage =
  | { type: 'PROGRESS'; page: number; totalPages: number }
  | { type: 'NEED_PASSWORD'; reason: 'NEED_PASSWORD' | 'INCORRECT_PASSWORD' }
  | { type: 'DONE'; result: ParseResult }
  | { type: 'ERROR'; message: string };

const ctx = self as unknown as {
  onmessage: ((ev: MessageEvent<WorkerInboundMessage>) => void) | null;
  postMessage: (msg: WorkerOutboundMessage) => void;
};

ctx.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (msg.type !== 'PARSE_PDF') return;

  try {
    const pages = await extractPdfPages({
      data: new Uint8Array(msg.buffer),
      password: msg.password,
      onProgress: (page, totalPages) => {
        ctx.postMessage({ type: 'PROGRESS', page, totalPages });
      },
    });

    if (pages.length === 0) {
      throw new Error('The PDF contains zero pages.');
    }

    const adapter = detectBankAdapter(pages[0].tokens);
    const result = adapter.parse(pages);
    ctx.postMessage({ type: 'DONE', result });
  } catch (err: unknown) {
    if (err instanceof PdfPasswordRequiredError) {
      ctx.postMessage({ type: 'NEED_PASSWORD', reason: err.code });
      return;
    }
    const message = err instanceof Error ? err.message : 'Failed to parse PDF statement.';
    ctx.postMessage({ type: 'ERROR', message });
  }
};
