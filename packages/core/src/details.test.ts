// SPDX-License-Identifier: LGPL-3.0-only
// Expected values were hand-derived independently (Python Decimal, half-up) from the
// sources in docs/research-details-2026-2027.md. They document the chosen method and
// are not official acceptance fixtures.
import { describe, it, expect } from 'vitest';
import { Decimal } from 'decimal.js';
import { calculate, STATE_IDS, type CalculationRequest, type ExperimentalResult } from './index.js';
import { YEARS, resolveHousingRate, type HousingRate, type StateId } from './params.js';

const base = { grossMonthly: '3500', region: 'other' as const };
function ok(request: CalculationRequest): ExperimentalResult {
  const r = calculate(request);
  if (r.status !== 'experimental') throw new Error(`${r.status}: ${r.message}`);
  return r;
}
const status = (request: unknown) => calculate(request as CalculationRequest).status;

describe('2027 rule set (BGBl. II 260/2026, BGBl. II 386/2026, BGBl. I 62/2026)', () => {
  it('computes the 2027 standard case with 2027 tariff and traffic credit', () => {
    const r = ok({ year: 2027, ...base });
    expect(r.ruleVersion).toBe('at-2027-0.5.0');
    expect(r.monthly).toEqual({ gross: '3500.00', socialInsurance: '632.45', incomeTax: '396.44', net: '2471.11' });
    expect(r.breakdown.annualTariffTax).toBe('5265.28');
    expect(r.breakdown.annualTaxCredits.traffic).toBe('508.00');
    expect(r.specialPayments.first.incomeTax).toBe('136.95');
    expect(r.specialPayments.second.incomeTax).toBe('174.15');
    expect(r.warnings.some(w => /vorläufig/i.test(w))).toBe(false);
  });
  it('uses the 2027 contribution caps 7.410 monthly and 14.820 for special payments', () => {
    const r = ok({ year: 2027, grossMonthly: '8000', region: 'other' });
    expect(r.breakdown.monthlyContributionBase).toBe('7410.00');
    expect(r.breakdown.monthlySocialInsurance.pension).toBe('759.53');
    expect(r.breakdown.specialInsuranceBases).toEqual(['8000.00', '6820.00']);
  });
  it('requires the employment start for low contribution bases instead of guessing', () => {
    expect(status({ year: 2027, grossMonthly: '2400', region: 'other' })).toBe('invalid');
    expect(status({ year: 2027, grossMonthly: '2751.01', region: 'other' })).toBe('experimental');
  });
  it('applies the transitional ALV scale for employments existing on 31.12.2026', () => {
    const r = ok({ year: 2027, grossMonthly: '2400', region: 'other', employmentStart: 'on-or-before-2026-12-31' });
    expect(r.breakdown.monthlySocialInsurance.unemployment).toBe('36.00');
    expect(r.monthly).toEqual({ gross: '2400.00', socialInsurance: '398.88', incomeTax: '136.51', net: '1864.61' });
    expect(ok({ year: 2027, grossMonthly: '2600', region: 'other', employmentStart: 'on-or-before-2026-12-31' }).monthly.incomeTax).toBe('178.74');
  });
  it.each([
    ['2327', 'on-or-before-2026-12-31', '11.64'], ['2327.01', 'on-or-before-2026-12-31', '34.91'],
    ['2539', 'on-or-before-2026-12-31', '38.09'], ['2539.01', 'on-or-before-2026-12-31', '63.48'],
    ['2751', 'on-or-before-2026-12-31', '68.78'], ['2751.01', 'on-or-before-2026-12-31', '81.15'],
    ['2327', 'from-2027-01-01', '23.27'], ['2539', 'from-2027-01-01', '50.78'], ['2751.01', 'from-2027-01-01', '81.15'],
  ] as const)('ALV 2027 boundary %s (%s)', (grossMonthly, employmentStart, expected) => {
    expect(ok({ year: 2027, grossMonthly, region: 'other', employmentStart }).breakdown.monthlySocialInsurance.unemployment).toBe(expected);
  });
  it.each([
    // Expected values from an independent monthly-form oracle (Python Decimal), see research doc § 3.3.
    ['2327.01', '46.54', '398.40', '114.76'], ['2539', '50.78', '434.69', '167.47'],
  ] as const)('new 2027 employment at %s: statutory reduced band (§ 11 Abs. 6 AMPFG)', (grossMonthly, alv, sv, tax) => {
    const r = ok({ year: 2027, grossMonthly, region: 'other', employmentStart: 'from-2027-01-01' });
    expect(r.breakdown.monthlySocialInsurance.unemployment).toBe(alv);
    expect(r.monthly.socialInsurance).toBe(sv);
    expect(r.monthly.incomeTax).toBe(tax);
  });
  const disputed = (x: ReturnType<typeof calculate>) => x.status === 'unsupported' && x.message.includes('2.539 bis 2.751') && x.message.includes('2 Prozent') && x.message.includes('2,95 Prozent');
  it.each(['2539.01', '2600', '2700', '2751'])('new 2027 employment at %s fails closed in the disputed ALV band (wording 2 %% vs. materials 2,95 %%)', grossMonthly => {
    expect(disputed(calculate({ year: 2027, grossMonthly, region: 'other', employmentStart: 'from-2027-01-01' }))).toBe(true);
  });
  it('fails closed when only the regular base or only the special payment base is in the disputed band', () => {
    // Benefit in kind lifts the regular base into the band while cash stays in the reduced band.
    expect(disputed(calculate({ year: 2027, grossMonthly: '2400', region: 'other', employmentStart: 'from-2027-01-01', benefitInKindMonthly: '200' }))).toBe(true);
    // Regular base above 2 751 (full rate) but the cash special payment of 2 700 lies in the band.
    expect(disputed(calculate({ year: 2027, grossMonthly: '2700', region: 'other', employmentStart: 'from-2027-01-01', benefitInKindMonthly: '100' }))).toBe(true);
  });
  it('keeps all other 2027 ALV cases computable next to the disputed band', () => {
    expect(ok({ year: 2027, grossMonthly: '2600', region: 'other', employmentStart: 'on-or-before-2026-12-31' }).breakdown.monthlySocialInsurance.unemployment).toBe('65.00');
    expect(ok({ year: 2027, grossMonthly: '2751.01', region: 'other', employmentStart: 'from-2027-01-01' }).breakdown.monthlySocialInsurance.unemployment).toBe('81.15');
    expect(ok({ year: 2027, grossMonthly: '2751.01', region: 'other' }).breakdown.monthlySocialInsurance.unemployment).toBe('81.15');
    expect(YEARS[2027].unemployment).toMatchObject({ started: [['2327', '0.01'], ['2539', '0.02'], ['2751', null]] });
    for (const r of [ok({ year: 2027, ...base }), ok({ year: 2027, grossMonthly: '2539', region: 'other', employmentStart: 'from-2027-01-01' })])
      expect(r.warnings.some(w => w.includes('2,95'))).toBe(false);
  });
  it('uses the new ALV scale for employments starting in 2027', () => {
    expect(ok({ year: 2027, grossMonthly: '2400', region: 'other', employmentStart: 'from-2027-01-01' }).monthly)
      .toEqual({ gross: '2400.00', socialInsurance: '410.88', incomeTax: '132.91', net: '1856.21' });
  });
  it('applies the 2027 Vienna housing contribution and 2027 tariff (oracle)', () => {
    const r = ok({ year: 2027, grossMonthly: '3500', region: 'vienna' });
    expect(r.monthly).toEqual({ gross: '3500.00', socialInsurance: '641.20', incomeTax: '393.82', net: '2464.98' });
  });
  it.each([[1, '626.00', '483.08'], [2, '847.00', '464.66']] as const)('2027 sole earner credit with %i children (oracle)', (children, credit, tax) => {
    const r = ok({ year: 2027, grossMonthly: '4000', region: 'other', soleEarner: { kind: 'sole-earner', children } });
    expect(r.breakdown.annualTaxCredits.soleEarner).toBe(credit);
    expect(r.monthly.incomeTax).toBe(tax);
    expect(r.warnings.some(w => w.includes('höchstens 7579 EUR im Jahr 2027'))).toBe(true);
  });
  it('names the single-parent conditions without the partner income limit', () => {
    const r = ok({ year: 2026, ...base, soleEarner: { kind: 'single-parent', children: 1 } });
    expect(r.warnings.some(w => w.startsWith('Alleinerzieherabsetzbetrag (§ 33 Abs. 4 Z 2 EStG)'))).toBe(true);
    expect(r.warnings.some(w => w.includes('7411'))).toBe(false);
  });
  it('applies 25 percent for a child under 18 in 2027 and names the 75/25 conditions (oracle)', () => {
    const r = ok({ year: 2027, ...base, children: [{ share: '0.25', under18Months: { from: 1, to: 12 } }] });
    expect(r.breakdown.familyBonusByMonth[0]).toBe('41.67');
    expect(r.monthly.incomeTax).toBe('354.77');
    expect(r.warnings.some(w => w.startsWith('Familienbonus 75/25'))).toBe(true);
  });
  it.each([
    // annual base = 12 x 1687.60 - 132 - commuter allowance - tax allowance (2027, existing employment, 2000 gross)
    ['large', 61, '1036.20', '15411.00', '873.00'], ['large', 61, '1036.19', '15411.01', '873.00'],
    ['small', 61, '1683.20', '16420.00', '508.00'], ['small', 61, '1683.21', '16419.99', '508.00'],
  ] as const)('2027 increased traffic credit boundary (%s %i km, allowance %s)', (type, distanceKm, taxAllowanceAnnual, annual, traffic) => {
    const r = ok({ year: 2027, grossMonthly: '2000', region: 'other', employmentStart: 'on-or-before-2026-12-31', taxAllowanceAnnual, commuter: { type, distanceKm, daysPerMonth: '11+' } });
    expect(r.breakdown.annualizedTaxableBase).toBe(annual);
    expect(r.breakdown.annualTaxCredits.traffic).toBe(traffic);
  });
  it('phases out the 2027 increased traffic credit without intermediate rounding (oracle)', () => {
    const r = ok({ year: 2027, grossMonthly: '2000', region: 'other', employmentStart: 'on-or-before-2026-12-31', taxAllowanceAnnual: '1000', commuter: { type: 'large', distanceKm: 65, daysPerMonth: '11+' } });
    expect(r.breakdown.annualizedTaxableBase).toBe('15447.20');
    expect(r.breakdown.annualTaxCredits.traffic).toBe('859.90');
    expect(r.monthly.incomeTax).toBe('0.00');
  });
  it('rejects employmentStart for 2026', () => {
    expect(status({ year: 2026, ...base, employmentStart: 'on-or-before-2026-12-31' })).toBe('invalid');
  });
  it('applies 2027 sole earner amounts and Vienna housing contribution', () => {
    const r = ok({ year: 2027, grossMonthly: '4000', region: 'vienna', soleEarner: { kind: 'sole-earner', children: 3 } });
    expect(r.breakdown.annualTaxCredits.soleEarner).toBe('1127.00');
    expect(r.breakdown.monthlySocialInsurance.housing).toBe('30.00');
    expect(r.monthly.incomeTax).toBe('437.33');
  });
  it('allows 75/25 family bonus shares from 2027 only and only with exact cents', () => {
    const r = ok({ year: 2027, ...base, children: [{ share: '0.75', under18Months: { from: 1, to: 12 } }] });
    expect(r.monthly.incomeTax).toBe('271.43');
    expect(r.breakdown.familyBonusByMonth[0]).toBe('125.01');
    expect(status({ year: 2026, ...base, children: [{ share: '0.75', under18Months: { from: 1, to: 12 } }] })).toBe('unsupported');
    expect(status({ year: 2027, ...base, children: [{ share: '0.25', over18Months: { from: 1, to: 12 } }] })).toBe('unsupported');
  });
});

describe('year-specific sources (no citation of another year)', () => {
  // Explicitly documented exceptions: § 2a AMPFG thresholds are valorised from the version of
  // 31.12.2026, the 2027 rules were promulgated in Federal Law Gazettes of 2026, and the Carinthian
  // housing law is cited in its 2027 version as amended by LGBl. Nr. 2/2026.
  const allowed2026In2027 = (s: { title: string; url: string }) =>
    /^BGBl\. (I|II) Nr\. \d+\/2026: /.test(s.title) || s.url.endsWith('Paragraf=2a&FassungVom=2026-12-31')
    || (s.title.includes('idF LGBl. Nr. 2/2026') && s.url.endsWith('FassungVom=2027-01-01'))
    || /Stand 15\.12\.2026, gültig ab 01\.01\.2027/.test(s.title);
  it.each([
    { year: 2027, ...base }, { year: 2027, grossMonthly: '2400', region: 'vienna', employmentStart: 'from-2027-01-01' },
    { year: 2027, grossMonthly: '5000', region: 'tyrol', benefitInKindMonthly: '300', commuter: { type: 'large', distanceKm: 30, daysPerMonth: '11+' }, children: [{ share: '0.75', under18Months: { from: 1, to: 12 } }] },
  ] as CalculationRequest[])('2027 result cites no 2026 version or 2026 title %#', request => {
    const sources = ok(request).sources;
    expect(sources.length).toBeGreaterThan(10);
    const offending = sources.filter(s => !allowed2026In2027(s) && (/2026/.test(s.title) || /FassungVom=2026/.test(s.url)));
    expect(offending).toEqual([]);
    expect(sources.some(s => /FassungVom=2026-01-01/.test(s.url))).toBe(false);
    expect(sources.some(s => s.title.startsWith('EStG § 33') && s.url.endsWith('FassungVom=2027-01-01'))).toBe(true);
  });
  it('2026 result cites no 2027 source and keeps its 2026 references', () => {
    const sources = ok({ year: 2026, ...base }).sources;
    expect(sources.filter(s => /2027/.test(s.title) || /2027/.test(s.url))).toEqual([]);
    expect(sources.some(s => s.title === 'Dachverband: Beitragsrechtliche Werte 2026')).toBe(true);
    expect(sources.some(s => s.url.includes('10007.905054'))).toBe(true);
    expect(new Set(sources.map(s => s.url)).size).toBe(sources.length);
  });
});

describe('Wohnbauförderungsbeitrag per Landesgesetz (WBFG 2018 § 2 Abs. 2)', () => {
  it.each([2026, 2027])('every state is backed by a verified law in %i', year => {
    for (const s of STATE_IDS) {
      expect(YEARS[year].housing[s].rate).toMatch(/^0\.\d+$/);
      expect(YEARS[year].housing[s].url).toContain(`FassungVom=${year}-01-01`);
    }
  });
  it.each([2026, 2027])('explicit states equal "other" except Vienna (%i)', year => {
    const request = (region: StateId | 'other') => ({ year, grossMonthly: '3500', region, employmentStart: undefined });
    const other = ok(request('other'));
    for (const s of STATE_IDS.filter(x => x !== 'vienna')) {
      const r = ok(request(s));
      expect(r.monthly).toEqual(other.monthly);
      expect(r.breakdown.monthlySocialInsurance.housing).toBe('17.50');
    }
    expect(ok(request('vienna')).breakdown.monthlySocialInsurance.housing).toBe('26.25');
  });
  it('resolves "other" only while all eight states share one verified rate', () => {
    const verified = YEARS[2027].housing;
    expect(resolveHousingRate(verified, 'other')).toEqual({ rate: '0.005' });
    const unverified: Record<StateId, HousingRate> = { ...verified, tyrol: { ...verified.tyrol, rate: null } };
    expect(resolveHousingRate(unverified, 'other')).toHaveProperty('error');
    expect(resolveHousingRate(unverified, 'tyrol')).toHaveProperty('error');
    expect(resolveHousingRate(unverified, 'salzburg')).toEqual({ rate: '0.005' });
    const differing: Record<StateId, HousingRate> = { ...verified, styria: { ...verified.styria, rate: '0.006' } };
    expect(resolveHousingRate(differing, 'other')).toHaveProperty('error');
  });
  it('rejects unknown regions', () => {
    for (const region of ['Wien', 'austria', '', 5]) expect(status({ year: 2027, grossMonthly: '3500', region })).toBe('invalid');
  });
});

describe('detail fields 2026', () => {
  it('keeps the standard case unchanged when no details are given', () => {
    const r = ok({ year: 2026, ...base });
    expect(r.monthly).toEqual({ gross: '3500.00', socialInsurance: '632.45', incomeTax: '406.72', net: '2460.83' });
    expect(r.monthlyVaries).toBe(false);
    expect(r.monthlyPeriods).toHaveLength(1);
    expect(r.warnings).toContain('Keine Kinder, Pendlerbegünstigungen, Sachbezüge, Freibeträge, Mehrfachbeschäftigung, Altersausnahmen oder sonstigen Sonderfälle.');
  });
  it.each([['1', '240.04'], ['0.5', '323.38']] as const)('family bonus share %s for a child under 18', (share, tax) => {
    const r = ok({ year: 2026, ...base, children: [{ share, under18Months: { from: 1, to: 12 } }] });
    expect(r.monthly.incomeTax).toBe(tax);
    expect(new Decimal(r.annual.incomeTax).toFixed(2)).toBe(new Decimal(tax).mul(12).plus('136.95').plus('174.15').toFixed(2));
  });
  it('splits months at the 18th birthday without duplicating annual amounts', () => {
    const r = ok({ year: 2026, ...base, children: [{ share: '1', under18Months: { from: 1, to: 5 }, over18Months: { from: 6, to: 12 } }] });
    expect(r.monthlyVaries).toBe(true);
    expect(r.monthlyPeriods.map(p => [p.months, p.amounts.incomeTax, p.familyBonus])).toEqual([
      [[1, 2, 3, 4, 5], '240.04', '166.68'], [[6, 7, 8, 9, 10, 11, 12], '348.38', '58.34'],
    ]);
    expect(r.monthly.incomeTax).toBe('348.38');
    expect(r.annual.incomeTax).toBe(new Decimal('240.04').mul(5).plus(new Decimal('348.38').mul(7)).plus('136.95').plus('174.15').toFixed(2));
  });
  it('limits the family bonus to the tax and never produces negative wage tax', () => {
    const child = { share: '1' as const, under18Months: { from: 1, to: 12 } };
    const r = ok({ year: 2026, grossMonthly: '2000', region: 'other', children: [child, child, child] });
    expect(r.monthly.incomeTax).toBe('0.00');
    expect(r.breakdown.familyBonusByMonth[0]).toBe('500.04');
  });
  it('treats months without entitlement as months without family bonus', () => {
    const r = ok({ year: 2026, ...base, children: [{ share: '1', under18Months: { from: 9, to: 12 } }] });
    expect(r.monthlyPeriods.map(p => p.months.length)).toEqual([8, 4]);
    expect(r.monthly.incomeTax).toBe('406.72');
  });
  it('ties of the representative month keep the earliest month (documented)', () => {
    const r = ok({ year: 2026, ...base, children: [{ share: '1', under18Months: { from: 7, to: 12 } }] });
    expect(r.monthlyPeriods.map(p => p.months.length)).toEqual([6, 6]);
    expect(r.monthly.incomeTax).toBe('406.72');
    expect(r.monthlyVaries).toBe(true);
  });
  it('reports monthlyVaries from payable amounts, not from the family bonus component', () => {
    const child = (from: number) => ({ share: '1' as const, under18Months: { from, to: 12 } });
    const r = ok({ year: 2026, grossMonthly: '2000', region: 'other', children: [child(1), child(7)] });
    expect(r.monthlyPeriods.map(p => p.familyBonus)).toEqual(['166.68', '333.36']);
    expect(r.monthlyPeriods.every(p => p.amounts.incomeTax === '0.00')).toBe(true);
    expect(r.monthlyVaries).toBe(false);
    expect(r.warnings.some(w => w.startsWith('Die Monatsbeträge unterscheiden sich'))).toBe(false);
    expect(r.warnings.some(w => w.startsWith('Der Familienbonus Plus ist nicht in allen Monaten gleich hoch'))).toBe(true);
    const varying = ok({ year: 2026, ...base, children: [child(9)] });
    expect(varying.monthlyVaries).toBe(true);
    expect(varying.warnings.some(w => w.startsWith('Die Monatsbeträge unterscheiden sich'))).toBe(true);
  });
  it('shows a negative cash net with a large benefit in kind and explains it', () => {
    const r = ok({ year: 2027, grossMonthly: '7500', region: 'other', benefitInKindMonthly: '50000' });
    expect(new Decimal(r.monthly.net).lt(0)).toBe(true);
    expect(new Decimal(r.annual.net).lt(0)).toBe(true);
    expect(r.warnings.some(w => w.startsWith('Netto negativ') && w.includes('§ 78 Abs. 4 EStG'))).toBe(true);
    // Value reported by the independent review (2026), unchanged by the warning.
    const r2026 = ok({ year: 2026, grossMonthly: '7500', region: 'other', benefitInKindMonthly: '50000' });
    expect(r2026.monthly.net).toBe('-20472.70');
    expect(r2026.warnings.some(w => w.startsWith('Netto negativ'))).toBe(true);
    expect(ok({ year: 2026, ...base, benefitInKindMonthly: '500' }).warnings.some(w => w.startsWith('Netto negativ'))).toBe(false);
  });
  it('names the 2027 conditions for a full family bonus share', () => {
    const full = (year: number, share: '1' | '0.5') => ok({ year, ...base, children: [{ share, under18Months: { from: 1, to: 12 } }] })
      .warnings.some(w => w.startsWith('Familienbonus zur Gänze (Anteil 1) 2027') && w.includes('lit. c') && w.includes('§ 129 Abs. 6 Z 5'));
    expect(full(2027, '1')).toBe(true);
    expect(full(2027, '0.5')).toBe(false);
    expect(full(2026, '1')).toBe(false);
    expect(ok({ year: 2027, ...base, children: [{ share: '1', under18Months: { from: 1, to: 12 } }] }).monthly.incomeTax)
      .toBe(ok({ year: 2027, ...base, children: [{ share: '0.5', under18Months: { from: 1, to: 12 } }, { share: '0.5', under18Months: { from: 1, to: 12 } }] }).monthly.incomeTax);
  });
  it('applies the small commuter allowance, commuter euro and traffic credit', () => {
    const r = ok({ year: 2026, ...base, commuter: { type: 'small', distanceKm: 30, daysPerMonth: '11+' } });
    expect(r.breakdown.annualDeductions.commuterAllowance).toBe('696.00');
    expect(r.breakdown.annualTaxCredits.commuterEuro).toBe('180.00');
    expect(r.monthly.incomeTax).toBe('374.32');
    expect(r.specialPayments).toEqual(ok({ year: 2026, ...base }).specialPayments);
  });
  it('applies two thirds for 8 to 10 days', () => {
    const r = ok({ year: 2026, ...base, commuter: { type: 'large', distanceKm: 45, daysPerMonth: '8-10' } });
    expect(r.breakdown.annualDeductions.commuterAllowance).toBe('1712.00');
    expect(r.breakdown.annualTaxCredits.commuterEuro).toBe('180.00');
    expect(r.monthly.incomeTax).toBe('348.92');
  });
  it.each([
    ['small', 20, '696.00'], ['small', 40, '696.00'], ['small', 41, '1356.00'], ['small', 61, '2016.00'],
    ['large', 2, '372.00'], ['large', 20, '372.00'], ['large', 21, '1476.00'], ['large', 60, '2568.00'], ['large', 61, '3672.00'],
  ] as const)('commuter band %s %i km', (type, distanceKm, expected) => {
    expect(ok({ year: 2026, ...base, commuter: { type, distanceKm, daysPerMonth: '11+' } }).breakdown.annualDeductions.commuterAllowance).toBe(expected);
  });
  it('phases out the increased traffic credit between 15.069 and 16.056', () => {
    const r = ok({ year: 2026, grossMonthly: '2000', region: 'other', taxAllowanceAnnual: '1000', commuter: { type: 'large', distanceKm: 65, daysPerMonth: '11+' } });
    expect(r.breakdown.annualizedTaxableBase).toBe('15567.20');
    expect(r.breakdown.annualTaxCredits.traffic).toBe('672.80');
    expect(r.monthly.incomeTax).toBe('0.00');
  });
  it('deducts the annual tax allowance only from regular pay', () => {
    const r = ok({ year: 2026, ...base, taxAllowanceAnnual: '1200' });
    expect(r.monthly.incomeTax).toBe('376.72');
    expect(r.specialPayments).toEqual(ok({ year: 2026, ...base }).specialPayments);
    expect(status({ year: 2026, ...base, taxAllowanceAnnual: '89.99' })).toBe('invalid');
    expect(status({ year: 2026, ...base, taxAllowanceAnnual: '0' })).toBe('experimental');
  });
  it('treats benefit in kind as contributory and taxable but not paid out', () => {
    const r = ok({ year: 2026, ...base, benefitInKindMonthly: '500' });
    expect(r.breakdown.monthlyContributionBase).toBe('4000.00');
    expect(r.monthly).toEqual({ gross: '3500.00', socialInsurance: '722.80', incomeTax: '552.41', net: '2224.79' });
    expect(r.specialPayments).toEqual(ok({ year: 2026, ...base }).specialPayments);
  });
  it('judges the ALV scale for special payments on the cash payment alone', () => {
    const r = ok({ year: 2026, grossMonthly: '2200', region: 'other', benefitInKindMonthly: '300' });
    expect(r.breakdown.monthlySocialInsurance.unemployment).toBe('50.00');
    expect(r.specialPayments.first.socialInsurance).toBe('310.64');
  });
  it('rejects cases where ASVG § 53 Abs. 1 would cap the employee share', () => {
    expect(status({ year: 2026, grossMonthly: '2000', region: 'other', benefitInKindMonthly: '1000' })).toBe('unsupported');
  });
  it('accepts both employment categories with identical results', () => {
    expect(ok({ year: 2026, ...base, employmentCategory: 'wage-earner' }).monthly).toEqual(ok({ year: 2026, ...base, employmentCategory: 'salaried' }).monthly);
    expect(status({ year: 2026, ...base, employmentCategory: 'apprentice' })).toBe('invalid');
  });
  it.each([
    { children: [{ share: '1', under18Months: { from: 1, to: 12 }, age: 5 }] },
    { children: [{ share: '1' }] },
    { children: [{ share: '1', under18Months: { from: 6, to: 12 }, over18Months: { from: 1, to: 5 } }] },
    { children: [{ share: '1', under18Months: { from: 0, to: 12 } }] },
    { children: [{ share: 1, under18Months: { from: 1, to: 12 } }] },
    { soleEarner: { kind: 'sole-earner', children: 0 } },
    { soleEarner: { kind: 'other', children: 1 } },
    { commuter: { type: 'small', distanceKm: 19, daysPerMonth: '11+' } },
    { commuter: { type: 'large', distanceKm: 1, daysPerMonth: '11+' } },
    { commuter: { type: 'small', distanceKm: 25.5, daysPerMonth: '11+' } },
    { commuter: { type: 'small', distanceKm: 25, daysPerMonth: '3' } },
    { benefitInKindMonthly: '-1' },
    { benefitInKindMonthly: 100 },
    { taxAllowanceAnnual: '1e3' },
  ])('rejects malformed or unknown detail input %#', extra => {
    expect(status({ year: 2026, ...base, ...extra })).toBe('invalid');
  });
  it('maintains monetary invariants across periods and special payments', () => {
    const requests: CalculationRequest[] = [
      { year: 2026, grossMonthly: '4321.09', region: 'vienna', benefitInKindMonthly: '250', taxAllowanceAnnual: '900', commuter: { type: 'small', distanceKm: 55, daysPerMonth: '4-7' }, children: [{ share: '0.5', under18Months: { from: 1, to: 3 }, over18Months: { from: 4, to: 12 } }], soleEarner: { kind: 'single-parent', children: 2 } },
      { year: 2027, grossMonthly: '2300', region: 'other', employmentStart: 'on-or-before-2026-12-31', children: [{ share: '0.25', under18Months: { from: 2, to: 11 } }] },
    ];
    for (const request of requests) {
      const r = ok(request);
      for (const key of ['gross', 'socialInsurance', 'incomeTax', 'net'] as const) {
        const months = r.monthlyPeriods.reduce((sum, p) => sum.plus(new Decimal(p.amounts[key]).mul(p.months.length)), new Decimal(0));
        expect(months.plus(r.specialPayments.first[key]).plus(r.specialPayments.second[key]).toFixed(2)).toBe(r.annual[key]);
      }
      expect(r.monthlyPeriods.flatMap(p => p.months).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    }
  });
});
