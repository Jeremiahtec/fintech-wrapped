import type { BankAdapter } from '../types.ts';
import { detectMoniepoint, parseMoniepoint } from './parser.ts';

export const moniepointAdapter: BankAdapter = {
  id: 'moniepoint',
  displayName: 'Moniepoint MFB',
  detect: detectMoniepoint,
  parse: parseMoniepoint,
};
