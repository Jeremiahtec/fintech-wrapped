# Wrapped Analytics, Archetypes & Card Spec

## Core Accounting Rules (Prevent Inflated / Misleading Stats)
1. **Exclude Paired Reversals** from `netSpendKobo`, `netInflowKobo`, and transaction counts (track separately as `reversalsCount` and `reversalsRescuedKobo`).
2. **Exclude `SELF_TRANSFER`** from `netSpendKobo` and `netInflowKobo` (track separately as `selfTransferCount` and `selfTransferVolumeKobo`).
3. **Exclude `OWEALTH_SWEEP` (Double-Entry Savings Sweeps)** from `netSpendKobo`, `netInflowKobo`, and `activeTxCount` (in OPay, every `Auto-save to OWealth Balance` and `Withdrawal and Payment` is recorded as a debit in one ledger and an equal credit in the other ledger with the same `Transaction Reference`). Track deduplicated sweeps and daily `OWEALTH_INTEREST` separately under `owealth`.
4. **Exclude `isGateway`, `isSelfTransfer`, `isInternalSavingsSweep`, `POS_AGENT_CASHOUT`, and fees** when computing the **#1 Beneficiary** and **#1 Sender** leaderboards.
5. **Combined Liquid Balance Curve (OPay Dual-Section Peak Sapa):** When both `WALLET` and `SAVINGS` sections exist, reconstruct the user's combined liquid balance across chronological events (`latestWalletBalanceKobo + latestSavingsBalanceKobo`) after settling paired OWealth sweeps so Wallet auto-sweep empties do not trigger false `₦0.00` Peak Sapa moments.
6. **Separate Explicit vs. Estimated Fees:**
   - **Confirmed Statutory Charges:** Exact sum of `FEE_EMTL` + `FEE_STAMP_DUTY` + `FEE_VAT` + `FEE_CARD`.
   - **Estimated Bundled Transfer Fees:** Count outbound interbank NIP transfers (`TRF|` without `_CBA`) where `debitKobo % 1000 === 0` or paired with a `0.75` VAT row (`₦10` per transfer). Label clearly as *"Confirmed Levies & VAT"* vs. *"Est. Bundled Transfer Fees"* so skeptical users trust the math.

## Counterparty Extraction Rules (Moniepoint)
Normalize extracted names (strip bank names, masked `*****12345`, and `/TRF|...` tails; title-case and collapse whitespace):
- `TRANSFER TO <NAME> <BankName> *****...` -> `<NAME>`
- `<OWNER> TO <NAME> MONIEPOINT *****...` -> `<NAME>`
- `Transfer from <NAME>` -> `<NAME>`
- `TRFFRM <NAME> TO <OWNER>...` -> `<NAME>`
- `POS purchase at <MERCHANT>` -> `<MERCHANT>`
- Short freeform narrations (e.g., `Danjuma bread`, `Hallelujah POS`) -> keep trimmed narration as merchant label.

## Story Deck (9 Cards — `1080x1920` Canvas Exportable)
1. **Intro Card:** Bank badge, exact statement date range, total transactions parsed, and green **"100% Checksum Verified • Offline"** pill.
2. **Money Flow Overview:** Net Inflow vs. Net Outflow, net flow delta, and total cross-wallet self-shuffles (if `selfTransferCount > 0`).
3. **The Taxman Card (Charges & Levies):** Breakdown of EMTL (`₦50` count), Stamp Duty, VAT (`₦0.75` count), Card fees, plus estimated bundled `₦10` transfer fees.
4. **Peak Baller vs. Peak Sapa:**
   - *Peak Baller Month:* Highest net inflow month.
   - *Peak Sapa Moment:* Lowest closing balance date/month (computed after equal-timestamp ordering fix) + lowest average monthly balance.
5. **The Midnight Menace (00:00 – 04:59 WAT):** Count of late-night debits, total midnight spend, and single wildest late-night transaction (timestamp + merchant/category).
6. **Your #1 Beneficiary (and #1 Sponsor):** Most frequent non-gateway outbound recipient (count + total) and most frequent inbound sender.
7. **Lifestyle & Telecom Burn:** Total Airtime + Data spend (split by MTN / Airtel / Glo detected in narration), POS cashouts, and Online Checkouts.
8. **Reversals & Survival (Conditional Card):** Shown if `reversalsCount > 0` (*"X failed transactions, ₦Y rescued back to your balance"*); otherwise show **Busiest Day of Week & Peak Hour Heatmap**.
9. **Final Archetype Share Card:** Summarizes top 4 brag/roast stats + assigned Financial Archetype badge + subtle footer watermark (`Built 100% Offline`).

## Financial Archetype Scoring (Pick Highest-Scoring Match)
- **The Midnight Menace:** `>= 15%` of debit transactions occur between `00:00–04:59`.
- **Telecom Sponsor:** `AIRTIME + DATA` accounts for `>= 25%` of total debit transaction count.
- **POS Commander / Cash Loyalist:** `POS_AGENT_CASHOUT` accounts for `>= 30%` of net outbound spend.
- **Wallet Teleporter:** `selfTransferCount >= 20` (constantly shuffling between own wallets).
- **CBN's Favorite Taxpayer:** `EMTL + Stamp Duty` count `>= 60`.
- **OWealth Recycler (`OWEALTH_RECYCLER`):** `owealth.sweepCount >= 40` and `owealth.interestCount >= 30` (constantly sweeping spare naira into OWealth and back).
- **Smooth Operator (Default):** Balanced inflow/outflow and steady transaction cadence.

## Business Mode Auto-Switch (Moniepoint)
Trigger Business Mode toggle if **either** `netInflowKobo >= 10_000_000_00` (`₦10M+`) with `>= 40%` inbound transaction count, **or** `>= 20` `MFDS`/`POS` merchant credit patterns appear. Adds Busiest Sales Day, Peak Customer Hour, and Avg Ticket Size.

## Stealth Mode ("Hide Exact Figures") — Mandatory on Story & Canvas Export
When toggled ON:
- Exact Naira figures render as blurred/masked tokens (`₦•,•••,•••`) or clean magnitude tiers (e.g., `₦2M+ Tier`).
- **Keep visible:** Transaction counts, percentages, peak months/hours, EMTL/VAT counts, telecom network split %, #1 Beneficiary first name + transfer count, and Financial Archetype.
