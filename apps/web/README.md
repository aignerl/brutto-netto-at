# Referenz-Frontend

SPDX-License-Identifier: MIT

Ausführbare, responsive Vue-3/Vite-Oberfläche. Eigenständiges blau-weißes Layout, keine fremden Markenassets oder Webfonts. Kein Backend, keine Telemetrie, keine Anwendungsspeicherung. Eingaben bleiben flüchtig im Browser. Externe Quellenlinks werden nur auf ausdrücklichen Klick geöffnet.

## Lokal ausführen

Vom Repository-Hauptverzeichnis aus:

```sh
npm --prefix apps/web ci
npm --prefix apps/web run dev
npm --prefix apps/web run typecheck
npm --prefix apps/web test
npm --prefix apps/web run build
npx --prefix apps/web playwright install chromium
npm --prefix apps/web run test:e2e
```

Das App-Verzeichnis hat einen eigenen Lockfile und benötigt keine Änderung an den Root-Skripten. Playwright startet den lokalen Entwicklungsserver auf Port 4179 selbst. Die Oberfläche benötigt nach dem Laden keine Netzwerkabfragen. Vite-HMR ist ausschließlich Entwicklungsinfrastruktur.

## Vertrag mit dem Rechenkern

`src/adapter.ts` importiert `calculate` direkt aus `../../../packages/core/src/index.ts`. Keine Gehaltsregeln im Frontend. Erwartete Eingabe:

```ts
{ year: number, grossMonthly: string, region: 'vienna' | 'other' }
```

Alle Bundesländer außer Wien werden `other` zugeordnet. Deutsche Dezimalkommas werden in Punkte umgewandelt; mehrdeutige Tausendertrennzeichen werden ausdrücklich abgelehnt. Der Kern entscheidet über die fachliche Zulässigkeit des Betrags.

Erfolg:

```ts
{
  status: 'experimental', year: number, ruleVersion: string, currency: 'EUR',
  monthly: Amounts,
  specialPayments: { first: Amounts, second: Amounts },
  annual: Amounts,
  monthlyVaries?: boolean, monthlyPeriods?: { months: number[], amounts: Amounts, familyBonus: string }[],
  warnings: string[], sources: { title: string, url: string }[]
}
// Amounts = { gross: string, socialInsurance: string, incomeTax: string, net: string }
// Beträge ausschließlich als Dezimalstrings mit exakt zwei Nachkommastellen.
```

Fehler: `{ status: 'unsupported' | 'invalid', year: number, message: string }`. Der Adapter unterstützt vorübergehend auch den bisherigen `not-implemented`-Stub. Er prüft das Laufzeitformat, wandelt Exceptions in einen lokalen Fehlerzustand um und zeigt niemals Ersatzbeträge. Über die Unterstützung eines Jahres entscheidet allein der Kern; die Oberfläche bietet 2026 und 2027 an, der Kern lehnt jedes Jahr ohne geprüfte Parameter ab. Keine Ergebnisse aus einem vorherigen Eingabestand: Jede Eingabeänderung löscht das sichtbare Ergebnis.

Die vier Ergebnisansichten zeigen den laufenden Monat, 13. Bezug, 14. Bezug und das gesamte Jahr jeweils mit Brutto, Sozialversicherung, Lohnsteuer und Netto. Alle Jahreswerte kommen aus dem Kern und werden nicht aus einem Monatsnetto hochgerechnet.

## Umfang und Prüfgrenze

Experimentell für 2026 und 2027 mit zwölf laufenden und zwei gleich hohen Sonderbezügen und ganzjähriger Beschäftigung. Bundesland des Beschäftigungsorts (alle neun Länder), für 2027 der Beginn des Dienstverhältnisses. Optional unter „Weitere Faktoren“: Beschäftigtengruppe, Sachbezug, Freibetrag laut Mitteilung, Alleinverdiener-/Alleinerzieherabsetzbetrag, Pendlerpauschale/Pendlereuro und Familienbonus Plus je Kind mit Monatsbereichen. Unterscheiden sich Monate, zeigt das Ergebnis eine Monatstabelle. Keine Altersausnahmen, kein unterjähriger Eintritt, kein Netto-Brutto, keine Arbeitgeberrechnung.

Die Browsertests prüfen Desktop und Mobil, Eingabevalidierung, die 2027-Berechnung mit Bundesland, die Pflichtangabe zum Beginn des Dienstverhältnisses bei geringem Einkommen, Familienbonus mit abweichenden Monaten, die Sperre von 75/25 für 2026, Fehlerhinweise bei Detailbeträgen, veraltete Ergebnislöschung, fehlende Speicherung und Seitenfehler. Solange der Kern nur den bisherigen Stub liefert, prüfen sie den ehrlichen Nichtverfügbarkeitszustand; nach Integration eines experimentellen Ergebnisses werden zusätzlich die Ergebnisumschalter durchlaufen. Screenshots werden in `test-results/` erzeugt. Ein separater, ausdrücklich synthetischer Browsertest ersetzt ausschließlich im Test den Kernaufruf und prüft alle vier Erfolgsansichten einschließlich sehr langer Jahresbeträge. Seine Zahlen sind keine fachlichen Erwartungswerte und gelangen nicht in den Produktionscode. Ein bestandener UI-Test ersetzt keine fachliche Validierung des Kerns.

## Lizenz und Weitergabe

Frontend MIT. Der separat unter LGPL-3.0-only stehende Kern bleibt eigenständig lizenziert. Build und Bereitstellung müssen dessen Pflichten einschließlich Quellcodezugang und Austauschbarkeit berücksichtigen. Keine automatische Bereitstellung auf aigner.tax. Die Anwendung bezeichnet sich ausdrücklich als experimentell, unverbindlich und nicht für Lohnabrechnungen oder finanzielle Entscheidungen geeignet.
