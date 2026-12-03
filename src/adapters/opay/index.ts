import type { BankAdapter } from '../types.ts';
import { detectOpay, parseOpay } from './parser.ts';

export const opayAdapter: BankAdapter = {
  id: 'opay',
  displayName: 'OPay',
  detect: detectOpay,
  parse: parseOpay,
};
