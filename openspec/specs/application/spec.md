# application Specification

## Purpose
Den direkten Einstieg in die deutschsprachige Drohnenverwaltung und die Darstellung auf schmalen Bildschirmen festlegen. Das OpenAPI-Dokument beschreibt die Operationen auf Deutsch.

## Requirements

### Requirement: Direkter Einstieg in die Drohnenverwaltung

Die Startseite SHALL die Bedienoberfläche unmittelbar anzeigen.

#### Scenario: Anwendung öffnen

- GIVEN die Drohnenverwaltung läuft.
- WHEN die Startseite aufgerufen wird.
- THEN sind die Überschrift der Drohnenverwaltung und der Einstieg zum Anlegen einer Drone unmittelbar sichtbar.
- AND die Bedienoberfläche enthält die Bereiche für Drone, StudentGroup und Loan ohne Angular-Willkommensseite.

### Requirement: Deutschsprachige Bedienoberfläche

Die Bedienoberfläche SHALL deutschsprachige Bedienelemente, Rückmeldungen und
Statusanzeigen sowie Datumsangaben in österreichischem Format anzeigen.

#### Scenario: Ausleihe in der Oberfläche nachvollziehen

- GIVEN eine Loan mit LoanItems wurde angelegt und zurückgegeben.
- WHEN aktive Loans und die Historie auf einem schmalen Bildschirm geöffnet werden.
- THEN sind Navigation, Tabellenbeschriftungen und sichtbare Status auf Deutsch.
- AND die Historie zeigt die Kalendertage im Format TT.MM.JJJJ.
- AND die Tabellen sind bei Bedarf innerhalb ihres Bereichs horizontal scrollbar.

#### Scenario: API-Dokumentation öffnen

- GIVEN die API-Dokumentation ist verfügbar.
- WHEN das OpenAPI-Dokument geöffnet wird.
- THEN sind Anwendungstitel und Kurzbeschreibungen der Operationen auf Deutsch.
