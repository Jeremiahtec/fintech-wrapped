import type { TxCategory } from '../types.ts';

function toTitleCase(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function getOwnerTokens(accountHolderName: string): string[] {
  return accountHolderName
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
}

function matchesOwnerName(text: string | null, ownerTokens: string[]): boolean {
  if (!text || ownerTokens.length < 2) return false;
  const normalized = text.toLowerCase().replace(/[^a-z\s]/g, ' ');
  const words = new Set(normalized.split(/\s+/).filter(Boolean));
  let matches = 0;
  for (const token of ownerTokens) {
    if (words.has(token)) matches++;
  }
  return matches >= 2;
}

function extractSegmentBeforePipe(raw: string): string {
  return raw.split('|')[0]?.trim().replace(/[-\s]+$/g, '') ?? '';
}

function extractTransferTargetName(narration: string): string | null {
  let cleaned = narration
    .replace(/^Transfer\s+(?:to|from)\s+/i, '')
    .replace(/^POS\s+Transfer\s*[-–]\s*/i, '');
  cleaned = extractSegmentBeforePipe(cleaned)
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .replace(/\*{3,}\d+.*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  if (/^Service\s+Bank$/i.test(cleaned)) return 'MoMo PSB';
  return toTitleCase(cleaned);
}

function extractGatewayOrMerchantName(narration: string, category: TxCategory): string | null {
  if (category === 'BETTING') {
    const m = /\b(SPORTY\s*BET|SPORTYBET|BET9JA|OPAYBET|1XBET|BETKING|MSPORT|BANGBET|PARIPESA)\b/i.exec(narration);
    if (m) {
      const compact = m[1].replace(/\s+/g, '').toLowerCase();
      if (compact === 'sportybet') return 'SportyBet';
      if (compact === 'bet9ja') return 'Bet9ja';
      if (compact === 'opaybet') return 'OPayBet';
      if (compact === '1xbet') return '1xBet';
      if (compact === 'betking') return 'BetKing';
      return toTitleCase(m[1]);
    }
  }
  if (category === 'FOOD_MERCHANT') {
    const m = /\b(CHOWDECK|GLOVO|FOOD\s*CONCEPTS|CHICKEN\s*REPUBLIC|KILIMANJARO|TASTEE|BITEPLUS|DOMINO|KFC|THE\s*PLACE)\b/i.exec(
      narration,
    );
    if (m) {
      if (/food\s*concepts/i.test(m[1])) return 'Food Concepts';
      if (/biteplus/i.test(m[1])) return 'Biteplus';
      return toTitleCase(m[1]);
    }
  }
  if (category === 'ONLINE_CHECKOUT') {
    if (/PAYSTACK\s*CHECKOUT/i.test(narration)) return 'Paystack Checkout';
    if (/MONNIFY\s*CHECKOUT/i.test(narration)) return 'Monnify Checkout';
    if (/FLUTTERWAVE/i.test(narration)) return 'Flutterwave';
    if (/KORAPAY/i.test(narration)) return 'Korapay';
    if (/Third-Party Merchant Order/i.test(narration)) {
      const parts = narration.split('|').map((p) => p.trim());
      if (parts[1]) return toTitleCase(parts[1]);
      return 'Merchant Order';
    }
  }
  return extractTransferTargetName(narration);
}

export interface ClassifiedOpayTx {
  direction: 'DEBIT' | 'CREDIT';
  category: TxCategory;
  counterparty: string | null;
  isSelfTransfer: boolean;
  isInternalSavingsSweep: boolean;
  isGateway: boolean;
  isReversal: boolean;
}

export function classifyOpayTransaction(
  narration: string,
  _debitKobo: number,
  creditKobo: number,
  accountHolderName: string,
): ClassifiedOpayTx {
  const direction: 'DEBIT' | 'CREDIT' = creditKobo > 0 ? 'CREDIT' : 'DEBIT';
  const ownerTokens = getOwnerTokens(accountHolderName);
  const trimmed = narration.trim();

  if (/^(?:Auto-save to OWealth Balance|Withdrawal and Payment|OWealth Deposit|OWealth Withdrawal)\b/i.test(trimmed)) {
    return {
      direction,
      category: 'OWEALTH_SWEEP',
      counterparty: 'OWealth',
      isSelfTransfer: false,
      isInternalSavingsSweep: true,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^OWealth Interest Earned\b/i.test(trimmed)) {
    return {
      direction,
      category: 'OWEALTH_INTEREST',
      counterparty: 'OWealth',
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (direction === 'CREDIT' && /\bReversal\b/i.test(trimmed)) {
    return {
      direction,
      category: 'REVERSAL',
      counterparty: extractTransferTargetName(trimmed),
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: true,
    };
  }

  if (/^Electronic Money Transfer Levy\b/i.test(trimmed)) {
    return {
      direction,
      category: 'FEE_EMTL',
      counterparty: null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^Stamp Duty\b/i.test(trimmed)) {
    return {
      direction,
      category: 'FEE_STAMP_DUTY',
      counterparty: null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/\bValue Added Tax\b/i.test(trimmed)) {
    return {
      direction,
      category: 'FEE_VAT',
      counterparty: null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^Card\s+(?:Request|Issuance|Maintenance)\s+Fee/i.test(trimmed)) {
    return {
      direction,
      category: 'FEE_CARD',
      counterparty: null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^Airtime\s*\|/i.test(trimmed)) {
    const netMatch = /\b(MTN|AIRTEL|GLO|9MOBILE)\b/i.exec(trimmed);
    return {
      direction,
      category: 'AIRTIME',
      counterparty: netMatch ? toTitleCase(netMatch[1]) : null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^Mobile Data\s*\|/i.test(trimmed)) {
    const netMatch = /\b(MTN|AIRTEL|GLO|9MOBILE)\b/i.exec(trimmed);
    return {
      direction,
      category: 'DATA',
      counterparty: netMatch ? toTitleCase(netMatch[1]) : null,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/\b(?:SPORTY\s*BET|SPORTYBET|BET9JA|OPAYBET|1XBET|BETKING|MSPORT|BANGBET|PARIPESA)\b/i.test(trimmed)) {
    return {
      direction,
      category: 'BETTING',
      counterparty: extractGatewayOrMerchantName(trimmed, 'BETTING'),
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: true,
      isReversal: false,
    };
  }

  if (/\b(?:CHOWDECK|GLOVO|FOOD\s*CONCEPTS|CHICKEN\s*REPUBLIC|KILIMANJARO|TASTEE|BITEPLUS|DOMINO|KFC|THE\s*PLACE)\b/i.test(trimmed)) {
    return {
      direction,
      category: 'FOOD_MERCHANT',
      counterparty: extractGatewayOrMerchantName(trimmed, 'FOOD_MERCHANT'),
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/\b(?:Multichoice|DSTV|GOTV|IKEDC|EKEDC|IBEDC|AEDC|Startimes|PHCN)\b/i.test(trimmed)) {
    return {
      direction,
      category: 'CABLE_UTILITIES',
      counterparty: extractSegmentBeforePipe(trimmed) || 'Utilities',
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: true,
      isReversal: false,
    };
  }

  if (
    /PAYSTACK\s*CHECKOUT|MONNIFY\s*CHECKOUT|RSS-CHKOUT|Korapay|Third-Party Merchant Order|Flutterwave/i.test(trimmed)
  ) {
    return {
      direction,
      category: 'ONLINE_CHECKOUT',
      counterparty: extractGatewayOrMerchantName(trimmed, 'ONLINE_CHECKOUT'),
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: true,
      isReversal: false,
    };
  }

  if (/^Transfer\s+to\s+POS\s+Transfer\b|\bPOS\s+Transfer\b/i.test(trimmed)) {
    return {
      direction,
      category: 'POS_AGENT_CASHOUT',
      counterparty: extractTransferTargetName(trimmed),
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  if (/^Transfer\s+(?:to|from)\s+/i.test(trimmed)) {
    const counterparty = extractTransferTargetName(trimmed);
    if (matchesOwnerName(counterparty, ownerTokens)) {
      return {
        direction,
        category: 'SELF_TRANSFER',
        counterparty,
        isSelfTransfer: true,
        isInternalSavingsSweep: false,
        isGateway: false,
        isReversal: false,
      };
    }

    return {
      direction,
      category: direction === 'DEBIT' ? 'TRANSFER_OUT' : 'TRANSFER_IN',
      counterparty,
      isSelfTransfer: false,
      isInternalSavingsSweep: false,
      isGateway: false,
      isReversal: false,
    };
  }

  return {
    direction,
    category: 'OTHER',
    counterparty: extractTransferTargetName(trimmed),
    isSelfTransfer: false,
    isInternalSavingsSweep: false,
    isGateway: false,
    isReversal: false,
  };
}
