// SPDX-License-Identifier: MIT
// The payroll implementation remains exclusively in the LGPL core.
import { calculate, type CalculationRequest } from '../../../packages/core/src/index.ts';
import { YEARS as CORE_YEARS } from '../../../packages/core/src/params.ts';
export type Request = CalculationRequest;
export interface Amounts { gross: string; socialInsurance: string; incomeTax: string; net: string }
export interface MonthlyPeriod { months: number[]; amounts: Amounts; familyBonus: string }
export interface ExperimentalResult {
  status: 'experimental'; year: number; ruleVersion: string; currency: 'EUR';
  /** Optional for older cores; 'marginal' marks geringfügige Beschäftigung. */
  employmentType?: 'full' | 'marginal'; marginalThresholdMonthly?: string;
  monthly: Amounts; specialPayments: { first: Amounts; second: Amounts }; annual: Amounts;
  /** Optional for older cores; present when months differ (e.g. family bonus not all year). */
  monthlyVaries?: boolean; monthlyPeriods?: MonthlyPeriod[];
  warnings: string[]; sources: { title: string; url: string }[];
}
export interface Failure { status: 'unsupported' | 'invalid' | 'error'; year: number; message: string }
export type Result = ExperimentalResult | Failure;
/** Years the UI offers. The core decides; it rejects every year without reviewed parameters. */
export const YEARS = [2026, 2027] as const;
/** Geringfügigkeitsgrenze of a year as stored in the core (display only); null if the core has none. */
export function marginalThreshold(year: number): string | null {
  const p = Object.prototype.hasOwnProperty.call(CORE_YEARS, year) ? CORE_YEARS[year] : undefined;
  return typeof p?.marginalThresholdMonthly === 'string' ? p.marginalThresholdMonthly : null;
}
const amountKeys = ['gross', 'socialInsurance', 'incomeTax', 'net'] as const;
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null; }
function isAmounts(value: unknown): value is Amounts {
  return isRecord(value) && amountKeys.every(key => typeof value[key] === 'string' && /^-?\d+\.\d{2}$/.test(value[key] as string));
}
function isPeriods(value: unknown): value is MonthlyPeriod[] {
  return Array.isArray(value) && value.every(p => isRecord(p) && isAmounts(p.amounts) && typeof p.familyBonus === 'string'
    && Array.isArray(p.months) && p.months.every(m => Number.isInteger(m) && m >= 1 && m <= 12));
}
export function normalizeGross(raw: string): string | null {
  // Deliberately reject ambiguous thousands separators rather than guess.
  const value = raw.trim();
  return /^\d{1,9}([,.]\d{1,2})?$/.test(value) ? value.replace(',', '.') : null;
}
/** Optional amount field: empty means "not given"; otherwise the same strict format as the gross amount. */
export function normalizeOptionalAmount(raw: string): string | undefined | null {
  return raw.trim() === '' ? undefined : normalizeGross(raw);
}
export function adaptResult(value: unknown, year: number): Result {
  if (!isRecord(value)) return { status: 'error', year, message: 'Der Rechenkern hat kein lesbares Ergebnis geliefert.' };
  if (value.status === 'unsupported' || value.status === 'invalid' || value.status === 'not-implemented') {
    return { status: value.status === 'invalid' ? 'invalid' : 'unsupported', year,
      message: value.status === 'not-implemented' ? 'Für diesen Fall ist noch kein Rechenkern verfügbar.' : typeof value.message === 'string' ? value.message : 'Dieser Fall ist noch nicht verfügbar.' };
  }
  if (value.status === 'experimental' && value.year === year && value.currency === 'EUR' && typeof value.ruleVersion === 'string' &&
      isAmounts(value.monthly) && isAmounts(value.annual) && isRecord(value.specialPayments) &&
      isAmounts(value.specialPayments.first) && isAmounts(value.specialPayments.second) &&
      (value.monthlyPeriods === undefined || isPeriods(value.monthlyPeriods)) &&
      (value.employmentType === undefined || value.employmentType === 'full' || value.employmentType === 'marginal') &&
      Array.isArray(value.warnings) && value.warnings.every(w => typeof w === 'string') &&
      Array.isArray(value.sources) && value.sources.every(s => isRecord(s) && typeof s.title === 'string' && typeof s.url === 'string' && /^https?:\/\//.test(s.url))) {
    return value as unknown as ExperimentalResult;
  }
  return { status: 'error', year, message: 'Das Ergebnisformat ist nicht kompatibel. Es werden keine Beträge angezeigt.' };
}
export function runCalculation(request: Request): Result {
  try { return adaptResult(calculate(request), request.year); }
  catch { return { status: 'error', year: request.year, message: 'Die Berechnung konnte nicht abgeschlossen werden. Bitte Eingaben prüfen. Es werden keine Ersatzwerte angezeigt.' }; }
}
export function formatMoney(value: string): string {
  // Formatting only; all payroll arithmetic stays in the decimal core.
  return new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(Number(value));
}
export function formatMonths(months: number[]): string {
  const names = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const parts: string[] = [];
  for (let i = 0; i < months.length; i++) {
    let j = i;
    while (j + 1 < months.length && months[j + 1] === months[j] + 1) j++;
    parts.push(i === j ? names[months[i] - 1] : `${names[months[i] - 1]}–${names[months[j] - 1]}`);
    i = j;
  }
  return parts.join(', ');
}
