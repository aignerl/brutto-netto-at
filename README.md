# Brutto-Netto AT

Österreichischer Brutto-Netto-Rechner als lokal ausführbare Bibliothek mit unabhängigem Referenz-Frontend.

## Status

Frühe Konzeptphase. Noch kein implementierter oder fachlich freigegebener Lohnrechenkern. Nicht für Lohnabrechnungen oder finanzielle Entscheidungen verwenden.

## Architektur

- `packages/core`: geplanter TypeScript-Berechnungskern, unabhängig von UI, Server und Netzwerk.
- `apps/web`: geplantes Vue-3/Vite-Referenz-Frontend, Berechnung direkt im Browser.
- `examples/node`: geplantes Beispiel zur lokalen Verwendung ohne Oberfläche.
- `docs`: Architektur, fachlicher Umfang und Freigabeprozess.

Dezimalarithmetik mit decimal.js, Kern-Tests mit Vitest, UI-Tests mit Playwright sind vorgesehen. Noch keine Pakete oder ausführbare Berechnung veröffentlicht.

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
npm run check
```

Das aktuelle TypeScript-Grundgerüst prüft nur einen ausdrücklich nicht implementierten Ergebnisvertrag, nicht österreichische Lohnberechnungen. Die CI prüft Tests, Typen, Build und Lizenz-/Projektdateien. Browser-Tests folgen mit dem ersten ausführbaren Frontend.

## Rechtliche und fachliche Grenzen

Unverbindliches Entwicklungsprojekt, keine individuelle steuerliche, sozialversicherungsrechtliche oder arbeitsrechtliche Beratung. Ein Haftungshinweis ersetzt keine Prüfung des Rechenkerns. Zwingende gesetzliche Rechte bleiben unberührt.

Projektcode und künftige Marke/Logos sind getrennt zu behandeln. Fremde Logos, Screenshots und proprietärer Rechnercode werden nicht mitveröffentlicht.
