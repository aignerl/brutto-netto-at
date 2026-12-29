// SPDX-License-Identifier: LGPL-3.0-only
// Simple marginal employment (geringfügige Beschäftigung, ASVG § 5 Abs. 2). Sources and quotes:
// docs/research-marginal-2026-2027.md. Not an official acceptance fixture.
import { describe, expect, it } from 'vitest';
import { Decimal } from 'decimal.js';
import { calculate, GROSS_MONTHLY_RANGE, type CalculationRequest, type ExperimentalResult, type MarginalEmploymentInput } from './index.js';
import { YEARS } from './params.js';

const confirmed: MarginalEmploymentInput = { noOtherEmployment: true, noOtherIncome: true, noExceptionCase: true };
const req = (year: number, grossMonthly: string, extra: Partial<CalculationRequest> = {}): CalculationRequest =>
  ({ year, grossMonthly, region: 'vienna', marginalEmployment: confirmed, ...extra });
function ok(request: CalculationRequest): ExperimentalResult {
  const r = calculate(request);
  if (r.status !== 'experimental') throw new Error(`${r.status}: ${r.message}`);
  return r;
}
const YEARS_UNDER_TEST = [2026, 2027] as const;
const MARGINAL_FLAGS = ['noOtherEmployment', 'noOtherIncome', 'noExceptionCase'] as const;

describe('Geringfügigkeitsgrenze per year (ASVG § 5 Abs. 2 with § 810 Abs. 3 / § 824 Abs. 2a)', () => {
  it('uses 551,10 EUR in 2026 and 2027 and keeps the fully insured range directly above it', () => {
    expect(YEARS[2026].marginalThresholdMonthly).toBe('551.10');
    expect(YEARS[2027].marginalThresholdMonthly).toBe('551.10');
    for (const y of Object.keys(YEARS).map(Number))
      expect(new Decimal(YEARS[y].marginalThresholdMonthly).plus('0.01').eq(GROSS_MONTHLY_RANGE.min)).toBe(true);
  });
  it('cites year-specific legal bases only', () => {
    const s26 = ok(req(2026, '551.10')).sources.map(s => s.url).join(' ');
    const s27 = ok(req(2027, '551.10')).sources.map(s => s.url).join(' ');
    expect(s26).toContain('Paragraf=810&FassungVom=2026-01-01');
    expect(s26).not.toContain('Paragraf=824');
    expect(s27).toContain('Paragraf=824&FassungVom=2027-01-01');
    expect(s27).not.toContain('FassungVom=2026-01-01');
    expect(s27).toContain('10007.914292');
  });
  it('cites AKG § 17, § 61 and ASVG § 58 in the year\'s version and labels the ÖGK status date', () => {
    for (const year of YEARS_UNDER_TEST) {
      const sources = ok(req(year, '551.10')).sources;
      const urls = sources.map(s => s.url).join(' ');
      for (const para of ['Gesetzesnummer=10008787&Paragraf=17&', 'Gesetzesnummer=10008787&Paragraf=61&', 'Gesetzesnummer=10008147&Paragraf=58&'])
        expect(urls).toContain(`${para}FassungVom=${year}-01-01`);
      // Never the mis-retrieved law number (Kleinrenten 1994) instead of the AKG.
      expect(urls).not.toContain('10008854');
      for (const s of sources.filter(x => x.url.includes('oegk.at') && /10007\.90(4611|5054)/.test(x.url)))
        expect(s.title).toContain('Stand 01.01.2026, abgerufen 29.12.2026');
    }
  });
  it('2027 cites the full source chain and no 2026 source without an explicit label', () => {
    const sources = ok(req(2027, '551.10')).sources;
    const urls = sources.map(s => s.url);
    expect(urls).toContain('https://www.ris.bka.gv.at/eli/bgbl/II/2024/417');
    expect(urls).toContain('https://www.ris.bka.gv.at/eli/bgbl/II/2026/386');
    const labelled = (s: { title: string; url: string }) =>
      /^BGBl\. II Nr\. \d+\/2026: /.test(s.title) || s.title.includes('Stand 01.01.2026, abgerufen 29.12.2026')
      || (s.url.endsWith('Paragraf=810&FassungVom=2027-01-01') && s.title.includes('Ausgangsbetrag'))
      // 2027 version of a norm, naming the 2026 Federal Law Gazette that enacted it.
      || (s.url.endsWith('FassungVom=2027-01-01') && /\(BGBl\. I Nr\. \d+\/2026\)$/.test(s.title));
    expect(sources.filter(s => !labelled(s) && (/2026/.test(s.title) || /FassungVom=2026/.test(s.url)))).toEqual([]);
  });
  it('fails closed for years without parameters instead of reusing the threshold', () => {
    const r = calculate(req(2028, '100'));
    expect(r.status).toBe('unsupported');
    expect(r).not.toHaveProperty('monthly');
  });
});

describe.each(YEARS_UNDER_TEST)('simple marginal employment %s', year => {
  it.each(['0.01', '1', '100.55', '551.09', '551.10'])('pays gross as net in every view at %s', gross => {
    const r = ok(req(year, gross));
    const g = new Decimal(gross).toFixed(2);
    const same = { gross: g, socialInsurance: '0.00', incomeTax: '0.00', net: g };
    expect(r.employmentType).toBe('marginal');
    expect(r.marginalThresholdMonthly).toBe('551.10');
    expect(r.monthly).toEqual(same);
    expect(r.specialPayments).toEqual({ first: same, second: same });
    const a = new Decimal(gross).mul(14).toFixed(2);
    expect(r.annual).toEqual({ gross: a, socialInsurance: '0.00', incomeTax: '0.00', net: a });
    expect(r.monthlyVaries).toBe(false);
    expect(r.monthlyPeriods).toEqual([{ months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], amounts: same, familyBonus: '0.00' }]);
    expect(Object.values(r.breakdown.monthlySocialInsurance).every(v => v === '0.00')).toBe(true);
    expect(r.breakdown.incomeTaxByMonth.every(v => v === '0.00')).toBe(true);
  });
  it('reconciles twelve months and two special payments with the annual amount', () => {
    for (let cents = 1; cents <= 55110; cents += 1237) {
      const r = ok(req(year, new Decimal(cents).div(100).toFixed(2)));
      for (const k of ['gross', 'socialInsurance', 'incomeTax', 'net'] as const)
        expect(new Decimal(r.monthly[k]).mul(12).plus(r.specialPayments.first[k]).plus(r.specialPayments.second[k]).toFixed(2)).toBe(r.annual[k]);
    }
  });
  it('derives zero wage tax from the regular formulas and explains payout versus later assessment', () => {
    const r = ok(req(year, '551.10'));
    expect(r.breakdown.annualizedTaxableBase).toBe('6481.20');
    expect(r.breakdown.annualTariffTax).toBe('0.00');
    const text = r.warnings.join(' ');
    expect(text).toContain('Laufende Auszahlung: Netto entspricht dem Brutto');
    expect(text).toContain('§ 67 Abs. 1 EStG');
    expect(text).toContain(year === 2026 ? '2.615' : '2.675');
    expect(text).toContain('Spätere Vorschreibungen und Veranlagung');
    expect(text).toContain('§ 41 Abs. 1 EStG');
    expect(text).toContain('§ 19a ASVG');
    // Later liabilities are conditional, not categorical.
    expect(text).toContain('kann die ÖGK Beiträge im Nachhinein vorschreiben');
    expect(text).not.toContain('schreibt die ÖGK Beiträge im Nachhinein vor');
    // Apprentices: § 4 Abs. 1 Z 2 ASVG, not § 5 Abs. 3; start or end within a month: § 5 Abs. 3 Z 1.
    expect(text).toContain('§ 4 Abs. 1 Z 2 ASVG');
    expect(text).toContain('§ 5 Abs. 3 Z 1 ASVG');
    expect(text).toContain('§ 5 Abs. 3 Z 2 ASVG');
    expect(text).not.toMatch(/Lehrverhältnis, Hausbesorgertätigkeit oder Kurzarbeit \(§ 5 Abs\. 3 ASVG\)/);
    expect(text).toContain('§ 61 Abs. 2 bis 4 AKG');
  });
  it('switches to full insurance one cent above the threshold', () => {
    const r = ok({ year, grossMonthly: '551.11', region: 'vienna', ...(year === 2027 ? { employmentStart: 'on-or-before-2026-12-31' as const } : {}) });
    expect(r.employmentType).toBe('full');
    expect(Number(r.monthly.socialInsurance)).toBeGreaterThan(0);
    expect(r.monthly.net).not.toBe(r.monthly.gross);
  });
  it('does not treat the low-income fully insured range up to 2000 as marginal', () => {
    for (const g of ['551.11', '1000', '1999.99']) {
      const r = calculate({ year, grossMonthly: g, region: 'vienna', marginalEmployment: confirmed });
      expect(r.status).toBe('invalid');
      if (r.status !== 'experimental') expect(r.message).toContain('keine geringfügige Beschäftigung');
    }
  });
});

describe('classification by Entgelt including benefits in kind (ASVG § 49 Abs. 1)', () => {
  it.each(YEARS_UNDER_TEST)('regression %s: 500 cash plus 100 benefit is not marginal and makes no marginal claim', year => {
    const r = calculate({ year, grossMonthly: '500', benefitInKindMonthly: '100', region: 'vienna' });
    expect(r.status).toBe('unsupported');
    expect(r).not.toHaveProperty('monthly');
    if (r.status === 'experimental') return;
    expect(r.message).toContain('keine geringfügige Beschäftigung');
    expect(r.message).toContain('600 €');
    expect(r.message).not.toMatch(/ist \d{4} eine geringfügige Beschäftigung/);
    expect(r.message).not.toMatch(/kann \d{4} eine geringfügige/);
    // With the marginal confirmations the combination is contradictory, not silently remodelled.
    const c = calculate({ year, grossMonthly: '500', benefitInKindMonthly: '100', region: 'vienna', marginalEmployment: confirmed });
    expect(c.status).toBe('invalid');
    if (c.status !== 'experimental') expect(c.message).toContain('keine geringfügige Beschäftigung');
  });
  it('counts the benefit at the inclusive threshold: 400 + 151.10 may be marginal, 400 + 151.11 is not', () => {
    const at = calculate({ year: 2026, grossMonthly: '400', benefitInKindMonthly: '151.10', region: 'vienna' });
    expect(at.status).toBe('unsupported');
    if (at.status !== 'experimental') expect(at.message).toContain('kann 2026 eine geringfügige Beschäftigung sein');
    const above = calculate({ year: 2026, grossMonthly: '400', benefitInKindMonthly: '151.11', region: 'vienna' });
    expect(above.status).toBe('unsupported');
    if (above.status !== 'experimental') expect(above.message).toContain('keine geringfügige Beschäftigung');
    // Benefit within the threshold stays outside the simple marginal model (no amounts).
    const r = calculate(req(2026, '400', { benefitInKindMonthly: '151.10' }));
    expect(r.status).toBe('unsupported');
    expect(r).not.toHaveProperty('monthly');
  });
  it('rejects a malformed benefit below the threshold as invalid', () => {
    expect(calculate({ year: 2026, grossMonthly: '500', benefitInKindMonthly: '1,5', region: 'vienna' }).status).toBe('invalid');
  });
  it('leaves fully insured amounts with a benefit unchanged', () => {
    const r = ok({ year: 2026, grossMonthly: '3500', benefitInKindMonthly: '100', region: 'other' });
    expect(r.employmentType).toBe('full');
    expect(r.breakdown.benefitInKindMonthly).toBe('100.00');
  });
});

describe('prerequisites and rejection without guessing', () => {
  it('requires explicit confirmation and returns no amounts without it', () => {
    for (const year of YEARS_UNDER_TEST) {
      const r = calculate({ year, grossMonthly: '551.10', region: 'vienna' });
      expect(r.status).toBe('unsupported');
      expect(r).not.toHaveProperty('monthly');
      if (r.status === 'experimental') continue;
      expect(r.message).toContain('551,10');
      // No categorical claim: apprentices and § 5 Abs. 3 cases are not marginal at the same amount.
      expect(r.message).toContain(`kann ${year} eine geringfügige Beschäftigung sein`);
      expect(r.message).not.toMatch(/ist \d{4} eine geringfügige Beschäftigung/);
      expect(r.message).toContain('§ 4 Abs. 1 Z 2 ASVG');
      expect(r.message).toContain('§ 5 Abs. 3 ASVG');
    }
  });
  it.each(MARGINAL_FLAGS)('rejects other jobs, incomes or exception cases (%s false)', flag => {
    const r = calculate(req(2027, '400', { marginalEmployment: { ...confirmed, [flag]: false } }));
    expect(r.status).toBe('unsupported');
    expect(r).not.toHaveProperty('monthly');
    if (r.status !== 'experimental') expect(r.message).toContain('§§ 471f ff. ASVG');
  });
  it.each([
    null, true, {}, { ...confirmed, noOtherIncome: 'true' }, { noOtherEmployment: true, noOtherIncome: true },
    { ...confirmed, extra: true }, [confirmed],
  ])('rejects malformed confirmation %j', marginalEmployment => {
    expect(calculate(req(2026, '400', { marginalEmployment: marginalEmployment as unknown as MarginalEmploymentInput })).status).toBe('invalid');
  });
  it('rejects malformed confirmation also above the threshold', () => {
    expect(calculate(req(2026, '3000', { marginalEmployment: { noOtherIncome: true } as unknown as MarginalEmploymentInput })).status).toBe('invalid');
  });
  it.each(['0', '0.00', '-1', '551.101', '1e2', ''])('rejects non-positive or malformed gross %s', grossMonthly => {
    expect(calculate(req(2026, grossMonthly)).status).toBe('invalid');
  });
  it.each([
    ['benefitInKindMonthly', '50', 'Sachbezug'], ['taxAllowanceAnnual', '100', 'Lohnsteuerfreibetrag'],
    ['children', [{ share: '1', under18Months: { from: 1, to: 12 } }], 'Familienbonus'],
    ['soleEarner', { kind: 'single-parent', children: 1 }, 'Alleinverdiener'],
    ['commuter', { type: 'large', distanceKm: 30, daysPerMonth: '11+' }, 'Pendlerpauschale'],
  ] as const)('rejects %s in the simple marginal branch with a reason', (key, value, word) => {
    const r = calculate(req(2026, '400', { [key]: value } as Partial<CalculationRequest>));
    expect(r.status).toBe('unsupported');
    if (r.status !== 'experimental') expect(r.message).toContain(word);
  });
  it('accepts neutral inputs with an explicit note instead of ignoring them', () => {
    const r = ok(req(2027, '400', { employmentStart: 'from-2027-01-01', specialPaymentRollup: true, employmentCategory: 'wage-earner' }));
    expect(r.monthly.net).toBe('400.00');
    expect(r.warnings.join(' ')).toContain('§ 1 Abs. 2 lit. d AlVG');
    expect(r.warnings.join(' ')).toContain('Aufrollung');
    expect(calculate(req(2026, '400', { employmentStart: 'from-2027-01-01' })).status).toBe('invalid');
    expect(calculate(req(2026, '400', { employmentCategory: 'apprentice' as 'salaried' })).status).toBe('invalid');
  });
  it('keeps unknown top-level fields rejected', () => {
    expect(calculate({ ...req(2026, '400'), otherJobs: 0 } as CalculationRequest).status).toBe('invalid');
  });
  it('fails closed if a threshold would ever produce wage tax', () => {
    const p = YEARS[2026] as { marginalThresholdMonthly: string };
    const original = p.marginalThresholdMonthly;
    try {
      p.marginalThresholdMonthly = '2000';
      const r = calculate(req(2026, '1500'));
      expect(r.status).toBe('unsupported');
      expect(r).not.toHaveProperty('monthly');
    } finally { p.marginalThresholdMonthly = original; }
  });
  it('leaves fully insured results unchanged apart from the additive fields', () => {
    const r = ok({ year: 2026, grossMonthly: '3500', region: 'other' });
    expect(r.employmentType).toBe('full');
    expect(r.monthly).toEqual({ gross: '3500.00', socialInsurance: '632.45', incomeTax: '406.72', net: '2460.83' });
    expect(r.sources.some(s => s.url.includes('Paragraf=810'))).toBe(false);
  });
});
