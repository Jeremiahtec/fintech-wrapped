/**
 * Integer kobo currency helpers.
 * All monetary amounts are stored as exact integer kobo (1 NGN = 100 kobo)
 * to eliminate IEEE-754 floating-point drift across 10,000+ rows.
 */

const CURRENCY_REGEX = /^([\d,]+)\.(\d{2})$/;

export function parseNairaToKobo(raw: string): number {
  const cleaned = raw.trim().replace(/^[₦NGN\s]+/i, '');
  const match = CURRENCY_REGEX.exec(cleaned);
  if (!match) {
    throw new Error(`Invalid Naira currency string: "${raw}"`);
  }
  const nairaWhole = Number(match[1].replace(/,/g, ''));
  const koboPart = Number(match[2]);
  if (!Number.isSafeInteger(nairaWhole) || !Number.isSafeInteger(koboPart)) {
    throw new Error(`Currency overflow for: "${raw}"`);
  }
  return nairaWhole * 100 + koboPart;
}

export function tryParseNairaToKobo(raw: string): number | null {
  const cleaned = raw.trim().replace(/^[₦NGN\s]+/i, '');
  const match = CURRENCY_REGEX.exec(cleaned);
  if (!match) return null;
  const nairaWhole = Number(match[1].replace(/,/g, ''));
  const koboPart = Number(match[2]);
  if (!Number.isSafeInteger(nairaWhole) || !Number.isSafeInteger(koboPart)) return null;
  return nairaWhole * 100 + koboPart;
}

export function formatKoboToNaira(kobo: number, options?: { compact?: boolean; stealth?: boolean }): string {
  const sign = kobo < 0 ? '-' : '';
  const abs = Math.abs(Math.round(kobo));

  if (options?.stealth) {
    return `${sign}₦${formatStealthTier(abs)}`;
  }

  if (options?.compact) {
    const naira = abs / 100;
    if (naira >= 1_000_000) return `${sign}₦${(naira / 1_000_000).toFixed(2)}M`;
    if (naira >= 1_000) return `${sign}₦${(naira / 1_000).toFixed(1)}K`;
  }

  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const wholeFormatted = whole.toLocaleString('en-NG');
  return `${sign}₦${wholeFormatted}.${String(frac).padStart(2, '0')}`;
}

export function formatStealthTier(absKobo: number): string {
  const naira = absKobo / 100;
  if (naira >= 10_000_000) return '10M+ Tier';
  if (naira >= 5_000_000) return '5M+ Tier';
  if (naira >= 2_000_000) return '2M+ Tier';
  if (naira >= 1_000_000) return '1M+ Tier';
  if (naira >= 500_000) return '500K+ Tier';
  if (naira >= 100_000) return '100K+ Tier';
  if (naira >= 10_000) return '10K+ Tier';
  if (naira > 0) return '•,•••';
  return '0.00';
}
