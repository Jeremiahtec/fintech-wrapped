import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PdfPageTokens, PdfToken } from '../adapters/types.ts';

export class PdfPasswordRequiredError extends Error {
  readonly code: 'NEED_PASSWORD' | 'INCORRECT_PASSWORD';

  constructor(code: 'NEED_PASSWORD' | 'INCORRECT_PASSWORD') {
    super(code === 'NEED_PASSWORD' ? 'PDF is password protected' : 'Incorrect PDF password');
    this.name = 'PdfPasswordRequiredError';
    this.code = code;
  }
}

export interface ExtractPdfOptions {
  data: Uint8Array;
  password?: string;
  onProgress?: (page: number, totalPages: number) => void;
}

export async function extractPdfPages({
  data,
  password,
  onProgress,
}: ExtractPdfOptions): Promise<PdfPageTokens[]> {
  const loadingTask = pdfjsLib.getDocument({
    data,
    password,
    verbosity: 0,
  });

  let doc: pdfjsLib.PDFDocumentProxy;
  try {
    doc = await loadingTask.promise;
  } catch (err: unknown) {
    await loadingTask.destroy();
    const maybeErr = err as { name?: string; code?: number; message?: string };
    if (maybeErr?.name === 'PasswordException') {
      // pdfjs PasswordResponses: NEED_PASSWORD = 1, INCORRECT_PASSWORD = 2
      throw new PdfPasswordRequiredError(maybeErr.code === 2 ? 'INCORRECT_PASSWORD' : 'NEED_PASSWORD');
    }
    throw err;
  }

  const pages: PdfPageTokens[] = [];
  const totalPages = doc.numPages;

  try {
    for (let p = 1; p <= totalPages; p++) {
      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const tokens: PdfToken[] = [];

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const text = item.str.trim();
        if (!text) continue;
        const x = Math.round(item.transform[4]);
        const y = Math.round(item.transform[5]);
        tokens.push({ page: p, x, y, text });
      }

      page.cleanup();
      pages.push({
        page: p,
        tokens,
        width: Math.round(viewport.width),
        height: Math.round(viewport.height),
      });
      onProgress?.(p, totalPages);
    }
  } finally {
    await doc.cleanup();
    await loadingTask.destroy();
  }

  return pages;
}
