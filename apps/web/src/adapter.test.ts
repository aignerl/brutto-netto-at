// SPDX-License-Identifier: MIT
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../packages/core/src/index.ts', () => ({ calculate: vi.fn() }));
import { calculate } from '../../../packages/core/src/index.ts';
import { adaptResult, normalizeGross, runCalculation } from './adapter';
describe('input boundary', () => {
  it('accepts German decimals without guessing thousands separators', () => {
    expect(normalizeGross(' 3500,50 ')).toBe('3500.50');
    expect(normalizeGross('3500.5')).toBe('3500.5');
    for (const raw of ['3.500,00', '3,500', '-1', '', 'NaN', 'Infinity', '1e6', '1234567890']) expect(normalizeGross(raw)).toBeNull();
  });
});
describe('core adapter', () => {
  it('does not execute unverified 2027 rules', () => {
    vi.mocked(calculate).mockClear();
    expect(runCalculation({ year: 2027, grossMonthly: '3500', region: 'vienna' }).status).toBe('unsupported');
    expect(calculate).not.toHaveBeenCalled();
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
});
