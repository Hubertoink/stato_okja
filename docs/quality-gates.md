# Quality Gates

## Backend-Lint

`npm run lint:check --workspace=backend` ist ein rein lesender Check und darf keine Dateien ändern.
Das aktuelle Budget beträgt **0 Warnungen**; ESLint meldet die tatsächliche Anzahl und schlägt fehl,
sobald eine Warnung entsteht. `npm run lint:fix --workspace=backend` ist ausschließlich der explizite,
lokale Reparaturschritt. Seed-CLI-Ausgaben und bewusst untypisierte Test-Doubles sind gezielt von den
jeweils unpassenden Regeln ausgenommen; der Produktivcode bleibt davon erfasst.

## TypeScript-Striktheit

Die globale Backend-Konfiguration bleibt während der Migration kompatibel. Der separate Check
`npm run type-check:strict --workspace=backend` prüft den Auth-Scope und die DTO-Grenzen bereits
mit allen Strict-Optionen. Weitere fachliche Module werden erst nach eigener Fehlerbereinigung in
`backend/tsconfig.quality.json` aufgenommen; damit bleibt die Verschärfung nachvollziehbar und
kein Big-Bang.

## Geplante Migration auf Recharts 3

Der Versionssprung aus [PR #148](https://github.com/Hubertoink/stato_okja/pull/148)
benötigt einen eigenen PR auf aktuellem `main`. Bis dahin bleibt Recharts 2 im Einsatz.

1. Recharts im Frontend aktualisieren und nur die zugehörigen Lockfile-Änderungen übernehmen.
2. Die Tooltip-Formatter in Dashboard, StatisticsPieChartCard, TeamParticipationChart und TeamStatistics
   auf die neuen Werttypen umstellen. Fehlende Werte explizit behandeln und die deutsche Zahlen-
   und Prozentdarstellung beibehalten. In StatisticsBarChartCard die Labels eingrenzen und die
   schreibgeschützte Payload ohne veränderbaren Type-Cast verarbeiten.
3. Tests für Nullwerte, leere Datenreihen und mehrzeilige Beschriftungen ergänzen. Dashboard,
   Umfragen und Teamstatistik mit echten Diagrammen bei schmaler und breiter Ansicht prüfen.
   PNG- und PDF-Exporte auf Farben, Achsen, Legenden und ausgeblendete Tooltips vergleichen.
4. Erst nach erfolgreichem Frontend-Lint, Typecheck, UI-Tests, Produktionsbuild und
   Container-Build freigeben.

## Sicherheitsprüfungen für main

Änderungen an `main` laufen über einen Pull Request. Die Freigabe setzt erfolgreiche Tests mit
PostgreSQL, den Container-Scan mit SBOM, eine Installation mit Wiederherstellung und Dependency
Review voraus. CodeQL prüft die Anwendung und die Actions auf neue Befunde ab „High“.
Der Windows-Workflow läuft nur bei relevanten Dateiänderungen. Er bleibt deshalb außerhalb der
allgemeinen Pflichtprüfungen. Direkte Updates von `dev` und `demo` bleiben möglich.

Dependabot prüft reguläre Updates montags. Sicherheitsupdates laufen unabhängig davon.
Patch- und Minor-Updates werden nach Anwendungsbereich gruppiert. NestJS einschließlich CLI
und Tests bildet eine eigene Gruppe. Major-Updates werden einzeln geprüft. Automatisches
Mergen bleibt deaktiviert.

Der Workflow `Dependency health` führt täglich um 07:17 UTC und auf manuellen Aufruf
`npm audit` für beide Lockfiles aus. Ab „High“ schlägt der jeweilige Job fehl. Die
Zusammenfassung verlinkt fehlgeschlagene Dependabot-Läufe der vergangenen 36 Stunden. Das Zeitfenster überlappt, damit auch später abgeschlossene Läufe erfasst werden.
Bei Konflikten die Versionsvorgaben im betroffenen Paket und die Overrides prüfen, das
Lockfile aktualisieren und die zugehörigen Tests ausführen. Die Überwachung blockiert
keine unabhängigen Pull Requests.
