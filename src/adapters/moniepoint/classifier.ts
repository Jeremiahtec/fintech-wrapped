import type { Transaction, TxCategory } from '../types.ts';

export function extractBaseReference(ref: string): string {
  return ref
    .replace(/(_EMTL_DC_\d+|_RVSL)+$/gi, '')
    .replace(/(_DEBIT_\d+|_CREDIT_\d+)$/gi, '');
}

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

const BANK_TAIL_REGEX =
  /\s+(?:Moniepoint(?:\s+MFB|\s+Microfinance\s+Bank)?|OPay|PalmPay|Guaranty\s+Trust\s+Bank|Access\s+Bank|Zenith\s+Bank|First\s+Bank\s+of\s+Nigeria|United\s+Bank\s+For\s+Africa|Kuda\s+Bank|Nombank\s+Microfinance\s+Bank|VFD\s+microfinance\s+bank|Sterling\s+Bank|FCMB\s+MICROFINANCE\s+BANK|Titan[\s-]+Paystack\s+Microfinance\s+Bank|9\s+PAYMENT\s+SERVICE\s+BANK|SMARTCASH|MONIEPOINT)\b.*$/i;

function stripRefAndMaskTail(raw: string): string {
  return raw
    .replace(/\/?(?:TRF|ATP|DTP)\|.*$/i, '')
    .replace(/\*{3,}\d+.*$/g, '')
    .replace(/[-\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractMoniepointCounterparty(
  narration: string,
  category: TxCategory,
  accountHolderName: string,
): string | null {
  if (
    category === 'FEE_EMTL' ||
    category === 'FEE_STAMP_DUTY' ||
    category === 'FEE_VAT' ||
    category === 'FEE_CARD' ||
    category === 'REVERSAL'
  ) {
    return null;
  }

  if (category === 'AIRTIME' || category === 'DATA') {
    const netMatch = /\b(MTN|AIRTEL|GLO|9MOBILE)\b/i.exec(narration);
    return netMatch ? toTitleCase(netMatch[1]) : null;
  }

  if (category === 'CARD_POS_PURCHASE') {
    const m = /^POS\s+purchase\s+at\s+(.+)$/i.exec(narration);
    return m ? toTitleCase(m[1]) : toTitleCase(narration);
  }

  // Strip trailing /TRF|... and masked *****12345
  let cleaned = stripRefAndMaskTail(narration);

  // TRANSFER TO POS Transfer - <NAME> <BANK>
  if (/^TRANSFER\s+TO\s+POS\s+Transfer\s*-\s*/i.test(cleaned)) {
    cleaned = cleaned.replace(/^TRANSFER\s+TO\s+POS\s+Transfer\s*-\s*/i, '');
    cleaned = cleaned.replace(BANK_TAIL_REGEX, '').replace(/[-\s]+$/g, '').trim();
    return cleaned ? toTitleCase(cleaned) : null;
  }

  // TRANSFER TO <NAME> <BANK>
  if (/^TRANSFER\s+TO\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^TRANSFER\s+TO\s+/i, '');
    cleaned = cleaned.replace(BANK_TAIL_REGEX, '').replace(/[-\s]+$/g, '').trim();
    return cleaned ? toTitleCase(cleaned) : null;
  }

  // Intra-Moniepoint CBA: <SENDER> TO <RECIPIENT> MONIEPOINT ...
  const cbaMatch = /^(.+?)\s+TO\s+(.+?)(?:\s+MONIEPOINT.*)?$/i.exec(cleaned);
  if (cbaMatch && /MONIEPOINT/i.test(narration)) {
    const left = cbaMatch[1].trim();
    const right = cbaMatch[2].trim();
    const ownerTokens = getOwnerTokens(accountHolderName);
    // If left is owner, counterparty is right (outbound); otherwise left is sender (inbound)
    if (matchesOwnerName(left, ownerTokens)) {
      return toTitleCase(right);
    }
    if (matchesOwnerName(right, ownerTokens)) {
      return toTitleCase(left);
    }
    return toTitleCase(right);
  }

  // Transfer from <NAME>
  const fromMatch = /^Transfer\s+from\s+(.+)$/i.exec(cleaned);
  if (fromMatch) {
    return toTitleCase(fromMatch[1]);
  }

  // TRFFRM <NAME> TO <OWNER> / TRFTransportFRM <NAME> TO <OWNER> / TRFRefundFRM <NAME> TO <OWNER>
  const trfFrmMatch = /^TRF\w*FRM\s+(.+?)\s+TO\s+.+$/i.exec(cleaned);
  if (trfFrmMatch) {
    return toTitleCase(trfFrmMatch[1]);
  }

  // CIB/UTO/... - FROM <NAME> | MOB/UTO/... - FROM <NAME> | FIPMB... - FROM <NAME> | Miscellaneous - FROM <NAME>
  const dashFromMatch = /-\s*FROM\s+(.+)$/i.exec(cleaned);
  if (dashFromMatch) {
    return toTitleCase(dashFromMatch[1]);
  }

  // MFDS.../#/<NUM>/#/<NAME>:<PHONE>/#/Moniepoint Micr/#/... (handles line-wrapped "/# /")
  if (/^MFDS/i.test(cleaned) && /\/#\s*\//.test(cleaned)) {
    const parts = cleaned.split(/\/#\s*\//).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (
        /^MFDS/i.test(part) ||
        /^\d+$/.test(part) ||
        /^Moniepoint/i.test(part) ||
        /^API-/i.test(part) ||
        /^[0-9a-f]{8,}$/i.test(part)
      ) {
        continue;
      }
      const namePart = part.split(':')[0].trim();
      if (namePart && /[a-z]{2,}/i.test(namePart)) {
        return toTitleCase(namePart);
      }
    }
  }

  // <NAME>:<PHONE>
  const colonPhoneMatch = /^([A-Za-z][A-Za-z\s.,'-]{2,}):\d{7,}$/.exec(cleaned);
  if (colonPhoneMatch) {
    return toTitleCase(colonPhoneMatch[1]);
  }

  // Generic / no-counterparty inflows
  if (
    /^(?:Miscellaneous|Personal\s+Transfer|NIP\s+Transfer\s+to\s+|MOBILE\s+TRF\s+TO\s+|Refund\s+to\s+|Help\s+to\s+)/i.test(
      cleaned,
    )
  ) {
    return null;
  }

  // Short freeform narration / merchant label (e.g. "Danjuma bread", "Hallelujah POS")
  return cleaned ? toTitleCase(cleaned) : null;
}

export function classifyMoniepointRow(
  narration: string,
  reference: string,
  debitKobo: number,
  creditKobo: number,
  accountHolderName: string,
): {
  direction: 'DEBIT' | 'CREDIT';
  category: TxCategory;
  counterparty: string | null;
  isSelfTransfer: boolean;
  isGateway: boolean;
  isReversal: boolean;
} {
  const direction: 'DEBIT' | 'CREDIT' = creditKobo > 0 ? 'CREDIT' : 'DEBIT';
  const ownerTokens = getOwnerTokens(accountHolderName);

  const isGateway =
    /PAYSTACK\s+CHECKOUT|Monnify\s+Checkout|RSS-CHKOUT|Korapay|Interswitch|Multichoice|DSTV|GOTV|IKEDC|EKEDC|IBEDC|AEDC|Startimes/i.test(
      narration,
    );

  // 1. Reversal
  if (/_RVSL$/i.test(reference)) {
    return {
      direction,
      category: 'REVERSAL',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: true,
    };
  }

  // 2. EMTL
  if (/_EMTL_DC_\d+$/i.test(reference) || /^Electronic\s+Money\s+Transfer\s+Levy$/i.test(narration.trim())) {
    return {
      direction,
      category: 'FEE_EMTL',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 3. Stamp Duty
  if (/^Stamp\s+duty$/i.test(narration.trim())) {
    return {
      direction,
      category: 'FEE_STAMP_DUTY',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 4. VAT
  if (/^Value\s+Added\s+Tax$/i.test(narration.trim())) {
    return {
      direction,
      category: 'FEE_VAT',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 5. Card fees
  if (/^ECR\|CS\|/i.test(reference) || /CARD\s+REQUEST\s+FEE|VALUE\s+ADDED\s+TAX\s+ON\s+CARD\s+REQUEST/i.test(narration)) {
    return {
      direction,
      category: 'FEE_CARD',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 6. Airtime
  if (/^ATP\|/i.test(reference)) {
    return {
      direction,
      category: 'AIRTIME',
      counterparty: extractMoniepointCounterparty(narration, 'AIRTIME', accountHolderName),
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 7. Data
  if (/^DTP\|/i.test(reference)) {
    return {
      direction,
      category: 'DATA',
      counterparty: extractMoniepointCounterparty(narration, 'DATA', accountHolderName),
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // 8. Card POS purchase
  if (/^CDS-/i.test(reference) || /^POS\s+purchase\s+at/i.test(narration)) {
    return {
      direction,
      category: 'CARD_POS_PURCHASE',
      counterparty: extractMoniepointCounterparty(narration, 'CARD_POS_PURCHASE', accountHolderName),
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
    };
  }

  // Preliminary category for counterparty extraction before self-transfer check
  let preliminaryCategory: TxCategory = 'OTHER';
  if (/PAYSTACK\s+CHECKOUT|Monnify\s+Checkout|RSS-CHKOUT|Korapay/i.test(narration)) {
    preliminaryCategory = 'ONLINE_CHECKOUT';
  } else if (/Multichoice|DSTV|GOTV|IKEDC|EKEDC|IBEDC|AEDC|Startimes/i.test(narration)) {
    preliminaryCategory = 'CABLE_UTILITIES';
  } else if (/POS\s+Transfer\s*-|\bPOS\b/i.test(narration) && !/^POS\s+purchase\s+at/i.test(narration)) {
    preliminaryCategory = 'POS_AGENT_CASHOUT';
  } else if (direction === 'DEBIT' && /^TRF\|/i.test(reference)) {
    preliminaryCategory = 'TRANSFER_OUT';
  } else if (direction === 'CREDIT') {
    preliminaryCategory = 'TRANSFER_IN';
  }

  const counterparty = extractMoniepointCounterparty(narration, preliminaryCategory, accountHolderName);

  // 9. Self-Transfer detection (checked on extracted counterparty so inbound "TO <OWNER>" doesn't false-trigger)
  const isSelfTransfer =
    (preliminaryCategory === 'TRANSFER_OUT' || preliminaryCategory === 'TRANSFER_IN') &&
    matchesOwnerName(counterparty, ownerTokens);

  const category: TxCategory = isSelfTransfer ? 'SELF_TRANSFER' : preliminaryCategory;

  // Guard: if debitKobo === 0 and creditKobo === 0, direction remains DEBIT fallback
  void debitKobo;

  return {
    direction,
    category,
    counterparty,
    isSelfTransfer,
    isGateway,
    isReversal: false,
  };
}

export function refExecutionPriority(reference: string): number {
  if (/_RVSL$/i.test(reference)) return 4;
  if (/_EMTL_DC_\d+$/i.test(reference)) return 3;
  if (/_DEBIT_2$/i.test(reference)) return 2;
  if (/_DEBIT_1$/i.test(reference)) return 1;
  return 0;
}

export function pairReversals(transactions: Transaction[]): void {
  const debitByRef = new Map<string, Transaction>();
  for (const tx of transactions) {
    if (tx.direction === 'DEBIT' && !tx.isReversal) {
      debitByRef.set(tx.reference, tx);
    }
  }

  for (const tx of transactions) {
    if (!tx.isReversal) continue;
    const targetRef = tx.reference.replace(/_RVSL$/i, '');
    const original = debitByRef.get(targetRef);
    if (original && original.debitKobo === tx.creditKobo) {
      tx.pairedReversalId = original.id;
      original.pairedReversalId = tx.id;
    }
  }
}

export function flagBundledTransferFees(transactions: Transaction[]): void {
  const vatBaseRefs = new Set<string>();
  for (const tx of transactions) {
    if (tx.category === 'FEE_VAT') {
      vatBaseRefs.add(tx.baseReference);
    }
  }

  for (const tx of transactions) {
    if (
      tx.direction === 'DEBIT' &&
      !tx.isReversal &&
      (tx.category === 'TRANSFER_OUT' || tx.category === 'SELF_TRANSFER') &&
      /^TRF\|/i.test(tx.reference) &&
      !/_CBA/i.test(tx.reference)
    ) {
      // Interbank NIP transfer: either paired with 0.75 VAT or ends in 10 NGN fee pattern (e.g. 1,010.00 -> 101000 % 1000 === 0? Wait: 1,010.00 is 101000 % 1000 === 0, 510.00 is 51000 % 1000 === 0, 10,010.00 is 1001000 % 1000 === 0!)
      const hasVat = vatBaseRefs.has(tx.baseReference);
      const endsWithTenNairaStep = tx.debitKobo >= 1000 && tx.debitKobo % 1000 === 0;
      if (hasVat || endsWithTenNairaStep) {
        tx.hasBundledTransferFee = true;
      }
    }
  }
}
