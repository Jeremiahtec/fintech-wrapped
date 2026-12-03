# Statement Parser Specification

## Universal Data Contract (`src/adapters/types.ts`)

```ts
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
  | 'OTHER';

export interface StatementSummary {
  bank: BankId;
  accountHolderName: string;
  currency: string;              // 'NGN'
  periodStart: string;           // YYYY-MM-DD
  periodEnd: string;             // YYYY-MM-DD
  openingBalanceKobo: number;
  totalDebitsKobo: number;
  totalCreditsKobo: number;
  closingBalanceKobo: number;
}

export interface Transaction {
  id: string;                    // Deterministic index + reference
  timestamp: string;             // ISO-8601: YYYY-MM-DDTHH:MM:SS
  narration: string;             // Clean joined single-space string
  reference: string;             // Raw reference string
  baseReference: string;         // Stripped of _DEBIT_N, _CREDIT_N, _EMTL_DC_0, _RVSL
  debitKobo: number;             // >= 0
  creditKobo: number;            // >= 0
  balanceAfterKobo: number;
  direction: 'DEBIT' | 'CREDIT';
  category: TxCategory;
  counterparty: string | null;   // Normalized name/merchant (null for fees/reversals)
  isSelfTransfer: boolean;
  isGateway: boolean;            // True for Paystack, Monnify, Korapay, Interswitch, etc.
  isReversal: boolean;
  pairedReversalId?: string;     // Links _RVSL credit back to failed _DEBIT_0
  hasBundledTransferFee: boolean;// True if interbank TRF _DEBIT_0 has matching 0.75 VAT or NIP pattern
}

export interface ParseResult {
  summary: StatementSummary;
  transactions: Transaction[];
  checksum: {
    parsedDebitsKobo: number;
    parsedCreditsKobo: number;
    matchesSummary: boolean;     // Exact kobo equality
    deltaDebitsKobo: number;
    deltaCreditsKobo: number;
  };
  warnings: string[];
}
```

---

## Adapter 1: Moniepoint (`src/adapters/moniepoint/`)

### 1. Fingerprinting (`detect`)
Match Page 1 text containing ALL of:
- `Account Statement` AND `Account Summary`
- Table header row containing `Date`, `Narration`, `Reference`, `Debit`, `Credit`, `Balance`
- Either `MONIEPOINT` / `2MPT` in references or `Business Name` + `Opening Balance` + `Total Debits`

### 2. Page 1 Header & Summary Extraction
- Locate the table header row (`Date | Narration | Reference | Debit | Credit | Balance`) and record its `headerY` and exact X positions: `headerX = { date, narration, reference, debit, credit, balance }`.
- **Dynamic Column Bands (resilient to PDF margin shifts):**
  - `DATE`: `x < headerX.narration - 10`
  - `NARRATION`: `headerX.narration - 10 <= x < headerX.reference - 10`
  - `REFERENCE`: `headerX.reference - 10 <= x < headerX.debit - 10`
  - `DEBIT`: `headerX.debit - 10 <= x < headerX.credit - 8`
  - `CREDIT`: `headerX.credit - 8 <= x < headerX.balance - 8`
  - `BALANCE`: `x >= headerX.balance - 8`
- **Account Summary Parsing (tokens with `y > headerY + 5`):**
  - Group tokens by `y` (tolerance `±3pt`) separately for Left Block (`x < 400`) and Right Block (`x >= 400`), joining tokens on the same line with a single space BEFORE running regexes.
  - This handles both split tokens (`Opening Balance  2,648.00`) and single merged tokens (`Total Debits 2,306,215.05`).
  - Extract `Business Name` (fallback: `Account Name`) -> `accountHolderName`.
  - Parse `Date` range (`DD/MM/YYYY - DD/MM/YYYY`) into `periodStart` / `periodEnd`.

### 3. Continuous Stream & Cross-Page Anchor Stitching (CRITICAL)
Table headers appear ONLY on Page 1. Transactions can split across page breaks (e.g., Page 1 bottom `y:48` holds `2025-06-13T10:`, Page 2 top `y:798` holds `42:25` + Anchor).

**Algorithm:**
1. Collect all body tokens across pages `1..N`:
   - Page 1: keep tokens with `y < headerY - 5`.
   - Pages `2..N`: keep all table tokens (ignore any page-number footer if present).
2. Convert each page's tokens into a **compacted continuous vertical coordinate `streamY`** (increasing top-to-bottom):
   - For page `p`, let `pageTopY = max(y)` and `pageBottomY = min(y)` among kept tokens.
   - Maintain a running `cursorY` (starts at `0`).
   - For each token on page `p`: `token.streamY = cursorY + (pageTopY - token.y)`.
   - After finishing page `p`: `cursorY += (pageTopY - pageBottomY) + 12` (collapses dead inter-page margin to a standard `12pt` line gap).
3. **Identify Anchor Rows:**
   - Group tokens by `Math.round(streamY / 3) * 3`.
   - A grouped line is an **Anchor Row** iff it contains a `REFERENCE` token AND valid currency amounts (`/^[\d,]+\.\d{2}$/`) in `DEBIT`, `CREDIT`, and `BALANCE`.
4. **Nearest-Anchor Assignment:**
   - For every remaining token in `DATE` or `NARRATION` columns, assign it to the Anchor Row with minimum `Math.abs(token.streamY - anchor.streamY)`.
   - Within each Anchor Row, sort assigned `DATE` tokens by ascending `streamY` and concatenate without space (`2025-06-13T10:` + `42:25` -> `2025-06-13T10:42:25`).
   - Sort assigned `NARRATION` tokens by ascending `streamY` (then ascending `x`) and join with a single space.

### 4. Equal-Timestamp Ordering Fix
When multiple rows share the exact same `timestamp` and `baseReference`, enforce canonical execution order before balance-curve analytics:
1. `_CREDIT_0` / `_DEBIT_0` (priority 0)
2. `_DEBIT_1` (priority 1)
3. `_DEBIT_2` (priority 2)
4. `_EMTL_DC_0` (priority 3)
5. `_RVSL` (priority 4)

### 5. Classification Taxonomy (Reference-First, Narration-Second)
Determine `direction` strictly from `creditKobo > 0 ? 'CREDIT' : 'DEBIT'` (never from narration alone).

| Priority | Match Rule (Reference / Narration) | Category |
| --- | --- | --- |
| 1 | Reference ends with `_RVSL` | `REVERSAL` |
| 2 | Reference ends with `_EMTL_DC_0` or narration = `Electronic Money Transfer Levy` | `FEE_EMTL` |
| 3 | Narration matches `/^Stamp duty$/i` (ref `_DEBIT_1` or `_DEBIT_2`) | `FEE_STAMP_DUTY` |
| 4 | Narration matches `/Value Added Tax/i` (ref `_DEBIT_1`) | `FEE_VAT` |
| 5 | Reference starts with `ECR|CS|` or narration matches `CARD REQUEST FEE` | `FEE_CARD` |
| 6 | Reference starts with `ATP|` | `AIRTIME` |
| 7 | Reference starts with `DTP|` | `DATA` |
| 8 | Reference starts with `CDS-` or narration starts with `POS purchase at` | `CARD_POS_PURCHASE` |
| 9 | Counterparty matches account holder name (see Self-Transfer Rule) | `SELF_TRANSFER` |
| 10 | Narration matches `PAYSTACK CHECKOUT\|Monnify Checkout\|RSS-CHKOUT\|Korapay` | `ONLINE_CHECKOUT` (`isGateway: true`) |
| 11 | Narration matches `Multichoice\|DSTV\|GOTV\|IKEDC\|EKEDC\|IBEDC\|AEDC\|Startimes` | `CABLE_UTILITIES` (`isGateway: true`) |
| 12 | Narration matches `POS Transfer -\|\bPOS\b` (and not `POS purchase at`) | `POS_AGENT_CASHOUT` |
| 13 | `direction === 'DEBIT'` and ref starts with `TRF|` | `TRANSFER_OUT` |
| 14 | `direction === 'CREDIT'` (`MIT|`, `MFDS`, `TRF|..._CBA_CREDIT_0`) | `TRANSFER_IN` |
| 15 | Fallback | `OTHER` |

### 6. Self-Transfer & Reversal Pairing Rules
- **Self-Transfer Detection:** Normalize `summary.accountHolderName` into lowercase alphabetic tokens (`len >= 3`). If a `TRANSFER_OUT` or `TRANSFER_IN` narration contains at least 2 matching name tokens (e.g., `TRANSFER TO <OWNER> OPay`), flag `isSelfTransfer = true` and `category = 'SELF_TRANSFER'`.
- **Reversal Pairing:** For each `REVERSAL` (`creditKobo > 0`), strip `_RVSL` from its `reference` and match the corresponding `_DEBIT_0` row with identical `debitKobo`. Link via `pairedReversalId`. Both remain in raw checksum totals, but are excluded from net spend/inflow analytics.

### 7. Checksum Assertion
Compute in integer kobo:
- `sum(debitKobo) === summary.totalDebitsKobo`
- `sum(creditKobo) === summary.totalCreditsKobo`
- `summary.openingBalanceKobo - summary.totalDebitsKobo + summary.totalCreditsKobo === summary.closingBalanceKobo`

---

## Adapter 2: OPay (`src/adapters/opay/`)

### 1. Document Detection (Page 1 Tokens)
Match when Page 1 tokens contain `Account Statement`, `Wallet Account` (or `Savings Account`), and the OPay table headers (`Trans. Time`, `Value Date`, `Balance After`, `Transaction Reference`).

### 2. Dual-Section Structure (`WALLET` & `SAVINGS`)
An OPay statement contains one or both independent account ledgers:
1. **`Wallet Account` (`section = 'WALLET'`):** Starts on Page 1 (`y=610` summary header) with `Opening Balance`, `Total Debit`, `Debit Count`, `Closing Balance`, `Total Credit`, `Credit Count`, and `Period:`.
2. **`Savings Account` (`section = 'SAVINGS'`):** Starts mid-document (for example, Page 14 `y=696`) with its own `Savings Account` header, `Period:`, 6-field summary (`Opening/Closing Balance`, `Total Debit/Credit`, `Debit/Credit Count`), and a second table header row. Note that table rows immediately above the `Savings Account` banner on that transition page belong to `WALLET` (including wrapped description lines from the previous page).

### 3. Column X-Bands & Footer Stripping
- Table column headers sit at identical X coordinates across both sections:
  - `Trans. Time`: `x < 118` (`DD Mon YYYY HH:MM:SS` stacked across lines)
  - `Value Date`: `118 <= x < 160` (`DD Mon YYYY`)
  - `Description`: `160 <= x < 285` (vertically centered around the row anchor; top line(s) can sit `+4pt..+14pt` ABOVE the row's timestamp and amounts, and multi-line rows can split across page breaks)
  - `Debit(₦)`: `285 <= x < 326` (plain `1,800.00` or `--`)
  - `Credit(₦)`: `326 <= x < 368` (plain `1,800.00` or `--`)
  - `Balance After(₦)`: `368 <= x < 416`
  - `Channel`: `416 <= x < 458` (`E-Channel`, `USSD`, `POS`, etc.)
  - `Transaction Reference`: `x >= 458`
- **Footer Stripping (Last Page):** Strip the OPay legal stamp (`www.opayweb.com`, `Alexander House...`, `+234 (0)700 8888 328`, `OPAY DIGITAL SERVICES LIMITED`, `CERTIFIED TRUE COPY`, `Licensed by the CBN and insured by the NDIC`, plus the standalone certification date token at `x >= 450` below the stamp) BEFORE pairing description tokens.

### 4. Anchor Row & Cross-Page Description Stitching
1. Partition all tokens strictly by `WALLET` vs `SAVINGS` using the exact `y` of `Savings Account` on the transition page.
2. Within each section, convert page-local `y` to continuous `streamY`.
3. Detect Anchor Rows where a `streamY` band (`±3pt`) contains `Debit`, `Credit`, `Balance After`, and `Transaction Reference` (and nearby `Trans. Time` date/time tokens).
4. Group `Description` tokens sorted by ascending `streamY` using known OPay narration prefixes (`DESC_START_RE`: `Transfer to `, `Transfer from `, `Airtime |`, `Mobile Data |`, `Auto-save to OWealth Balance`, `Withdrawal and Payment`, `OWealth Interest Earned`, `Electronic Money Transfer Levy`, `Stamp Duty`, `Third-Party Merchant Order`, `Card `, `Bill `, `Reversal `, etc.) so multi-line vertically-centered narrations never bleed into adjacent rows—including rows whose description starts at the bottom of a page and whose anchor sits at the top of the next page.

### 5. Dual-Section Checksums & OWealth Categorization
- Verify per-section kobo & row-count integrity:
  - `parsedDebitsKobo === section.expectedDebitsKobo`
  - `parsedCreditsKobo === section.expectedCreditsKobo`
  - `parsedDebitCount === section.expectedDebitCount`
  - `parsedCreditCount === section.expectedCreditCount`
  - `openingBalanceKobo - expectedDebitsKobo + expectedCreditsKobo === closingBalanceKobo`
- Classify `Auto-save to OWealth Balance` and `Withdrawal and Payment` as `OWEALTH_SWEEP` (`isInternalSavingsSweep = true`), `OWealth Interest Earned` as `OWEALTH_INTEREST`, `Chowdeck`/`Glovo` as `FOOD_MERCHANT`, and `SportyBet`/`Bet9ja`/`OpayBet` as `BETTING`.
