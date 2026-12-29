# Experimentelles Regelwerk 2026

SPDX-License-Identifier: MIT

## Umfang und Status

Technisch implementiert, **nicht unabhängig fachlich freigegeben**. Ganzjährig vollversicherte Arbeitnehmer unter 60, zwölf gleich hohe laufende Bezüge und zwei getrennte gleich hohe Sonderzahlungen. Beschäftigungsort Wien oder übriges Österreich. Keine individuellen Begünstigungen oder Sonderfälle. Monatsbrutto vollversichert 551,11 bis einschließlich 12.500 EUR, darunter nur der einfache Fall der geringfügigen Beschäftigung (siehe unten). Keine Arbeitgeberkosten, inverse Netto-Brutto-Suche oder Pensionen. Kein E-card-Serviceentgelt. Jahresansicht summiert die modellierten Auszahlungen und ist keine Veranlagungsberechnung.

Die Untergrenze des vollversicherten Bereichs liegt einen Cent über der Geringfügigkeitsgrenze. Jedes Monatsentgelt über der Grenze ist vollversichert und wird bis zur Obergrenze von 12.500 EUR normal gerechnet, auch im Niedriglohnbereich; nicht jedes niedrige Einkommen ist geringfügig. Die Freigrenze für Sonderzahlungen gilt automatisch. Die freiwillige Aufrollung durch den Arbeitgeber nach § 77 Abs. 4 EStG ist ein eigener, standardmäßig deaktivierter Schalter. Die Obergrenze des Geldbruttos hält zwei gleich hohe Sonderzahlungen im modellierten 6-%-Tarif. Es wird nicht stillschweigend mit 2026-Daten für 2027 gerechnet.

## Quellen und Regeln

Amtliche Inhalte per HTTP gelesen am 27.12.2026. Die untenstehenden §-Links beziehen sich auf die Fassung 1.1.2026. Externe amtliche Webseiten können ihren Inhalt später aktualisieren. Vor Freigabe müssen Gültigkeit und Rundung unabhängig geprüft werden.

- [§ 33 Abs. 1 und 5 EStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=33&FassungVom=2026-01-01): Tarifgrenzen 13.539 / 21.992 / 36.458 / 70.365 / 104.859 / 1.000.000 EUR, Steuersätze 0 / 20 / 30 / 40 / 48 / 50 / 55 Prozent. Verkehrsabsetzbetrag 496 EUR jährlich.
- [§ 16 Abs. 3 EStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=16&FassungVom=2026-01-01): Werbungskostenpauschale 132 EUR jährlich, hier 11 EUR pro vollem Monat.
- [ÖGK ALV](https://www.oegk.at/cdscontent/?contentid=10007.904620&portal=oegkdgportal): Arbeitnehmeranteil bis einschließlich 2.225 EUR null, bis 2.427 EUR ein Prozent, bis 2.630 EUR zwei Prozent, darüber 2,95 Prozent. Maßgeblich ist das ungekappte Bruttoentgelt. Laufende und Sonderzahlung werden getrennt beurteilt.
- [ASVG § 51](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10008147&Paragraf=51&FassungVom=2026-01-01), [Dachverband Beitragswerte](https://www.sozialversicherung.at/cdscontent/load?contentid=10008.806858): Arbeitnehmer KV 3,87 Prozent, PV 10,25 Prozent. Laufende Höchstbeitragsgrundlage 6.930 EUR, jährliche Sonderzahlungs-HBG 13.860 EUR.
- [ÖGK AK-Umlage](https://www.oegk.at/cdscontent/?contentid=10007.904611&portal=oegkdgportal): 0,5 Prozent im unterstützten Standardfall.
- [ÖGK Wohnbauförderungsbeitrag](https://www.oegk.at/cdscontent/?contentid=10007.905054&portal=oegkdgportal): Arbeitnehmer 0,5 Prozent, bei Beschäftigung in Wien 0,75 Prozent ab 1.1.2026. Nicht der private Wohnort ist maßgeblich.
- [ÖGK Sonderzahlungen](https://www.oegk.at/cdscontent/?contentid=10007.905448&portal=oegkdgportal): keine AK-Umlage und kein Wohnbauförderungsbeitrag. Jährliche SV-Grenze chronologisch verbrauchen, nicht beide Zahlungen einzeln bei der monatlichen Grenze deckeln.
- [§ 67 Abs. 1, 2 und 12 EStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=67&FassungVom=2026-01-01): im unterstützten Bereich 620 EUR Freibetrag jährlich und sechs Prozent auf verbleibende Sonderzahlungssteuerbasis nach SV. Freibetrag zuerst bei erster Sonderzahlung verbrauchen.
- [§ 77 Abs. 4 EStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=77&FassungVom=2026-01-01): optionale Neuberechnung mit 30-Prozent-Begrenzung. Niedriglohnzone vorerst ausdrücklich ausgeschlossen, nicht ignoriert.

## Rechenweg und Rundung

1. Laufende Beitragsbasis min(Monatsbrutto, 6.930).
2. KV, PV, ALV, AK und WF einzeln auf Cent kaufmännisch runden und addieren.
3. Laufende Steuerbasis max(0, Brutto minus SV minus 11), mal zwölf.
4. Jahresprogression anwenden, Verkehrsabsetzbetrag abziehen, mindestens null, durch zwölf teilen und auf Cent runden.
5. Erste SZ-SV-Basis min(Brutto, 13.860). Zweite SZ-SV-Basis min(Brutto, verbleibende Jahresgrenze). KV, PV und ALV einzeln runden.
6. Sonderzahlungssteuer je Auszahlung auf Basis nach SV minus noch unverbrauchtem Freibetrag, sechs Prozent, auf Cent runden.
7. Netto ist Brutto minus gerundete SV minus gerundete Steuer. Jahreswerte sind zwölf Monatswerte plus zwei Sonderzahlungen.

Diese Rundung ist eine explizite experimentelle Entscheidung, kein bereits unabhängig bestätigter Lohnverrechnungsstandard. Cent-Differenzen gegenüber Rechnern mit anderer Komponentenrundung oder kumulierter Sonderzahlungssteuer sind möglich und vor Freigabe zu klären. Die Tests dokumentieren die gewählte Methode, sind keine amtlichen Abnahmefixtures.

## Erweiterung: Detailangaben und Berechnungsjahr 2027

Quellen, Zitate und Status je Wert: [research-details-2026-2027.md](research-details-2026-2027.md). Jahresparameter getrennt in `packages/core/src/params.ts` (Regelwerke `at-2026-0.4.0`, `at-2027-0.5.0`). Quellen sind ausschließlich jahresbezogen in den Jahresparametern hinterlegt; ein Ergebnis für 2027 nennt keine Fassung oder Quelle für 2026, außer ausdrücklich belegten Fundstellen (BGBl. 2026 als Kundmachung der Werte 2027, AMPFG § 2a in der Fassung 31.12.2026, Landesgesetz idF LGBl. 2026 in der Fassung 2027). Ohne Detailangaben bleiben die 2026-Beträge des Standardfalls centgenau unverändert.

Optionale Eingabefelder (alle anderen Felder werden abgewiesen):

| Feld | Bedeutung |
| --- | --- |
| `benefitInKindMonthly` | Monatlicher, bereits bewerteter Sachbezug. Erhöht SV-Grundlage, ALV-Staffel, AK, WF und Lohnsteuer, wird nicht ausgezahlt. `gross` und `net` bleiben Geldbeträge. Sonderzahlungen ohne Sachbezug. Fälle mit Begrenzung nach § 53 Abs. 1 ASVG werden abgewiesen. |
| `taxAllowanceAnnual` | Jahresbetrag laut Mitteilung zum Freibetragsbescheid (§ 63 EStG), mindestens 90 EUR oder 0. Nur laufende Bezüge. |
| `children[]` | `share` (2026: 1 oder 0.5; 2027 zusätzlich 0.75 oder 0.25), `under18Months` und/oder `over18Months` als Kalendermonatsbereiche. Keine Geburtsdaten nötig. |
| `soleEarner` | `kind` sole-earner oder single-parent, `children` nach § 106 Abs. 1 EStG. |
| `commuter` | `type` small (Massenverkehrsmittel zumutbar) oder large, ganze Kilometer, `daysPerMonth` 11+, 8-10 oder 4-7. Ganzjährig gleich. |
| `employmentCategory` | salaried oder wage-earner, ergebnisneutral. Lehrlinge nicht unterstützt. |
| `employmentStart` | Nur 2027, Pflicht sobald eine Beitragsgrundlage 2.751 EUR nicht übersteigt. |

Rechenweg laufender Monat (§ 66 EStG): Jahreseinkommen hochgerechnet = 12 × (Geldbezug + Sachbezug − SV) − 132 − Pendlerpauschale − Freibetrag, mindestens null. Tarif anwenden. Abziehen: Familienbonus des Monats × 12, AVAB/AEAB, Verkehrsabsetzbetrag (bei Pendlerpauschale erhöht und ohne Zwischenrundung eingeschliffen), Pendlereuro. Mindestens null, durch 12, auf Cent runden. Jahresbeträge werden so genau einmal pro Monat zu einem Zwölftel wirksam, der Familienbonus mit seinem Monatsbetrag. Die Jahresansicht summiert die tatsächlichen Monate und dupliziert keine Jahresbeträge.

Ergebnisvertrag, additiv: `monthlyVaries`, `monthlyPeriods` (Kalendermonate mit gleichem Betrag und gleichem Familienbonus) und Breakdown-Felder für Abzüge, Absetzbeträge, Tarifsteuer und Monatswerte. `monthlyVaries` ist nur wahr, wenn sich die tatsächlich ausgezahlten Monatsbeträge unterscheiden; unterscheidet sich nur der Familienbonus (etwa weil die Lohnsteuer ohnehin 0,00 beträgt), bleibt es falsch und ein eigener Hinweis erklärt das. Unterscheiden sich die Beträge, zeigt `monthly` den Betrag mit den meisten Monaten, bei Gleichstand (etwa 6 zu 6) den Betrag des früheren Kalendermonats. Ein negatives Netto (Sachbezug höher als die Abzüge deckende Geldbezüge) wird angezeigt, nicht unterdrückt, und mit Hinweis auf § 78 Abs. 4 EStG erklärt. 2027 nennt ein Familienbonus zur Gänze die Voraussetzungen nach § 33 Abs. 3a Z 2 lit. a bis c und § 129 Abs. 6 Z 5 EStG, ohne sie zu prüfen.

`region`: eines der neun Länder (`burgenland`, `carinthia`, `lower-austria`, `upper-austria`, `salzburg`, `styria`, `tyrol`, `vorarlberg`, `vienna`) oder `other` (jedes Land außer Wien). `other` wird nur aufgelöst, solange alle acht Länder einen belegten, einheitlichen Satz haben. Der Wohnbauförderungsbeitrag ist 2026 und 2027 für alle Länder im Landesrecht belegt.

ALV 2027 für ab 1.1.2027 begonnene Dienstverhältnisse über 2.539 bis 2.751 EUR (laufende Beitragsgrundlage einschließlich Sachbezug oder Sonderzahlung): strittig zwischen Wortlaut des § 11 Abs. 6 AMPFG (2 Prozent) und Gesetzesmaterialien 49/AAA XXVIII. GP sowie Tarifsystem des Dachverbands (2,95 Prozent). Ohne fachliche Freigabe kein Ergebnis (`unsupported` mit Begründung), alle übrigen Fälle 2027 werden berechnet. Regelwerk 2027 seit dieser Sperre `at-2027-0.4.0`, mit geringfügiger Beschäftigung `at-2027-0.5.0`.

Gesperrt: Dienstgeberkosten, ALV 2027 für neue Dienstverhältnisse über 2.539 bis 2.751 EUR, Familienbonus 75/25 nach Vollendung des 18. Lebensjahres, Begrenzung nach § 53 Abs. 1 ASVG, Werkverkehr und Jobticket.

## Erweiterung: geringfügige Beschäftigung (einfacher Fall)

Quellen, Zitate, Fassungsdaten und Status: [research-marginal-2026-2027.md](research-marginal-2026-2027.md). Geringfügigkeitsgrenze 2026 und 2027 je 551,10 EUR monatlich (§ 5 Abs. 2 ASVG mit § 810 Abs. 3 bzw. § 824 Abs. 2a ASVG). Grenze einschließlich: 551,10 ist geringfügig, 551,11 vollversichert.

| Feld | Bedeutung |
| --- | --- |
| `marginalEmployment` | `{ noOtherEmployment, noOtherIncome, noExceptionCase }`, jeweils boolean. Pflicht und nur zulässig bei einem Monatsentgelt (Geldbezug plus Sachbezug, § 49 Abs. 1 ASVG) bis zur Grenze. Alle `true`: Berechnung. Ein `false`: `unsupported` ohne Beträge. Fehlend unter der Grenze: `unsupported` mit neutraler Meldung („kann … sein“), weil Lehrverhältnisse (§ 4 Abs. 1 Z 2 ASVG) und die Fälle des § 5 Abs. 3 ASVG trotz gleichen Betrags nicht geringfügig sind. Vorhanden über der Grenze: `invalid`. |
| `noExceptionCase` | Bestätigt zugleich: kein Lehrverhältnis, keine Hausbesorgertätigkeit (§ 5 Abs. 3 Z 2), keine Kurzarbeit und kein Beginn, Ende oder Unterbrechung im Lauf eines Kalendermonats (§ 5 Abs. 3 Z 1 ASVG), also nur volle Monate. Beide Oberflächen verlangen diese Bestätigung ausdrücklich. |

Rechenweg: Dienstnehmer-SV in allen 14 Bezügen 0 (nur Unfallversicherung, Dienstgeber), Lohnsteuer mit den regulären Formeln (laufend § 66, Sonderzahlungen § 67 Abs. 1 Freigrenze), muss 0 ergeben, sonst `unsupported`. Netto = Brutto nur für die laufende Auszahlung unter den bestätigten Voraussetzungen. Spätere ÖGK-Vorschreibungen sind nur möglich bei geringfügiger Beschäftigung neben Vollversicherung (§ 53a Abs. 3 ASVG) oder wenn mehrere geringfügige Beschäftigungen zusammen die Grenze übersteigen (§§ 471f ff. ASVG); eine Pflichtveranlagung (§ 41 Abs. 1 EStG) setzt weitere Einkünfte voraus. Beides ist durch die Bestätigungen ausgeschlossen. Eine Antragsveranlagung bleibt immer möglich, führt aus diesem Bezug allein aber zu keiner Einkommensteuer. Detailangaben (Sachbezug, Freibetrag, Familienbonus, AVAB/AEAB, Pendler) werden im geringfügigen Zweig abgewiesen. Ergebnis additiv `employmentType` und `marginalThresholdMonthly`. Übersteigen Geld- und Sachbezug zusammen die Grenze bei einem Geldbezug unter 551,11 EUR (etwa 500 + 100), ist das keine geringfügige Beschäftigung; der vollversicherte Zweig unterstützt diesen Geldbezug nicht, daher `unsupported` mit Begründung statt geschätzter Beträge. Keine Arbeiterkammerumlage: abgeleitet aus § 61 Abs. 2 bis 4 AKG mit § 7 Z 3 lit. a und § 58 Abs. 2 ASVG, nicht aus § 17 Abs. 2 AKG.

Eingabe als Jahresbrutto (Oberflächen): Jahresbetrag = 14 gleiche Bezüge, Grenzprüfung auf dem Monatsbezug (Jahresbetrag / 14). 14 × 551,10 = 7.715,40 EUR ist der höchste geringfügige Jahresbetrag in diesem Modell.

## Noch offen

Unabhängige fachliche Prüfung, Abgleich mit Referenzabrechnungen, Sonderzahlungs-Kumulierung und Rundungsnachweis, Niedriglohnzone, Familien-/Pendlerfälle, Dienstgeberansicht, weitere Jahre. Keine dieser offenen Prüfungen wird durch erfolgreiche CI erledigt.
