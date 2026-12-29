// SPDX-License-Identifier: MIT
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../packages/core/src/index.ts', () => ({ calculate: vi.fn() }));
import { calculate } from '../../../packages/core/src/index.ts';
import { adaptResult, formatMonths, marginalThreshold, normalizeGross, normalizeOptionalAmount, runCalculation } from './adapter';
describe('input boundary', () => {
  it('accepts German decimals without guessing thousands separators', () => {
    expect(normalizeGross(' 3500,50 ')).toBe('3500.50');
    expect(normalizeGross('3500.5')).toBe('3500.5');
    for (const raw of ['3.500,00', '3,500', '-1', '', 'NaN', 'Infinity', '1e6', '1234567890']) expect(normalizeGross(raw)).toBeNull();
  });
  it('treats empty optional amounts as absent and rejects malformed ones', () => {
    expect(normalizeOptionalAmount('  ')).toBeUndefined();
    expect(normalizeOptionalAmount('250,5')).toBe('250.5');
    expect(normalizeOptionalAmount('1.000,00')).toBeNull();
  });
  it('formats month ranges compactly', () => {
    expect(formatMonths([1, 2, 3, 4, 5])).toBe('Jän–Mai');
    expect(formatMonths([1, 2, 6, 9, 10])).toBe('Jän–Feb, Jun, Sep–Okt');
  });
});
describe('core adapter', () => {
  it('delegates every year to the core, which alone decides support', () => {
    vi.mocked(calculate).mockClear();
    vi.mocked(calculate).mockReturnValueOnce({ status: 'unsupported', year: 2028, message: 'nicht geprüft' });
    expect(runCalculation({ year: 2028, grossMonthly: '3500', region: 'vienna' })).toEqual({ status: 'unsupported', year: 2028, message: 'nicht geprüft' });
    expect(calculate).toHaveBeenCalledTimes(1);
  });
  it('rejects malformed monthly periods', () => {
    const amounts = { gross: '1.00', socialInsurance: '0.00', incomeTax: '0.00', net: '1.00' };
    const valid = { status: 'experimental', year: 2027, ruleVersion: 'x', currency: 'EUR', monthly: amounts, annual: amounts, specialPayments: { first: amounts, second: amounts }, warnings: [], sources: [] };
    expect(adaptResult(valid, 2027).status).toBe('experimental');
    expect(adaptResult({ ...valid, monthlyPeriods: [{ months: [1, 13], amounts, familyBonus: '0.00' }] }, 2027).status).toBe('error');
    expect(adaptResult(valid, 2026).status).toBe('error');
  });
  it('maps legacy stub to unsupported without invented amounts', () => {
    expect(adaptResult({status: 'not-implemented', message: 'Not ready'}, 2026)).toEqual({status: 'unsupported', year: 2026, message: 'Für diesen Fall ist noch kein Rechenkern verfügbar.'});
  });
  it('rejects broken amounts and unknown payloads', () => {
    expect(adaptResult({status: 'experimental', monthly: {net: 'NaN'}}, 2026).status).toBe('error');
    expect(adaptResult(null, 2026).status).toBe('error');
  });
  it('handles core exceptions without substitute amounts', () => {
    vi.mocked(calculate).mockImplementationOnce(() => { throw new Error('test'); });
    expect(runCalculation({year: 2026, grossMonthly: '3500', region: 'other'}).status).toBe('error');
  });
  it('reads the marginal threshold from the core parameters and validates employmentType', () => {
    expect(marginalThreshold(2026)).toBe('551.10');
    expect(marginalThreshold(2027)).toBe('551.10');
    expect(marginalThreshold(2028)).toBeNull();
    const amounts = { gross: '400.00', socialInsurance: '0.00', incomeTax: '0.00', net: '400.00' };
    const valid = { status: 'experimental', year: 2027, ruleVersion: 'x', currency: 'EUR', monthly: amounts, annual: amounts, specialPayments: { first: amounts, second: amounts }, warnings: [], sources: [] };
    expect(adaptResult({ ...valid, employmentType: 'marginal' }, 2027).status).toBe('experimental');
    expect(adaptResult({ ...valid, employmentType: 'mini' }, 2027).status).toBe('error');
  });
});
