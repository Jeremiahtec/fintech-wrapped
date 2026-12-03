import { moniepointAdapter } from './moniepoint/index.ts';
import { opayAdapter } from './opay/index.ts';
import type { BankAdapter, PdfToken } from './types.ts';

const ADAPTERS: BankAdapter[] = [moniepointAdapter, opayAdapter];

export function detectBankAdapter(page1Tokens: PdfToken[]): BankAdapter {
  for (const adapter of ADAPTERS) {
    if (adapter.detect(page1Tokens)) {
      return adapter;
    }
  }
  throw new Error(
    'Unsupported PDF format. Currently supported: Moniepoint Microfinance Bank and OPay statements.',
  );
}
