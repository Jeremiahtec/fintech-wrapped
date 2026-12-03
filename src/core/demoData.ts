import type { ParseResult, Transaction } from '../adapters/types.ts';

/**
 * Self-contained realistic Moniepoint demo payload for 1-click preview
 * without uploading a real bank statement.
 */
export function createDemoParseResult(): ParseResult {
  const transactions: Transaction[] = [];
  const openingBalanceKobo = 2_450_000; // ₦24,500.00
  let balKobo = openingBalanceKobo;
  let seq = 1;

  const MONTHS = [
    '2025-07',
    '2025-08',
    '2025-09',
    '2025-10',
    '2025-11',
    '2025-12',
    '2026-01',
    '2026-02',
    '2026-03',
    '2026-04',
    '2026-05',
    '2026-06',
  ];

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pushTx = (
    ts: string,
    narration: string,
    reference: string,
    baseReference: string,
    debitKobo: number,
    creditKobo: number,
    category: Transaction['category'],
    counterparty: string | null,
    opts?: Partial<Pick<Transaction, 'isSelfTransfer' | 'isGateway' | 'isReversal' | 'pairedReversalId' | 'hasBundledTransferFee'>>,
  ) => {
    balKobo = balKobo - debitKobo + creditKobo;
    transactions.push({
      id: `demo-${seq++}`,
      timestamp: ts,
      narration,
      reference,
      baseReference,
      debitKobo,
      creditKobo,
      balanceAfterKobo: balKobo,
      direction: creditKobo > 0 ? 'CREDIT' : 'DEBIT',
      category,
      counterparty,
      isSelfTransfer: opts?.isSelfTransfer ?? false,
      isGateway: opts?.isGateway ?? false,
      isReversal: opts?.isReversal ?? false,
      pairedReversalId: opts?.pairedReversalId,
      hasBundledTransferFee: opts?.hasBundledTransferFee ?? false,
    });
  };

  for (let m = 0; m < 12; m++) {
    const ym = MONTHS[m];

    // 1. Primary Monthly Inflows + EMTL ₦50 Levies (Dec '25 Peak Baller Month)
    const salaryAmt = m === 5 ? 48_000_000 : 28_500_000;
    const baseRef1 = `MIT|HBP|${ym.replace('-', '')}01`;
    pushTx(`${ym}-02T10:15:00`, 'Transfer from CHUKWUEMEKA OKAFOR', `${baseRef1}_CREDIT_0`, baseRef1, 0, salaryAmt, 'TRANSFER_IN', 'Chukwuemeka Okafor');
    pushTx(`${ym}-02T10:15:00`, 'Electronic Money Transfer Levy', `${baseRef1}_CREDIT_0_EMTL_DC_0`, baseRef1, 5_000, 0, 'FEE_EMTL', null);

    // Mid-month client credit + EMTL
    const clientName = m % 2 === 0 ? 'TUNDE ADEYEMI' : 'KEMI BALOGUN';
    const clientCp = m % 2 === 0 ? 'Tunde Adeyemi' : 'Kemi Balogun';
    const clientAmt = m === 5 ? 16_500_000 : 8_200_000;
    const baseRef2 = `MIT|HBP|${ym.replace('-', '')}02`;
    pushTx(`${ym}-14T15:32:00`, `Transfer from ${clientName}`, `${baseRef2}_CREDIT_0`, baseRef2, 0, clientAmt, 'TRANSFER_IN', clientCp);
    pushTx(`${ym}-14T15:32:00`, 'Electronic Money Transfer Levy', `${baseRef2}_CREDIT_0_EMTL_DC_0`, baseRef2, 5_000, 0, 'FEE_EMTL', null);

    // Late-month side gig credit + EMTL
    const thirdName = m % 3 === 0 ? 'CHIDI OKONKWO' : 'CHUKWUEMEKA OKAFOR';
    const thirdCp = m % 3 === 0 ? 'Chidi Okonkwo' : 'Chukwuemeka Okafor';
    const baseRef3 = `MIT|HBP|${ym.replace('-', '')}03`;
    pushTx(`${ym}-22T12:10:00`, `Transfer from ${thirdName}`, `${baseRef3}_CREDIT_0`, baseRef3, 0, 4_500_000, 'TRANSFER_IN', thirdCp);
    pushTx(`${ym}-22T12:10:00`, 'Electronic Money Transfer Levy', `${baseRef3}_CREDIT_0_EMTL_DC_0`, baseRef3, 5_000, 0, 'FEE_EMTL', null);

    // 2. Frequent Transfers to #1 Beneficiary: Aminat Bello (2-3 per month = 28 total) + Stamp Duty
    const aminatCount = m < 4 ? 3 : 2;
    for (let a = 0; a < aminatCount; a++) {
      const day = pad2(4 + a * 8);
      const bRef = `TRF|2MPT|AM${m}${a}`;
      const amt = a === 0 ? 4_501_000 : 2_201_000;
      pushTx(`${ym}-${day}T18:${pad2(10 + a * 12)}:00`, 'TRANSFER TO AMINAT BELLO OPay *****12345', `${bRef}_DEBIT_0`, bRef, amt, 0, 'TRANSFER_OUT', 'Aminat Bello', {
        hasBundledTransferFee: true,
      });
      if (a < 2) {
        pushTx(`${ym}-${day}T18:${pad2(10 + a * 12)}:00`, 'Stamp duty', `${bRef}_DEBIT_2`, bRef, 5_000, 0, 'FEE_STAMP_DUTY', null);
      }
    }

    // 3. Other Outbound Beneficiaries (Item 7, Ngozi Eze, Tunde Olatunji — including late-night moves)
    pushTx(`${ym}-07T01:38:00`, 'TRANSFER TO ITEM 7 GO Venture Moniepoint MFB *****48596', `TRF|2MPT|I7${m}_DEBIT_0`, `TRF|2MPT|I7${m}`, 950_000, 0, 'TRANSFER_OUT', 'Item 7 Go Venture');
    pushTx(`${ym}-17T02:14:00`, 'TRANSFER TO NGOZI EZE Access Bank *****33910', `TRF|2MPT|NG${m}_DEBIT_0`, `TRF|2MPT|NG${m}`, 3_201_000, 0, 'TRANSFER_OUT', 'Ngozi Eze', {
      hasBundledTransferFee: true,
    });
    if (m % 2 === 0) {
      pushTx(`${ym}-24T20:45:00`, 'TRANSFER TO TUNDE OLATUNJI GTBank *****90121', `TRF|2MPT|TO${m}_DEBIT_0`, `TRF|2MPT|TO${m}`, 2_801_000, 0, 'TRANSFER_OUT', 'Tunde Olatunji', {
        hasBundledTransferFee: true,
      });
    }

    // 4. Online Checkouts (Paystack / Monnify) + ₦0.75 VAT rows
    for (let c = 0; c < 2; c++) {
      const day = pad2(6 + c * 11);
      const isMidnight = c === 1 && m % 2 === 1;
      const hour = isMidnight ? '01' : '16';
      const cRef = `TRF|2MPT|CHK${m}${c}`;
      const gw = c === 0 ? 'PAYSTACK CHECKOUT' : 'Monnify Checkout';
      const gwCp = c === 0 ? 'Paystack Checkout' : 'Monnify Checkout';
      pushTx(`${ym}-${day}T${hour}:25:00`, `TRANSFER TO ${gw} Titan-Paystack *****07027`, `${cRef}_DEBIT_0`, cRef, 1_451_000, 0, 'ONLINE_CHECKOUT', gwCp, {
        isGateway: true,
        hasBundledTransferFee: true,
      });
      pushTx(`${ym}-${day}T${hour}:25:00`, 'Value Added Tax', `${cRef}_DEBIT_1`, cRef, 75, 0, 'FEE_VAT', null);
    }

    // 5. POS Agent Cashouts (Balikis Agent / Tola Adekunle)
    for (let p = 0; p < 2; p++) {
      const day = pad2(9 + p * 12);
      const agent = p === 0 ? 'BALIKIS AGENT' : 'TOLA ADEKUNLE';
      const cp = p === 0 ? 'Balikis Agent' : 'Tola Adekunle';
      pushTx(`${ym}-${day}T17:15:00`, `TRANSFER TO POS Transfer - ${agent} Moniepoint MFB *****95467`, `TRF|2MPT|POS${m}${p}_DEBIT_0`, `TRF|2MPT|POS${m}${p}`, 1_650_000, 0, 'POS_AGENT_CASHOUT', cp);
    }

    // 6. Telecom Burn: Realistic Monthly Airtime & Data across MTN (dominant), Airtel & Glo
    for (let t = 0; t < 11; t++) {
      const day = pad2(3 + t * 2);
      const isLateNight = t === 9;
      const hr = isLateNight ? '02' : pad2(9 + (t % 10));
      const isMtn = t < 8;
      const isAirtel = t >= 8 && t < 10;
      const net = isMtn ? 'MTN' : isAirtel ? 'AIRTEL' : 'GLO';
      const netCp = isMtn ? 'Mtn' : isAirtel ? 'Airtel' : 'Glo';
      const isData = t % 2 === 0;
      const amt = isData ? (isMtn ? 250_000 : 150_000) : 100_000;
      const refPrefix = isData ? 'DTP' : 'ATP';
      const nar = isData ? `DATA PURCHASE TO 08000000001 ${net}` : `AIRTIME TO 08000000002 ${net}`;
      pushTx(`${ym}-${day}T${hr}:${pad2(5 + t * 3)}:00`, nar, `${refPrefix}|2MPT|TL${m}${t}_DEBIT_0`, `${refPrefix}|2MPT|TL${m}${t}`, amt, 0, isData ? 'DATA' : 'AIRTIME', netCp);
    }

    // 7. Self-Transfers (Shuffling funds to owner's OPay)
    pushTx(`${ym}-19T12:30:00`, 'TRANSFER TO DEMO ACCOUNT OWNER OPay *****58331', `TRF|2MPT|SLF${m}_DEBIT_0`, `TRF|2MPT|SLF${m}`, 3_501_000, 0, 'SELF_TRANSFER', 'Demo Account Owner', {
      isSelfTransfer: true,
      hasBundledTransferFee: true,
    });

    // 8. Rescued Reversals (in Sep '25 & Mar '26) + Physical Card Fee + Extra VAT rows
    if (m === 2 || m === 8) {
      const revAmt = m === 2 ? 1_850_000 : 4_200_000;
      const rBase = `TRF|2MPT|RVSL${m}`;
      const debitId = `demo-${seq}`;
      const revId = `demo-${seq + 1}`;
      pushTx(`${ym}-21T14:20:00`, 'TRANSFER TO VENDOR POS', `${rBase}_DEBIT_0`, rBase, revAmt, 0, 'TRANSFER_OUT', 'Vendor Pos', {
        pairedReversalId: revId,
      });
      pushTx(`${ym}-21T14:22:30`, 'REVERSAL: TRANSFER TO VENDOR POS', `${rBase}_DEBIT_0_RVSL`, rBase, 0, revAmt, 'REVERSAL', null, {
        isReversal: true,
        pairedReversalId: debitId,
      });
    }

    if (m === 1 || m === 6) {
      pushTx(`${ym}-25T11:00:00`, 'CARD REQUEST FEE', `ECR|CS|${m}_DEBIT_0`, `ECR|CS|${m}`, 100_000, 0, 'FEE_CARD', null);
    }

    // Peak Sapa realistic dip near end of Dec before Jan salary? No, Sep '25 tight margin check: ensure non-negative!
    if (m === 3) {
      // Mid-year big purchase / rent split leaving tight margin (~₦8,000 before next inflow)
      const sapAmt = Math.max(500_000, balKobo - 420_000);
      pushTx(`${ym}-28T16:40:00`, 'TRANSFER TO LEKKI APARTMENTS LTD', `TRF|2MPT|RENT_DEBIT_0`, 'TRF|2MPT|RENT', sapAmt, 0, 'TRANSFER_OUT', 'Lekki Apartments Ltd', {
        hasBundledTransferFee: true,
      });
      pushTx(`${ym}-28T16:40:00`, 'Stamp duty', `TRF|2MPT|RENT_DEBIT_2`, 'TRF|2MPT|RENT', 5_000, 0, 'FEE_STAMP_DUTY', null);
    }
  }

  // Sort chronologically so summary closing balance matches strictly
  transactions.sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0));

  let totalDebitsKobo = 0;
  let totalCreditsKobo = 0;
  for (const tx of transactions) {
    totalDebitsKobo += tx.debitKobo;
    totalCreditsKobo += tx.creditKobo;
  }
  const closingBalanceKobo = openingBalanceKobo - totalDebitsKobo + totalCreditsKobo;

  return {
    summary: {
      bank: 'moniepoint',
      accountHolderName: 'DEMO ACCOUNT OWNER',
      currency: 'NGN',
      periodStart: '2025-07-01',
      periodEnd: '2026-06-30',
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
