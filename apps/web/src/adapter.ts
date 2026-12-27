// SPDX-License-Identifier: MIT
// The payroll implementation remains exclusively in the LGPL core.
import { calculate } from '../../../packages/core/src/index.ts';
export interface Request { year: number; grossMonthly: string; region: 'vienna' | 'other' }
export interface Amounts { gross: string; socialInsurance: string; incomeTax: string; net: string }
export interface ExperimentalResult {
  status: 'experimental'; year: number; ruleVersion: string; currency: 'EUR';
  monthly: Amounts; specialPayments: { first: Amounts; second: Amounts }; annual: Amounts;
  warnings: string[]; sources: { title: string; url: string }[];
}
export interface Failure { status: 'unsupported' | 'invalid' | 'error'; year: number; message: string }
export type Result = ExperimentalResult | Failure;
const amountKeys = ['gross', 'socialInsurance', 'incomeTax', 'net'] as const;
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null; }
function isAmounts(value: unknown): value is Amounts {
  return isRecord(value) && amountKeys.every(key => typeof value[key] === 'string' && /^-?\d+\.\d{2}$/.test(value[key] as string));
}
export function normalizeGross(raw: string): string | null {
  // Deliberately reject ambiguous thousands separators rather than guess.
  const value = raw.trim();
  return /^\d{1,9}([,.]\d{1,2})?$/.test(value) ? value.replace(',', '.') : null;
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
      Array.isArray(value.warnings) && value.warnings.every(w => typeof w === 'string') &&
      Array.isArray(value.sources) && value.sources.every(s => isRecord(s) && typeof s.title === 'string' && typeof s.url === 'string' && /^https?:\/\//.test(s.url))) {
    return value as unknown as ExperimentalResult;
  }
  return { status: 'error', year, message: 'Das Ergebnisformat ist nicht kompatibel. Es werden keine Beträge angezeigt.' };
}
export function runCalculation(request: Request): Result {
  if (request.year !== 2026) return { status: 'unsupported', year: request.year, message: '2027 ist noch nicht freigegeben. Die Primärquellen und Jahresregeln müssen zuerst geprüft werden.' };
  try { return adaptResult(calculate(request), request.year); }
  catch { return { status: 'error', year: request.year, message: 'Die Berechnung konnte nicht abgeschlossen werden. Bitte Eingaben prüfen. Es werden keine Ersatzwerte angezeigt.' }; }
}
export function formatMoney(value: string): string {
  // Formatting only; all payroll arithmetic stays in the decimal core.
  return new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(Number(value));
}
