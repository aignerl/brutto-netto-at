// SPDX-License-Identifier: LGPL-3.0-only
import { describe, expect, it } from 'vitest';
import { calculate, type CalculationRequest } from './index.js';

const referenceStart = 'on-or-before-2026-12-31' as const;
function result(year: number, grossMonthly: string, extra: Partial<CalculationRequest> = {}) {
  const r = calculate({ year, grossMonthly, region: 'vienna', ...(year === 2027 ? { employmentStart: referenceStart } : {}), ...extra });
  if (r.status !== 'experimental') throw new Error(r.message);
  return r;
}

describe('full-year low wage and special payments', () => {
  // BMF/Haude online reference, Wien, Angestellte, monthly gross; standard without rollup.
  it.each([
    [2026, '1000', '846.30', '858.80', '858.80', '11873.20'],
    [2026, '1308', '1106.96', '1093.11', '1055.91', '15432.54'],
    [2026, '1500', '1269.45', '1248.11', '1210.91', '17692.42'],
    [2026, '1999', '1622.58', '1650.94', '1613.74', '22735.64'],
    [2027, '1000', '841.30', '853.80', '853.80', '11803.20'],
    [2027, '1337', '1124.82', '1141.53', '1141.53', '15780.90'],
    [2027, '1338', '1125.66', '1111.04', '1073.84', '15692.80'],
    [2027, '1999', '1620.71', '1641.54', '1604.34', '22694.40'],
  ] as const)('matches reference net for %s / %s in all four views', (year, gross, ...expected) => {
    const r = result(year, gross);
    expect([r.specialPayments.first.net, r.specialPayments.second.net]).toEqual(expected.slice(1, 3));
    // The core rounds monthly insurance per component, the reference can differ by one cent.
    const cents = (s: string | number) => Number(String(s).replace('.', ''));
    expect(Math.abs(cents(r.monthly.net) - cents(expected[0]))).toBeLessThanOrEqual(1);
    expect(cents(r.annual.net) - cents(expected[3])).toBe(12 * (cents(r.monthly.net) - cents(expected[0])));
  });
  it.each([[2026, '1307.49', '1307.50', '1307.51'], [2027, '1337.49', '1337.50', '1337.51']] as const)
    ('checks both sides and exact annual sixth exemption for %s', (year, below, at, above) => {
      for (const gross of [below, at]) {
        expect(result(year, gross).specialPayments.first.incomeTax).toBe('0.00');
        expect(result(year, gross).specialPayments.second.incomeTax).toBe('0.00');
      }
      expect(Number(result(year, above).specialPayments.second.incomeTax)).toBeGreaterThan(0);
    });
  it('distinguishes tax at payout from an elected year-end recalculation', () => {
    const before = result(2026, '1500');
    const after = result(2026, '1500', { specialPaymentRollup: true });
    // Annual special tax: ((1500 - 211.80) × 2 - 2490) × 30% = 25.92.
    expect(after.monthly).toEqual(before.monthly);
    expect(after.specialPayments.first.incomeTax).toBe('40.09');
    expect(after.specialPayments.second.incomeTax).toBe('-14.17');
    expect(after.annual.incomeTax).toBe('25.92');
  });
  it('checks zero, partial and ineffective recalculation in 2027', () => {
    expect(result(2027, '1338', { specialPaymentRollup: true }).annual.incomeTax).toBe('0.00');
    expect(result(2027, '1500', { specialPaymentRollup: true }).annual.incomeTax).toBe('4.32');
    expect(result(2027, '1999', { specialPaymentRollup: true }).annual).toEqual(result(2027, '1999').annual);
  });
  it('allows the first cent above marginal employment and keeps a separate employment-start decision', () => {
    expect(result(2026, '551.11').monthly.incomeTax).toBe('0.00');
    expect(calculate({ year: 2027, grossMonthly: '1000', region: 'vienna' }).status).toBe('invalid');
    expect(result(2027, '1000', { employmentStart: 'from-2027-01-01' }).monthly.net).toBe('836.30');
  });
  it('does not trigger the rollup through a rounding-only difference', () => {
    const ordinary = result(2026, '3030');
    expect(ordinary.specialPayments.second.incomeTax).toBe('150.77');
    expect(ordinary.warnings.join(' ')).not.toContain('Ohne freiwillige Aufrollung');
    expect(result(2026, '3030', { specialPaymentRollup: false })).toEqual(ordinary);
    const elected = result(2026, '3030', { specialPaymentRollup: true });
    expect(elected.annual).toEqual(ordinary.annual);
    expect(elected.warnings.join(' ')).toContain('ändert die Lohnsteuer auf Sonderzahlungen in diesem Fall nicht');
  });
  it('includes regular taxable benefits in the annual sixth but not in special cash pay', () => {
    const r = result(2026, '1000', { benefitInKindMonthly: '400' });
    expect(r.specialPayments.first).toEqual({ gross: '1000.00', socialInsurance: '141.20', incomeTax: '14.33', net: '844.47' });
    expect(result(2026, '1000').specialPayments.first.incomeTax).toBe('0.00');
  });
  it('guards the rollup scope and validates its type', () => {
    const base = { year: 2026, grossMonthly: '12500', region: 'vienna', benefitInKindMonthly: '1' } as const;
    expect(calculate({ ...base, specialPaymentRollup: true }).status).toBe('unsupported');
    expect(calculate({ ...base, specialPaymentRollup: 'true' as unknown as boolean }).status).toBe('invalid');
    expect(calculate({ year: 2027, grossMonthly: '551.10', region: 'vienna', employmentStart: referenceStart }).status).toBe('unsupported');
    expect(result(2027, '551.11').specialPayments.first.incomeTax).toBe('0.00');
  });
});
