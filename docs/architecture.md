# Architektur und Freigabe

## Grenzen

Berechnungskern als reine TypeScript-Bibliothek mit strukturierten Eingaben und Ergebnissen. Keine HTTP-API notwendig. Keine UI-Abhängigkeiten, Telemetrie oder persistierten personenbezogenen Daten im Kern. Referenz-Frontend importiert denselben Kern, keine duplizierten Jahrestabellen.

## Ergebnisvertrag

Beträge als explizite Dezimalwerte/Strings, dokumentierte Rundung je Schritt. Ergebnisse sollen Bemessungsgrundlagen, Regelwerksversion, Rechtsstand, Quellen, Warnungen und nicht unterstützte Fälle ausweisen. Keine scheinpräzisen Ergebnisse für nicht implementierte Fälle.

## Fachliche Freigabe

Jahresregeln getrennt versionieren. Keine Werte allein aus früheren Entwurfsnotizen als geprüft übernehmen. Insbesondere 2027-Regeln vor Implementierung erneut gegen Primärquellen prüfen. Prüfstatus pro Jahr: geplant, experimentell, validiert. Grenzwerte, Sonderzahlungen, Familienbonus, Eintrittsdatum und inverse Netto-Brutto-Suche gesondert testen. Beispiele anonym und synthetisch.

## Geplanter Ablauf

1. Lizenzaufteilung bestätigt: LGPL-3.0-only für den Kern, MIT für das Frontend und Projektwerkzeuge.
2. Reproduzierbares Monorepo mit TypeScript, decimal.js, Vue/Vite, Vitest und Playwright aufsetzen.
3. Eingabe-/Ergebnistypen und unterstützten Standardfall festlegen.
4. Jahresparameter mit präziser Quellen- und Gültigkeitsprüfung erfassen.
5. Kern testgetrieben implementieren und unabhängig fachlich prüfen.
6. Referenz-Frontend anbinden. Kein automatischer Deploy auf aigner.tax.
