# Mitarbeit

Jede Person kann Issues erstellen, forken und Pull Requests einreichen. Direkte Schreibrechte werden nicht automatisch vergeben. Anfangs ist @aignerl alleiniger Maintainer und Administrator. Wiederholt verlässliche Beiträge können zu einer ausdrücklichen Einladung als Maintainer führen. Fachliche Reviewer brauchen kein Schreibrecht.

## Ablauf

1. Bei größeren Änderungen zuerst ein Issue eröffnen und den Umfang abstimmen.
2. Fork und Feature-Branch erstellen.
3. Änderungen mit Tests und Dokumentation umsetzen. `npm ci && npm run check` ausführen.
4. Jeden Commit mit `git commit -s` signieren (DCO-Abzeichnung, keine kryptografische Signatur erforderlich).
5. Pull Request eröffnen. Automatische Checks und Prüfung durch den Maintainer abwarten.

## Fachliche Anforderungen an Änderungen am Kern

- Betroffenes Jahr und unterstützte Fallkonstellation nennen.
- Primärquelle mit Paragraph/Absatz, URL, Fassung, Gültigkeitszeitraum und Abrufdatum belegen.
- Reproduzierbaren synthetischen Testfall einschließlich erwarteter Ergebnisse und Herleitung beifügen.
- Grenzwerte und Rundungsfälle testen. Veränderungen bisheriger Ergebnisse offenlegen.
- Softwaretests ersetzen kein unabhängiges fachliches Review. Ohne dokumentierte unabhängige Prüfung keine fachliche Freigabe, Status bleibt experimentell.
- Weder reale Lohnabrechnungen noch personenbezogene Gehalts-, Familien-, Steuer- oder Kontodaten öffentlich einstellen.

## DCO und Lizenzen

Mit `Signed-off-by: Name <email>` bestätigst du das [Developer Certificate of Origin 1.1](DCO). Verwende eine gültige Identität und E-Mail-Adresse, deren Veröffentlichung du zustimmst. Ein GitHub-noreply-Konto ist möglich. Jeder PR-Commit muss eine zur Commit-Autoridentität passende Abzeichnung besitzen.

Keine CLA und keine Abtretung des Urheberrechts. Kernbeiträge: LGPL-3.0-only. Frontend und Projektwerkzeuge: MIT. Drittcode nur mit dokumentierter kompatibler Lizenz einbringen.

## Review und Übernahme

Fremde Beiträge werden von @aignerl geprüft, nicht automatisch übernommen. `main` verlangt einen Pull Request und erfolgreiche Checks. Eine zwingende zusätzliche Freigabe ist zunächst nicht aktiviert, damit der einzige Maintainer eigene PRs übernehmen kann. Sobald ein zweiter Maintainer verfügbar ist, unabhängige Freigabe auch technisch verpflichtend konfigurieren. Bypass-Rechte werden nicht als normaler Workflow verwendet.

## Sicherheit

Sicherheitsprobleme nicht mit ausnutzbaren Details öffentlich melden. Wenn verfügbar, GitHubs Private Vulnerability Reporting im Security-Tab verwenden. Andernfalls zunächst ein Issue ohne sensible Details mit der Bitte um einen vertraulichen Meldeweg eröffnen.
