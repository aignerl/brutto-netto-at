// SPDX-License-Identifier: LGPL-3.0-only
import { Decimal as DecimalBase } from 'decimal.js';
// Isolated constructor: consumer rounding/precision settings cannot alter payroll.
const D = DecimalBase.clone({ precision: 40, rounding: DecimalBase.ROUND_HALF_UP });
export interface CalculationRequest { year: number; grossMonthly: string; region: 'vienna' | 'other' }
export interface Amounts { gross: string; socialInsurance: string; incomeTax: string; net: string }
export interface ExperimentalResult {
  status: 'experimental'; year: number; ruleVersion: string; currency: 'EUR';
  monthly: Amounts; specialPayments: { first: Amounts; second: Amounts }; annual: Amounts;
  warnings: string[]; sources: { title: string; url: string }[];
  breakdown: { monthlySocialInsurance: Record<string,string>; monthlyTaxableBase: string; annualizedTaxableBase: string; specialInsuranceBases: [string,string]; specialTaxBases: [string,string] };
}
export interface Failure { status: 'unsupported' | 'invalid'; year: number; message: string }
export type CalculationResult = ExperimentalResult | Failure;
const money = (x: DecimalBase) => x.toDecimalPlaces(2).toFixed(2);
const rounded = (x: DecimalBase) => x.toDecimalPlaces(2);
const positive = (x: DecimalBase) => D.max(0, x);
const sources = [
  { title: 'EStG § 33: Tarif und Verkehrsabsetzbetrag 2026', url: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=33&FassungVom=2026-01-01' },
  { title: 'EStG § 16 Abs. 3: Werbungskostenpauschale', url: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=16&FassungVom=2026-01-01' },
  { title: 'EStG § 67: Sonderzahlungen', url: 'https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=67&FassungVom=2026-01-01' },
  { title: 'ÖGK: Arbeitslosenversicherung 2026', url: 'https://www.oegk.at/cdscontent/?contentid=10007.904620&portal=oegkdgportal' },
  { title: 'ÖGK: Wohnbauförderungsbeitrag', url: 'https://www.oegk.at/cdscontent/?contentid=10007.905054&portal=oegkdgportal' },
  { title: 'ÖGK: Sonderzahlungen und jährliche Höchstbeitragsgrundlage', url: 'https://www.oegk.at/cdscontent/?contentid=10007.905448&portal=oegkdgportal' },
  { title: 'Dachverband: Beitragsrechtliche Werte 2026', url: 'https://www.sozialversicherung.at/cdscontent/load?contentid=10008.806858' },
];
export function calculate(request: CalculationRequest): CalculationResult {
  const raw: unknown = request;
  const year = raw && typeof raw === 'object' && typeof (raw as CalculationRequest).year === 'number' && Number.isSafeInteger((raw as CalculationRequest).year) ? (raw as CalculationRequest).year : 0;
  const fail = (status: Failure['status'], message: string): Failure => ({status,year,message});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('invalid','Strukturierte Eingaben erforderlich.');
  if (Object.keys(raw).some(k => !['year','grossMonthly','region'].includes(k))) return fail('invalid','Nicht unterstützte Eingabefelder. Sonderfälle dürfen nicht stillschweigend ignoriert werden.');
  if (!year || !['vienna','other'].includes(request.region) || typeof request.grossMonthly !== 'string' || !/^\d{1,8}(\.\d{1,2})?$/.test(request.grossMonthly)) return fail('invalid','Jahr, Beschäftigungsbundesland und positiver Dezimalbetrag mit höchstens zwei Nachkommastellen erforderlich.');
  const gross = new D(request.grossMonthly);
  if (gross.lte(0)) return fail('invalid','Bruttogehalt muss positiv sein.');
  if (year !== 2026) return fail('unsupported','Dieses Berechnungsjahr ist noch nicht implementiert und fachlich geprüft.');
  // Narrow initial scope deliberately excludes low-pay sixth adjustments and higher special-payment tiers.
  if (gross.lt(2000) || gross.gt(12500)) return fail('unsupported','Die erste experimentelle Version unterstützt 2.000 bis 12.500 € Monatsbrutto. Niedriglohn-Sonderzahlungsregeln und höhere Sonderzahlungstarife folgen gesondert.');
  const alv = gross.lte(2225) ? '0' : gross.lte(2427) ? '0.01' : gross.lte(2630) ? '0.02' : '0.0295';
  const insuranceBase = D.min(gross,6930);
  const rates: Record<string,string> = { health:'0.0387', pension:'0.1025', unemployment:alv, chamber:'0.005', housing:request.region === 'vienna' ? '0.0075' : '0.005' };
  const components = Object.fromEntries(Object.entries(rates).map(([k,rate])=>[k,rounded(insuranceBase.mul(rate))]));
  const sv = Object.values(components).reduce((a,b)=>a.plus(b),new D(0));
  const monthlyBase = positive(gross.minus(sv).minus(11));
  const annualBase = monthlyBase.mul(12);
  const bands: [string,string][] = [['13539','0'],['21992','0.2'],['36458','0.3'],['70365','0.4'],['104859','0.48'],['1000000','0.5']];
  let tax = new D(0), previous = new D(0);
  for (const [upper,rate] of bands) { tax=tax.plus(positive(D.min(annualBase,upper).minus(previous)).mul(rate)); previous=new D(upper); }
  tax=tax.plus(positive(annualBase.minus(1000000)).mul('0.55'));
  const monthlyTax = rounded(positive(tax.minus(496)).div(12));
  const firstBase = D.min(gross,13860), secondBase = D.min(gross,positive(new D(13860).minus(firstBase)));
  const specialSv = (base:DecimalBase) => rounded(base.mul('0.0387')).plus(rounded(base.mul('0.1025'))).plus(rounded(base.mul(alv)));
  const sv1=specialSv(firstBase),sv2=specialSv(secondBase);
  const base1=gross.minus(sv1),base2=gross.minus(sv2);
  const tax1=rounded(positive(base1.minus(620)).mul('0.06'));
  const tax2=rounded(positive(base2.minus(positive(new D(620).minus(base1)))).mul('0.06'));
  const amounts = (g:DecimalBase,s:DecimalBase,t:DecimalBase):Amounts => ({gross:money(g),socialInsurance:money(s),incomeTax:money(t),net:money(g.minus(s).minus(t))});
  return {status:'experimental',year,ruleVersion:'at-2026-standard-0.1.0',currency:'EUR',
    monthly:amounts(gross,sv,monthlyTax),specialPayments:{first:amounts(gross,sv1,tax1),second:amounts(gross,sv2,tax2)},
    annual:amounts(gross.mul(14),sv.mul(12).plus(sv1).plus(sv2),monthlyTax.mul(12).plus(tax1).plus(tax2)),
    warnings:['Experimentell. Keine unabhängige fachliche Freigabe und kein Ersatz für eine Lohnabrechnung.','Nur ganzjährig vollversicherte Arbeitnehmer unter 60 mit zwölf gleichen Monatsgehältern und zwei gleich hohen, getrennt ausgezahlten Sonderzahlungen.','Keine Kinder, Pendlerbegünstigungen, Sachbezüge, Freibeträge, Mehrfachbeschäftigung, Altersausnahmen oder sonstigen Sonderfälle.','Jahreswerte sind die Summe modellierter Abrechnungen, nicht das Ergebnis einer Arbeitnehmerveranlagung. SV-Rückerstattung und Zuschlag zum Verkehrsabsetzbetrag nicht enthalten.','E-card-Serviceentgelt und weitere individuelle Abzüge nicht enthalten. Beschäftigungsort, nicht Wohnort, bestimmt den Wohnbauförderungsbeitrag.'],
    sources:sources.map(x=>({...x})),breakdown:{monthlySocialInsurance:Object.fromEntries(Object.entries(components).map(([k,v])=>[k,money(v)])),monthlyTaxableBase:money(monthlyBase),annualizedTaxableBase:money(annualBase),specialInsuranceBases:[money(firstBase),money(secondBase)],specialTaxBases:[money(base1),money(base2)]}};
}
