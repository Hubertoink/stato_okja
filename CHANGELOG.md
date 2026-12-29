# StatO – Changelog

Alle wichtigen Änderungen an diesem Projekt werden in dieser Datei dokumentiert.

Das Format basiert auf [Keep a Changelog](https://keepachangelog.com/de/1.0.0/),
und dieses Projekt hält sich an [Semantic Versioning](https://semver.org/lang/de/).

---

## [Unreleased]

## [1.27.11] - 2026-12-29

### Mobile Formulare

- Aktivitäten, Logbucheinträge, Umfragen und Projekte haben auf dem Smartphone einen einheitlichen Aufbau. Der Titel erscheint in der gewählten Akzentfarbe und die Schaltfläche zum Speichern bleibt beim Scrollen erreichbar.
- Den Titel einer Aktivität können Sie direkt in der Kopfzeile bearbeiten. Die Kategorie steht unter dem Standort. Bei Aktivitäten und Projekten zeigt die Auswahl die Farben der Kategorien.
- Für Projektbilder gibt es eine eigene Dateiauswahl. In Umfragen lassen sich die Grunddaten und Fragen in getrennten Ansichten bearbeiten.

### Auswahlmenüs

- Eintragsart und Sichtbarkeit im Logbuch, Antwortformate in Umfragen und weitere Auswahlfelder verwenden das StatO-Design. Auf dem Desktop orientieren sich Schriftgröße und Zeilenhöhe am Statusmenü „Stattgefunden“. Auf Touchgeräten bleiben die Einträge größer.
- Mit den Pfeiltasten können Sie durch die Liste navigieren. Die Eingabetaste übernimmt die Auswahl, die Escape-Taste schließt die Liste und lässt das Formular geöffnet.

### Hinweise zum Update

- Sichern Sie vor dem Update die Datenbank und die Uploads. Der Wechsel von 1.27.10 auf 1.27.11 erfordert keine neue Datenbankmigration.
- Die Windows-App zeigt die neuen Auswahlmenüs nach dem Update des verbundenen StatO-Servers an.

## [1.27.10] - 2026-12-29

### Statistik

- Auf dem Smartphone schließt sich der Hinweis im Wochenprofil beim Scrollen oder beim Tippen außerhalb des gewählten Zeitfensters. Mit der Tastatur lässt er sich über die Escape-Taste schließen.
- Die Hinweise in den vier kleinen Verlaufsdiagrammen für Aktivitäten, Teilnahmen, Teilnahmen pro Stunde und Gesamtstunden übernehmen die Farben der übrigen Diagramme im hellen und dunklen Design.
- Die unten angedockte Filterleiste bleibt vor den Diagrammen sichtbar und bedienbar.

### Wartung und Sicherheit

- Die Updates für `postcss-selector-parser` und `parse5` schließen zwei Sicherheitslücken in den Build- und Testwerkzeugen. Außerdem wurden Abhängigkeiten von Backend, Frontend und Desktop aktualisiert.

### Hinweise zum Update

- Sichern Sie vor dem Update die Datenbank und die Uploads. Der Wechsel von 1.27.9 auf 1.27.10 erfordert keine neue Datenbankmigration.
- Die Windows-App zeigt die Änderungen an der Statistik nach dem Update des verbundenen StatO-Servers an.

## [1.27.9] - 2026-12-24

### Anmeldung

- Der animierte Farbverlauf auf der Anmeldeseite benötigt weniger Rechenleistung. Besonders auf hochauflösenden Bildschirmen und bei Mausbewegungen läuft die Animation flüssiger.
- Farben und Bildausschnitt bleiben erhalten. Die Körnung bleibt jetzt an Ort und Stelle. Bei aktivierter Einstellung für reduzierte Bewegung erscheint ein Standbild.

### Hinweise zum Update

- Sichern Sie vor dem Update die Datenbank und die Uploads. Der Wechsel von 1.27.8 auf 1.27.9 erfordert keine neue Datenbankmigration.
- Die Windows-App zeigt die optimierte Anmeldung nach dem Update des verbundenen StatO-Servers an.

## [1.27.8] - 2026-12-22

### Aktivitäten und Kalender

- Ein Klick auf eine Aktivität öffnet am Desktop zuerst die kompakte Detailansicht. Über den Stift neben dem Schließen-Symbol wechseln Sie zur Bearbeitung.
- In der Aktivitätenübersicht sowie in der Monats-, Wochen- und Tagesansicht des Kalenders bietet das Drei-Punkte-Menü die Aktionen „Info“, „Bearbeiten“ und „Löschen“. Vor dem Löschen erscheint eine Rückfrage mit Name und Datum der Aktivität.
- Besuchermerkmale stehen in der Detailansicht direkt unter den Teilnehmerzahlen. Bei Merkmalen mit mehreren Antwortmöglichkeiten zeigt die Übersicht auch die Anzahl ohne Angabe.

### Darstellung

- Die Oberfläche verwendet einheitlich die kompakte Darstellung. Die Auswahl der Ansichtsgröße entfällt. Der StatO-Schriftzug in der Seitenleiste ist größer.
- In der Systemübersicht entfällt die Schaltfläche „Aktualisieren“.

### Hinweise zum Update

- Sichern Sie vor dem Update die Datenbank und die Uploads. Der Wechsel von 1.27.7 auf 1.27.8 erfordert keine neue Datenbankmigration.
- Die Windows-App zeigt die neue Oberfläche nach dem Update des verbundenen StatO-Servers an.

## [1.27.7] - 2026-12-22

### Systemverwaltung

- Superadmins starten in einer Systemübersicht mit Organisations- und Benutzerzahlen, offenen Einladungen, Anmeldungen und technischen Statusangaben.
- Der Wechsel in eine Organisation entfällt für Superadmins. Die Fachbereiche einschließlich Stammdaten, Betrieb und Statistik sind auch über direkte API-Aufrufe gesperrt. Für die fachliche Arbeit ist ein separates Organisationskonto erforderlich.
- Benutzer, Organisationen, Rechtstexte, Audit und Datenverwaltung bleiben verfügbar. Die Datenverwaltung erlaubt weiterhin Zugriff auf Rohdaten, Uploads, Exporte, Importe und Löschfunktionen.

### Organisationen und Rechtstexte

- Die Benutzerliste einer Organisation öffnet den vollständigen Einladungsdialog mit vorausgewählter Organisation und Rollenwahl. Superadmins können das Ziel wechseln.
- Auf kleinen Bildschirmen zeigt die Organisationsübersicht die Hierarchie als aufklappbare Karten. Aktionsmenüs und die erste Organisationszeile in der Benutzerverwaltung bleiben beim Öffnen an ihrer Position.
- Der Importbutton für Rechtstexte erscheint erst nach der Dateiauswahl.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Der Wechsel von 1.27.6 auf 1.27.7 erfordert keine neue Datenbankmigration.
- Die Windows-App aktualisiert Electron auf 45.8.2. Für die neuen Verwaltungsfunktionen muss auch der verbundene Server aktualisiert werden.

## [1.27.6] - 2026-12-21

### Benutzerverwaltung

- Die Filter „Alle“, „Aktiv“ und „Eingeladen“ stehen wie bei den Organisationen direkt unter der Überschrift. Die Zahlen in den Filtern zeigen, wie viele Konten zur aktuellen Suche passen.
- Die Lupe neben der Schaltfläche zum Einladen oder Anlegen öffnet die Suche nach Name, E-Mail oder Organisation. Nach dem Schließen bleibt der Suchbegriff sichtbar. Er lässt sich entfernen, ohne den gewählten Status zu ändern.
- Auf kleinen Bildschirmen öffnet das Plus neben der Lupe den Dialog zum Einladen oder Anlegen.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Für den Wechsel von 1.27.5 auf 1.27.6 ist keine neue Datenbankmigration erforderlich.
- Die Windows-App zeigt die neue Benutzerverwaltung nach dem Update des verbundenen Servers.

## [1.27.5] - 2026-12-21

### Organisationen und Benutzer

- Die Organisationsübersicht lässt sich nach Haupt- und Unterorganisationen filtern. Die Zahl im jeweiligen Filter zeigt, wie viele Organisationen dazugehören.
- In den Vererbungsregeln zeigt eine Vorschau vor dem Speichern, welche Einträge die Unterorganisation übernimmt und welche sie selbst verwaltet. Tags und Kohorten lassen sich einzeln an- und abwählen. Beim Wechsel der Bereiche bleibt das Fenster auf dem Desktop gleich groß.
- In der Benutzerverwaltung stehen die Aktionen für ein Konto in einem gemeinsamen Menü. Superadmins sehen bei mehreren Mitgliedschaften die Rolle je Organisation.

### Statistik und Bedienung

- Die Kennzahlen in der Statistik zeigen den Wochenverlauf für die gefilterten Daten. Die Werte einzelner Wochen lassen sich direkt im Diagramm ablesen.
- Dialoge lassen sich in der Weboberfläche und in der Windows-App einheitlich oben rechts schließen.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Für den Wechsel von 1.27.4 auf 1.27.5 ist keine neue Datenbankmigration erforderlich.
- Die Windows-App zeigt die neue Organisationsverwaltung und die Wochenverläufe nach dem Update des verbundenen Servers.

## [1.27.4] - 2026-12-20

### Navigation und Statistik

- In der Seitenleiste bleiben weitere Menüpunkte beim Scrollen hinter der Organisationsauswahl, den Einstellungen und dem Profil leicht sichtbar. Sie werden zum Rand hin unschärfer.
- In der Teamstatistik sind Mitarbeitende und Leitung sowie Ehrenamtliche und Helfer jeweils alphabetisch gruppiert. Weitere Teammitglieder bleiben auch bei älteren Einsätzen auswählbar.
- Das Exportmenü über „Stunden je Einsatztag“ öffnet sich ohne Verschieben. Im PNG bleiben die Wortabstände der Überschrift erhalten.
- Die Statistikfilter und ausgewählte Kennzahlen auf dem Dashboard und in der Statistik greifen die Farbverläufe der Anmeldung auf.

### Technische Änderungen

- Der Prozesseditor und die Datenbankansicht verwenden React Flow 13.1.0. Die Frontend-Tests laufen mit Vitest 5.1.2 und jest-dom 8.0.0.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Für den Wechsel von 1.27.3 auf 1.27.4 ist keine neue Datenbankmigration erforderlich.
- Die Windows-App zeigt die überarbeitete Oberfläche nach dem Update des verbundenen Servers.

## [1.27.3] - 2026-12-18

### Server und Installation

- Die Container für Backend, Frontend und Datensicherung sind deutlich kleiner. StatO verwendet für alle drei Dienste Alpine Linux und prüft die installierten Pakete auf AMD64 und ARM64.
- Das allgemeine Frontend-Image leitet API-Anfragen wieder an das lokale Backend weiter. Damit entfällt der Fehler HTTP 502, der bei Version 1.27.2 auftreten konnte. Das vom Installer verwendete On-Prem-Image war davon bereits ausgenommen.
- Die Nginx-Zugriffsprotokolle enthalten keine URLs oder Referrer mehr. Damit bleiben auch die Tokens in Einladungslinks, Passwortlinks und Umfragelinks aus diesen Protokollen heraus.
- Vor der Freigabe prüft StatO die Proxy-Konfiguration und die Paketerkennung beider Plattformen. Der Docker-Tag `latest` wird erst nach der gemeinsamen Prüfung gesetzt.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Für das Update von 1.27.2 auf 1.27.3 ist keine neue Datenbankmigration erforderlich.
- Für die Änderungen an den Containern den Server aktualisieren und die Container neu erstellen. Die Windows-App wird separat verteilt.

## [1.27.2] - 2026-12-18

### Aktivitäten und Organisationswechsel

- Nach dem Speichern zeigt StatO bestätigte Änderungen direkt in der passenden Aktivitätenliste und im Kalender an. Die Daten werden im Hintergrund abgeglichen. Große Listen laden schneller.
- Beim Organisationswechsel werden Suche und Filter für Aktivitäten, Angebote und Projekte, Logbuch und Statistik zurückgesetzt. Der Kalender springt auf das aktuelle Datum. Innerhalb derselben Organisation bleiben Filter und Listenposition beim Bearbeiten erhalten.
- Eine verspätete Profilantwort kann die zuvor ausgewählte Organisation und Rolle nicht mehr wiederherstellen. Der Wechsel wartet nicht mehr auf die Dashboard-Statistik.

### Besuchermerkmale

- Die Statistik zeigt Kennzahlen, Verteilung und Zeitverlauf in eigenen Kacheln. Der Verlauf lässt sich nach Tag, Woche oder Monat anzeigen. Die Diagramme können als PNG heruntergeladen werden.
- Die gefilterte Aktivitätenliste ersetzt die Monatswerttabelle. Auch auf der Aktivitätenseite lassen sich Besuchermerkmale auswählen. Eine ausdrücklich erfasste Null zählt als Erhebung.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Für das Update von 1.27.1 auf 1.27.2 ist keine neue Datenbankmigration erforderlich.
- Bisher gemeinsam gespeicherte Filter für Aktivitäten, Projekte und Logbuch müssen einmal neu gesetzt werden. Die neuen Funktionen stehen auch über die Windows-App zur Verfügung, sobald der verbundene Server aktualisiert ist.

## [1.27.1] - 2026-12-18

### Neu

- Organisationen können eigene Besuchermerkmale anlegen und über die Vererbungsregeln weitergeben. Die Erfassung erfolgt freiwillig als Summe pro Aktivität, unabhängig von Alter und Geschlecht. In der Statistik lassen sich Merkmale und Antworten oben auswählen. Ein Ringdiagramm zeigt die Anteile an den erfassten Teilnahmen. Der zentrale Export bietet CSV und Excel für die aktuelle Auswahl.
- Die Zählfelder stehen direkt unter „Summe“. Ein Klick auf den Namen zeigt den hinterlegten Hinweis im gewählten Design. Im mobilen Zählmodus erhöht kurzes Tippen den Wert, Gedrückthalten verringert ihn.
- Administratoren können E-Mail-Einladungen eine persönliche Nachricht hinzufügen. Unter „Meine Daten“ ist die eigene Rolle sichtbar.

### Verbesserungen

- Die Teamstatistik zeigt Aktivitäten auch für das gesamte Team. Die Monatsbalken berücksichtigen die Auswahl. Ein Pfeil führt direkt zur jeweiligen Aktivität.
- Statistikexporte verwenden das deutsche Datumsformat. Lange Kategorielisten lassen sich aufklappen. Die Bearbeiten-Schaltflächen in den Stammdaten sind einheitlich rund.
- Beim Verschieben einer geplanten Aktivität von einem zukünftigen Datum auf heute oder früher wird „Stattgefunden“ vorgeschlagen. „Geplant“ bleibt manuell wählbar.

### Wartung

- Vite, semver, Nodemailer und qs wurden aktualisiert. Die Windows-App verwendet Electron 45.7.0.
- Die Laufzeitumgebungen der Server-Container basieren auf Debian. Damit ist der Server auch auf ARM64 unabhängig vom ausstehenden BusyBox-Update für Alpine.

### Hinweise zum Update

- Vor dem Update Datenbank und Uploads sichern. Die neue Datenbankmigration legt die Besuchermerkmale an. Für bestehende Aktivitäten bleiben diese Angaben leer.
- Die Windows-App 1.27.0 erhält die neuen Funktionen über den verbundenen Server ab 1.27.1. Die Serverversion 1.27.0 wurde bei der Sicherheitsprüfung gestoppt.

## [1.26.5] - 2026-12-13

### Änderungen

- StatO verwendet i18next 27.2.11. In der englischen Ansicht bleiben Uhrzeiten auf dem Dashboard und in den Aktivitätsdetails wie bisher ohne den deutschen Zusatz „Uhr“.
- Die Windows-App verwendet Electron 45.6.2.
- Die Bibliotheken für den E-Mail-Versand, die Datenabfrage und die HTML-Bereinigung wurden aktualisiert. Eine neue automatische Prüfung erkennt Versionskonflikte bei `form-data`.

### Hinweise zum Update

- Datenbank und Uploads vor dem Update sichern. Für das Update von 1.26.4 sind keine neuen Datenbankmigrationen oder Konfigurationswerte erforderlich.

## [1.26.4] - 2026-12-12

### Sicherheit

- StatO erzeugt temporäre Passwörter mit der Kryptografie-Funktion des Browsers.
- Das Backend verschlüsselt neue Cookies zur Sitzungserneuerung. Bestehende Sitzungen wechseln beim nächsten erfolgreichen Erneuern automatisch auf das neue Format.
- Die Statistik prüft die Datumsparameter für eigene Kennzahlen. Beim Import von Sicherungen verwendet StatO ausschließlich serverseitig erzeugte Dateinamen.
- Die API setzt eine Content Security Policy. Die Verarbeitung von Dateinamen und YAML-Vorlagen ist robuster.
- GitHub Actions prüft neue Abhängigkeiten und kontrolliert die Paketlisten täglich. Builds von Pull Requests benötigen keine Schreibrechte für die Container-Registry.

### Hinweise zum Update

- Datenbank und Uploads vor dem Update sichern. Für den Wechsel von 1.26.3 sind keine neuen Datenbankmigrationen oder Konfigurationswerte erforderlich.
- Alle Backend-Instanzen gemeinsam aktualisieren und den vorhandenen Wert für `JWT_SECRET` beibehalten. Nach einem Rollback auf eine ältere Version kann eine erneute Anmeldung erforderlich sein.

## [1.26.3] - 2026-12-12

### Sicherheit und Wartung

- Aktualisiert die Bibliotheken für Projektbeschreibungen, Datenexporte und den Bau der Web- und Windows-Anwendung.
- Aktualisiert NestJS, TypeORM, die Frontend-Bibliotheken und Electron auf 45.4.1.
- Das Backup-Image verwendet Alpine 3.25 für den PostgreSQL-16-Client und die Laufzeitumgebung.
- CodeQL prüft den Anwendungscode und die GitHub-Workflows. Die Tests für die Mandantenauswahl und den Passwortdialog warten auf die Anzeige der benötigten Daten.

### Hinweise zum Update

- Für den Wechsel von 1.26.2 sind keine zusätzlichen Datenbankmigrationen oder Konfigurationsänderungen erforderlich.
- Vor dem Update Datenbank und Uploads sichern. Backend, Frontend und Backup gemeinsam aktualisieren. Für Windows steht ein eigener Installer bereit.

## [1.26.2] - 2026-11-23

### Windows Desktop

- Die Serverauswahl und die Dialoge „Server wechseln“ und „Desktop-Updates“ übernehmen die getönte Kopfzeile mit Titel in der Akzentfarbe und die neutrale Fußzeile der App.
- In beiden Dialogen hebt sich das Schließen-Symbol beim Überfahren mit der Maus rot ab. Die Farben folgen dem aktiven Theme. Bei Tastaturbedienung bleibt der Fokus sichtbar.

### Hinweise zum Update

- Für das Update von 1.26.1 sind keine zusätzlichen Migrationen oder Konfigurationsänderungen erforderlich.

## [1.26.1] - 2026-11-23

### Änderungen

- Beim Anlegen und Bearbeiten von Projekten scrollt der Formularinhalt zwischen Titel und Aktionsleiste. In der Upload-Verwaltung bleiben Titel und Schließen-Schaltfläche beim Scrollen sichtbar.
- Start- und Endzeit zeigen bei leerer Eingabe `--:--` und ein Uhrsymbol zur Zeitauswahl. Beim Speichern markieren die Formulare ungültige Zeiten direkt am Feld und fokussieren die erste fehlerhafte Eingabe.
- Der Windows-Dialog „Desktop-Updates“ zeigt den Status mit Symbol und die installierte Version zusammen an. Die jeweils verfügbare Aktion steht in einer separaten Fußzeile.

### Hinweise zum Update

- Bestehende Installationen können von 1.26.0 ohne zusätzliche Migration oder Konfiguration aktualisieren.

## [1.26.0] - 2026-11-22

### Added
- Unter „Meine Daten“ können Nutzer ihre Anmeldeadresse für alle Organisationen ändern. Nach Eingabe des aktuellen Passworts müssen sie den Wechsel innerhalb von 30 Minuten im bisherigen und im neuen Postfach bestätigen. Offene Anfragen lassen sich im Profil oder über die Mail an die bisherige Adresse abbrechen.

### Security
- Nach beiden Bestätigungen beendet StatO alle aktiven Sitzungen und entwertet bestehende Passwort-Reset-Links und Anmeldecodes. Die nächste Anmeldung erfolgt mit der neuen Adresse und dem bisherigen Passwort. Benutzer-ID, Rollen und Organisationszugehörigkeiten bleiben erhalten.

### Upgrade-Hinweise
- Die neue Datenbankmigration legt die Tabelle für ausstehende E-Mail-Änderungen an. Für den Versand benötigt der Server funktionierendes SMTP und eine für Nutzer erreichbare `APP_ORIGIN` für die Bestätigungslinks.
- StatO Desktop 1.26.0 für Windows nutzt den Adresswechsel mit einem verbundenen Server ab Version 1.26.0.

## [1.25.3] - 2026-11-22

### Korrekturen

- System-ZIPs exportieren alle Tabellen aus demselben Datenbankstand. Vor dem Austausch von Uploads erstellt der Restore eine vollständige Dateisicherung. Ein vorübergehender Speicherfehler beim Wartungslauf erhält die vorhandenen Dateifreigaben.
- Umfragen sperren Einzelantworten ab Ablauf der Aufbewahrungsfrist. Die Bereinigung speichert die Auswertung und löscht die Rohdaten in einer Transaktion. Sie erfasst auch verbliebene Rohdaten älterer Auswertungen.
- Wiederholte Kontozuweisungen erhalten bestehende Rollen. Auch bei parallelen Änderungen bleibt der letzte Organisationsadmin geschützt. Die Benutzerverwaltung zeigt globale Superadmins mit Organisationsmitgliedschaft in beiden Ansichten korrekt an.
- Neuanlage, Bearbeitungsseite und Kalender berechnen Einsatzzeiten nach denselben Regeln und respektieren abgewählte Projektvorgaben. Beim Bearbeiten älterer Aktivitäten bleiben vorhandene Teilnehmendenzahlen erhalten.
- Die Teamstatistik lädt nur die benötigten Daten. Umfragelisten bündeln ihre Datenbankabfragen. Der Excel-Export verarbeitet Mitwirkungen gesammelt und unterstützt Projekte namens „Mitwirkung“. Die Demo berücksichtigt die gleichen Aktivitätsfilter wie der Server.
- StatO Desktop findet verfügbare Windows-Updates auch dann, wenn die ersten fünf Seiten der GitHub-Release-Liste vollständig belegt sind.

### Hinweise zum Update

- Eigene API-Clients müssen bei Mandantenanfragen mit regulären Konten die gewählte aktive Mitgliedschaft über `X-Org-Scope: <orgId>` angeben. `GET /api/auth/me` liefert die eigenen Mitgliedschaften für die initiale Auswahl. Die StatO-Oberfläche setzt den Header automatisch.
- Für einen gemeinsamen Sicherungszeitpunkt von Datenbank und Dateien Upload-Änderungen während des System-ZIP-Exports pausieren.
- Gegenüber 1.25.2 sind keine Datenbankmigrationen oder zusätzlichen Umgebungsvariablen erforderlich. Für Mittwald-Stacks Backend und Backup auf `1.25.3` und Frontend auf `stack-1.25.3` setzen. Die öffentliche Demo verwendet weiterhin `demo`.

## [1.25.2] - 2026-11-17

### Security
- Verwundbare minimatch- und glob-Abhängigkeiten wurden auf gepatchte Versionen aktualisiert.
- Das Backend verwendet wieder das offizielle Alpine-Image mit Node.js mindestens 24.22.3 und aktualisierten Betriebssystempaketen. Die geprüften Images für amd64 und ARM64 enthalten keine Trivy-Funde; Warnungen werden nicht ausgeblendet.
- Windows-Desktop verwendet Electron 45.3.3 mit eingebettetem Node.js 24.22.3 und erfüllt damit wieder die unveränderte Sicherheitsuntergrenze für Desktop-Releases.

### Fixed
- Die Demo lädt Mitwirkende wieder und unterstützt Anlegen, Bearbeiten, Archivieren, Löschen sowie die zugehörigen Aktivitätszeiten und Auswertungen.
- Teiländerungen einer Demo-Aktivität erhalten deren bisherige Dauer.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.25.2. Der bisher zurückgehaltene Desktop-Sicherheitsrelease steht mit dieser Version zur Verfügung.
- Keine neuen Datenbankmigrationen oder Umgebungsvariablen gegenüber 1.25.1.
- Mittwald: Backend und Backup auf `1.25.2`, Frontend auf `stack-1.25.2` aktualisieren. Der Demo-Tag bleibt `demo`.

## [1.25.1] - 2026-11-11

### Security
- Server-, Demo- und Release-Builds verlangen Node.js 24.22.3 oder eine neuere Version innerhalb von Node 24.
- Verifizierte offizielle Node-Downloads sichern amd64 und ARM64 auch vor Veröffentlichung aktualisierter Docker-Basisimages ab. Die Node-Stufen verwenden Debian Bookworm; das Nginx-Frontend bleibt unverändert.
- Desktop-Installer werden nur veröffentlicht, wenn auch die in Electron eingebettete Node-Laufzeit die Sicherheitsuntergrenze erfüllt. Ein aktualisierter Build-Runner allein reicht nicht aus.

### Upgrade-Hinweise
- Keine neuen Datenbankmigrationen oder Umgebungsvariablen.
- Desktop 1.25.1 bleibt bis zur Verfügbarkeit einer passenden gepatchten Electron-Version unveröffentlicht.

## [1.25.0] - 2026-11-10

### Added
- Die Reihenfolge der Dashboard-Bereiche lässt sich unter Einstellungen im Ansichtsmodus per Ziehen oder Pfeiltasten anpassen. Die Auswahl wird pro Benutzer im jeweiligen Browser gespeichert.
- Mitwirkende können mit Nutzungsanzeige und Bestätigungsdialog archiviert oder dauerhaft gelöscht werden. Das dauerhafte Löschen entfernt auch ihre Aktivitätszuordnungen und individuellen Minuten; Archivieren erhält diese Historie.

### Changed
- Einheitliche, schlichtere Rahmen, dezente Schatten und kompaktere Rundungen für Kacheln, Tabellen, Modale und Einstellungen. Die Fußleiste verwendet eine flache Fläche ohne Verlauf.
- Die Theme-Auswahl umfasst Default Theme, Ocean Pearl, Catppuccin Latte, Nord, Tokyo Night und Midnight. Nord ist das Standard-Dark-Theme; entfernte Themes werden auf passende helle oder dunkle Standardwerte umgestellt.
- Jahresziele auf dem Dashboard verzichten auf die zusätzliche äußere Kachel.
- Team-Mitglieder und Mitwirkende verwenden einheitliche Archivfilter und Aktionen einschließlich Wiederherstellen links neben Bearbeiten und Löschen.

### Fixed
- Die Kommentarspalte im Logbuch füllt auch ihre untere Ecke vollständig aus.
- Abgeschnittene Kachelschatten und uneinheitliche Rahmenlinien in den Einstellungen wurden korrigiert.
- Kompakte Archivfilter verhindern, dass der Plus-Button auf schmalen Mobilansichten aus dem sichtbaren Bereich rutscht.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.25.0. Die neuen Oberflächenfunktionen benötigen den aktualisierten Server; der Desktop-Client enthält keine zusätzlichen funktionalen Änderungen gegenüber 1.24.0.
- Keine neuen Datenbankmigrationen oder Umgebungsvariablen gegenüber 1.24.0.

## [1.24.0] - 2026-11-09

### Added
- Die Aktivitätenübersicht zeigt zugeordnete Team-Mitglieder und Mitwirkende unter Kategorien und Tags als farbig umrandete Badges. Team-Mitglieder erhalten ein Kronen-Icon, Mitwirkende ein Handschlag-Icon.
- Die Tagesauswahl im Kalender zeigt Kategorien, Tags, Team-Mitglieder und Mitwirkende in einer eigenen Spalte zwischen Titel / Projekt und Teilnehmenden.

### Fixed
- Die seitenweise Aktivitätsabfrage liefert das gesamte zugeordnete Team einschließlich archivierter Personen. Auch bei einem Team-Filter bleiben alle zugeordneten Team-Mitglieder sichtbar.
- Die kurz eingeblendete Lade- und Aktualisierungsmeldung in der Aktivitätenübersicht entfällt.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.24.0. Für die neuen Badges muss der verbundene StatO-Server aktualisiert werden; ein Desktop-Update allein ergänzt diese Oberfläche nicht.
- Keine neuen Datenbankmigrationen oder Umgebungsvariablen gegenüber 1.23.2.

## [1.23.2] - 2026-11-08

### Fixed
- Der Desktop-Verbindungsbildschirm ist kompakter, übernimmt das aktive StatO-Theme und verzichtet auf die zusätzliche Überschrift „STATISTIK & DOKUMENTATION“.
- Die Desktop-Statusleiste und die Passwort-Abfrage folgen den Theme-Farben.
- Die Seitenleistenfarbe einschließlich ihrer feinen Trennlinie setzt sich in der Desktop-Titelleiste fort, auch beim Auf- und Zuklappen.
- Der öffentliche Env-Generator passt sich schmalen Bildschirmen an.

### Upgrade-Hinweise
- Für die Desktop-Korrekturen den Windows-Client auf 1.23.2 aktualisieren. Sie funktionieren auch mit einem StatO-Server auf 1.23.1.
- Keine neuen Datenbankmigrationen oder Umgebungsvariablen gegenüber 1.23.1.

## [1.23.1] - 2026-11-08

### Changed
- Die Anmeldeseite zeigt einen lokal ausgelieferten Fluid-Hintergrund mit Mauswellen. Die Hintergrundfarbe folgt dem aktiven Theme; die Animation ist auf Desktop und Mobilgeräten an die Fläche angepasst.
- Bei aktivierter Systemeinstellung „Bewegung reduzieren“ bleibt der Login-Hintergrund statisch.
- Einträge der letzten Aktionen erscheinen ohne zusätzliche Rahmen und Hintergründe.

### Fixed
- Der eigenständige Animationsexport wird vom PWA-App-Shell-Fallback ausgenommen und darf ausschließlich auf derselben Domain eingebettet werden.
- Die Quellcode-Prüfung überspringt die bereits kompilierten Toolcraft-Assets.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.23.1. Für die neue Anmeldeseite muss der verbundene StatO-Server aktualisiert werden.
- Mittwald: Backend und Backup auf `1.23.1`, Frontend auf `stack-1.23.1` aktualisieren. Der Demo-Tag bleibt `demo`.
- Gegenüber 1.23.0 sind keine neuen Datenbankmigrationen oder Umgebungsvariablen erforderlich.

## [1.23.0] - 2026-11-07

### Added
- Mitwirkende lassen sich in den Stammdaten verwalten und Aktivitäten mit individuellen Mitwirkungszeiten zuordnen. Filter und Statistiken unterstützen die Auswertung der Mitwirkung.
- Die Seitenleisten-Icons können optional nach Hauptnavigation, Stammdaten/Betrieb und Verwaltung in den Farben des aktiven Themes dargestellt werden. Die Auswahl wird im Benutzerprofil gespeichert.
- Projekte lassen sich nach Teammitgliedern und Kategorien filtern; aktive Filter werden sichtbar angezeigt.

### Fixed
- Die Hinzufügen-Aktion für Mitwirkende verwendet denselben transparenten Hover wie Tags und die übrigen Hinzufügen-Aktionen.
- Die Checkbox für farbige Seitenleisten-Icons entspricht der kompakten Darstellung der übrigen App.
- Filteraktionen für Aktivitäten bleiben außerhalb des scrollbaren Bereichs erreichbar. Leere Statistikauswertungen erhalten verständliche Hinweise.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.23.0. Die neuen Webfunktionen benötigen auch das Update des verbundenen StatO-Servers.
- Mittwald: Backend und Backup auf `1.23.0`, Frontend auf `stack-1.23.0` aktualisieren. Der Demo-Tag bleibt `demo`.
- Datenbankmigrationen ergänzen Mitwirkende, ihre Farbzuordnung, Mitwirkungsdaten an Aktivitäten und die persönliche Sidebar-Einstellung. Vor dem Update ein Backup erstellen und die Migrationen ausführen lassen.
- Farbige Seitenleisten-Icons sind standardmäßig deaktiviert und können unter Einstellungen → Navigation aktiviert werden.

## [1.22.5] - 2026-11-03

### Fixed
- Das Entziehen eines Organisationszugangs widerruft offene Einladungslinks. Einladungen ohne aktiven Organisationszugang können kein Konto mehr aktivieren; auch während der Annahme widerrufene oder gelöschte Konten werden nicht reaktiviert.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.5. Die Prüfung zurückgezogener Einladungen benötigt das Backend-Update.
- Mittwald: Backend und Backup auf `1.22.5`, Frontend auf `stack-1.22.5` aktualisieren. Der Demo-Tag bleibt `demo`.
- Bereits früher entzogene Einladungen ohne aktiven Organisationszugang werden ebenfalls abgelehnt. Es ist keine Datenbankmigration nötig.

## [1.22.4] - 2026-11-03

### Fixed
- Einladungs- und Passwort-Reset-Seiten werden nach Aktualisierung des Service Workers nicht mehr aus dem Offline-App-Shell-Cache geladen.
- Fehlende Zustimmung zu den Nutzungsbedingungen sowie abgelaufene, ersetzte und bereits angenommene Einladungslinks erhalten verständliche Fehlermeldungen.
- Der Ablauf Löschen, erneutes Einladen derselben E-Mail-Adresse und Annehmen der neuen Einladung ist durch einen Datenbanktest abgesichert.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.4. Für die Einladungs-Korrekturen den verbundenen Server aktualisieren.
- Mittwald: Backend und Backup auf `1.22.4`, Frontend auf `stack-1.22.4` aktualisieren. Der Demo-Tag bleibt `demo`.
- Bereits geöffnete alte Einladungsseiten gegebenenfalls mit Strg+F5 neu laden oder den neuesten Link in einem privaten Browserfenster öffnen. Die neue Cache-Regel greift nach Aktualisierung des Service Workers.

## [1.22.3] - 2026-11-03

### Added
- Die Benutzerliste kennzeichnet noch nicht aktivierte Konten mit „Einladung offen“. Administratoren können Einladungen direkt erneut versenden, auch mobil und nach einer Rollenänderung. Bestehende Rollen und Zugänge bleiben erhalten.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.3. Für Einladungsstatus und erneuten Versand den verbundenen Server aktualisieren.
- Mittwald: Backend und Backup auf `1.22.3`, Frontend auf `stack-1.22.3` aktualisieren. Der Demo-Tag bleibt `demo`.
- Keine Datenbankmigration nötig. Bestehende offene Einladungen werden automatisch erkannt.

## [1.22.2] - 2026-11-03

### Changed
- Benutzer können eigene Tags anlegen, auch direkt bei Aktivitäten und Projekten. Organisationsvorgaben für eigene Tags bleiben wirksam; Bearbeiten, Archivieren und Löschen bleiben Editor und Administrator vorbehalten.
- Der Einladungsdialog erklärt die Berechtigungen von Benutzer, Editor und Administrator.

### Fixed
- Aktivitäten ohne Projekt-Zeitvorgaben erhalten keine erfundenen Start-/Endzeiten mehr. Start und Ende sind in Kalenderdialog, Anlegen und Bearbeiten erforderlich; konfigurierte Projektzeiten bleiben als Vorgaben erhalten.
- Die API verlangt Start und Ende beim Anlegen und verhindert das Leeren vorhandener Zeiten bei Teilaktualisierungen.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.2. Die Änderungen an Formularen und Berechtigungen benötigen das Serverupdate.
- Mittwald: Backend und Backup auf `1.22.2`, Frontend auf `stack-1.22.2` aktualisieren.
- API-Integrationen müssen beim Anlegen von Aktivitäten Start- und Endzeit explizit senden. Bestehende Aktivitäten werden nicht verändert.

## [1.22.1] - 2026-11-03

### Fixed
- Der Einsatzzeiten-Dialog scrollt lange Teamlisten innerhalb der verfügbaren Bildschirmhöhe. Abbrechen und Übernehmen bleiben auch bei vielen Teammitgliedern und auf kleinen Displays erreichbar.
- Die Demo unterstützt die Team-Statistik und speichert individuelle Einsatzzeiten bei Demo-Aktivitäten.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.1. Für die Dialogkorrektur den verbundenen Server aktualisieren.
- Mittwald: Backend und Backup auf `1.22.1`, Frontend auf `stack-1.22.1` aktualisieren. Für die Demo den Tag `demo` erneut pullen.

## [1.22.0] - 2026-11-03

### Added
- Team-Statistik mit getrennten Personenstunden für durchgeführte, geplante und ausgefallene Einsätze, Tages-/Monatsverlauf und Wochentagsauswertung.
- Bei Projekt- oder Typauswahl zeigt ein Ringdiagramm die durchgeführten Einsätze je Teammitglied mit Anzahl und Anteil. Einzelne Teammitglieder erhalten eine gefilterte Aktivitätstabelle.
- PNG-Export für alle Team-Diagramme sowie vollständiger CSV-/Excel-Export der Team-Aktivitäten inklusive individueller Einsatzzeit und Status.
- Individuelle Einsatzzeiten je Teammitglied mit Schieberegler, Viertelstunden-Schritten, seitlichen Pfeilen und Anzeige in Stunden und Minuten. Die volle Aktivitätsdauer bleibt auch bei abweichender Länge erreichbar.

### Changed
- Statistikfilter ohne doppelte Auswahl: Desktop verwendet Typ- und Projekt-Badges, Mobile die bestehenden Auswahldialoge.
- Team-Statistik mit Ladeplatzhaltern, übersichtlichen Diagrammen ohne Untertexte und passenden Tages-/Monatsüberschriften.
- Team-Tooltips mit lesbaren Datumsangaben und korrigierter Darstellung über dem Ringdiagramm.

### Fixed
- Individuelle Einsatzzeiten erhalten ein dezentes Uhrsymbol am Personen-Badge. Die volle Aktivitätsdauer gilt wieder als automatisch und wird nicht als Anpassung gespeichert.
- Der Aktualisierungshinweis der Statistik erscheint als Toast unten rechts und verschwindet nach Abschluss.
- Die Datenbankmigration für Einsatzzeiten berücksichtigt bereits vorhandene Spalten bei Neuinstallationen.

### Upgrade-Hinweise
- Server, Backup-Image und Windows-Desktop verwenden Version 1.22.0. Für die neuen Funktionen den verbundenen Server aktualisieren.
- Die Backend-Migration ergänzt individuelle Einsatzzeiten an Aktivitäten. Vor dem Update ein Datenbank- und Upload-Backup erstellen; bestehende Daten und Zuordnungen bleiben erhalten.
- Mittwald: Backend und Backup auf `1.22.0`, Frontend auf `stack-1.22.0` aktualisieren. Bestehende Volumes, Umgebungsvariablen und Backup-Cronjobs beibehalten.

## [1.21.1] - 2026-11-02

### Changed
- Die mobile Aktivitätsdetailansicht zeigt Status und Dauer ebenfalls in der Kombi-Badge im Kopfbereich; die separate Status-Karte entfällt.
- Mobile Aktivitätskarten zeigen „Geplant“ und „Ausgefallen“ zusammen mit der Dauer in einer kompakten Kombi-Badge.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.21.1. Für die neue Darstellung der Aktivitäten den verbundenen Server aktualisieren.

## [1.21.0] - 2026-11-02

### Added
- Zukünftige Aktivitäten erhalten den Status „Geplant“. Im Kalender erscheinen sie mit gestricheltem Rand und verblasstem Hintergrund, in Aktivitäten mit einem eigenen Badge.
- Besucherzahlen können erst bei der Dokumentation einer durchgeführten Aktivität erfasst werden. Planungen bleiben bis zur manuellen Dokumentation geplant und fließen nicht in Ist-Auswertungen ein.

### Fixed
- Icons in der eingeklappten Seitenleiste sind mittig ausgerichtet.
- Desktop-Update-Suche verwendet wie der Download Electrons Netzwerkzugriff mit Windows-Systemproxy/PAC statt Node-fetch. Netzwerkfehler zeigen Hinweise zu VPN, Proxy oder Zugriffsbeschränkungen.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.21.0. Für die Aktivitätsplanung den Server aktualisieren; die Datenbankmigration ergänzt den Status „Geplant“.
- Wenn ältere Desktop-Versionen im Dienstnetz keine Updates finden, den Installer 1.21.0 einmal manuell installieren. Künftige Suchen verwenden dann den korrigierten Netzwerkzugriff.

## [1.20.5] - 2026-11-01

### Changed
- Die aktive Organisation steht hervorgehoben oben in der Seitenleiste. Organisationskontext und Wechselmöglichkeiten sind klarer erkennbar.
- Kompaktere Abstände in der Organisationskarte und verständlichere Hinweise ohne redundante Zuordnungsinformation.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.20.5. Die Seitenleistenänderungen werden vom verbundenen Server bereitgestellt; dafür auch den Server aktualisieren.

## [1.20.4] - 2026-10-29

### Fixed
- Der Organisationswechsel aktualisiert die verfügbaren Organisationen zuverlässig; Konten ohne Organisationszuordnung erhalten eine passende Ansicht.
- Kontolöschung und das Entfernen von Organisationszugriffen sind klar getrennt. Rückmeldungen zu Einladungen zeigen das tatsächliche Ergebnis.

### Security
- Electron und betroffene Entwicklungsabhängigkeiten wurden auf korrigierte Versionen aktualisiert.

### Upgrade-Hinweise
- Server und Windows-Desktop verwenden Version 1.20.4. Für die Änderungen an Organisations- und Benutzerverwaltung den verbundenen Server aktualisieren; für das Electron-Sicherheitsupdate den Desktop-Client aktualisieren.

## [1.20.3] - 2026-10-29

### Fixed
- Die leere Projektauswahl bleibt beim Umschalten auf Kompakt unverändert, einschließlich Hinweis und Link zur Projektseite. Dies gilt auch für die mobile Projektauswahl und leere Suchergebnisse.
- Der Link zur Projektseite wartet auf das Entfernen des Dialog-Verlaufseintrags und navigiert zuverlässig zur Projektverwaltung.

### Upgrade-Hinweise
- Web-/Server- und Windows-Desktop-Release verwenden Version 1.20.3. Für die korrigierte Projektauswahl auch den verbundenen Server aktualisieren.

## [1.20.2] - 2026-10-28

### Desktop
- Die Desktop-Titelleiste liegt in einem eigenen Bereich außerhalb der Weboberfläche. Scrollleisten und Dialoge können die Fensterknöpfe nicht mehr überlagern.
- Die Serverleiste schließt ohne zusätzliche Rahmenlinie direkt an den Webinhalt an. Fenstergrenzen werden auch bei Windows-Skalierung berücksichtigt.
- Theme-Farben werden weiterhin übernommen. Kein Server-Update erforderlich.

## [1.20.1] - 2026-10-28

### Desktop
- Datenschutz- und Nutzungsbedingungen-Dialoge berücksichtigen die Desktop-Titelleiste und werden oben nicht mehr abgeschnitten.
- Die äußere Scrollleiste beginnt unterhalb der Fenstersteuerung.
- Desktop-Veröffentlichungen sind reguläre Releases statt Vorschau-Releases. Für diese Korrekturen genügt das Desktop-Update; ein Server-Update ist nicht erforderlich.

## [1.20.0] - 2026-10-28

### Fixed
- Die Desktop-Fenstersteuerung bleibt bei aktiver Seitenleiste sichtbar: ein ausgeblendeter Navigationsheader wird erkannt und durch eine kompakte, zum Theme passende Titelleiste mit Minimieren, Maximieren/Wiederherstellen und Schließen ergänzt.
- Die Fenstersteuerung folgt auch reinen Sichtbarkeitsänderungen und dem Wechsel zurück zur oberen Navigation. Die Seitenleiste erhält unter der Titelleiste den passenden Abstand.
- Öffnungszeiten, Organisationsanlage, Benutzereinladungen und Organisationswechsel verwenden die gemeinsamen primären und sekundären Buttons mit einheitlichen Rundungen. Zugehörige Organisationsaktionen sind ebenfalls angeglichen.

### Upgrade-Hinweise
- Für die Fensterknöpfe bei aktiver Seitenleiste den Desktop-Client auf 1.20.0 aktualisieren; die Korrektur funktioniert auch mit bestehenden Serveroberflächen.
- Die einheitlichen Web-Buttons benötigen das Server-/Mittwald-Update auf 1.20.0. Dafür steht das Frontend-Image `stack-1.20.0` bereit.


## [1.19.1] - 2026-10-28

### Fixed
- Vorlagendialoge verwenden den gemeinsamen Editor-Rahmen und dieselben Abbrechen-/Speichern-Buttons mit Icon wie Aktivitäten; die Aktionsleiste bleibt beim Scrollen sichtbar.
- Tooltips der Stammdaten-Dialogaktionen werden außerhalb des Modalrahmens angezeigt; doppelte Browser-Tooltips entfallen.
- Kompaktere, gleichmäßig gepolsterte Fußleisten in Kategorie-, Tag-, Altersgruppen-, Team- und Einrichtungsdialogen.
- Einrichtungs- und Altersgruppendialoge verwenden den gemeinsamen Modalrahmen mit einheitlichen Rundungen, Titel- und Aktionsklassen.

### Upgrade-Hinweise
- Die UI-Verbesserungen werden auch im Desktop-Client vom verbundenen Server bereitgestellt; dafür den Server ebenfalls auf 1.19.1 aktualisieren.
- Für Mittwald steht das separate Frontend-Image `stack-1.19.1` bereit. Desktop-Installer und In-App-Update verwenden denselben Versionsstand 1.19.1.

## [1.19.0] - 2026-10-27

### Added
- Optionale Seitenleiste als Standardnavigation auf dem Desktop, mit Organisationswechsel, einklappbaren Beschriftungen und Tooltips für die Symbole.
- Persönliche Wahl zwischen normaler und kompakter Desktop-Ansicht mit Vorschau; die Einstellung wird im Benutzerkonto gespeichert.
- Eigene Bereiche für Stammdaten und Betrieb sowie verständliche Erläuterungen der Kontorollen im Profil.

### Changed
- Darstellung und Navigation sind in den persönlichen Einstellungen gebündelt; bestehende Einstellungslinks werden auf die passenden Bereiche weitergeleitet.
- Die kompakte Ansicht reduziert Schrift, Abstände und Bedienelemente bei Mausbedienung. Touch-Ansichten, Druck und Browser-Zoom bleiben nutzbar.
- Backend auf NestJS 12.2 mit abgestimmten Adaptern, Auth-, Konfigurations-, Swagger- und Testpaketen sowie TypeScript 6 aktualisiert.
- Backend-Tests unterstützen ESM auch im Watch-, Coverage- und Debug-Modus; zusammengehörige NestJS-Pakete werden gemeinsam aktualisiert.
- Android Edge verwendet automatisch die getestete Viewport-Einstellung `interactive-widget=resizes-content`. Temporäre Messanzeigen, Diagnose-URLs und der native Tastaturvergleich wurden entfernt.
- Windows-Desktop und Server/Weboberfläche verwenden gemeinsam den Versionsstand 1.19.0. Die Desktop-Vorschau wird mit Installer und In-App-Update bereitgestellt.

### Fixed
- Mobile Dialoge folgen der sichtbaren Höhe; fokussierte Eingabefelder und Notizen werden oberhalb von Tastatur und Aktionsleiste nachgeführt, auch beim ersten Fokus.
- Aktivitäten behalten ihre Formularabstände beim Öffnen der Tastatur und lassen sich ohne zuvor geladenen Cache bearbeiten.
- Logbuch- und Stammdaten-Dialoge nutzen einen gemeinsamen Viewport-Rahmen ohne verschachtelte feste Ebenen und zusätzlichen Blur-Filter auf der Dialogfläche.
- Logbuch-Kommentare bleiben erreichbar; Tabellen zeigen die Anzahl der Kommentare. Bearbeitungsleisten und Tooltips sind konsistenter ausgerichtet.
- Geöffnete Kopfzeilen-Menüs sperren das Scrollen der Hintergrundseite; Organisationswechsel und Seitenleistenanimationen sind stabiler.
- Kreisdiagramme haben mehr Platz für Prozentbeschriftungen.
- Sicherheitsaktualisierungen für DOMPurify, Nodemailer und Backend-Abhängigkeiten sind enthalten.

### Upgrade-Hinweise
- Vor dem Server-Update Datenbank und Uploads sichern. Die enthaltenen Migrationen ergänzen die persönlichen Einstellungen für Ansichtsdichte und Navigation.
- In Edge auf Android kann bei geöffneter Tastatur weiterhin eine kleine Restlücke oberhalb der Browserleiste sichtbar sein. Die größere Lücke wird reduziert; das verbleibende Verhalten wurde auch in Edge Canary 158.0.4362.0 reproduziert.
- Die Desktop-Oberfläche erhält die neuen Navigations- und Einstellungsfunktionen vom verbundenen Server; dafür muss auch dieser auf 1.19.0 aktualisiert werden.

## [1.18.5] - 2026-10-24

### Fixed
- Minimieren, Maximieren/Wiederherstellen und Schließen direkt an der oberen rechten Fensterecke statt vertikal mittig neben dem Avatar.
- Platz für die Fensterknöpfe bleibt im Header reserviert, auch bei schmalen Fenstern.

## [1.18.4] - 2026-10-24

### Changed
- Desktop-Updates als kompakter, themenangepasster Dialog innerhalb der App statt eines separaten Fensters.
- Update-Menüeintrag an die übrigen Menüpunkte angeglichen; Versionsanzeige bleibt sichtbar.
- Update-Dialog auf Version, Status und kontextabhängige Aktionen reduziert.

## [1.18.3] - 2026-10-24

### Fixed
- Desktop-Fensterknöpfe bleiben am rechten Fensterrand statt innerhalb des zentrierten Inhaltscontainers, auch beim Maximieren und bei unterschiedlichen Fensterbreiten.

## [1.18.2] - 2026-10-24

### Changed
- Desktop-Fenstersteuerung direkt neben dem Avatar statt einer separaten Windows-Titelleiste.
- Verschiebbare Header-Flächen und kompakte Ersatzleiste bei Anmeldung, Serverauswahl und Verbindungsfehlern; kein Server-Update erforderlich.

## [1.18.1] - 2026-10-22

### Fixed
- Desktop prüft direkt nach Laden des lokalen Fensters auf Updates, unabhängig von der Serververbindung.
- Verfügbare und heruntergeladene Updates werden in der Desktop-Fußzeile farbig hervorgehoben.
- Der Installationsbutton aktualisiert direkt ohne zusätzlichen Bestätigungsdialog und startet StatO danach wieder.
- Der Windows-Setup-Assistent bietet den vorausgewählten Start nach Abschluss wieder an.

## [1.18.0] - 2026-10-22

### Added
- Monatsauslastung in der Statistik: proportionale Linien nach Aktivitätenzahl, mit Filterbezug und Anzahl im Tooltip.

### Changed
- Statistik und Aktivitäten zeigen beim Zeitraum- oder Seitenwechsel Platzhalter, statt alte Werte der neuen Auswahl zuzuordnen.
- Statistik-Platzhalter folgen KPI-Karten, Wochenprofil und Diagrammflächen; mobile Aktivitäten behalten ihre Kartenaufteilung.
- Ein dezenter animierter Glanzverlauf signalisiert den Ladevorgang und respektiert reduzierte Bewegung.
- Hintergrundaktualisierungen behalten aktuelle Daten sichtbar; Ladefehler bieten eine Wiederholung an.
- Windows-Installer 1.18.0 mit bestehender In-App-Updatefunktion.

## [1.17.1] - 2026-10-22

### Fixed
- Floating-Menüs geben ihren Platzhalter erst nach Rückkehr der Bedienelemente in den Seitenfluss frei; dadurch entfällt der kurze Scrollsprung beim Hochscrollen.
- Mittwald-Dev und das Produktions-Stack-Image verwenden den internen Backend-Dienst mit regelmäßig erneuerter DNS-Auflösung statt des öffentlichen IPv6-Umwegs.

## [1.17.0] - 2026-10-21

### Added
- Windows-Desktop-Updater mit automatischer Prüfung, Toast und Windows-Benachrichtigung, eigenem Eintrag im Avatar-Menü sowie Zugang über die Desktop-Fußzeile. Download, Fortschritt und bestätigter Neustart erfolgen im lokalen Update-Fenster.
- Desktop-Releases enthalten künftig `latest.yml` und `.exe.blockmap` für geprüfte Updates innerhalb der App. Desktop 1.16.0 und ältere Versionen benötigen einmalig einen manuell installierten neuen Client.

### Upgrade
- Desktop 1.16.0 und ältere Versionen einmalig mit dem neuen Windows-Installer aktualisieren. Danach können künftige Desktop-Versionen direkt in der App heruntergeladen und installiert werden.
- Für den Avatar-Menüeintrag und In-App-Toast auch die Serveroberfläche aktualisieren. Die Desktop-Fußzeile funktioniert unabhängig davon.

## [1.16.0] - 2026-10-21

### Changed
- Kompakte Floating-Menüs halten Aktionen und Filter auf Aktivitäten, Kalender, Angeboten und Projekten, Statistik, Logbuch und Umfragen beim Scrollen erreichbar. Der Desktop-Header wird dabei schmaler.
- Flyout-Filter bleiben innerhalb des sichtbaren Bereichs; Projekttypen und Statistikfilter verwenden kompakte Dropdowns.
- Archivierte Einträge lassen sich über ein einheitliches Wiederherstellen-Icon reaktivieren.

### Security
- Aktualisierte Laufzeit- und Build-Abhängigkeiten einschließlich brace-expansion im Backend-Image, follow-redirects, Handlebars, Vite und postcss-selector-parser.
- Dependabot prüft Backend, Frontend, Entwicklungswerkzeuge und Desktop in getrennten Update-Gruppen.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern und das bestehende Updateverfahren verwenden.
- Windows-Desktop: ESLint und Regelpaket sind gemeinsam aktualisiert; Verbindungsfehler behalten ihre ursprüngliche Ursache.


### Fixed
- Der Kalender springt zur aktuellsten Aktivität und deaktiviert die Sprungaktion, wenn der zugehörige Zeitraum bereits angezeigt wird. Der Heute-Button hat dieselbe Höhe wie die Navigationsicons.
- Der fixierte Aktivitäten-Tabellenkopf schließt beim Scrollen am verkleinerten Header an.
- PNG-Exporte enthalten dauerhaft lesbare Werte: Ranglisten und Umfrageantworten werden mit horizontalen Balken, vollständigen Bezeichnungen und Zahlen ausgegeben; Kreis- und Zeitdiagramme erhalten Wertetabellen. Das Wochenprofil zeigt die Werte des gewählten Modus direkt in den Zellen. SVG-Beschriftungen bleiben auch beim Export aus dem dunklen Theme sichtbar.
- Der PNG-Export des Wochenprofils erhält die inhaltliche Heatmap-Färbung für Angebote und Besucher:innen einschließlich Intensität und Transparenz. Berechnete CSS-Farben werden für den Export in sRGB umgewandelt.

---

## [1.15.1] - 2026-10-10

### Fixed
- Die Aktionsleiste von Angebots- und Projektkarten zeigt bei wenig Platz nur Icons mit Tooltips. Bei ausreichender Kartenbreite bleiben die Beschriftungen sichtbar; „Bearbeiten“ ragt nicht mehr über die Karte hinaus.
- Wochentag und Datum in der Uhrzeit-Analyse sind zentriert und verwenden denselben Stil wie die Wochenansicht.

---

## [1.15.0] - 2026-10-10

### Added
- `ACTIVITY_CATEGORY_MODE=single|multiple` steuert, ob Aktivitäten höchstens eine oder mehrere Kategorien erhalten dürfen. Backend und Aktivitätseditoren berücksichtigen den Modus; Mehrfachauswahl bleibt Standard.
- Die neue Einstellung ist in den Docker- und ENV-Vorlagen sowie im Konfigurationsgenerator enthalten. Projekte behalten ihre einzelne Kategorie.

### Changed
- Jahresziel-Details und Bearbeitung öffnen direkt auf dem Dashboard.
- Projektziele erscheinen als kleine, vollständig anklickbare Karten über die gesamte Breite mit Titel, Status und Soll-/Istwerten.
- Die Jahresziele-Aktion in Projektkarten und Listen nutzt das gemeinsame App-Design mit Ziel-Icon.
- Die Zielübersicht ordnet Karten platzsparend an und bietet Statusfilter sowie Hinweise auf abgelaufene Zielzeiträume.
- Abschlussdialoge zeigen die Kennzahl und den erreichten Stand; die Historie benennt Aktionen getrennt von ihrer Begründung.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern und das bestehende Updateverfahren verwenden.
- `ACTIVITY_CATEGORY_MODE=multiple` behält das bisherige Verhalten bei. Für maximal eine Kategorie pro Aktivität `ACTIVITY_CATEGORY_MODE=single` setzen und den Backend-Container neu erstellen; ein Frontend-Neubau ist für den Moduswechsel nicht nötig.
- Vorhandene Mehrfachzuordnungen bleiben gespeichert. Im Einzelmodus müssen sie beim nächsten Speichern einer betroffenen Aktivität auf höchstens eine Kategorie reduziert werden. Tags bleiben mehrfach auswählbar.
- Jahresziele werden weiterhin mit `ANNUAL_TARGETS_ENABLED=true` aktiviert.

---

## [1.14.0] - 2026-10-08

### Added
- Optionale Jahresziele unter Statistik: Stunden, Besuche, Aktivitäten und Genderanteile mit Bereichs-, Projekt- oder Terminbezug, Soll-Ist-Vergleich, Monatswerten und Dashboard-Anzeige.
- Admins können Ziele festlegen, begründet ändern, ins Folgejahr übernehmen und mit gespeichertem Stand abschließen. Editor und User haben Lesezugriff.
- Excel-/PDF-Export, Änderungshistorie und Hinweise auf nachträglich geänderte Abschlussdaten.
- `ANNUAL_TARGETS_ENABLED=true` aktiviert das standardmäßig ausgeschaltete Modul im Backend-Container, ohne Frontend-Neubau.

### Changed
- Ziele unterstützen frei wählbare Zeiträume einschließlich jahresübergreifender Vorgaben und Prozentwerte für Besuchsanteile.
- Projektziele verwenden den bestehenden Projektpicker und zeigen vorhandene Projektbilder dezent in der Übersicht.
- Zielkarten und Details heben Vorgaben und Zielvereinbarungen hervor; Berechnungsgrundlagen sind mit Icons gegliedert.
- Zielaktionen öffnen eigene Dialoge; Kopfaktionen verwenden das App-Design mit Hover- und Tastatur-Tooltips.

### Fixed
- Die Paginierung zugehöriger Aktivitäten hält die Liste während des Ladens stabil und lädt die nächste Seite vorab.
- Zugehörige Aktivitäten und Änderungsverlauf sind in den Zieldetails zunächst eingeklappt.
- Archivierte Logbucheinträge erhalten eine eigene Navigation.
- Der zusätzliche Erklärungstext unter der Zielübersicht wurde entfernt.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern und das bestehende Updateverfahren verwenden. Neue Tabellen für Jahresziele und ihre Zeiträume werden automatisch migriert.
- Das KPI-Modul bleibt standardmäßig deaktiviert. Zum Einschalten `ANNUAL_TARGETS_ENABLED=true` setzen und den Backend-Container neu erstellen; bei `false` bleiben Ziele, Historien und Abschlüsse gespeichert.
- Die Release-Pipeline prüft Tests, Builds, PostgreSQL-Migrationen, Container-Sicherheit sowie Installation und Wiederherstellung.

---

## [1.13.1] - 2026-10-07

### Fixed
- Bereits zugeordnete archivierte Teammitglieder bleiben in Projekten und Aktivitätseditoren sichtbar und sind als archiviert gekennzeichnet.
- Archivierte Personen lassen sich abwählen und danach nicht erneut auswählen; unveränderte Zuordnungen bleiben beim Speichern erhalten.
- Neue Aktivitäten übernehmen keine archivierten Personen aus Projektvorgaben; die Schnellanlage verhindert deren erneute Zuordnung.

---

## [1.13.0] - 2026-10-07

### Fixed
- Teammitglieder und Einrichtungen lassen sich wieder bearbeiten und speichern: Die Speicheraufrufe senden nur erlaubte Felder.
- Fehlgeschlagene Speicherversuche zeigen eine Meldung; Eingaben bleiben für einen erneuten Versuch erhalten.
- Optionale Teamangaben wie E-Mail, Telefon und Notizen lassen sich vollständig leeren.

### Security
- proxy-addr wurde auf 2.0.8 und sharp auf 0.35.5 aktualisiert, um die vom Container-Scan gemeldeten Sicherheitslücken zu beheben.

---

## [1.12.2] - 2026-10-05

### Fixed
- Die Bildschirmtastatur schließt bei Scrollgesten; Eingabewerte bleiben erhalten.
- Die mobilen Layout-, Viewport- und Autocomplete-Anpassungen wurden zurückgenommen, um das bisherige Verhalten wiederherzustellen.

---

## [1.12.1] - 2026-10-04

### Changed
- Der Desktop-Dialog „Server wechseln“ verwendet das App-Design und übernimmt das aktive Theme einschließlich Dark Mode.
- Abbrechen, Escape und Schließen erhalten die Desktop-Sitzung und stellen den Fokus wieder her.

---

## [1.12.0] - 2026-10-02

### Changed
- Die Umfrageübersicht bietet eine klarere Navigation zwischen aktiven und archivierten Umfragen; nach der Wiederherstellung führt sie zurück zur aktiven Übersicht.
- Der Lesedialog für Logbucheinträge passt seine Größe an den Inhalt an.
- Modale Dialoge verwenden einen einheitlichen unscharfen Hintergrund und verhindern Layoutsprünge beim Öffnen und Schließen.

### Fixed
- Umfragen lassen sich wieder zuverlässig archivieren und wiederherstellen; fehlgeschlagene Änderungen zeigen eine Fehlermeldung.
- Das Exportmenü für Umfragen schließt bei einem Klick außerhalb und mit der Escape-Taste.

### Security
- Sicherheitsrelevante Abhängigkeiten wurden aktualisiert; das Backend-Container-Image verwendet die gepatchte Version von brace-expansion.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern; das bestehende On-Prem-Updateverfahren verwenden.
- Die Release-Pipeline prüft Tests, Builds, PostgreSQL-Migrationen, Container-Sicherheit sowie Installation und Wiederherstellung vor der Veröffentlichung.

---

## [1.11.0] - 2026-09-17

### Changed
- Logbucheinträge lassen sich direkt in der Detailansicht bearbeiten; Verknüpfungen und Kommentare sind kompakter dargestellt.
- Mobile Seitenköpfe, Dashboard und Einstellungsdialoge wurden vereinheitlicht und platzsparender gestaltet.
- Kalender und Dashboard unterstützen verbesserte kompakte Ansichten und Mausinteraktionen.

### Fixed
- Der Linux-Installer aus dem Quellcode erhält für die einmalige Upload-Berechtigungsreparatur die fehlenden Dateisystemrechte; bestehende Uploads bleiben erhalten.
- Das Absenden von Logbuchkommentaren funktioniert wieder zuverlässig; nur Autoren dürfen ihre Einträge bearbeiten und ihre Kommentare löschen.
- Dashboard-Scrollinteraktionen funktionieren auch in Umgebungen ohne matchMedia.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern; das bestehende On-Prem-Updateverfahren verwenden.
- Keine Änderung an der Docker-Installation erforderlich. Zusätzliche Installer-Rechte gelten nur während der Upload-Reparatur.

---

## [1.10.0] - 2026-09-10

### Added
- Superadmins können Module je Organisation aktivieren und deaktivieren.
- Mobile Aktivitäten erhalten nach Tagen gruppierte Listen mit kompakten Sticky-Datumsüberschriften.
- Demo-Hinweise unterstützen die Orientierung in Logbuch, Umfragen und weiteren Ansichten.

### Changed
- Projektübersicht, mobile Aktivitätsdetails und Logbuchkarten wurden mit klarerer Hierarchie und kompakteren Abständen überarbeitet.
- Die mobile Kopfleiste zeigt Organisationsbadge und Avatar; Daily-Log-Titel öffnen die zugehörige Aktivität.
- Aktive Umfragen werden vor beendeten Umfragen angezeigt.

### Fixed
- Statistikdiagramme funktionieren auch bei der Jahresauswahl „Alle“.
- Navigation aus Aktivitätsdetails und Editoren erhält den Rückweg zur vorherigen Ansicht.
- CSS-Fallbacks und Safari-Präfixe verbessern die Browserkompatibilität.
- Gleichzeitige Änderungen, geschützte Uploads und die Aktualisierung geöffneter Editoren werden robuster behandelt.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern; das reguläre On-Prem-Updateverfahren verwenden.
- Die Release-Pipeline prüft Tests, Builds, PostgreSQL-Migrationen und den Installations-/Wiederherstellungsablauf vor der Veröffentlichung.

---

## [1.9.2] - 2026-09-05

### Added
- Die Ersteinrichtung verwendet einen separaten Einrichtungscode und eine frei
  wählbare Admin-Adresse; anschließend führt StatO zur Organisationsverwaltung.
- Eine Startseite, ein Konfigurationsgenerator und Betriebsanleitungen vereinfachen
  die Installation für Kommunen und Jugendeinrichtungen.
- Automatische Sicherungen, Backup-Exporte und Wiederherstellungshelfer ergänzen
  die On-Prem-Installation. Ein Windows-Helfer ermöglicht isolierte Dev-Tests.

### Changed
- Die Ersteinrichtung nutzt auf dem Desktop zwei Spalten und bleibt auf kleinen
  Bildschirmen scrollbar. Passwortanforderungen erscheinen ohne doppelten Hinweistext.
- Das E-Mail-Feld beim Anlegen von Benutzern erhält mehr Platz.
- Einrichtungen werden über einen Bestätigungsdialog mit Name und Fehleranzeige gelöscht.

### Fixed
- Backups berücksichtigen geschützte Konfigurationsdateien und Eigentümerrechte
  auf Linux-Hosts; Installation und Wiederherstellung werden mit echten Containern geprüft.
- Die Lockdatei enthält wieder den vollständigen transitiven Abhängigkeitsgraphen.

### Security
- Laufzeit-Images und Abhängigkeiten wurden aktualisiert. Container-Prüfungen
  verhindern die Veröffentlichung bei behebbaren hohen oder kritischen Schwachstellen.

---

## [1.9.1] - 2026-09-02

### Added
- Der Prozess-Editor und die Statistik-Exporte wurden überarbeitet und um
  robustere HTML-Canvas-Exporte ergänzt.

### Changed
- Aktivitäten, Kalender, Prozessansicht und Statistiken nutzen die
  überarbeiteten Darstellungen und Exportabläufe.

### Fixed
- Die Kontrastdarstellung des Aktivitätszählers auf mobilen Ansichten wurde
  verbessert.

---

## [1.9.0] - 2026-08-17

### Added
- Die Datenbank-Analyse bietet einen interaktiven Beziehungsgraphen mit
  Datenflussrichtung, Detailansicht und Übersichtskarte.
- Eine öffentliche, interaktive Sicherheitsarchitektur visualisiert den
  Mittwald- und On-Premises-Betrieb; sie kann auf `stato-okja.de` eingebettet
  werden.
- ProzessO unterstützt zusätzliche Schrittinformationen, Checklisten,
  Ressourcen, Voraussetzungen, Abschlusskriterien und parallele Wege.

### Changed
- Die Datenbank-Analyse umfasst zusätzliche Systemdaten-Informationen und
  lässt sich für die technische Dokumentation besser navigieren.
- Die Sicherheitsarchitektur verwendet die StatO-Farbwelt und hebt die
  Beschriftungen ausgewählter Verbindungen lesbar über den Knoten hervor.

### Security
- Nur die öffentliche Sicherheitsarchitektur darf von `stato-okja.de` per
  iframe eingebettet werden; alle übrigen Anwendungsrouten senden wieder
  explizit `frame-ancestors 'none'` und `X-Frame-Options: DENY`.

---

## [1.8.5] - 2026-08-16

### Added
- ProzessO bietet einen visuellen Workflow-Editor mit Prozessschritten,
  Verzweigungen, Nebenprozessen, Datei-Anhängen, Reflexionshinweisen,
  PDF-Export und automatischer Anordnung.
- Der Demo-Modus enthält nun drei verknüpfte Beispielprozesse für
  Veranstaltungsplanung, Öffentlichkeitsarbeit und Teamreflexion.
- ProzessO ist in Deutsch und Englisch übersetzt.

### Changed
- ProzessO speichert Änderungen automatisch und zeigt beim Wechsel eines
  Prozesses eine dezente Erfolgsrückmeldung.
- Der Bereich „Prozessvorlagen“ heißt nun „Meine Prozesse“.

### Security
- `ENABLE_PROCESSES=false` deaktiviert ProzessO serverseitig für den gesamten
  Backend-Container, ohne bestehende Organisationsfreigaben zu verändern.

---

## [1.8.3] - 2026-08-16

### Changed
- Die Kontrastwirkung von Organisationsbannern in Header und Navigation wurde
  für eine besser lesbare Desktop-Darstellung erhöht.

### Fixed
- Der Organisationsdialog liest nicht mehr automatisch die Zwischenablage aus.

---

## [1.8.2] - 2026-08-15

### Changed
- Organisationsbanner erstrecken sich im Desktop-Header über die Icon-Leiste;
  ein sanfter Verlauf verbessert dort die Lesbarkeit der Navigation.
- Der Dialog zum Organisationswechsel zeigt je Organisation das Banner dezent
  im Hintergrund oder – ohne Banner – die konfigurierte Akzentfarbe.

### Fixed
- Die verzögerte Scroll-Lock-Bereinigung von Dialogen ist auch beim Abbau einer
  Testumgebung sicher und verursacht keinen Zugriff auf ein nicht mehr
  verfügbares Browserfenster.

---

## [1.8.1] - 2026-08-15

### Changed
- Die Upload-Verwaltung verwendet eine zugängliche Tabelle mit Dateityp,
  Größe, Verknüpfungen, Referenzdetails sowie geschützten Öffnen-Aktionen.
- Uploads lassen sich über die gesamte Tabellenzeile auswählen; die
  destruktiven Aktionen verwenden projektweit die zentrale Button-Variante.
- Der technische Browser-Download-Hinweis wurde aus dem Dashboard-Datenexport
  entfernt.

---

## [1.8.0] - 2026-08-15

### Fixed
- Die Akzentfarbe von Organisationsbannern verwendet nun denselben Colorpicker
  wie Tags und andere farbcodierte Elemente.
- Die temporäre Passwort-Eingabe beim Anlegen einer Organisation verwendet in
  Dark Themes die thematischen Warnfarben statt einer festen hellen Fläche.

---

## [1.7.4] - 2026-08-14

### Fixed
- Statistikdaten werden nach Änderungen an Aktivitäten sofort neu geladen;
  der aggregierte Server-Cache ist standardmäßig deaktiviert.
- Alterskohorten aus übergeordneten Organisationen werden bei Aktivitäten in
  Unterorganisationen korrekt aufgelöst und bereits ab einer Aktivität gezeigt.
- Aktivitäten, Statistik und eigene KPIs bleiben im ausgewählten
  Organisations-Scope und zeigen keine Daten von Unterorganisationen an.

---

## [1.7.3] - 2026-08-14

### Fixed
- Projektbeschreibungen mit Rich Text escapen bereits kodierte Zeichen wie
  `&amp;` nicht mehr bei jedem weiteren Tastendruck.
- Projekte aus Unterorganisationen werden nicht mehr in der Projektliste einer
  übergeordneten Organisation angezeigt.
- Die Aktionen zum Bearbeiten und Löschen von Projektvorlagen verwenden die
  konsistenten Einstellungs-Icon-Buttons.

### Changed
- Die Statistikseite ist in Filter-, Daten-, Export- und Darstellungsbausteine
  aufgeteilt; Exporte und Aktivitätstabelle sind separat getestet.

---

## [1.7.2] - 2026-08-14

### Fixed
- Dialoge zur lokalen Benutzeranlage und Organisationszuweisung verwenden in
  allen Dark Themes thematische Flächen, Eingabefelder und Rahmen.
- Die Mitgliederanzeige im Organisationsbaum berücksichtigt neben Benutzer:innen
  auch Editor:innen.

### Changed
- Statistik-Karten, die Kalenderanalyse und die Auswahl von Rechtstexten haben
  eine einheitlichere Theme-Darstellung und klarere Rückmeldungen.

## [1.7.1] - 2026-08-13

### Added
- Feiertage können im Kalender jetzt unabhängig von den Schulferien ein- und
  ausgeblendet werden.

## [1.7.0] - 2026-08-13

### Fixed
- Tageszahlen auf dem Schulferienband sind auch in dunklen Themes gut lesbar.
- Das obere Kalender-Hover-Tooltip bleibt beim Wechsel auf ein `+n`-Badge
  nicht mehr sichtbar.

### Changed
- Schulferien verwenden in dunklen Themes eine kontrastreiche Beschriftung.

## [1.6.7] - 2026-08-13

### Changed
- Der „Heute“-Button im Kalender verwendet die kompakte Standardgröße.
- Schulferien erscheinen in der Monatsansicht als durchgehender, randloser
  Kopfstreifen mit eingerückter Beschriftung neben dem Datum.

## [1.6.6] - 2026-08-13

### Fixed
- Der Wechsel in nicht zur gewählten Organisation gehörende Bereiche wird in
  Aktivitäten, Logbuch, Umfragen und Stammdaten zuverlässig verhindert.
- Ungültige Datumsangaben in Logbucheinträgen werden abgefangen, ohne die
  Ansicht abstürzen zu lassen.

### Changed
- API-Eingaben verwenden für die zentralen Ressourcen validierte DTOs.
- Das Backend prüft in der CI zusätzlich Linting ohne automatische Änderungen
  sowie eine schrittweise aktivierte strikte Typprüfung.

## [1.6.5] - 2026-08-12

### Changed
- Der Kalender merkt sich den gewählten Zeitraum pro Browser-Session, sodass
  beim Wechsel zwischen Seiten dieselbe Woche, Monatsansicht oder Analyse
  erhalten bleibt.
- In der mobilen Monatsansicht öffnet „+ weitere Aktivitäten“ jetzt die
  Aktivitätenliste mit dem ausgewählten Tagesfilter statt eines Hover-Tooltips.
- Die Rücknavigation aus einer mobilen Aktivität führt wieder zum zuvor im
  Kalender betrachteten Zeitraum.
- Der kompakte „+ weitere Aktivitäten“-Eintrag im Kalender ist auf Desktop und
  mit Tastatur vollständig bedienbar.
- Temporäre Tagesfilter aus dem Kalender überschreiben gespeicherte
  Aktivitätenfilter nicht mehr.
- Detail- und Bearbeitungsansichten ersetzen ihren Rückweg im Verlauf, damit
  Browser-Zurück nicht erneut in die gerade geschlossene Aktivität führt.
- Das Wochenprofil der Statistik verwendet gemeinsame Theme-Tokens und
  Komponentenklassen für eine durchgängig lesbare Darstellung in allen Dark
  Themes.

## [1.6.4] - 2026-08-12

### Fixed
- Das Wochenprofil in der Demo berechnet seine Heatmap wieder aus den
  vorhandenen Demo-Aktivitäten.
- Aktivitäten in der Kalenderanalyse bleiben in Dark Themes deutlich sichtbar
  und lesbar.

## [1.6.3] - 2026-08-12

### Fixed
- Unveränderte Aktivitätsformulare lösen beim Schließen keine fälschliche
  Meldung über ungespeicherte Änderungen mehr aus.
- Die Änderungsprüfung normalisiert leere Werte, Auswahlreihenfolgen und
  Teilnehmerzählungen zuverlässig.

### Changed
- Die mobile Aktivitätenliste zeigt Wochentag und Datum kompakt in einer Zeile.

## [1.6.2] - 2026-08-11

### Added
- Superadmins können organisationsspezifische Rechtstexte direkt in StatO
  importieren, exportieren und dauerhaft über App-Updates hinweg verwalten.
- Kalender und Statistik bieten eine analytische Wochenansicht mit
  Stundenraster, parallelen Angeboten, Besucher:innen und responsiver
  Detailansicht.
- Die Aktivitätenfilter unterstützen nun zusätzlich Wochentage.

### Changed
- Das Wochenprofil der Statistik nutzt standardmäßig ein kompaktes
  Stundenraster und kann per Toggle auf 30-Minuten-Details erweitert werden.
- Wochenprofil, Tooltips, Umschalter und Exporte folgen den gemeinsamen
  Statistik- und Theme-Komponenten.
- Beim Bearbeiten von Aktivitäten bleiben Scrollposition und Fokus erhalten;
  unveränderte Formulare lösen keine unnötige Verwerfen-Abfrage mehr aus.

## [1.6.1] - 2026-08-11

### Changed
- Die Tabellenansicht des Logbuchs zeigt vorhandene Profilbilder neben den
  Erstellenden an.
- Abhängigkeiten wurden aktualisiert, darunter DOMPurify, Nodemailer,
  typescript-eslint und Testing Library user-event.

## [1.6.0] - 2026-08-10

### Added
- Die ZimaOS-Compose-Vorlage bietet einen kompakten Quickstart mit sicheren
  Standardwerten, getrennten Diensten und persistenten Backups.
- Der Konfigurationsgenerator erzeugt nun direkt eine kurze ZimaOS-`.env` mit
  lokal generierten Secrets.

### Changed
- ZimaOS benötigt für die Standardinstallation nur noch sieben Variablen;
  `APP_ORIGIN` und `CORS_ORIGINS` werden über `STATO_URL` gesetzt.
- Die ZimaOS-Metadaten entsprechen dem aktuellen CasaOS-App-Format.

## [1.5.8] - 2026-08-10

### Changed
- Die Organisations- und Vererbungsverwaltung wurde visuell überarbeitet und
  zeigt die verfügbaren Regeln kompakter und verständlicher an.

### Fixed
- Org-Admins ohne Bearbeitungsrechte sehen keinen irrelevanten Button für die
  Vererbungsverwaltung mehr.
- Abstände in den Hinweisen zur Vererbung wurden korrigiert.

## [1.16.0] - 2026-10-21

### Changed
- Kompakte Floating-Menüs halten Aktionen und Filter auf Aktivitäten, Kalender, Angeboten und Projekten, Statistik, Logbuch und Umfragen beim Scrollen erreichbar. Der Desktop-Header wird dabei schmaler.
- Flyout-Filter bleiben innerhalb des sichtbaren Bereichs; Projekttypen und Statistikfilter verwenden kompakte Dropdowns.
- Archivierte Einträge lassen sich über ein einheitliches Wiederherstellen-Icon reaktivieren.

### Security
- Aktualisierte Laufzeit- und Build-Abhängigkeiten einschließlich brace-expansion im Backend-Image, follow-redirects, Handlebars, Vite und postcss-selector-parser.
- Dependabot prüft Backend, Frontend, Entwicklungswerkzeuge und Desktop in getrennten Update-Gruppen.

### Upgrade
- Vor dem Update Datenbank und Uploads sichern und das bestehende Updateverfahren verwenden.
- Windows-Desktop: ESLint und Regelpaket sind gemeinsam aktualisiert; Verbindungsfehler behalten ihre ursprüngliche Ursache.


### In Entwicklung
- JWT Refresh Token Rotation
- Rate Limiting für Auth-Endpoints
- E2E Tests mit Playwright
- PDF-Export für Berichte
- Attachment-Upload mit MinIO
- Offline-PWA Funktionalität
- Azure AD OIDC Integration

## [1.5.7] - 2026-08-09

### Changed
- Dashboard-Umfragekarten folgen der reduzierten Darstellung ohne Untertitel
  und Icon; öffentliche Umfrage-Rechtsinformationen verwenden stets das
  öffentliche Umfrage-Theme.
- Die Exportaktion in Aktivitäten verwendet die einheitliche Icon-Gestaltung;
  erklärende Texte im Statistikfilter wurden entfernt.

### Fixed
- PNG- und PDF-Exporte für Umfrageauswertungen und Statistiken werden in einem
  isolierten, export-sicheren Layout gerendert. Moderne CSS-Farbfunktionen und
  nicht exportierbare Bild- bzw. Canvas-Quellen verhindern den Export nicht
  mehr.
- Achsenbeschriftungen in Umfrage-Diagrammen bleiben im Dark Mode lesbar.

## [1.5.6] - 2026-08-09

### Fixed
- Die Demo liefert aktive Umfragen nun auch für die Dashboard-Zusammenfassung.
  Die Beispielumfrage "Digital Club: Themenwahl" ist als eigenständige
  Umfragereihe in der Umfragenliste sichtbar.

## [1.5.5] - 2026-08-09

### Added
- Das Logbuch bietet eine persistente Tabellenansicht mit Seitennavigation,
  fixiertem Tabellenkopf und einem Excel-Export für den aktuell gefilterten
  Datenbestand.
- Für Beobachtungen, Erfolge und die weiteren Logbucharten werden farblich
  differenzierte Badges angezeigt; ungelesene Einträge erhalten ein dezentes
  "Neu"-Badge.
- Die Demo enthält eine aktive, dem Projekt "Digital Club" zugeordnete
  Beispielumfrage mit sieben Antworten und allen Fragetypen.

### Changed
- Die Umfragesuche verwendet die einheitliche Suchaktion der Kopfzeile.

### Fixed
- Logbucheinträge werden durchgehend chronologisch angezeigt; das
  Zurücksetzen aktiver Filter erfolgt über ein Schließen-Symbol.

## [1.5.4] - 2026-08-09

### Added
- Das Dashboard zeigt laufende Umfragen mit gebündelten Live-Kennzahlen für
  Antworten, Rücklauf, Tages- und Sieben-Tage-Aktivität sowie letzter Antwort.
- Die Umfragekarten sind als zugängliches Accordion mit direktem Link zur
  aktuell aktiven Runde umgesetzt und aktualisieren sich regelmäßig.

### Fixed
- Aktive Umfragen werden organisationsbezogen, nach Enddatum und Dringlichkeit
  sortiert geladen; Zielwerte über 100 Prozent werden korrekt dargestellt.

## [1.5.3] - 2026-08-09

### Changed
- Filter für Aktivitäten, Logbuch, Projekte und Statistik folgen auf Desktop
  einem gemeinsamen, platzsparenden Pop-up-Muster und verwenden mobil ein
  angedocktes Bottom-Sheet.
- Die Exportauswahl von Aktivitäten und Statistik nutzt ebenfalls dieses
  Desktop-Pop-up-Muster mit einheitlich gestalteten Exportoptionen.

### Fixed
- Der Aktivitätenfilter reagiert auf mittlere Bildschirmbreiten mit passenden
  Spalten und Eingabefeldern, ohne den sichtbaren Bereich zu überlaufen.
- Statistik-Exportoptionen sind durchgehend linksbündig; die StatO-Excel-Datei
  ist klar von den übrigen Exportvarianten abgesetzt.

## [1.5.2] - 2026-08-09

### Changed
- Dashboard und Statistik verwenden konsistentere Abstände, Oberflächen und
  Kartenrahmen; laufende Umfragen sind direkt auf dem Dashboard sichtbar.
- Logbuch-, Umfrage- und Projektkarten verwenden einen einheitlichen,
  dezenten Hover-Akzent.

### Fixed
- Archivierte Logbucheinträge können von Ersteller:innen sowie Admins wieder
  hergestellt werden.
- Öffentliche Umfragen verwenden unabhängig vom eingeloggten Theme eine
  kontraststabile helle Oberfläche.

## [1.5.1] - 2026-08-09

### Changed
- Die äußeren Rahmen der Dashboard-Bereiche wurden entfernt; innere Karten und
  Bedienelemente behalten ihre visuelle Abgrenzung.
- Statistik-Tooltips zeigen den Wochentag an und verwenden konsistente
  Navigationsicons.

---

## [1.5.0] - 2026-08-08

### Changed
- KPI- und Projekt-Editoren folgen jetzt dem gemeinsamen, themefähigen
  Formularstandard der Aktivitäten. Der Projekt-Editor ist kompakter und
  verwendet konsistente Oberflächen für seine Bereiche.
- Logbuch- und Daily-Log-Karten auf dem Dashboard verwenden denselben
  rahmenlosen Kartenstil wie die Statistik.

### Fixed
- Die Statistik zeigt für Alterskohorten den hinterlegten Altersbereich statt
  der frei wählbaren Kohortenbezeichnung.
- Der Hinweis für weitere Kalenderaktivitäten ist wieder verfügbar und nutzt
  den üblichen Tooltip-Stil ohne Pfeil.

---

## [1.4.8] - 2026-08-08

### Changed
- Schließen-, Highlight-, Such-, Filter- und Formularaktionen wurden weiter
  auf gemeinsame UI-Primitives vereinheitlicht.
- Formmodale für Projekte, Aktivitäten, Logbuch und Umfragen verwenden jetzt
  dieselben Oberflächenebenen und einheitlich abgesetzte Eingabefelder.

### Fixed
- Der PNG- und PDF-Export des Teilnehmer-Zeitverlaufs verwendet eine direkte,
  robuste SVG-Erfassung.
- Änderungen an Alterskohorten werden auch im Aktivitätsmodal auf dem Desktop
  sichtbar hervorgehoben.

---

## [1.4.7] - 2026-08-08

### Changed
- Buttons, Icon-Aktionen und Eingabefelder verwenden in den zentralen
  Arbeitsbereichen nun gemeinsame, themefähige UI-Primitives. Das umfasst
  unter anderem Projekte, Aktivitäten, Logbuch, Umfragen, Statistik und Kalender.
- Projektfilter und Archivansicht bleiben lokal erhalten; Suche und geöffnete
  Filterdialoge bleiben bewusst temporär.

### Fixed
- Die Kalendernavigation verwendet konsistente Chevron-Buttons mit passenden
  Touchzielen.
- Das direkte Schließen einer unveränderten Kalender-Aktivität löst keinen
  Verwerf-Dialog mehr aus.

---

## [1.4.6] - 2026-08-08

### Changed
- Modale folgen nun einheitlich dem StatO-Design: Textfelder haben in allen
  Editoren eine dezente, themefähige Abhebung; Verlaufsschalter und der
  Login-Button sind einfarbig.
- Modale lassen sich konsistent per Klick außerhalb schließen; auf Mobilgeräten
  schließt die Browser-Zurückgeste zuerst das geöffnete Modal.
- Die Auswahl von Logbuch-Aktivitäten lädt nur noch die benötigte Seite statt
  alle Aktivitäten auf einmal.

### Fixed
- Die mobile Loginansicht ist statisch und kann nicht mehr unnötig vertikal
  verschoben werden.
- Das Verknüpfen einer Aktivität im Logbuch öffnet anschließend zuverlässig
  den Logbucheintrag.
- Zählfelder für Alterskohorten ignorieren Scrollgesten. Vom gespeicherten
  Stand abweichende Werte werden im Bearbeitungsmodus sichtbar markiert und
  geben nach bewussten Änderungen direktes Feedback.

---

## [1.4.5] - 2026-08-07

### Changed
- Umfragedaten lassen sich direkt aus der Liste als PDF oder Excel exportieren.
- Exporte enthalten sämtliche Umfragerunden; Excel ergänzt je Runde die
  Auswertung und verfügbare Rohantworten.

### Fixed
- Export- und Archivaktionen sind in der Umfragenliste visuell semantisch
  eingefärbt und dadurch besser unterscheidbar.

---

## [1.4.4] - 2026-08-07

### Changed
- Die Umfragenliste bietet nun einen direkten CSV-Export der verfügbaren
  Rohantworten, ohne zuvor die Umfrageauswertung öffnen zu müssen.

### Fixed
- PDF- und PNG-Exporte der Umfrageauswertung verwenden eine exportfreundliche
  CSS2-Farbpalette und funktionieren damit auch in CSS-Color-4-Dark-Themes.

---

## [1.4.3] - 2026-08-07

### Changed
- Umfrageauswertungen verwenden in allen Diagrammen konsistente, theme-aware
  Achsen, Raster, Legenden und Verlaufstooltips.
- Exportauswahl und Tab-Fokus in Umfrageansichten folgen dem Dark-Theme und den
  gemeinsamen StatO-Interaktionsmustern.

### Fixed
- Der mobile Tageserfassungs-Header schließt nun ohne sichtbaren Abstand an
  die Kohortenleiste an.
- Löschaktionen und Suchfelder in Umfragen bleiben auch im Dark Theme klar
  lesbar und visuell konsistent.

---

## [1.4.2] - 2026-08-07

### Changed
- Projekt-, Aktivitäts- und Erfassungsdialoge verwenden nun konsistentere
  Formular-, Aktions- und Responsive-Layouts.
- Die Tageserfassung richtet sich visuell und strukturell stärker am
  Aktivitätsdialog aus; mobile Aktionen folgen dem normalen Scrollfluss.

### Fixed
- Start- und Endzeiten werden in Projekten, Aktivitäten und Abschlüssen
  geprüft: unvollständige oder nicht aufsteigende Zeiträume lassen sich nicht
  speichern.
- Kontraste, Ausrichtung und Zustände in Dark Themes wurden in den geprüften
  Dialogen und Logbuchansichten vereinheitlicht.

---

## [1.4.1] - 2026-08-07

### Fixed
- Projektmodal-Footer scrollt jetzt mit dem Formularinhalt statt dauerhaft am
  unteren Viewport-Rand zu stehen.
- Abbrechen-Aktionen verwenden in allen Editor- und Modalvarianten einen klar
  sichtbaren Rahmen, auch im Standard-Dark-Theme.
- Die übrigen lokalen UI-Verbesserungen für Formulare, Navigation und
  Aktivitäten sind in den Release-Stand übernommen.

## [1.4.0] - 2026-08-07

### Added
- Nutzer können ihren bevorzugten Hell-/Dunkelmodus speichern.
- Bearbeitungsformulare warnen vor dem Verwerfen ungespeicherter Änderungen.

### Changed
- Mobile Formulare, Modals und Navigation wurden umfassend für kleinere
  Viewports, die Bildschirmtastatur und konsistente Theme-Darstellung verfeinert.
- Backend, Frontend-Build und CI verwenden jetzt Node.js 24 LTS.

### Fixed
- Der Backend-Docker-Build entfernt einen lokalen TypeScript-Build-Cache, damit
  das Runtime-Bundle bei Builds aus einem Quell-Checkout vollständig erzeugt wird.

---

## [1.3.5] - 2026-08-02

### Changed
- Beim vollständigen Statistik-PDF kann die Aktivitätenliste optional als
  eigene, paginierte Tabelle ergänzt werden. Große Datenmengen bleiben damit
  exportierbar, ohne leere Seiten zu erzeugen.

### Fixed
- Der Statistik-PDF-Export zeigt seinen Ladezustand jetzt sofort vor dem Laden
  aller Aktivitäten und sperrt parallele Exporte. Dadurch werden doppelte
  Anfragen und Rate-Limit-Fehler vermieden.

---

## [1.3.4] - 2026-08-02

### Fixed
- Der vollständige Statistik-PDF-Export blendet interaktive Schalter und
  Diagramm-Exportaktionen während des Renderns aus. Dadurch gelangen keine von
  html2canvas nicht unterstützten CSS-Farb-Funktionen mehr in das PDF.

---

## [1.3.3] - 2026-08-02

### Changed
- Ferien werden im Kalender wochenübergreifend als durchgängige Wochenbänder
  dargestellt.
- Logbuch-Verknüpfungen zeigen die Projektfarbe und das Projektbild und führen
  direkt zur projektbezogenen Aktivitätsansicht.

### Fixed
- PNG- und PDF-Exporte einzelner Statistikdiagramme verwenden jetzt dieselbe
  exportkompatible Farbpalette wie der große Statistik-PDF-Export.
- Logbuch-Einträge sowie der Bearbeitungsmodus bleiben beim Öffnen vom Dashboard
  im Dashboard-Workflow; Schließen, Abbrechen und Speichern reißen den Nutzer
  nicht mehr auf die Logbuchseite.
- Die Checkboxen im Daily Log haben einen klaren Hover-Zustand.

---

## [1.3.2] - 2026-08-02

### Changed
- Auswahl-Buttons für Zeiträume, Ansichten und Statistikbereiche verwenden jetzt
  eine gemeinsame, animierte Darstellung mit lesbarem Hover-Zustand.

### Fixed
- Der Backend-Produktionscontainer verwendet für `brace-expansion` ausschließlich
  eine gegen CVE-2026-14257 gepatchte Version.

---

## [1.3.1] - 2026-08-02

### Added
- Neue Amigo-Illustrationen für die KPI-Karten sowie für leere Daily-Log-,
  Logbuch- und Umfrageansichten.

### Changed
- Bei vorhandenen Daily-Log- und Logbucheinträgen erscheinen die jeweiligen
  Illustrationen dezent im Hintergrund; Leerzustände sind damit konsistent
  und ohne unnötige Aktionen gestaltet.

---

## [1.3.0] - 2026-08-02

### Added
- Das Dashboard bietet im monatlichen Verlauf jetzt eine Auswahl zwischen
  Wochen-, Monats- und Jahresansicht.

### Fixed
- KPI-Karten in Statistik und Dashboard verwenden konsistente Illustrationen
  und Hinweise zum jeweils dargestellten Zeitraum.
- Teilnehmende und Stunden werden auch bei unvollständigen Alt- oder Testdaten
  belastbar ausgewertet; neue Aktivitäten speichern Teilnehmendenzahl und Dauer
  nach einheitlichen Datenregeln.
- PDF-Berichte, Datenexport/-import und die vollständige Datenlöschung sind
  robuster abgesichert. Upload-Dateien werden beim Gesamtlöschen zuverlässig
  entfernt, während die administrative Anmeldung erhalten bleibt.
- Diagramm-Tooltips folgen jetzt der Farbgebung des aktiven Themes.

---

## [1.2.0] - 2026-08-01

### Added
- Superadmins sehen im Superadmin-Bereich alle Benutzer, nach
  Organisationszugehörigkeit getrennt.

### Fixed
- Die Desktop-Hauptnavigation zeigt nur noch Icons und bleibt dadurch auch
  bei langen Beschriftungen vollständig sichtbar. Die Bezeichnungen bleiben
  per Tooltip und für Screenreader verfügbar.
- Die Darstellung von Admin-Daten und Navigation ist kontrastreicher und
  kompakter.
- Audit-Karten und Organisations-Setup sind auf kleineren Ansichten besser
  ausgerichtet.

---

## [1.1.8] - 2026-08-01

### Fixed
- Die Darstellung von Admin-Daten und Navigation ist kontrastreicher und
  kompakter.
- Audit-Karten und Organisations-Setup sind auf kleineren Ansichten besser
  ausgerichtet.

---

## [1.1.7] - 2026-08-01

### Added
- Organisations-Admins und Superadmins können lokale Kategorien, Tags,
  Kohorten und Einrichtungen als YAML exportieren, eine Vorlage herunterladen
  und Daten kontrolliert wieder importieren.
- Der Import zeigt vor der Übernahme eine Vorschau der neuen und bereits
  vorhandenen Einträge und ist auf Deutsch und Englisch verfügbar.

### Fixed
- Durch Vererbung gesperrte Bereiche werden im Import-Check deutlich markiert
  und übersprungen; erlaubte Bereiche lassen sich weiterhin importieren.
- Die Import-Sperre wird zusätzlich serverseitig durchgesetzt und kann nicht
  über eine manipulierte Anfrage umgangen werden.
- In der Organisationsübersicht wird „0 direkt“ mit korrektem Abstand angezeigt.

---

## [1.1.6] - 2026-08-01

### Fixed
- Nach einem erzwungenen Passwortwechsel wird die zuvor widerrufene Sitzung
  sofort durch eine neue ersetzt. Die Zustimmung zu den Nutzungsbedingungen
  kann dadurch direkt anschließend gespeichert werden.
- Die Benutzerverwaltung benennt den Kontext eindeutig als „Benutzer von
  Orga …“ beziehungsweise „Benutzer ohne Organisation“.
- Das Zurücksetzen eines Passworts setzt die Eingaben verdeckt zurück und
  zeigt nur noch einen Sichtbarkeits-Schalter an.

---

## [1.1.5] - 2026-08-01

### Added
- Neue Rolle **Editor**: besitzt alle Rechte von Benutzer:innen und kann
  Einstellungen wie Taxonomien verwalten, archivieren und löschen.
- Der Rollenwechsel erklärt die Berechtigungen von Benutzer:in, Editor und
  Administrator kompakt auf Deutsch und Englisch.

### Fixed
- Einstellungsmodale schließen auf Mobilgeräten korrekt am unteren Rand ab;
  ihre Aktionsschaltflächen sind rechtsbündig, gut erreichbar und einheitlich
  positioniert.
- Horizontales Scrollen in mobilen Einrichtungen- und Einstellungsansichten
  beseitigt.
- Kontraste von Einstellungsoberflächen und dem Kalender-Badge
  „Geschlossen“ in dunklen Themes verbessert.
- Löschen und Archivieren von Kategorien, Tags und Kohorten ist serverseitig
  auf Editor:innen und Administrator:innen beschränkt; Archivieren wird im
  Bestätigungsdialog hervorgehoben.

### Security
- Alle verwundbaren `brace-expansion`-Abhängigkeiten im Lockfile auf gepatchte
  Versionen aktualisiert.

---

## [1.1.4] - 2026-08-01

### Fixed
- Fehlende Leerzeichen in der Anzeige „Besprochen von“ korrigiert.
- Aktionsleisten in den Einstellungs- und Teammitglied-Modalen an den Dark
  Mode angepasst.
- Debriefing-Felder im Logbuch an die Farbgebung der Umfrage-Fragekarten
  angepasst.
- XLSX-Download im Datenexport-Modal im Dark Mode als klar sichtbaren Button
  dargestellt.

---

## [1.1.3] - 2026-07-31

### Fixed
- Das veröffentlichte On-Prem-Frontend erhält einen eigenen, versionierten
  Proxy-Image-Tag und leitet `/api` ausschließlich an den lokalen
  `backend`-Container weiter. Es kann damit keine öffentliche StatO-API mehr
  als Upstream verwenden.
- Bei einer frischen lokalen Installation weicht der Release-Installer bei
  belegtem Standardport 80 sicher auf den ersten freien Port von 8080 bis 8090
  aus und passt die lokale Standardadresse entsprechend an.

### Changed
- Der Release-Installer verwaltet `STATO_FRONTEND_IMAGE_TAG` getrennt von
  `STATO_IMAGE_TAG`, damit das On-Prem-Frontend immer im internen Proxy-Modus
  ausgeführt wird.

---

## [1.1.2] - 2026-07-31

### Changed
- Der On-Prem-Betrieb verwendet künftig ein geprüftes, versioniertes
  Release-Bundle statt eines Git-Checkouts und lokaler Docker-Builds.
- Die lokale On-Prem-Konfiguration liegt getrennt unter `config/stato.env`.

### Added
- Release-Installer für Windows PowerShell und Linux/macOS mit
  Prüfsummenprüfung, Release-Pinning und automatischem Sicherheitsbackup vor
  Folgeupdates.

### Security
- Bestehende Legacy-On-Prem-Datenvolumes werden vom neuen Installer nicht
  automatisch übernommen; dadurch ist eine unbeabsichtigte Stack-Migration
  ausgeschlossen.

---

## [1.1.1] - 2026-07-31

### Changed
- Eigene KPI-Karten werden auf mobilen Geräten ebenfalls kompakt in zwei
  Spalten dargestellt.

---

## [1.1.0] - 2026-07-31

### Changed
- Dashboard- und Statistik-KPIs werden auf mobilen Geräten kompakt als
  2×2-Raster dargestellt.
- Die Statistik-Paginierung zeigt auf Mobilgeräten die verkürzte Form
  „1 von 9“, damit die Seitenangabe nicht umbrechen muss.

### Fixed
- Fehlende Leerzeichen in der Statistik bei Eintragszahl, Seitenangabe und
  Tabellenbereich („Zeige 1–50 von 411“) behoben.

---

## [1.0.17] - 2026-07-30

### Added
- Generator für individuelle `.env.onprem`-Konfigurationen inklusive lokaler
  Secret-Erzeugung und begleitender On-Prem-Dokumentation.

### Fixed
- Aktionsflächen und Bearbeiten-Symbole bleiben in allen dunklen Themes
  kontrastreich und konsistent.
- Logbucheinträge auf dem Dashboard erhalten wieder ein sichtbares Hover- und
  Fokus-Highlight.

---

## [1.0.16] - 2026-07-30

### Added
- Sprachumschaltung und lokalisierte Rechtstexte stehen auch auf der
  Anmeldeseite zur Verfügung.

### Changed
- Das Sprachsymbol im Login-Footer ist linksbündig angeordnet und hebt sich
  in der Akzentfarbe stärker ab.

---

## [1.0.15] - 2026-07-29

### Fixed
- In der Tagesauswahl des Kalenders steht wieder ein korrektes Leerzeichen
  zwischen „Aktivitäten am“ und dem formatierten Datum.

---

## [1.0.14] - 2026-07-29

### Fixed
- Der Dialog „Einrichtung geschlossen“ wird im Kalender wieder klar und
  ungedimmt über dem abgedunkelten Seitenhintergrund dargestellt.

---

## [1.0.13] - 2026-07-29

### Added
- Die StatO-Oberfläche ist jetzt vollständig auf Deutsch und Englisch
  verfügbar. Benutzer können ihre bevorzugte Sprache im Profil wählen;
  Organisationsadministratoren können zusätzlich eine Standardsprache für
  ihre Einrichtung festlegen.
- Datums- und Zahlenformate sowie systemweite Beschriftungen folgen der
  gewählten Sprache.

### Fixed
- Der Dialog „Einrichtung geschlossen“ im Kalender lässt sich wieder
  vollständig bedienen. Der visuelle Hintergrund blockiert weder
  Schaltflächen noch Formularfelder.

---

## [1.0.12] - 2026-07-28

### Fixed
- Die Benutzeranlage lehnt E-Mail-Adressen mit Umlauten oder anderen
  Nicht-ASCII-Zeichen nun im Browser und im Backend ab.
- Nach dem Ändern eines temporären Passworts wird das aktualisierte
  Benutzerprofil sofort übernommen. Die Passwortpflicht endet ohne erneutes
  Anmelden; gegebenenfalls werden anschließend die Nutzungsbedingungen zur
  Zustimmung angezeigt.

---

## [1.0.11] - 2026-07-28

### Added
- On-Prem-Installationen können Benutzer und Organisations-Admins optional
  lokal mit einem temporären Passwort anlegen. Der neue Schalter
  `USER_PROVISIONING_MODE=local` benötigt keinen SMTP-Server; das Passwort
  muss beim ersten Login geändert werden.
- Der Mittwald-Go-Live-Leitfaden beschreibt den neuen Stack-Installer,
  die Domain-Zuordnung, Updates und den Backup-Cronjob.

### Changed
- E-Mail-Einladungen über SMTP bleiben der sichere, empfohlene Standard für
  neue Benutzer (`USER_PROVISIONING_MODE=email`).

---

## [1.0.10] - 2026-07-27

### Added
- Die Projektverknüpfung im Umfrage-Editor zeigt nun das Projektbild mit
  farbigem Fallback an.

### Fixed
- Die Aktivitätsansicht zeigt bei null Treffern keine doppelte Leerzustandsmeldung
  mehr; Aktionsleiste und Suchfelder sind mit den übrigen Übersichten abgestimmt.

---

## [1.0.9] - 2026-07-27

### Changed
- TypeORM wurde von 0.3 auf 1.1 aktualisiert. Historische Migrationen,
  sichere WHERE-Kriterien und der Production-Docker-Layer sind kompatibel
  angepasst und gegen PostgreSQL geprüft.

---

## [1.0.8] - 2026-07-26

### Added
- Die Einrichtung des ersten On-Prem-Administratorkontos zeigt nun dieselbe
  Live-Prüfung der Passwortanforderungen wie der Passwortwechsel.

---

## [1.0.7] - 2026-07-26

### Added
- Beim ersten Start einer On-Prem-Installation führt StatO durch die sichere
  Einrichtung eines initialen Administratorkontos einschließlich Passwort.
- KPI-Editor und Dashboard-Logbuch wurden erweitert und überarbeitet.

---

## [1.0.6] - 2026-07-26

### Added
- Die On-Prem-Installer zeigen beim Start ein StatO-Banner und verständliche
  Statusprüfungen für Git, Docker und Docker Compose an.

### Fixed
- Bei einer nicht laufenden Docker-Engine liefern die On-Prem-Installer klare
  Schritt-für-Schritt-Hinweise statt einer technischen Docker-Pipe-Fehlermeldung.

---

## [1.0.5] - 2026-07-26

### Fixed
- Kategorien und Tags behalten frei gewählte Farben und zeigen diese zuverlässig
  in ihren Verwaltungslisten an.
- Die Projektfarbe wird bei breiten Ansichten unterhalb des Bildbereichs angeordnet.

---

## [1.0.4] - 2026-07-26

### Added
- Einheitlicher Farbwähler für Kategorien, Tags und Projektfarben mit Hex-Eingabe,
  Farbton-, Sättigungs- und Helligkeitssteuerung.
- Würfel-Schaltfläche für zufällig erzeugte, kontrastreiche Farben.

### Changed
- Die bisherigen festen Farbpaletten in den Kategorie- und Tag-Formularen durch den
  gemeinsamen Farbwähler ersetzt.

---

## [1.0.3] - 2026-07-26

### Fixed
- Verwaiste, verwundbare `brace-expansion`-Kopie aus dem Backend-Produktimage entfernt.
- Automatischer GitHub-Release checkt das Repository aus, bevor er die Release-Artefakte
  und Release Notes veröffentlicht.

---

## [1.0.2] - 2026-07-26

### Security
- Backend-Image aktualisiert `body-parser` auf 2.3.0 und `brace-expansion` auf 2.1.2.
- Swagger verwendet im Produktimage die gepatchte transitive Abhängigkeit `js-yaml` 5.2.2.
- Frontend-Image aktualisiert beim Build die Alpine-Laufzeitpakete, einschließlich
  OpenSSL, Expat, Libxml2 und Libpng.

---

## [1.0.1] - 2026-07-26

### Added
- Demo-Umfragen mit Beispielantworten, Auswertung und Verlauf ergänzt.

### Changed
- Die zusätzliche Beschreibung auf der Übersichtsseite der Umfragen entfernt.

### Fixed
- Windows-On-Prem-Installer kann die Berechtigungen eines bestehenden Upload-Volumes
  wiederherstellen, obwohl der Backend-Container standardmäßig alle Capabilities ablegt.
- Docker-Builds schließen TypeScript-Buildcache aus und erzeugen dadurch zuverlässig
  das Backend-Startartefakt.

---

## [1.0.0] - 2026-07-26

### Added
- Wiederholbare Umfragen mit Runden, Antwortauswertung, Verlauf und Exporten.
- On-Prem-Installer für Linux/macOS und Windows sowie versionierte GHCR-Images.
- Automatische Prüfung eines frischen PostgreSQL-Bootstraps mit allen Migrationen.

### Changed
- Produkt-, Browser- und PWA-Bezeichnung auf **StatO** vereinheitlicht.
- Release-Prozess mit Versionsprüfung, SBOM, Provenance und veröffentlichten
  Installationsartefakten eingeführt.

### Fixed
- Detailansicht von Umfragen für mobile Bildschirme optimiert.
- PostgreSQL-Migrationen bei einem frischen Bootstrap und erneutem Start
  idempotent gemacht.

---

## [2.0.0] - 2025-10-10

### 🎉 Initiales Release

#### Added - Backend
- **NestJS Projekt-Setup** mit TypeScript
- **TypeORM Integration** mit PostgreSQL/SQLite
- **Datenmodell** komplett implementiert:
  - Activity Entity (Kern-Feature)
  - Category, Tag, Cohort (Taxonomy)
  - Location, Staff
  - Attachment, AuditLog
- **REST API Endpunkte**:
  - Activities CRUD mit Filtern
  - Taxonomy Management (Categories, Tags, Cohorts)
  - Staff Management
  - Locations Management
  - Statistics Endpoints (Summary, By Category, By Cohort)
- **Swagger/OpenAPI Dokumentation** auf `/api/docs`
- **Docker Compose** Setup:
  - PostgreSQL Container
  - MinIO Container (S3-kompatibel)
- **Environment Configuration** mit .env

#### Added - Frontend
- **React 18 + TypeScript** mit Vite
- **Tailwind CSS** mit Stato Farbpalette
- **React Router** mit geschützten Routes
- **React Query** für Server State Management
- **Basis-Komponenten**:
  - Layout mit Navigation
  - Dashboard mit KPI-Karten
  - Activity List mit Filtern
  - Activity Form (vollständiges Erfassungsformular)
  - Statistics Dashboard (Platzhalter)
  - Settings Page (Platzhalter)
  - Login Page
- **Design System**:
  - Viridian Farbschema
  - Responsive Layout
  - Mobile-friendly Components

#### Added - Dokumentation
- **README.md** mit Projekt-Übersicht
- **GETTING_STARTED.md** mit Schritt-für-Schritt Setup
- **SETUP.md** mit detaillierten Workflows
- **ARCHITECTURE.md** mit System-Diagrammen
- **API_COLLECTION.md** mit Request-Beispielen
- **Development_Note.txt** mit Projekt-Briefing

#### Technical
- **TypeScript** durchgängig (Backend & Frontend)
- **ESLint & Prettier** Konfiguration
- **Git Ignore** für Node, Docker, IDE
- **Package.json Scripts** für Dev/Build/Test

---

## Roadmap

### Version 2.1.0 (geplant: November 2025)
- [ ] Vollständiges Auth-Modul (JWT Guards, RBAC)
- [ ] Seed-Daten Script mit Beispiel-Aktivitäten
- [ ] Validierung: Kohorten-Summen = Gesamt-Teilnehmende
- [ ] Tag-Autocomplete mit Synonym-Matching
- [ ] Mitarbeitenden-Zuordnung Picker
- [ ] Export: CSV-Download implementiert

### Version 2.2.0 (geplant: Dezember 2025)
- [ ] Attachment-Upload (MinIO Integration)
- [ ] Audit-Log UI
- [ ] Rich-Text Notizen (Markdown)
- [ ] Notiz-Templates (Reflexion, Lernziele, etc.)
- [ ] Statistik: Echte Charts (Recharts Integration)
- [ ] PDF-Export für Berichte

### Version 2.3.0 (geplant: Januar 2026)
- [ ] PWA Service Worker
- [ ] Offline-Modus mit IndexedDB
- [ ] Push-Notifications
- [ ] Mobile-Optimierungen
- [ ] Accessibility Audit (WCAG AA)
- [ ] Performance-Optimierungen

### Version 3.0.0 (geplant: Q1 2026)
- [ ] Azure AD OIDC Integration
- [ ] Multi-Tenant Support
- [ ] Advanced Analytics
- [ ] Custom Reports Builder
- [ ] Daten-Import (CSV)
- [ ] API Rate Limiting
- [ ] Backup & Restore Funktionen

---

## Bekannte Probleme

### Backend
- [ ] Auth-Modul noch Platzhalter (keine JWT-Guards)
- [ ] Migrations müssen manuell erstellt werden
- [ ] Keine Seed-Daten vorhanden
- [ ] Stats-Endpunkte nur Beispiel-Implementierung

### Frontend
- [ ] Keine echte API-Integration (Dummy-Daten)
- [ ] Auth-State nicht persistent
- [ ] Formular-Validierung fehlt
- [ ] Charts sind nur Platzhalter
- [ ] Keine Error-Boundaries
- [ ] Loading-States fehlen

---

## Support & Feedback

- **Issues:** GitHub Issues (Link einfügen)
- **Diskussionen:** GitHub Discussions
- **Email:** support@okja-stato.de

---

**Legende:**
- `Added`: Neue Features
- `Changed`: Änderungen an existierenden Features
- `Deprecated`: Features die bald entfernt werden
- `Removed`: Entfernte Features
- `Fixed`: Bug-Fixes
- `Security`: Sicherheits-Updates
