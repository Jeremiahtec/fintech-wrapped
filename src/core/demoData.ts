import type { ParseResult, Transaction } from '../adapters/types.ts';

/**
 * Self-contained realistic Moniepoint demo payload for 1-click preview
 * without uploading a real bank statement.
 */
export function createDemoParseResult(): ParseResult {
  const transactions: Transaction[] = [
    {
      id: 'demo-1',
      timestamp: '2025-07-04T11:15:00',
      narration: 'Transfer from CHUKWUEMEKA OKAFOR',
      reference: 'MIT|HBP|DEMO1001_CREDIT_0',
      baseReference: 'MIT|HBP|DEMO1001',
      debitKobo: 0,
      creditKobo: 25000000,
      balanceAfterKobo: 26500000,
      direction: 'CREDIT',
      category: 'TRANSFER_IN',
      counterparty: 'Chukwuemeka Okafor',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-2',
      timestamp: '2025-07-04T11:15:00',
      narration: 'Electronic Money Transfer Levy',
      reference: 'MIT|HBP|DEMO1001_CREDIT_0_EMTL_DC_0',
      baseReference: 'MIT|HBP|DEMO1001',
      debitKobo: 5000,
      creditKobo: 0,
      balanceAfterKobo: 26495000,
      direction: 'DEBIT',
      category: 'FEE_EMTL',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-3',
      timestamp: '2025-07-12T13:40:10',
      narration: 'TRANSFER TO AMINAT BELLO OPay *****12345',
      reference: 'TRF|2MPT|DEMO1002_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1002',
      debitKobo: 1501000,
      creditKobo: 0,
      balanceAfterKobo: 24994000,
      direction: 'DEBIT',
      category: 'TRANSFER_OUT',
      counterparty: 'Aminat Bello',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: true,
    },
    {
      id: 'demo-4',
      timestamp: '2025-07-15T01:48:22',
      narration: 'TRANSFER TO ITEM 7 GO Venture Moniepoint MFB *****48596',
      reference: 'TRF|2MPT|DEMO1003_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1003',
      debitKobo: 485000,
      creditKobo: 0,
      balanceAfterKobo: 24509000,
      direction: 'DEBIT',
      category: 'TRANSFER_OUT',
      counterparty: 'Item 7 Go Venture',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-5',
      timestamp: '2025-08-03T09:12:00',
      narration: 'DATA PURCHASE TO 08000000001 MTN',
      reference: 'DTP|20250803|2MPT|DEMO1004_DEBIT_0',
      baseReference: 'DTP|20250803|2MPT|DEMO1004',
      debitKobo: 350000,
      creditKobo: 0,
      balanceAfterKobo: 24159000,
      direction: 'DEBIT',
      category: 'DATA',
      counterparty: 'Mtn',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-6',
      timestamp: '2025-08-19T16:05:11',
      narration: 'AIRTIME TO 08000000002 AIRTEL',
      reference: 'ATP|2MPT|DEMO1005_DEBIT_0',
      baseReference: 'ATP|2MPT|DEMO1005',
      debitKobo: 150000,
      creditKobo: 0,
      balanceAfterKobo: 24009000,
      direction: 'DEBIT',
      category: 'AIRTIME',
      counterparty: 'Airtel',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-7',
      timestamp: '2025-09-02T14:20:00',
      narration: 'AIRTIME TO 08000000002 AIRTEL',
      reference: 'ATP|2MPT|DEMO1006_DEBIT_0',
      baseReference: 'ATP|2MPT|DEMO1006',
      debitKobo: 200000,
      creditKobo: 0,
      balanceAfterKobo: 23809000,
      direction: 'DEBIT',
      category: 'AIRTIME',
      counterparty: 'Airtel',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      pairedReversalId: 'demo-8',
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-8',
      timestamp: '2025-09-02T14:22:30',
      narration: 'AIRTIME TO 08000000002 AIRTEL',
      reference: 'ATP|2MPT|DEMO1006_DEBIT_0_RVSL',
      baseReference: 'ATP|2MPT|DEMO1006',
      debitKobo: 0,
      creditKobo: 200000,
      balanceAfterKobo: 24009000,
      direction: 'CREDIT',
      category: 'REVERSAL',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: true,
      pairedReversalId: 'demo-7',
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-9',
      timestamp: '2025-10-10T17:10:05',
      narration: 'TRANSFER TO POS Transfer - BALIKIS AGENT Moniepoint MFB *****95467',
      reference: 'TRF|2MPT|DEMO1007_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1007',
      debitKobo: 1200000,
      creditKobo: 0,
      balanceAfterKobo: 22809000,
      direction: 'DEBIT',
      category: 'POS_AGENT_CASHOUT',
      counterparty: 'Balikis Agent',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-10',
      timestamp: '2025-11-18T12:30:00',
      narration: 'TRANSFER TO DEMO ACCOUNT OWNER OPay *****58331',
      reference: 'TRF|2MPT|DEMO1008_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1008',
      debitKobo: 5001000,
      creditKobo: 0,
      balanceAfterKobo: 17808000,
      direction: 'DEBIT',
      category: 'SELF_TRANSFER',
      counterparty: 'Demo Account Owner',
      isSelfTransfer: true,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: true,
    },
    {
      id: 'demo-11',
      timestamp: '2026-01-22T15:11:00',
      narration: 'TRANSFER TO PAYSTACK CHECKOUT Titan-Paystack Microfinance Bank *****07027',
      reference: 'TRF|2MPT|DEMO1009_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1009',
      debitKobo: 451000,
      creditKobo: 0,
      balanceAfterKobo: 17357000,
      direction: 'DEBIT',
      category: 'ONLINE_CHECKOUT',
      counterparty: 'Paystack Checkout',
      isSelfTransfer: false,
      isGateway: true,
      isReversal: false,
      hasBundledTransferFee: true,
    },
    {
      id: 'demo-12',
      timestamp: '2026-01-22T15:11:00',
      narration: 'Value Added Tax',
      reference: 'TRF|2MPT|DEMO1009_DEBIT_1',
      baseReference: 'TRF|2MPT|DEMO1009',
      debitKobo: 75,
      creditKobo: 0,
      balanceAfterKobo: 17356925,
      direction: 'DEBIT',
      category: 'FEE_VAT',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-13',
      timestamp: '2026-02-14T19:00:00',
      narration: 'TRANSFER TO AMINAT BELLO OPay *****12345',
      reference: 'TRF|2MPT|DEMO1010_DEBIT_0',
      baseReference: 'TRF|2MPT|DEMO1010',
      debitKobo: 12001000,
      creditKobo: 0,
      balanceAfterKobo: 5355925,
      direction: 'DEBIT',
      category: 'TRANSFER_OUT',
      counterparty: 'Aminat Bello',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: true,
    },
    {
      id: 'demo-14',
      timestamp: '2026-02-14T19:00:00',
      narration: 'Stamp duty',
      reference: 'TRF|2MPT|DEMO1010_DEBIT_2',
      baseReference: 'TRF|2MPT|DEMO1010',
      debitKobo: 5000,
      creditKobo: 0,
      balanceAfterKobo: 5350925,
      direction: 'DEBIT',
      category: 'FEE_STAMP_DUTY',
      counterparty: null,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
    {
      id: 'demo-15',
      timestamp: '2026-03-01T02:14:00',
      narration: 'AIRTIME TO 08000000001 MTN',
      reference: 'ATP|2MPT|DEMO1011_DEBIT_0',
      baseReference: 'ATP|2MPT|DEMO1011',
      debitKobo: 98000,
      creditKobo: 0,
      balanceAfterKobo: 5252925,
      direction: 'DEBIT',
      category: 'AIRTIME',
      counterparty: 'Mtn',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
    },
  ];

  let totalDebitsKobo = 0;
  let totalCreditsKobo = 0;
  for (const tx of transactions) {
    totalDebitsKobo += tx.debitKobo;
    totalCreditsKobo += tx.creditKobo;
  }
  const openingBalanceKobo = 1500000;
  const closingBalanceKobo = openingBalanceKobo - totalDebitsKobo + totalCreditsKobo;

  return {
    summary: {
      bank: 'moniepoint',
      accountHolderName: 'DEMO ACCOUNT OWNER',
      currency: 'NGN',
      periodStart: '2025-07-01',
      periodEnd: '2026-03-31',
      openingBalanceKobo,
      totalDebitsKobo,
      totalCreditsKobo,
      closingBalanceKobo,
    },
    transactions,
    checksum: {
      parsedDebitsKobo: totalDebitsKobo,
      parsedCreditsKobo: totalCreditsKobo,
      matchesSummary: true,
      deltaDebitsKobo: 0,
      deltaCreditsKobo: 0,
    },
    warnings: [],
  };
}

/**
 * Self-contained realistic OPay Wallet + OWealth Savings demo payload
 * for 1-click preview in Emerald Stitch print theme.
 */
export function createOpayDemoParseResult(): ParseResult {
  const transactions: Transaction[] = [];
  let walletBal = 0;
  let savingsBal = 50_000; // ₦500.00 opening in OWealth
  const pushTx = (tx: Transaction) => transactions.push(tx);

  // Inbound credits
  walletBal += 45_000_000;
  pushTx({
    id: 'op-demo-in-1',
    timestamp: '2026-01-12T10:15:00',
    narration: 'Transfer from KUNLE ADEBAYO | GTBank | Retainer',
    reference: 'OP-DEMO-IN-1',
    baseReference: 'OP-DEMO-IN-1',
    debitKobo: 0,
    creditKobo: 45_000_000,
    balanceAfterKobo: walletBal,
    direction: 'CREDIT',
    category: 'TRANSFER_IN',
    counterparty: 'Kunle Adebayo',
    isSelfTransfer: false,
    isGateway: false,
    isReversal: false,
    hasBundledTransferFee: false,
    accountSection: 'WALLET',
  });
  walletBal -= 5_000;
  pushTx({
    id: 'op-demo-emtl-1',
    timestamp: '2026-01-12T10:15:04',
    narration: 'Electronic Money Transfer Levy',
    reference: 'OP-DEMO-EMTL-1',
    baseReference: 'OP-DEMO-EMTL-1',
    debitKobo: 5_000,
    creditKobo: 0,
    balanceAfterKobo: walletBal,
    direction: 'DEBIT',
    category: 'FEE_EMTL',
    counterparty: null,
    isSelfTransfer: false,
    isGateway: false,
    isReversal: false,
    hasBundledTransferFee: false,
    accountSection: 'WALLET',
  });

  walletBal += 38_000_000;
  pushTx({
    id: 'op-demo-in-2',
    timestamp: '2026-06-08T14:20:00',
    narration: 'Transfer from KUNLE ADEBAYO | GTBank | Sprint Bonus',
    reference: 'OP-DEMO-IN-2',
    baseReference: 'OP-DEMO-IN-2',
    debitKobo: 0,
    creditKobo: 38_000_000,
    balanceAfterKobo: walletBal,
    direction: 'CREDIT',
    category: 'TRANSFER_IN',
    counterparty: 'Kunle Adebayo',
    isSelfTransfer: false,
    isGateway: false,
    isReversal: false,
    hasBundledTransferFee: false,
    accountSection: 'WALLET',
  });

  // Chowdeck + Outbound Beneficiaries + Midnight transfers
  for (let i = 0; i < 6; i++) {
    const amt = 850_000;
    walletBal -= amt;
    pushTx({
      id: `op-demo-food-${i}`,
      timestamp: `2026-0${(i % 8) + 2}-14T${i < 2 ? '01:22:00' : '19:40:00'}`,
      narration: 'Transfer to CHOWDECK | Paystack | Dinner Order',
      reference: `OP-DEMO-FOOD-${i}`,
      baseReference: `OP-DEMO-FOOD-${i}`,
      debitKobo: amt,
      creditKobo: 0,
      balanceAfterKobo: walletBal,
      direction: 'DEBIT',
      category: 'FOOD_MERCHANT',
      counterparty: 'Chowdeck',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
      accountSection: 'WALLET',
    });
  }

  // Paired double-entry OWealth sweeps (44 sweeps = 88 rows -> qualifies for OWEALTH_RECYCLER alongside daily interest)
  for (let i = 0; i < 44; i++) {
    const month = String((i % 10) + 1).padStart(2, '0');
    const day = String(((i * 2) % 27) + 1).padStart(2, '0');
    const ts = `2026-${month}-${day}T12:${String(i % 50).padStart(2, '0')}:00`;
    const isWithdraw = i % 2 === 1;
    const amt = isWithdraw ? 500_000 : 750_000;
    const ref = `OP-SWEEP-${i + 1}`;
    const narration = isWithdraw ? 'Withdrawal and Payment' : 'Auto-save to OWealth Balance';

    if (isWithdraw) {
      walletBal += amt;
      savingsBal -= amt;
      pushTx({
        id: `op-w-sw-${i}`,
        timestamp: ts,
        narration,
        reference: ref,
        baseReference: ref,
        debitKobo: 0,
        creditKobo: amt,
        balanceAfterKobo: walletBal,
        direction: 'CREDIT',
        category: 'OWEALTH_SWEEP',
        counterparty: 'OWealth',
        isSelfTransfer: false,
        isInternalSavingsSweep: true,
        isGateway: false,
        isReversal: false,
        hasBundledTransferFee: false,
        accountSection: 'WALLET',
      });
      pushTx({
        id: `op-s-sw-${i}`,
        timestamp: ts,
        narration,
        reference: ref,
        baseReference: ref,
        debitKobo: amt,
        creditKobo: 0,
        balanceAfterKobo: savingsBal,
        direction: 'DEBIT',
        category: 'OWEALTH_SWEEP',
        counterparty: 'OWealth',
        isSelfTransfer: false,
        isInternalSavingsSweep: true,
        isGateway: false,
        isReversal: false,
        hasBundledTransferFee: false,
        accountSection: 'SAVINGS',
      });
    } else {
      walletBal -= amt;
      savingsBal += amt;
      pushTx({
        id: `op-w-sw-${i}`,
        timestamp: ts,
        narration,
        reference: ref,
        baseReference: ref,
        debitKobo: amt,
        creditKobo: 0,
        balanceAfterKobo: walletBal,
        direction: 'DEBIT',
        category: 'OWEALTH_SWEEP',
        counterparty: 'OWealth',
        isSelfTransfer: false,
        isInternalSavingsSweep: true,
        isGateway: false,
        isReversal: false,
        hasBundledTransferFee: false,
        accountSection: 'WALLET',
      });
      pushTx({
        id: `op-s-sw-${i}`,
        timestamp: ts,
        narration,
        reference: ref,
        baseReference: ref,
        debitKobo: 0,
        creditKobo: amt,
        balanceAfterKobo: savingsBal,
        direction: 'CREDIT',
        category: 'OWEALTH_SWEEP',
        counterparty: 'OWealth',
        isSelfTransfer: false,
        isInternalSavingsSweep: true,
        isGateway: false,
        isReversal: false,
        hasBundledTransferFee: false,
        accountSection: 'SAVINGS',
      });
    }
  }

  // 35 OWealth Daily Interest Credits + Airtime/Data/POS/StampDuty
  for (let i = 0; i < 35; i++) {
    const month = String((i % 10) + 1).padStart(2, '0');
    const day = String(((i * 3) % 27) + 1).padStart(2, '0');
    const intAmt = 4_250;
    savingsBal += intAmt;
    pushTx({
      id: `op-int-${i}`,
      timestamp: `2026-${month}-${day}T06:00:00`,
      narration: 'OWealth Interest Earned',
      reference: `OP-INT-${i + 1}`,
      baseReference: `OP-INT-${i + 1}`,
      debitKobo: 0,
      creditKobo: intAmt,
      balanceAfterKobo: savingsBal,
      direction: 'CREDIT',
      category: 'OWEALTH_INTEREST',
      counterparty: 'OWealth',
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
      accountSection: 'SAVINGS',
    });
  }

  // Extra lifestyle/tax rows
  const extraSpend = [
    { ts: '2026-04-04T15:30:00', nar: 'Airtime | MTN 08030000001', cat: 'AIRTIME' as const, amt: 500_000, cp: 'MTN' },
    { ts: '2026-05-19T11:10:00', nar: 'Mobile Data | AIRTEL 08020000002', cat: 'DATA' as const, amt: 300_000, cp: 'Airtel' },
    { ts: '2026-07-02T17:45:00', nar: 'Transfer to POS Transfer - MAMA T POS', cat: 'POS_AGENT_CASHOUT' as const, amt: 2_500_000, cp: 'Mama T Pos' },
    { ts: '2026-08-22T20:10:00', nar: 'Stamp Duty', cat: 'FEE_STAMP_DUTY' as const, amt: 5_000, cp: null },
    { ts: '2026-09-10T14:00:00', nar: 'Transfer to OLAWALE MUSA | Kuda', cat: 'TRANSFER_OUT' as const, amt: 1_200_000, cp: 'Olawale Musa' },
  ];
  for (let i = 0; i < extraSpend.length; i++) {
    const e = extraSpend[i];
    walletBal -= e.amt;
    pushTx({
      id: `op-extra-${i}`,
      timestamp: e.ts,
      narration: e.nar,
      reference: `OP-EX-${i + 1}`,
      baseReference: `OP-EX-${i + 1}`,
      debitKobo: e.amt,
      creditKobo: 0,
      balanceAfterKobo: walletBal,
      direction: 'DEBIT',
      category: e.cat,
      counterparty: e.cp,
      isSelfTransfer: false,
      isGateway: false,
      isReversal: false,
      hasBundledTransferFee: false,
      accountSection: 'WALLET',
    });
  }

  transactions.sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0));

  let wDeb = 0, wCred = 0, wDebCnt = 0, wCredCnt = 0;
  let sDeb = 0, sCred = 0, sDebCnt = 0, sCredCnt = 0;
  for (const tx of transactions) {
    if (tx.accountSection === 'SAVINGS') {
      if (tx.debitKobo > 0) { sDeb += tx.debitKobo; sDebCnt++; }
      if (tx.creditKobo > 0) { sCred += tx.creditKobo; sCredCnt++; }
    } else {
      if (tx.debitKobo > 0) { wDeb += tx.debitKobo; wDebCnt++; }
      if (tx.creditKobo > 0) { wCred += tx.creditKobo; wCredCnt++; }
    }
  }

  return {
    summary: {
      bank: 'opay',
      accountHolderName: 'OPAY DEMO OWNER',
      currency: 'NGN',
      periodStart: '2026-01-01',
      periodEnd: '2026-11-30',
      openingBalanceKobo: 50_000,
      totalDebitsKobo: wDeb + sDeb,
      totalCreditsKobo: wCred + sCred,
      closingBalanceKobo: walletBal + savingsBal,
    },
    transactions,
    checksum: {
      parsedDebitsKobo: wDeb + sDeb,
      parsedCreditsKobo: wCred + sCred,
      matchesSummary: true,
      deltaDebitsKobo: 0,
      deltaCreditsKobo: 0,
      sectionChecksums: [
        {
          section: 'WALLET',
          label: 'Wallet Account',
          openingBalanceKobo: 0,
          closingBalanceKobo: walletBal,
          expectedDebitsKobo: wDeb,
          expectedCreditsKobo: wCred,
          parsedDebitsKobo: wDeb,
          parsedCreditsKobo: wCred,
          expectedDebitCount: wDebCnt,
          expectedCreditCount: wCredCnt,
          parsedDebitCount: wDebCnt,
          parsedCreditCount: wCredCnt,
          matchesSummary: true,
        },
        {
          section: 'SAVINGS',
          label: 'Savings Account',
          openingBalanceKobo: 50_000,
          closingBalanceKobo: savingsBal,
          expectedDebitsKobo: sDeb,
          expectedCreditsKobo: sCred,
          parsedDebitsKobo: sDeb,
          parsedCreditsKobo: sCred,
          expectedDebitCount: sDebCnt,
          expectedCreditCount: sCredCnt,
          parsedDebitCount: sDebCnt,
          parsedCreditCount: sCredCnt,
          matchesSummary: true,
        },
      ],
    },
    warnings: [],
  };
}
