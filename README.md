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

## Lizenzentscheidung offen

Apache-2.0 wird vorgeschlagen, ist aber noch nicht vom Projektinhaber bestätigt. Bis zur Aufnahme einer LICENSE-Datei wird keine allgemeine Open-Source-Nutzungslizenz eingeräumt. Die öffentliche Sichtbarkeit allein erlaubt keine beliebige Weiterverwendung.

## Rechtliche und fachliche Grenzen

Unverbindliches Entwicklungsprojekt, keine individuelle steuerliche, sozialversicherungsrechtliche oder arbeitsrechtliche Beratung. Ein Haftungshinweis ersetzt keine Prüfung des Rechenkerns. Zwingende gesetzliche Rechte bleiben unberührt.

Projektcode und künftige Marke/Logos sind getrennt zu behandeln. Fremde Logos, Screenshots und proprietärer Rechnercode werden nicht mitveröffentlicht.
