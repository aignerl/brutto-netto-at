// SPDX-License-Identifier: LGPL-3.0-only
import { Decimal as DecimalBase } from 'decimal.js';
import { YEARS, STATE_IDS, resolveHousingRate, type Band, type FamilyBonusShare, type StateId, type YearParameters } from './params.js';
export type { FamilyBonusShare, StateId } from './params.js';
export { STATE_IDS } from './params.js';

// Isolated constructor: consumer rounding/precision settings cannot alter payroll.
const D = DecimalBase.clone({ precision: 40, rounding: DecimalBase.ROUND_HALF_UP });
type Dec = DecimalBase;

export interface MonthRange { from: number; to: number }
/** One child with Familienbonus Plus (§ 33 Abs. 3a, § 129 EStG). Months are calendar months 1 to 12. */
export interface ChildInput {
  /** Share declared to the employer. 0.75 and 0.25 exist from 2027 only. */
  share: FamilyBonusShare;
  /** Months with entitlement up to and including the month of the 18th birthday. */
  under18Months?: MonthRange;
  /** Months with entitlement after the month of the 18th birthday. */
  over18Months?: MonthRange;
}
/** Alleinverdiener- or Alleinerzieherabsetzbetrag (§ 33 Abs. 4 Z 1 or Z 2 EStG). */
export interface SoleEarnerInput { kind: 'sole-earner' | 'single-parent'; children: number }
/** Pendlerpauschale and Pendlereuro, identical in all twelve months. */
export interface CommuterInput {
  /** small: public transport reasonable (lit. c); large: not reasonable (lit. d). */
  type: 'small' | 'large';
  /** One-way distance in whole kilometres as determined for the employer declaration. */
  distanceKm: number;
  /** Commuting days per calendar month (§ 16 Abs. 1 Z 6 lit. e). */
  daysPerMonth: '11+' | '8-10' | '4-7';
}
export interface CalculationRequest {
  year: number;
  /** Monthly gross cash pay; the 13th and 14th payment equal this amount. */
  grossMonthly: string;
  /**
   * Federal state of the place of employment (not residence). 'other' means any state except
   * Vienna and is accepted only while all eight states have the same verified housing rate.
   */
  region: StateId | 'other';
  /** Salaried employees and wage earners have identical employee rates; apprentices are not supported. */
  employmentCategory?: 'salaried' | 'wage-earner';
  /** Monthly benefit in kind (Sachbezug) already valued; taxable and contributory, not paid out. */
  benefitInKindMonthly?: string;
  /** Annual amount from the Freibetragsbescheid notice (§ 63 EStG), at least 90 EUR. */
  taxAllowanceAnnual?: string;
  children?: ChildInput[];
  soleEarner?: SoleEarnerInput;
  commuter?: CommuterInput;
  /**
   * 2027 only (AMPFG § 11 Abs. 6): 'on-or-before-2026-12-31' = employment in force ("aufrecht") on
   * 31 Dec 2026; 'from-2027-01-01' = employment beginning after 31 Dec 2026. The full-year model
   * implies a start on 1 Jan 2027 for the latter.
   */
  employmentStart?: 'on-or-before-2026-12-31' | 'from-2027-01-01';
  /** Model the employer's optional recalculation on the last special payment (§ 77 Abs. 4 EStG). */
  specialPaymentRollup?: boolean;
}
export interface Amounts { gross: string; socialInsurance: string; incomeTax: string; net: string }
export interface MonthlyPeriod { months: number[]; amounts: Amounts; familyBonus: string }
export interface ExperimentalResult {
  status: 'experimental'; year: number; ruleVersion: string; currency: 'EUR';
  /**
   * Regular month. If payable amounts differ between months (see monthlyVaries), the amount paid
   * in most months; on a tie the amount of the earliest calendar month.
   */
  monthly: Amounts; specialPayments: { first: Amounts; second: Amounts }; annual: Amounts;
  /** True only if the payable monthly amounts differ, not merely the family bonus component. */
  monthlyVaries: boolean;
  /** Calendar months with identical amounts and identical family bonus. */
  monthlyPeriods: MonthlyPeriod[];
  warnings: string[]; sources: { title: string; url: string }[];
  breakdown: {
    monthlySocialInsurance: Record<string, string>; monthlyTaxableBase: string; annualizedTaxableBase: string;
    specialInsuranceBases: [string, string]; specialTaxBases: [string, string];
    benefitInKindMonthly: string; monthlyContributionBase: string;
    annualDeductions: { advertisingFlatRate: string; commuterAllowance: string; taxAllowance: string };
    annualTaxCredits: { traffic: string; soleEarner: string; commuterEuro: string };
    annualTariffTax: string;
    familyBonusByMonth: string[]; incomeTaxByMonth: string[];
  };
}
export interface Failure { status: 'unsupported' | 'invalid'; year: number; message: string }
export type CalculationResult = ExperimentalResult | Failure;

const money = (x: Dec) => x.toDecimalPlaces(2).toFixed(2);
const rounded = (x: Dec) => x.toDecimalPlaces(2);
const positive = (x: Dec) => D.max(0, x);
const AMOUNT = /^\d{1,8}(\.\d{1,2})?$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const onlyKeys = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).every(k => keys.includes(k));
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

// Sources are year-specific and live exclusively in params.ts (no 2026 citation for other years).
const BASE_WARNINGS = [
  'Experimentell. Keine unabhängige fachliche Freigabe und kein Ersatz für eine Lohnabrechnung.',
  'Nur ganzjährig vollversicherte Arbeitnehmer unter 60 mit zwölf gleichen Monatsgehältern und zwei gleich hohen, getrennt ausgezahlten Sonderzahlungen.',
];
const NO_DETAILS_WARNING = 'Keine Kinder, Pendlerbegünstigungen, Sachbezüge, Freibeträge, Mehrfachbeschäftigung, Altersausnahmen oder sonstigen Sonderfälle.';
const DETAILS_WARNING = 'Keine Mehrfachbeschäftigung, Lehrverhältnisse, Altersausnahmen, Dienstgeberkosten oder sonstigen Sonderfälle. Kinder, Pendlerbegünstigungen, Sachbezug und Freibetrag nur im Umfang der übergebenen Angaben.';
const TAIL_WARNINGS = [
  'Jahreswerte sind die Summe modellierter Abrechnungen, nicht das Ergebnis einer Arbeitnehmerveranlagung. SV-Rückerstattung und Zuschlag zum Verkehrsabsetzbetrag nicht enthalten.',
  'E-card-Serviceentgelt und weitere individuelle Abzüge nicht enthalten. Beschäftigungsort, nicht Wohnort, bestimmt den Wohnbauförderungsbeitrag.',
];
export const GROSS_MONTHLY_RANGE = Object.freeze({ min: '551.11', max: '12500' });
const REQUEST_KEYS = ['year', 'grossMonthly', 'region', 'employmentCategory', 'benefitInKindMonthly', 'taxAllowanceAnnual', 'children', 'soleEarner', 'commuter', 'employmentStart', 'specialPaymentRollup'];
const DETAIL_KEYS = REQUEST_KEYS.slice(3);

class Reject extends Error { constructor(readonly status: Failure['status'], message: string) { super(message); } }
const invalid = (m: string): never => { throw new Reject('invalid', m); };
const unsupported = (m: string): never => { throw new Reject('unsupported', m); };

function optionalAmount(value: unknown, label: string): Dec {
  if (value === undefined) return new D(0);
  if (typeof value !== 'string' || !AMOUNT.test(value)) return invalid(`${label}: nicht negativer Dezimalbetrag mit höchstens zwei Nachkommastellen erforderlich.`);
  return new D(value);
}

function monthRange(value: unknown, label: string): MonthRange | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value) || !onlyKeys(value, ['from', 'to']) || !isInt(value.from, 1, 12) || !isInt(value.to, 1, 12) || value.from > value.to)
    return invalid(`${label}: Monatsbereich mit ganzen Zahlen 1 bis 12 und from <= to erforderlich.`);
  return { from: value.from, to: value.to };
}
const inRange = (r: MonthRange | undefined, m: number) => !!r && m >= r.from && m <= r.to;

/** Family bonus per calendar month (index 0 = January), before the limit to tariff tax. */
function familyBonusByMonth(raw: unknown, p: YearParameters): Dec[] {
  const months = Array.from({ length: 12 }, () => new D(0));
  if (raw === undefined) return months;
  if (!Array.isArray(raw) || raw.length > 20) return invalid('children: Liste mit höchstens 20 Kindern erforderlich.');
  raw.forEach((child: unknown, i) => {
    const label = `children[${i}]`;
    if (!isRecord(child) || !onlyKeys(child, ['share', 'under18Months', 'over18Months'])) return invalid(`${label}: nicht unterstützte Felder.`);
    if (typeof child.share !== 'string' || !['1', '0.5', '0.75', '0.25'].includes(child.share)) return invalid(`${label}.share: 1, 0.5, 0.75 oder 0.25 erforderlich.`);
    const share = child.share as FamilyBonusShare;
    if (!p.familyBonusShares.includes(share)) return unsupported(`${label}: Aufteilung ${share} ist ${p.year} in der Lohnverrechnung nicht vorgesehen (§ 129 Abs. 2 Z 4 EStG).`);
    const under = monthRange(child.under18Months, `${label}.under18Months`);
    const over = monthRange(child.over18Months, `${label}.over18Months`);
    if (!under && !over) return invalid(`${label}: mindestens ein Monatsbereich mit Anspruch erforderlich.`);
    if (under && over && over.from <= under.to) return invalid(`${label}: Monate nach Vollendung des 18. Lebensjahres müssen nach den Monaten davor liegen.`);
    if (over && (share === '0.75' || share === '0.25')) return unsupported(`${label}: 75/25-Aufteilung für Monate nach Vollendung des 18. Lebensjahres ergibt keine centgenauen Monatsbeträge; Rundung nicht amtlich belegt.`);
    for (let m = 1; m <= 12; m++) {
      const rate = inRange(under, m) ? p.familyBonus.under18 : inRange(over, m) ? p.familyBonus.over18 : null;
      if (rate) months[m - 1] = months[m - 1].plus(new D(rate).mul(share));
    }
  });
  return months;
}

function soleEarnerCredit(raw: unknown, p: YearParameters): Dec {
  if (raw === undefined) return new D(0);
  if (!isRecord(raw) || !onlyKeys(raw, ['kind', 'children']) || (raw.kind !== 'sole-earner' && raw.kind !== 'single-parent') || !isInt(raw.children, 1, 20))
    return invalid('soleEarner: kind sole-earner oder single-parent und Kinderanzahl 1 bis 20 erforderlich.');
  const c = p.soleEarnerCredit, n = raw.children;
  return n === 1 ? new D(c.one) : new D(c.two).plus(new D(c.each).mul(n - 2));
}

function commuter(raw: unknown, p: YearParameters): { allowance: Dec; euro: Dec; entitled: boolean } {
  if (raw === undefined) return { allowance: new D(0), euro: new D(0), entitled: false };
  if (!isRecord(raw) || !onlyKeys(raw, ['type', 'distanceKm', 'daysPerMonth']) || (raw.type !== 'small' && raw.type !== 'large')
    || !isInt(raw.distanceKm, 1, 1000) || typeof raw.daysPerMonth !== 'string' || !['11+', '8-10', '4-7'].includes(raw.daysPerMonth))
    return invalid('commuter: type small oder large, ganze Kilometer 1 bis 1000 und daysPerMonth 11+, 8-10 oder 4-7 erforderlich.');
  const km = raw.distanceKm;
  const table = p.commuterAllowance[raw.type];
  const row = table.find(([lower, upper], i) => (i === 0 ? km >= lower : km > lower) && (upper === null || km <= upper));
  if (!row) return invalid(`commuter: Bei ${raw.type === 'small' ? 'zumutbarem Massenverkehrsmittel besteht erst ab 20 km' : 'unzumutbarem Massenverkehrsmittel besteht erst ab 2 km'} Anspruch auf ein Pendlerpauschale.`);
  const fraction = raw.daysPerMonth === '11+' ? new D(1) : raw.daysPerMonth === '8-10' ? new D(2).div(3) : new D(1).div(3);
  // All statutory amounts and 6 EUR x km are divisible by three: results are exact cents.
  return { allowance: new D(row[2]).mul(fraction).toDecimalPlaces(2), euro: new D(p.commuterEuroPerKm).mul(km).mul(fraction).toDecimalPlaces(2), entitled: true };
}

function rateFor(bands: readonly Band[], top: string, base: Dec, unresolved = 'Arbeitslosenversicherung: Der Beitragssatz für diese Beitragsgrundlage ist nicht eindeutig belegt. Kein Ergebnis.'): string {
  for (const [upper, rate] of bands) if (base.lte(upper)) return rate ?? unsupported(unresolved);
  return top;
}
function unemploymentRate(p: YearParameters, base: Dec, start: CalculationRequest['employmentStart']): string {
  const s = p.unemployment;
  if (s.kind === 'single') return rateFor(s.bands, s.top, base);
  if (base.gt(s.decisionLimit)) return s.top;
  if (start === undefined) return invalid(`Für ${p.year} ist employmentStart anzugeben, weil die Arbeitslosenversicherung bei Beitragsgrundlagen bis ${s.decisionLimit} EUR vom Beginn des Dienstverhältnisses abhängt.`);
  return rateFor(start === 'on-or-before-2026-12-31' ? s.existing : s.started, s.top, base, s.unresolvedMessage);
}

function tariff(p: YearParameters, income: Dec): Dec {
  let tax = new D(0), previous = new D(0);
  for (const [upper, rate] of p.taxBands) { tax = tax.plus(positive(D.min(income, upper).minus(previous)).mul(rate)); previous = new D(upper); }
  return tax.plus(positive(income.minus(previous)).mul(p.topRate));
}

function trafficCredit(p: YearParameters, income: Dec, commuterEntitled: boolean): Dec {
  const base = new D(p.trafficCredit);
  if (!commuterEntitled) return base;
  const { amount, fullUpTo, phaseOutEnd } = p.increasedTrafficCredit;
  if (income.lte(fullUpTo)) return new D(amount);
  if (income.gte(phaseOutEnd)) return base;
  // § 33 Abs. 5 Z 2: "gleichmäßig einschleifend"; no intermediate rounding (documented decision).
  return new D(amount).minus(new D(amount).minus(base).mul(income.minus(fullUpTo)).div(new D(phaseOutEnd).minus(fullUpTo)));
}

function compute(request: CalculationRequest, p: YearParameters): ExperimentalResult {
  const r = request as unknown as Record<string, unknown>;
  if (r.employmentCategory !== undefined && r.employmentCategory !== 'salaried' && r.employmentCategory !== 'wage-earner')
    invalid('employmentCategory: salaried oder wage-earner. Lehrverhältnisse werden nicht unterstützt.');
  if (r.employmentStart !== undefined) {
    if (p.unemployment.kind !== 'by-start') invalid(`employmentStart ist nur für 2027 vorgesehen.`);
    if (r.employmentStart !== 'on-or-before-2026-12-31' && r.employmentStart !== 'from-2027-01-01') invalid('employmentStart: on-or-before-2026-12-31 oder from-2027-01-01.');
  }
  const gross = new D(request.grossMonthly);
  const benefit = optionalAmount(r.benefitInKindMonthly, 'benefitInKindMonthly');
  const allowance = optionalAmount(r.taxAllowanceAnnual, 'taxAllowanceAnnual');
  if (allowance.gt(0) && allowance.lt(p.minTaxAllowance)) invalid(`taxAllowanceAnnual: Freibetragsbescheide werden erst ab ${p.minTaxAllowance} EUR jährlich erlassen (§ 63 Abs. 1 EStG).`);
  const bonus = familyBonusByMonth(r.children, p);
  const soleEarner = soleEarnerCredit(r.soleEarner, p);
  const commute = commuter(r.commuter, p);
  const start = request.employmentStart;

  // Social insurance, regular month. Benefit in kind is contributory pay (ASVG § 49 Abs. 1).
  const contributionPay = gross.plus(benefit);
  const insuranceBase = D.min(contributionPay, p.insuranceCapMonthly);
  const alv = unemploymentRate(p, contributionPay, start);
  const housing = resolveHousingRate(p.housing, request.region);
  if ('error' in housing) unsupported(housing.error);
  const rates: Record<string, string> = { health: p.health, pension: p.pension, unemployment: alv, chamber: p.chamber, housing: (housing as { rate: string }).rate };
  const components = Object.fromEntries(Object.entries(rates).map(([k, rate]) => [k, rounded(insuranceBase.mul(rate))])) as Record<string, Dec>;
  const general = components.health.plus(components.pension).plus(components.unemployment);
  if (general.gt(gross.mul('0.2'))) unsupported('Die Dienstnehmeranteile zu KV, PV und ALV übersteigen 20 Prozent der Geldbezüge (§ 53 Abs. 1 ASVG). Diese Begrenzung ist noch nicht implementiert.');
  const sv = Object.values(components).reduce((a, b) => a.plus(b), new D(0));

  // Regular income tax per § 66 EStG, annualised with factor 12.
  const annualBase = positive(contributionPay.minus(sv).mul(12).minus(p.advertisingFlatRate).minus(commute.allowance).minus(allowance));
  const tariffTax = tariff(p, annualBase);
  const traffic = trafficCredit(p, annualBase, commute.entitled);
  const yearlyCredits = traffic.plus(soleEarner).plus(commute.euro);
  const taxByMonth = bonus.map(fb => rounded(positive(tariffTax.minus(fb.mul(12)).minus(yearlyCredits)).div(12)));

  // With 12 identical regular amounts, gross annual sixth is twice regular contributory pay.
  const sixth = contributionPay.mul(2);
  const exempt = sixth.lte(p.special.sixthExemption);
  if (request.specialPaymentRollup === true && sixth.gt(25000)) unsupported('Die Sonderzahlungsaufrollung wird nur bis zu einem Jahressechstel von 25.000 EUR modelliert.');
  const cap = new D(p.insuranceCapSpecialAnnual);
  const firstBase = D.min(gross, cap), secondBase = D.min(gross, positive(cap.minus(firstBase)));
  const specialAlv = unemploymentRate(p, gross, start);
  const specialSv = (base: Dec) => rounded(base.mul(p.health)).plus(rounded(base.mul(p.pension))).plus(rounded(base.mul(specialAlv)));
  const sv1 = specialSv(firstBase), sv2 = specialSv(secondBase);
  const base1 = gross.minus(sv1), base2 = gross.minus(sv2);
  const free = new D(p.special.allowance);
  const tax1 = exempt ? new D(0) : rounded(positive(base1.minus(free)).mul(p.special.rate));
  const ordinaryTax2 = exempt ? new D(0) : rounded(positive(base2.minus(positive(free.minus(base1)))).mul(p.special.rate));
  const totalBase = base1.plus(base2);
  const normalTotalTax = positive(totalBase.minus(free)).mul(p.special.rate);
  const cappedTotalTax = positive(totalBase.minus(p.special.rollupBaseFloor)).mul('0.30');
  const rollupTax = rounded(cappedTotalTax);
  // Compare before rounding so the sum of two rounded withholdings cannot trigger the cap.
  const beneficialRollup = !exempt && cappedTotalTax.lt(normalTotalTax) && rollupTax.lt(tax1.plus(ordinaryTax2));
  // Attribute the recalculation, including any refund, to the last special payment.
  const tax2 = request.specialPaymentRollup && beneficialRollup ? rollupTax.minus(tax1) : ordinaryTax2;

  const amounts = (g: Dec, s: Dec, t: Dec): Amounts => ({ gross: money(g), socialInsurance: money(s), incomeTax: money(t), net: money(g.minus(s).minus(t)) });
  const periods: MonthlyPeriod[] = [];
  taxByMonth.forEach((tax, i) => {
    const existing = periods.find(x => x.amounts.incomeTax === money(tax) && x.familyBonus === money(bonus[i]));
    if (existing) existing.months.push(i + 1);
    else periods.push({ months: [i + 1], amounts: amounts(gross, sv, tax), familyBonus: money(bonus[i]) });
  });
  // Payable amounts differ only through the wage tax (gross and SV are constant). Group by it so a
  // family bonus that no longer reduces a zero tax does not count as a varying month.
  const monthsByTax = new Map<string, number>();
  taxByMonth.forEach(t => monthsByTax.set(money(t), (monthsByTax.get(money(t)) ?? 0) + 1));
  let representativeTax = money(taxByMonth[0]);
  // Map keeps first-occurrence order and only a strictly larger count wins: ties keep the earliest month.
  for (const [tax, count] of monthsByTax) if (count > (monthsByTax.get(representativeTax) ?? 0)) representativeTax = tax;
  const monthlyVaries = monthsByTax.size > 1;
  const annualTax = taxByMonth.reduce((a, b) => a.plus(b), new D(0)).plus(tax1).plus(tax2);

  const usesDetails = DETAIL_KEYS.some(k => k === 'specialPaymentRollup' ? request.specialPaymentRollup === true : r[k] !== undefined);
  const warnings = [...BASE_WARNINGS, usesDetails ? DETAILS_WARNING : NO_DETAILS_WARNING, ...TAIL_WARNINGS, ...p.warnings];
  if (!tax2.eq(ordinaryTax2)) warnings.push('Die freiwillige Aufrollung (§ 77 Abs. 4 EStG) reduziert die Lohnsteuer auf Sonderzahlungen. Eine Erstattung wird beim 14. Bezug ausgewiesen.');
  else if (!request.specialPaymentRollup && beneficialRollup) warnings.push('Ohne freiwillige Aufrollung durch den Arbeitgeber (§ 77 Abs. 4 EStG). Für eine Vergleichsrechnung kann sie unter „Weitere Faktoren“ aktiviert werden.');
  else if (request.specialPaymentRollup) warnings.push('Die freiwillige Aufrollung (§ 77 Abs. 4 EStG) ändert die Lohnsteuer auf Sonderzahlungen in diesem Fall nicht.');
  if (monthlyVaries) warnings.push('Die Monatsbeträge unterscheiden sich wegen des Familienbonus Plus. "monthly" zeigt den häufigsten Monatswert (bei Gleichstand den des früheren Monats); alle Monate stehen in monthlyPeriods, der Jahreswert summiert sie.');
  else if (periods.length > 1) warnings.push('Der Familienbonus Plus ist nicht in allen Monaten gleich hoch, die Auszahlung ändert sich dadurch aber nicht, weil die Lohnsteuer bereits ohne ihn bzw. in allen Monaten 0,00 EUR beträgt. Ein nicht ausgeschöpfter Familienbonus wird im Lohnsteuerabzug nicht erstattet.');
  if (benefit.gt(0)) warnings.push('Sachbezug erhöht Sozialversicherung und Lohnsteuer, wird aber nicht ausgezahlt. Brutto und Netto sind Geldbeträge. Sonderzahlungen ohne Sachbezugsanteil.');
  if (commute.entitled) warnings.push('Pendlerpauschale und Pendlereuro ganzjährig gleich angenommen. Kein Anspruch bei arbeitgebereigenem Kfz für den Arbeitsweg (§ 16 Abs. 1 Z 6 lit. b EStG); Werkverkehr und Jobticket nicht berücksichtigt.');
  if (r.children !== undefined || r.soleEarner !== undefined) warnings.push('Familienbonus Plus und Alleinverdiener-/Alleinerzieherabsetzbetrag gemäß Erklärung beim Arbeitgeber (§ 129 EStG); Anspruchsvoraussetzungen werden nicht geprüft. Kindermehrbetrag und Erstattungen nur in der Veranlagung.');
  if (r.soleEarner !== undefined) warnings.push(request.soleEarner?.kind === 'sole-earner'
    ? `Alleinverdienerabsetzbetrag (§ 33 Abs. 4 Z 1 EStG) nur bei mindestens einem Kind nach § 106 Abs. 1, mehr als sechs Monaten Ehe, eingetragener Partnerschaft oder Lebensgemeinschaft und Einkünften des (Ehe-)Partners von höchstens ${p.soleEarnerPartnerIncomeLimit} EUR im Jahr ${p.year}; nur ein Partner und nur bei einem Arbeitgeber.`
    : 'Alleinerzieherabsetzbetrag (§ 33 Abs. 4 Z 2 EStG) nur bei mindestens einem Kind nach § 106 Abs. 1 und mehr als sechs Monaten im Kalenderjahr ohne Gemeinschaft mit einem (Ehe-)Partner; nur bei einem Arbeitgeber.');
  if (request.children?.some(c => c.share === '0.75' || c.share === '0.25')) warnings.push('Familienbonus 75/25 (§ 33 Abs. 3a Z 2 lit. b EStG idF BGBl. I Nr. 62/2026) nur, wenn kein Kind unter vier Jahren und kein Kind mit erhöhter Familienbeihilfe dem Haushalt angehört und es zwei Anspruchsberechtigte gibt. Geburtsdaten werden nicht geprüft.');
  if (p.familyBonusFullShareNote && request.children?.some(c => c.share === '1')) warnings.push(p.familyBonusFullShareNote);
  if (allowance.gt(0)) warnings.push('Lohnsteuerfreibetrag als Jahresbetrag laut Mitteilung (§ 63 EStG), nur bei laufenden Bezügen wirksam.');

  const monthlyAmounts = amounts(gross, sv, new D(representativeTax));
  const specialPayments = { first: amounts(gross, sv1, tax1), second: amounts(gross, sv2, tax2) };
  const annual = amounts(gross.mul(14), sv.mul(12).plus(sv1).plus(sv2), annualTax);
  const negative = [...periods.map(x => x.amounts), specialPayments.first, specialPayments.second, annual].some(a => new D(a.net).lt(0));
  // Shown, not hidden: the employee must reimburse missing wage tax (§ 78 Abs. 4 EStG).
  if (negative) warnings.push('Netto negativ: Die Abzüge sind höher als der ausgezahlte Geldbetrag, weil der Sachbezug versteuert und verbeitragt, aber nicht ausgezahlt wird. Den Fehlbetrag an Lohnsteuer muss der Arbeitnehmer dem Arbeitgeber ersetzen (§ 78 Abs. 4 EStG). Bitte die Höhe und Bewertung des Sachbezugs prüfen.');

  const seen = new Set<string>();
  const sources = p.sources.filter(s => (seen.has(s.url) ? false : (seen.add(s.url), true))).map(s => ({ ...s }));

  return {
    status: 'experimental', year: p.year, ruleVersion: p.ruleVersion, currency: 'EUR',
    monthly: monthlyAmounts, specialPayments, annual,
    monthlyVaries, monthlyPeriods: periods,
    warnings, sources,
    breakdown: {
      monthlySocialInsurance: Object.fromEntries(Object.entries(components).map(([k, v]) => [k, money(v)])),
      monthlyTaxableBase: money(annualBase.div(12)), annualizedTaxableBase: money(annualBase),
      specialInsuranceBases: [money(firstBase), money(secondBase)], specialTaxBases: [money(base1), money(base2)],
      benefitInKindMonthly: money(benefit), monthlyContributionBase: money(insuranceBase),
      annualDeductions: { advertisingFlatRate: money(new D(p.advertisingFlatRate)), commuterAllowance: money(commute.allowance), taxAllowance: money(allowance) },
      annualTaxCredits: { traffic: money(traffic), soleEarner: money(soleEarner), commuterEuro: money(commute.euro) },
      annualTariffTax: money(tariffTax),
      familyBonusByMonth: bonus.map(money), incomeTaxByMonth: taxByMonth.map(money),
    },
  };
}

export function calculate(request: CalculationRequest): CalculationResult {
  const raw: unknown = request;
  const year = isRecord(raw) && typeof raw.year === 'number' && Number.isSafeInteger(raw.year) ? raw.year : 0;
  const fail = (status: Failure['status'], message: string): Failure => ({ status, year, message });
  if (!isRecord(raw)) return fail('invalid', 'Strukturierte Eingaben erforderlich.');
  if (!onlyKeys(raw, REQUEST_KEYS)) return fail('invalid', 'Nicht unterstützte Eingabefelder. Sonderfälle dürfen nicht stillschweigend ignoriert werden.');
  if (!year || typeof request.region !== 'string' || ![...STATE_IDS, 'other'].includes(request.region) || typeof request.grossMonthly !== 'string' || !AMOUNT.test(request.grossMonthly))
    return fail('invalid', 'Jahr, Beschäftigungsbundesland und positiver Dezimalbetrag mit höchstens zwei Nachkommastellen erforderlich.');
  const gross = new D(request.grossMonthly);
  if (gross.lte(0)) return fail('invalid', 'Bruttogehalt muss positiv sein.');
  const params = Object.prototype.hasOwnProperty.call(YEARS, year) ? YEARS[year] : undefined;
  if (!params) return fail('unsupported', 'Dieses Berechnungsjahr ist noch nicht implementiert und fachlich geprüft.');
  if (request.specialPaymentRollup !== undefined && typeof request.specialPaymentRollup !== 'boolean') return fail('invalid', 'specialPaymentRollup muss true oder false sein.');
  if (gross.lt(GROSS_MONTHLY_RANGE.min) || gross.gt(GROSS_MONTHLY_RANGE.max)) return fail('unsupported', 'Der Rechner unterstützt 551,11 bis 12.500 € Monatsbrutto. Geringfügige Beschäftigung und höhere Sonderzahlungstarife sind nicht abgedeckt.');
  try { return compute(request, params); }
  catch (e) { if (e instanceof Reject) return fail(e.status, e.message); throw e; }
}
