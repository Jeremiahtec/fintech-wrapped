export type BankId = 'moniepoint' | 'opay';

export type TxCategory =
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'SELF_TRANSFER'
  | 'AIRTIME'
  | 'DATA'
  | 'POS_AGENT_CASHOUT'
  | 'CARD_POS_PURCHASE'
  | 'ONLINE_CHECKOUT'
  | 'CABLE_UTILITIES'
  | 'FEE_EMTL'
  | 'FEE_STAMP_DUTY'
  | 'FEE_VAT'
  | 'FEE_CARD'
  | 'REVERSAL'
  | 'OWEALTH_SWEEP'
  | 'OWEALTH_INTEREST'
  | 'FOOD_MERCHANT'
  | 'BETTING'
  | 'OTHER';

export type AccountSection = 'WALLET' | 'SAVINGS';

export interface PdfToken {
  page: number;
  x: number;
  y: number;
  text: string;
}

export interface PdfPageTokens {
  page: number;
  tokens: PdfToken[];
  width?: number;
  height?: number;
}

export interface StatementSummary {
  bank: BankId;
  accountHolderName: string;
  currency: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  openingBalanceKobo: number;
  totalDebitsKobo: number;
  totalCreditsKobo: number;
  closingBalanceKobo: number;
}

export interface Transaction {
  id: string;
  timestamp: string; // ISO-8601: YYYY-MM-DDTHH:MM:SS
  narration: string;
  reference: string;
  baseReference: string;
  debitKobo: number;
  creditKobo: number;
  balanceAfterKobo: number;
  direction: 'DEBIT' | 'CREDIT';
  category: TxCategory;
  counterparty: string | null;
  isSelfTransfer: boolean;
  isGateway: boolean;
  isReversal: boolean;
  pairedReversalId?: string;
  hasBundledTransferFee: boolean;
  accountSection?: AccountSection;
  isInternalSavingsSweep?: boolean;
  channel?: string;
}

export interface SectionChecksum {
  section: AccountSection;
  label: string;
  openingBalanceKobo: number;
  closingBalanceKobo: number;
  expectedDebitsKobo: number;
  expectedCreditsKobo: number;
  parsedDebitsKobo: number;
  parsedCreditsKobo: number;
  expectedDebitCount?: number;
  expectedCreditCount?: number;
  parsedDebitCount: number;
  parsedCreditCount: number;
  matchesSummary: boolean;
}

export interface ParseChecksum {
  parsedDebitsKobo: number;
  parsedCreditsKobo: number;
  matchesSummary: boolean;
  summaryFound?: boolean;
  deltaDebitsKobo: number;
  deltaCreditsKobo: number;
  sectionChecksums?: SectionChecksum[];
}

export interface ParseResult {
  summary: StatementSummary;
  transactions: Transaction[];
  checksum: ParseChecksum;
  warnings: string[];
}

export interface BankAdapter {
  readonly id: BankId;
  readonly displayName: string;
  detect(page1Tokens: PdfToken[]): boolean;
  parse(pages: PdfPageTokens[]): ParseResult;
}
