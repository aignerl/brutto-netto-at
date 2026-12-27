# Experimentelles Regelwerk 2026

SPDX-License-Identifier: MIT

## Umfang und Status

Technisch implementiert, **nicht unabhängig fachlich freigegeben**. Ganzjährig vollversicherte Arbeitnehmer unter 60, zwölf gleich hohe laufende Bezüge und zwei getrennte gleich hohe Sonderzahlungen. Beschäftigungsort Wien oder übriges Österreich. Keine individuellen Begünstigungen oder Sonderfälle. Monatsbrutto nur 2.000 bis einschließlich 12.500 EUR. Keine Arbeitgeberkosten, inverse Netto-Brutto-Suche oder Pensionen. Kein E-card-Serviceentgelt. Jahresansicht summiert die modellierten Auszahlungen und ist keine Veranlagungsberechnung.

Die Untergrenze verhindert derzeit die Anwendung noch nicht implementierter Niedriglohnregeln nach § 77 Abs. 4 EStG. Die Obergrenze hält das Jahressechstel bei maximal 25.000 EUR und damit unterhalb der höheren Sonderzahlungstarife. Es wird nicht stillschweigend mit 2026-Daten für 2027 gerechnet.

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

## Noch offen

Unabhängige fachliche Prüfung, Abgleich mit Referenzabrechnungen, Sonderzahlungs-Kumulierung und Rundungsnachweis, Niedriglohnzone, Familien-/Pendlerfälle, Dienstgeberansicht, weitere Jahre. Keine dieser offenen Prüfungen wird durch erfolgreiche CI erledigt.
