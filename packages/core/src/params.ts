// SPDX-License-Identifier: LGPL-3.0-only
// Annual parameters. Every value is taken from the primary sources documented in
// docs/research-details-2026-2027.md (retrieved 2026-12-28). Never derive a year
// from another year. Missing years must not be added without a new source review.

export type FamilyBonusShare = '1' | '0.5' | '0.75' | '0.25';

/** Federal state of the place of employment (WBFG 2018 § 2 Abs. 4). */
export type StateId =
  | 'burgenland' | 'carinthia' | 'lower-austria' | 'upper-austria' | 'salzburg'
  | 'styria' | 'tyrol' | 'vorarlberg' | 'vienna';
export const STATE_IDS: readonly StateId[] = Object.freeze(
  ['burgenland', 'carinthia', 'lower-austria', 'upper-austria', 'salzburg', 'styria', 'tyrol', 'vorarlberg', 'vienna'] as const,
);

/** Employee share of the Wohnbauförderungsbeitrag; null marks an unverified state (fail closed). */
export interface HousingRate { rate: string | null; law: string; url: string }

export interface YearParameters {
  year: number;
  ruleVersion: string;
  /** § 33 Abs. 1 EStG: upper bounds and rates; above the last bound the top rate applies. */
  taxBands: readonly (readonly [string, string])[];
  topRate: string;
  /** § 16 Abs. 3 EStG, annual. */
  advertisingFlatRate: string;
  /** § 33 Abs. 5 Z 1 and Z 2 EStG. */
  trafficCredit: string;
  increasedTrafficCredit: { amount: string; fullUpTo: string; phaseOutEnd: string };
  /** § 33 Abs. 5 Z 4 EStG, EUR per km and year. */
  commuterEuroPerKm: string;
  /** § 16 Abs. 1 Z 6 lit. c (small) and lit. d (large) EStG, annual. */
  commuterAllowance: {
    small: readonly (readonly [number, number | null, string])[];
    large: readonly (readonly [number, number | null, string])[];
  };
  /** § 33 Abs. 4 Z 1 and Z 2 EStG. */
  soleEarnerCredit: { one: string; two: string; each: string };
  /** § 33 Abs. 4 Z 1 EStG: maximum annual income of the partner (entitlement condition, not computed). */
  soleEarnerPartnerIncomeLimit: string;
  /** § 33 Abs. 3a Z 1 EStG, per calendar month. */
  familyBonus: { under18: string; over18: string };
  /** § 129 Abs. 2 Z 4 EStG: shares the employer may apply. */
  familyBonusShares: readonly FamilyBonusShare[];
  /** § 63 Abs. 1 EStG: no notice below this annual amount. */
  minTaxAllowance: string;
  /** § 67 Abs. 1 EStG. */
  special: { allowance: string; rate: string; sixthExemption: string; rollupBaseFloor: string };
  /** ASVG § 45 Abs. 1 (30 days) and § 54 Abs. 1 (60 days). */
  insuranceCapMonthly: string;
  insuranceCapSpecialAnnual: string;
  /** ASVG § 51 Abs. 3, employee shares. */
  health: string;
  pension: string;
  chamber: string;
  /** Landesgesetz per state; WBFG 2018 § 2 Abs. 2 forbids retroactive or intra-year changes. */
  housing: Readonly<Record<StateId, HousingRate>>;
  /** Employee unemployment share by monthly contribution base (inclusive upper bound). */
  unemployment: UnemploymentScale;
  /** Shown when a child is declared with share 1 although other shares exist (eligibility not checked). */
  familyBonusFullShareNote?: string;
  /**
   * Geringfügigkeitsgrenze (ASVG § 5 Abs. 2), monthly, inclusive: an employment is marginal if the
   * monthly pay "nicht übersteigt" this amount. Only set for years with a verified legal basis.
   */
  marginalThresholdMonthly: string;
  /** Legal basis of the threshold for this year (customer-readable). */
  marginalThresholdBasis: string;
  /** Sources cited only in results of the marginal-employment branch. */
  marginalSources: readonly { title: string; url: string }[];
  warnings: readonly string[];
  sources: readonly { title: string; url: string }[];
}

/** Upper bound inclusive, rate; null rate marks a legally unresolved band (fail closed). */
export type Band = readonly [string, string | null];
export type UnemploymentScale =
  | { kind: 'single'; bands: readonly Band[]; top: string }
  | {
    kind: 'by-start'; existing: readonly Band[]; started: readonly Band[]; top: string; decisionLimit: string;
    /** Customer-facing reason returned when a base falls into a band with null rate (fail closed). */
    unresolvedMessage: string;
  };

const RIS = (law: string, para: string, date: string) =>
  `https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=${law}&Paragraf=${para}&FassungVom=${date}`;
const LR = (abfrage: string, nr: string, date: string) =>
  `https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=${abfrage}&Gesetzesnummer=${nr}&FassungVom=${date}`;
const ESTG = '10004570', ASVG = '10008147', AMPFG = '10008903', WBFG = '20010012', ALVG = '10008407', AKG = '10008787';
const RIS_ART1 = (law: string, para: string, date: string) =>
  `https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=${law}&Artikel=1&Paragraf=${para}&FassungVom=${date}`;

/**
 * Marginal employment (geringfügige Beschäftigung), employee side. Sources retrieved 2026-12-29,
 * quotes and hashes in docs/research-marginal-2026-2027.md. Shared norms cited in the year's version.
 * The ÖGK pages carry "Stand: 01.01.2026" also when retrieved for 2027; their titles say so explicitly.
 */
const marginalCommonSources = (date: string) => [
  { title: `ASVG § 5 Abs. 1 Z 2, Abs. 2 und 3: Geringfügigkeit (Fassung ${date})`, url: RIS(ASVG, '5', date) },
  { title: `ASVG § 7 Z 3 lit. a: nur Teilversicherung in der Unfallversicherung (Fassung ${date})`, url: RIS(ASVG, '7', date) },
  { title: `ASVG § 49 Abs. 2: Sonderzahlungen nur bei ausdrücklicher Erfassung Entgelt (Fassung ${date})`, url: RIS(ASVG, '49', date) },
  { title: `ASVG § 51 Abs. 3: Unfallversicherungsbeitrag zur Gänze vom Dienstgeber (Fassung ${date})`, url: RIS(ASVG, '51', date) },
  { title: `ASVG § 53a: Beiträge bei geringfügiger Beschäftigung, Pauschalbeitrag bei Vollversicherung (Fassung ${date})`, url: RIS(ASVG, '53a', date) },
  { title: `ASVG § 58 Abs. 2: Beitragsschuld des Dienstgebers, nicht für den Beitragsteil bei Beschäftigung nach § 5 Abs. 2 (Fassung ${date})`, url: RIS(ASVG, '58', date) },
  { title: `ASVG § 471f: mehrfache geringfügige Beschäftigung (Fassung ${date})`, url: RIS(ASVG, '471f', date) },
  { title: `ASVG § 19a: Selbstversicherung bei geringfügiger Beschäftigung (Fassung ${date})`, url: RIS(ASVG, '19a', date) },
  { title: `AlVG § 1 Abs. 2 lit. d: keine Arbeitslosenversicherung bei Geringfügigkeit (Fassung ${date})`, url: RIS_ART1(ALVG, '1', date) },
  { title: `AKG § 17 Abs. 2: Ausnahmen von der Umlagepflicht, geringfügig Beschäftigte nicht genannt (Fassung ${date})`, url: RIS(AKG, '17', date) },
  { title: `AKG § 61 Abs. 2 bis 4: Umlage von der KV-Beitragsgrundlage, Einbehalt nur bei Beitragsschuld nach § 58 Abs. 2 ASVG; keine AK-Umlage abgeleitet (Fassung ${date})`, url: RIS(AKG, '61', date) },
  { title: `Wohnbauförderungsbeitragsgesetz 2018 § 2 Abs. 1: Bemessungsgrundlage nur bei KV- oder PV-Pflichtversicherung (Fassung ${date})`, url: RIS(WBFG, '2', date) },
  { title: `EStG § 33 Abs. 1: Tarif (Fassung ${date})`, url: RIS(ESTG, '33', date) },
  { title: `EStG § 66: Lohnsteuertarif (Fassung ${date})`, url: RIS(ESTG, '66', date) },
  { title: `EStG § 67 Abs. 1: Freigrenze Jahressechstel (Fassung ${date})`, url: RIS(ESTG, '67', date) },
  { title: `EStG § 41 Abs. 1: Pflichtveranlagung (Fassung ${date})`, url: RIS(ESTG, '41', date) },
  { title: 'ÖGK: Arbeiterkammerumlage (Stand 01.01.2026, abgerufen 29.12.2026: keine AK für geringfügig Beschäftigte)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.904611&portal=oegkdgportal' },
  { title: 'ÖGK: Wohnbauförderungsbeitrag (Stand 01.01.2026, abgerufen 29.12.2026: kein WF für geringfügig Beschäftigte)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.905054&portal=oegkdgportal' },
];

const commuterAllowance = {
  small: [[20, 40, '696'], [40, 60, '1356'], [60, null, '2016']],
  large: [[2, 20, '372'], [20, 40, '1476'], [40, 60, '2568'], [60, null, '3672']],
} as const;

/**
 * Wohnbauförderungsbeitrag, employee share, per Landesgesetz. Wording verified in RIS
 * Landesrecht consolidated for both 2026-01-01 and 2027-01-01 (retrieved 2026-12-28).
 */
const housing = (date: string): Record<StateId, HousingRate> => ({
  burgenland: { rate: '0.005', law: 'Bgld. Wohnbauförderungsbeitragstarifgesetz, LGBl. Nr. 80/2017: „je 0,5 %“', url: LR('LrBgld', '20001159', date) },
  carinthia: { rate: '0.005', law: 'K-WZG § 3, LGBl. Nr. 12/2014 idF LGBl. Nr. 2/2026: „jeweils 5 vT“', url: LR('LrK', '20000258', date) },
  'lower-austria': { rate: '0.005', law: 'NÖ WBFBTG § 1, LGBl. Nr. 98/2017: „für Abgabepflichtige in Niederösterreich 0,5%“', url: LR('LrNO', '20001174', date) },
  'upper-austria': { rate: '0.005', law: 'Oö. Wohnbauförderungsbeitragsgesetz, LGBl. Nr. 56/2018: „einheitlich mit 0,5 %“', url: LR('LrOO', '20000979', date) },
  salzburg: { rate: '0.005', law: 'Sbg. Gesetz über die Höhe des Wohnbauförderungsbeitrags, LGBl. Nr. 125/2017: „einheitlich mit 0,5 %“', url: LR('LrSbg', '20001130', date) },
  styria: { rate: '0.005', law: 'Stmk. Gesetz über die Höhe des Tarifs des Wohnbauförderungsbeitrags, LGBl. Nr. 37/2018: „mit 0,5 %“', url: LR('LrStmk', '20001426', date) },
  tyrol: { rate: '0.005', law: 'Tiroler Wohnbauförderungsbeitragsgesetz, LGBl. Nr. 153/2018: „einheitlich mit 0,5 %“', url: LR('LrT', '20000762', date) },
  vorarlberg: { rate: '0.005', law: 'Vbg. Wohnbauförderungsgesetz § 24, LGBl. Nr. 13/2018: „Der Tarif für Dienstnehmer und Dienstgeber beträgt 0,5 %“', url: LR('LrVbg', '20000363', date) },
  vienna: { rate: '0.0075', law: 'Wiener Wohnbauförderungsbeitragstarif 2018 § 1 idF LGBl. Nr. 73/2025: „jeweils 0,75 %“', url: LR('LrW', '20000563', date) },
});

const commonSources = (date: string) => [
  { title: `EStG § 33: Tarif und Absetzbeträge (Fassung ${date})`, url: RIS(ESTG, '33', date) },
  { title: `EStG § 16: Werbungskosten, Pendlerpauschale (Fassung ${date})`, url: RIS(ESTG, '16', date) },
  { title: `EStG § 62 und § 63: Abzüge, Freibetragsbescheid (Fassung ${date})`, url: RIS(ESTG, '63', date) },
  { title: `EStG § 66: Lohnsteuertarif (Fassung ${date})`, url: RIS(ESTG, '66', date) },
  { title: `EStG § 67: Sonderzahlungen (Fassung ${date})`, url: RIS(ESTG, '67', date) },
  { title: `EStG § 77 Abs. 4: Freiwillige Sonderzahlungsaufrollung (Fassung ${date})`, url: RIS(ESTG, '77', date) },
  { title: `ASVG § 5: Abgrenzung zur geringfügigen Beschäftigung (Fassung ${date})`, url: RIS(ASVG, '5', date) },
  { title: `EStG § 106: Kinder, (Ehe-)Partner (Fassung ${date})`, url: RIS(ESTG, '106', date) },
  { title: `EStG § 129: Familienbonus und Absetzbeträge beim Arbeitgeber (Fassung ${date})`, url: RIS(ESTG, '129', date) },
  { title: `ASVG § 51: Beitragssätze (Fassung ${date})`, url: RIS(ASVG, '51', date) },
  { title: `ASVG § 53: Begrenzung des Versichertenanteils (Fassung ${date})`, url: RIS(ASVG, '53', date) },
  { title: `Wohnbauförderungsbeitragsgesetz 2018 § 2: Tarif nach Landesrecht (Fassung ${date})`, url: RIS(WBFG, '2', date) },
  { title: 'LStR 2002 Rz 813a: Schrittweise Berechnung der Lohnsteuer', url: 'https://findok.bmf.gv.at/findok/iwg/19/19974/19974.23.pdf' },
  { title: 'ÖGK: Arbeiterkammerumlage', url: 'https://www.oegk.at/cdscontent/?contentid=10007.904611&portal=oegkdgportal' },
  { title: 'ÖGK: Sonderzahlungen und jährliche Höchstbeitragsgrundlage', url: 'https://www.oegk.at/cdscontent/?contentid=10007.905448&portal=oegkdgportal' },
];
const housingSources = (h: Record<StateId, HousingRate>) =>
  STATE_IDS.map(s => ({ title: `Wohnbauförderungsbeitrag: ${h[s].law}`, url: h[s].url }));

const HOUSING_2026 = housing('2026-01-01');
const HOUSING_2027 = housing('2027-01-01');

export const YEARS: Readonly<Record<number, YearParameters>> = Object.freeze({
  2026: {
    year: 2026, ruleVersion: 'at-2026-0.4.0',
    taxBands: [['13539', '0'], ['21992', '0.2'], ['36458', '0.3'], ['70365', '0.4'], ['104859', '0.48'], ['1000000', '0.5']],
    topRate: '0.55', advertisingFlatRate: '132',
    trafficCredit: '496', increasedTrafficCredit: { amount: '853', fullUpTo: '15069', phaseOutEnd: '16056' },
    commuterEuroPerKm: '6', commuterAllowance,
    soleEarnerCredit: { one: '612', two: '828', each: '273' }, soleEarnerPartnerIncomeLimit: '7411',
    familyBonus: { under18: '166.68', over18: '58.34' }, familyBonusShares: ['1', '0.5'],
    minTaxAllowance: '90', special: { allowance: '620', rate: '0.06', sixthExemption: '2615', rollupBaseFloor: '2490' },
    insuranceCapMonthly: '6930', insuranceCapSpecialAnnual: '13860',
    health: '0.0387', pension: '0.1025', chamber: '0.005', housing: HOUSING_2026,
    unemployment: { kind: 'single', bands: [['2225', '0'], ['2427', '0.01'], ['2630', '0.02']], top: '0.0295' },
    // ASVG § 5 Abs. 2 with § 810 Abs. 3 (BGBl. I Nr. 25/2025): 2025 amount (BGBl. II Nr. 417/2024) not multiplied for 2026.
    marginalThresholdMonthly: '551.10',
    marginalThresholdBasis: '§ 5 Abs. 2 ASVG mit § 810 Abs. 3 ASVG (BGBl. I Nr. 25/2025): für 2026 nicht vervielfacht, es gilt der zuletzt festgestellte Betrag 2025 von 551,10 € (BGBl. II Nr. 417/2024) fort',
    marginalSources: [
      ...marginalCommonSources('2026-01-01'),
      { title: 'ASVG § 810 Abs. 3: Geringfügigkeitsgrenze 2026 nicht zu vervielfachen (BGBl. I Nr. 25/2025)', url: RIS(ASVG, '810', '2026-01-01') },
      { title: 'BGBl. II Nr. 417/2024: § 5 Abs. 2 ASVG für 2025 mit 551,10 €', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2024/417' },
      { title: 'ÖGK: Geringfügigkeit (Stand 01.01.2026, Grenze 551,10 €)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.904882&portal=oegkdgportal' },
    ],
    warnings: [],
    sources: [
      ...commonSources('2026-01-01'),
      { title: 'Inflationsanpassungsverordnung 2026, § 3', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2025/191' },
      { title: 'ÖGK: Arbeitslosenversicherung bei geringem Einkommen 2026', url: 'https://www.oegk.at/cdscontent/?contentid=10007.904620&portal=oegkdgportal' },
      { title: 'Dachverband: Beitragsrechtliche Werte 2026', url: 'https://www.sozialversicherung.at/cdscontent/load?contentid=10008.806858' },
      { title: 'ÖGK: Wohnbauförderungsbeitrag (Stand 2026)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.905054&portal=oegkdgportal' },
      ...housingSources(HOUSING_2026),
    ],
  },
  2027: {
    year: 2027, ruleVersion: 'at-2027-0.5.0',
    // BGBl. II Nr. 260/2026 (Inflationsanpassungsverordnung 2027) § 3.
    taxBands: [['13846', '0'], ['22491', '0.2'], ['37285', '0.3'], ['71960', '0.4'], ['107236', '0.48'], ['1000000', '0.5']],
    topRate: '0.55', advertisingFlatRate: '132',
    trafficCredit: '508', increasedTrafficCredit: { amount: '873', fullUpTo: '15411', phaseOutEnd: '16420' },
    commuterEuroPerKm: '6', commuterAllowance,
    soleEarnerCredit: { one: '626', two: '847', each: '280' }, soleEarnerPartnerIncomeLimit: '7579',
    // § 129 Abs. 2 Z 4 EStG idF BGBl. I Nr. 62/2026.
    familyBonus: { under18: '166.68', over18: '58.34' }, familyBonusShares: ['1', '0.5', '0.75', '0.25'],
    minTaxAllowance: '90', special: { allowance: '620', rate: '0.06', sixthExemption: '2675', rollupBaseFloor: '2547' },
    // BGBl. II Nr. 386/2026: 247,00 EUR daily; ASVG § 45 Abs. 1 (30) and § 54 Abs. 1 (60).
    insuranceCapMonthly: '7410', insuranceCapSpecialAnnual: '14820',
    // AK 0,500 % DN: Dachverband Tarifsystem Normalbetriebe, gültig ab 01.01.2027 (AKG § 61 Abs. 2: höchstens 0,5 %).
    health: '0.0387', pension: '0.1025', chamber: '0.005', housing: HOUSING_2027,
    // AMPFG § 11 Abs. 6 idF BGBl. I Nr. 62/2026; thresholds § 2a Abs. 2 x 1,046 (BGBl. II Nr. 386/2026).
    unemployment: {
      kind: 'by-start', top: '0.0295', decisionLimit: '2751',
      existing: [['2327', '0.005'], ['2539', '0.015'], ['2751', '0.025']],
      // Over 2 539 up to 2 751 EUR for new employments: wording of § 11 Abs. 6 AMPFG (2 %) and
      // materials 49/AAA XXVIII. GP / Dachverband Tarifsystem (2,95 %) diverge. No professional
      // sign-off yet, so this band fails closed instead of silently choosing either rate.
      started: [['2327', '0.01'], ['2539', '0.02'], ['2751', null]],
      unresolvedMessage: 'Für diesen Fall rechnen wir 2027 bewusst nicht: Bei einem ab 1.1.2027 begonnenen Dienstverhältnis mit einem Monatsbezug (einschließlich Sachbezug) oder einer Sonderzahlung über 2.539 bis 2.751 € ist der Beitrag zur Arbeitslosenversicherung derzeit nicht eindeutig geklärt. Der Gesetzeswortlaut (§ 11 Abs. 6 AMPFG) spricht für 2 Prozent, Gesetzesmaterialien und Tarifsystem der Sozialversicherung für 2,95 Prozent. Statt einen der beiden Werte zu raten, zeigen wir kein Ergebnis, bis die Frage fachlich geprüft ist. Verbindlich auskunftsfähig sind die ÖGK oder Ihre Lohnverrechnung. Dienstverhältnisse, die schon am 31.12.2026 bestanden, und alle anderen Einkommenshöhen werden weiterhin berechnet.',
    },
    // ASVG § 5 Abs. 2 with § 824 Abs. 2a (BGBl. I Nr. 62/2026): not multiplied for 2027, stays at the 2026 level.
    // Confirmed by ÖGK "Veränderliche Werte 2027"; BGBl. II Nr. 386/2026 lists no new § 5 Abs. 2 amount.
    marginalThresholdMonthly: '551.10',
    marginalThresholdBasis: '§ 5 Abs. 2 ASVG mit § 824 Abs. 2a ASVG (BGBl. I Nr. 62/2026): für 2027 nicht vervielfacht, es gilt der Betrag von 551,10 € (BGBl. II Nr. 417/2024, 2026 nicht vervielfacht) fort',
    marginalSources: [
      ...marginalCommonSources('2027-01-01'),
      { title: 'ASVG § 824 Abs. 2a: Geringfügigkeitsgrenze 2027 nicht zu vervielfachen (BGBl. I Nr. 62/2026)', url: RIS(ASVG, '824', '2027-01-01') },
      { title: 'ASVG § 810 Abs. 3: Geringfügigkeitsgrenze 2026 nicht zu vervielfachen (Ausgangsbetrag)', url: RIS(ASVG, '810', '2027-01-01') },
      { title: 'BGBl. II Nr. 417/2024: § 5 Abs. 2 ASVG für 2025 mit 551,10 € (Ursprung des fortgeltenden Betrags)', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2024/417' },
      { title: 'BGBl. II Nr. 386/2026: Kundmachung der festen Beträge 2027, kein neuer Betrag für § 5 Abs. 2 ASVG', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2026/386' },
      { title: 'ÖGK: Veränderliche Werte 2027 (Geringfügigkeitsgrenze monatlich 551,10 €)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.914292&portal=oegkdgportal' },
    ],
    familyBonusFullShareNote: 'Familienbonus zur Gänze (Anteil 1) 2027: zulässig, wenn es nur einen Anspruchsberechtigten gibt (§ 33 Abs. 3a Z 2 lit. c EStG) oder ein haushaltszugehöriges Kind das 4. Lebensjahr noch nicht vollendet hat bzw. gleichgestellt erhöhte Familienbeihilfe bezogen wird (lit. a). Sonst sind bei zwei Anspruchsberechtigten nur 75/25 oder je die Hälfte möglich (lit. b). Nach dem 4. Geburtstag ist eine neue Erklärung beim Arbeitgeber nötig (§ 129 Abs. 6 Z 5 EStG). Geburtsdaten und Anspruchsberechtigte werden nicht geprüft.',
    warnings: [],
    sources: [
      ...commonSources('2027-01-01'),
      { title: 'BGBl. II Nr. 260/2026: Inflationsanpassungsverordnung 2027', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2026/260' },
      { title: 'BGBl. II Nr. 386/2026: Aufwertung und Anpassung 2027 (Höchstbeitragsgrundlage)', url: 'https://www.ris.bka.gv.at/eli/bgbl/II/2026/386/20261223' },
      { title: 'BGBl. I Nr. 62/2026: Budgetbegleitgesetz 2027-2028 (AMPFG § 11 Abs. 6, EStG § 33 Abs. 3a, § 129)', url: 'https://www.ris.bka.gv.at/eli/bgbl/I/2026/62' },
      { title: 'AMPFG § 11: Übergangsrecht ALV (Fassung 2027-01-01)', url: RIS(AMPFG, '11', '2027-01-01') },
      { title: 'AMPFG § 2a: ALV bei geringem Einkommen (Fassung 2026-12-31)', url: RIS(AMPFG, '2a', '2026-12-31') },
      { title: 'Parlament 49/AAA XXVIII. GP: Abänderungsantrag Budgetbegleitgesetz 2027-2028 mit Begründung zu § 11 Abs. 6 AMPFG', url: 'https://www.parlament.gv.at/dokument/XXVIII/AAA/49/imfname_1768095.pdf' },
      { title: 'Dachverband: Tarifsystem Normalbetriebe, Allgemeiner Teil, Stand 15.12.2026, gültig ab 01.01.2027', url: 'https://www.oegk.at/cdscontent/load?contentid=10008.812578&version=1797933837' },
      { title: 'ASVG § 108: Höchstbeitragsgrundlage 2027 (Fassung 2027-01-01)', url: RIS(ASVG, '108', '2027-01-01') },
      { title: 'ÖGK: Voraussichtliche Werte 2027 (ALV-Grenzbeträge)', url: 'https://www.oegk.at/cdscontent/?contentid=10007.912177&portal=oegkdgportal' },
      ...housingSources(HOUSING_2027),
    ],
  },
});

/**
 * Housing contribution rate for a region. 'other' (any state except Vienna) resolves only if
 * every non-Vienna state is verified with the same rate; otherwise the state must be named.
 */
export function resolveHousingRate(h: Readonly<Record<StateId, HousingRate>>, region: StateId | 'other'): { rate: string } | { error: string } {
  if (region !== 'other') {
    const entry = h[region];
    return entry?.rate ? { rate: entry.rate } : { error: `Wohnbauförderungsbeitrag für ${region} ist für dieses Jahr nicht im Landesrecht belegt. Kein Ergebnis.` };
  }
  const rates = STATE_IDS.filter(s => s !== 'vienna').map(s => h[s]?.rate ?? null);
  if (rates.some(r => r === null) || new Set(rates).size !== 1)
    return { error: 'Die Bundesländer außer Wien haben für dieses Jahr keinen einheitlich belegten Wohnbauförderungsbeitrag. Bitte das Bundesland des Beschäftigungsorts angeben.' };
  return { rate: rates[0] as string };
}
