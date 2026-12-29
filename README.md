# Brutto-Netto AT

Österreichischer Brutto-Netto-Rechner als lokal ausführbare Bibliothek mit unabhängigem Referenz-Frontend.

## Status

Experimentelle Implementierung für 2026 und 2027 (vollversichert 551,11 bis 12.500 EUR Monatsbrutto; darunter nur der einfache Fall einer einzigen geringfügigen Beschäftigung mit ausdrücklicher Bestätigung, [Quellen](docs/research-marginal-2026-2027.md)) mit optionalen Detailangaben: Sachbezug, Lohnsteuerfreibetrag, Familienbonus Plus, Alleinverdiener-/Alleinerzieherabsetzbetrag, Pendlerpauschale/Pendlereuro und Beschäftigtengruppe. Nicht belegte oder mehrdeutige Konstellationen werden abgewiesen, Dienstgeberkosten sind nicht implementiert. Noch keine unabhängige fachliche Freigabe. Details: [Regelwerk und Grenzen](docs/rules-2026.md), [Quellenrecherche 2026/2027 mit Zitaten](docs/research-details-2026-2027.md). Nicht für Lohnabrechnungen oder finanzielle Entscheidungen verwenden.

## Architektur

- `packages/core`: TypeScript-Berechnungskern, unabhängig von UI, Server und Netzwerk.
- `apps/web`: Vue-3/Vite-Referenz-Frontend, Berechnung direkt im Browser.
- `examples/node`: ausführbares Beispiel zur lokalen Verwendung ohne Oberfläche.
- `docs`: Architektur, fachlicher Umfang und Freigabeprozess.

Dezimalarithmetik mit decimal.js, Kern-/Adaptertests mit Vitest und Browserprüfungen mit Playwright. Noch kein npm-Paket oder öffentlicher Rechnerdienst veröffentlicht.

Kein gehosteter API-Dienst, kein SaaS und keine Übermittlung von Gehalts- oder Familiendaten erforderlich. Eigene Frontends sollen den Kern direkt verwenden können.

## Lizenzen

- Berechnungskern (`packages/core/**`): **LGPL-3.0-only**, einschließlich der ergänzend anwendbaren GPL-3.0-Bedingungen.
- Referenz-Frontend (`apps/web/**`), Beispiele, Dokumentation und Projektwerkzeuge: **MIT**, soweit keine abweichende Kennzeichnung besteht.
- Lizenztexte und genaue Abgrenzung: [LICENSE](LICENSE).

Eigene Frontends dürfen geschlossen bleiben. Bei Verwendung des LGPL-Kerns sind dessen Bedingungen einzuhalten, insbesondere Quellcodezugang für weitergegebene Änderungen und Austauschbarkeit der Bibliothek. Ein Browser-Bundle hebt diese Pflichten nicht auf. Kein Zwang zu einem Pull Request, Beiträge sind willkommen.

## Mitarbeit und lokale Prüfung

Siehe [CONTRIBUTING.md](CONTRIBUTING.md). Beiträge per Fork und Pull Request, mit `git commit -s`. Keine zusätzlichen Urheberrechtsübertragungen oder CLA.

```sh
npm ci
npm ci --prefix apps/web
npm run check
npm run example
npm run dev
# optional: Browser installieren und Tests ausführen
(cd apps/web && npx playwright install chromium)
npm run test:e2e
```

Die CI prüft Tests, Typen, Build, Browserabläufe und Lizenz-/Projektdateien. Erfolgreiche Tests sind keine unabhängige fachliche Freigabe. Statische Frontend-Ausgabe: `apps/web/dist`. Zur LGPL-konformen Auslieferung Quellcode, Lizenztexte und Anleitung zum Neuaufbau/Austausch des Kerns mitgeben. `npm run build` baut die Anwendung aus dem bereitgestellten Quellcode neu.

## Rechtliche und fachliche Grenzen

Unverbindliches Entwicklungsprojekt, keine individuelle steuerliche, sozialversicherungsrechtliche oder arbeitsrechtliche Beratung. Ein Haftungshinweis ersetzt keine Prüfung des Rechenkerns. Zwingende gesetzliche Rechte bleiben unberührt.

Projektcode und künftige Marke/Logos sind getrennt zu behandeln. Fremde Logos, Screenshots und proprietärer Rechnercode werden nicht mitveröffentlicht.
