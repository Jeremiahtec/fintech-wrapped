import PdfWorker from './pdf.worker.ts?worker&inline';

/**
 * Creates a self-contained inline Web Worker and keeps a pre-warmed instance
 * ready on initial app load so switching to Airplane Mode before dropping a PDF
 * requires zero additional network requests.
 */
let prewarmedWorker: Worker | null = null;

export function disposePdfWorker(worker: Worker | null): void {
  if (!worker) return;
  worker.onmessage = null;
  worker.onerror = null;
  worker.terminate();
}

export function prewarmPdfWorker(): void {
  if (typeof window === 'undefined' || prewarmedWorker) return;
  prewarmedWorker = new PdfWorker();
}

export function disposePrewarmedWorker(): void {
  if (!prewarmedWorker) return;
  disposePdfWorker(prewarmedWorker);
  prewarmedWorker = null;
}

export function acquirePdfWorker(): Worker {
  if (prewarmedWorker) {
    const worker = prewarmedWorker;
    prewarmedWorker = null;
    return worker;
  }
  return new PdfWorker();
}
