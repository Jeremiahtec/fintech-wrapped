import type { BankId } from '../../adapters/types.ts';
import type { WrappedReport } from '../../core/analytics.ts';
import { formatKoboToNaira } from '../../core/kobo.ts';

export interface StoryCardProps {
  report: WrappedReport;
  stealth: boolean;
}

export interface BankTheme {
  id: BankId;
  label: string;
  accent: string;
  accentDark: string;
  accentTint: string;
  watermark: string;
  shadowClass: string;
}

export function getBankTheme(bank: BankId): BankTheme {
  if (bank === 'opay') {
    return {
      id: 'opay',
      label: 'OPAY',
      accent: '#00A86B',
      accentDark: '#007348',
      accentTint: '#D6F5E7',
      watermark: '#008F5B',
      shadowClass: 'print-shadow-emerald',
    };
  }
  return {
    id: 'moniepoint',
    label: 'MONIEPOINT',
    accent: '#0047FF',
    accentDark: '#00228A',
    accentTint: '#DDE1FF',
    watermark: '#0038CC',
    shadowClass: 'print-shadow-cobalt',
  };
}

export function firstNameOnly(name: string | null): string {
  if (!name) return 'N/A';
  return name.trim().split(/\s+/)[0] ?? name;
}

export function formatMoney(kobo: number, stealth: boolean, compact = false): string {
  return formatKoboToNaira(kobo, { stealth, compact });
}
