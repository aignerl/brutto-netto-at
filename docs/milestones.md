# Erster Implementierungsschritt

SPDX-License-Identifier: MIT

## Experimenteller Standardfall

Erster Zielumfang: ganzjährig beschäftigte, vollversicherte Arbeitnehmer unter 60 Jahren mit zwölf gleichen laufenden Bezügen und zwei gleich hohen Sonderzahlungen. Keine Familien-/Pendlerbegünstigungen, Sachbezüge, Überstunden, Freibeträge, Mehrfachbeschäftigung, unregelmäßigen Entgelte oder Arbeitgeberkosten.

2026 wird zuerst anhand tatsächlich gelesener Quellen implementiert. Frühere 2027-Entwurfsangaben sind keine belastbaren Jahresdaten. 2027 bleibt bis zur gesonderten Quellenprüfung gesperrt.

Der Kern muss ungültige Eingaben, nicht unterstützte Fälle und experimentelle Ergebnisse eindeutig unterscheiden. Beträge werden als Dezimalstrings ausgegeben. Keine Ersatzwerte, keine stillen Rückfälle auf ein anderes Jahr und keine Nettoergebnisse bei Fehlern.

## Abnahme dieser Etappe

- Quellen und verwendete Formeln im Repository.
- Nachvollziehbare Komponenten-, Grenzwert- und Invariantentests.
- Lokaler Node-Aufruf ohne UI oder Netzwerk.
- Vue-Frontend verwendet genau denselben Kern.
- Desktop/Mobil-Browserprüfung und erfolgreiche CI.
- Lizenzhinweise und Austauschbarkeit des Kerns dokumentiert.

Eine technisch erfolgreiche Etappe bleibt experimentell. Eine unabhängige fachliche Prüfung der Berechnung ist separat erforderlich. Kein Deployment auf aigner.tax.
