# Präsentationsgrundlage zur Drohnenverwaltung

## Projektauftrag und Requirements

Das Einstiegsprojekt ersetzt die handschriftliche Übersicht über Drohnen,
Schülergruppen, laufende Ausleihen und Rückgaben. Der Projektauftrag bewertet
auch, ob sich die Entwicklung vom Problem bis zum getesteten Code erklären
lässt. Die Vorgaben stehen im [Projektauftrag](source/INF4_SYP_19_Projektauftrag_Drohnenverwaltung.pdf)
und als SHALL-Anforderungen mit Szenarien in den [Requirements](requirements.md).

| Requirement | Verhalten | Hauptspezifikation |
| --- | --- | --- |
| REQ-001 | Drone mit Id, Name und Freitextbeschreibung anlegen. | [Drone](../openspec/specs/drone/spec.md) |
| REQ-002 | Drones mit Name, Beschreibung und abgeleiteter Verfügbarkeit anzeigen. | [Drone](../openspec/specs/drone/spec.md) |
| REQ-003 | StudentGroup mit Id und Name anlegen. | [StudentGroup](../openspec/specs/student-group/spec.md) |
| REQ-004 | Verfügbare Drone an eine StudentGroup ausleihen und eine aktive Loan anlegen. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-005 | Pro Drone höchstens eine aktive Loan zulassen, auch bei gleichzeitigen Anfragen. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-006 | Ganze, nichtnegative Mengen für Battery und Propeller speichern. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-007 | Aktive Loans mit StudentGroup, Drone, Zubehörmengen und LoanDate anzeigen. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-008 | Loan zurückgeben und Drone wieder verfügbar machen. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-009 | ReturnDate dauerhaft speichern. | [Loan](../openspec/specs/loan/spec.md) |
| REQ-010 | Zurückgegebene Loans einschließlich Zubehör und Daten in der Historie anzeigen. | [Loan](../openspec/specs/loan/spec.md) |

Optionale oder spätere Change Requests im Projektauftrag betreffen unter
anderem einzelne Akkus, Gruppenmitglieder, Verantwortliche, Schäden,
fehlendes Zubehör und SSID als separates Feld. Die erste Version bleibt beim
vereinbarten Umfang. Österreichische Kalendertage, Namensgrenzen und der
Fehlervertrag sind bestätigte Präzisierungen aus dem Spec-Review. Der direkte
Einstieg und die deutsche Lokalisierung stehen in der
[Anwendungsspezifikation](../openspec/specs/application/spec.md).

## Architektur, DDD und Werkzeuge

```mermaid
flowchart LR
    UI[Angular 22 / TypeScript] -->|REST / JSON| API[ASP.NET Core 10 / C#]
    API --> EF[EF Core 10]
    EF --> DB[(SQLite)]
```

- **Drone** hat eine dauerhafte Identität und eine Freitextbeschreibung.
  Available und Loaned ergeben sich aus dem Vorhandensein einer aktiven Loan.
- **StudentGroup** hat eine Identität und einen Namen. Sie kann mehrere
  Drones ausleihen.
- **Loan** verbindet genau eine Drone mit genau einer StudentGroup. Sie hält
  LoanDate, ReturnDate und den Status Active oder Returned. Loan und ihre
  LoanItems bilden das fachliche Aggregat.
- **LoanItem** hält Typ und Menge. Die Id gehört der Zubehörposition.
  Einzelne Akkus und Propeller werden über ihre Stückzahl erfasst.
  [DDD-Modell mit Kardinalitäten](ddd.md)

Das Backend validiert Eingaben und verwaltet Transaktionen. Der eindeutige
partielle SQLite-Index setzt die Regel für aktive Loans auch bei Konkurrenz
durch. Angular bietet Formulare, Listen, Rückgabe und Historie. Der
Entwicklungsproxy leitet die API-Aufrufe lokal weiter.

Tatsächlich verwendet wurden Git, GitHub und GitHub CLI mit Project-Zugriff,
Codex, OpenSpec 1.16.0, .NET SDK 10.0.401, EF-CLI 10.0.14, Node.js 26.13.1
und npm für die lokale Angular-CLI. xUnit prüft Backend und SQLite, Angular
TestBed und Vitest prüfen die UI. Firefox und WebDriver BiDi prüfen den Ablauf
über die echte API. VS Code wird im Auftrag als Werkzeug genannt. Ein konkreter
Einsatz von VS Code während der Implementierung ist aus der Historie nicht
belegt. [Start und Testbefehle](../README.md)

## Chronologie und Steuerung des Agenten

| Datum | Nachweisbarer Schritt |
| --- | --- |
| 11.11.2026 | Repository und Grundgerüste, OpenSpec mit Codex-Einrichtung, Requirements, DDD und Arbeitsregeln. [Grundgerüst](https://github.com/FeReiter/drone-inventory/commit/2f9794f), [Regeln #1](https://github.com/FeReiter/drone-inventory/pull/1), [Skills #3](https://github.com/FeReiter/drone-inventory/pull/3) |
| 12.11.2026 | Spec-Review mit bestätigten Detailentscheidungen. Anschließend 26 Tasks auf Issues #5–#30 und ins Project übertragen. [Planung #4](https://github.com/FeReiter/drone-inventory/pull/4), [Zuordnung #31](https://github.com/FeReiter/drone-inventory/pull/31) |
| 18.11.2026 | EF Core, SQLite-Schema, eindeutige aktive Loan und Backend-Uhr. [PR #32](https://github.com/FeReiter/drone-inventory/pull/32), [PR #35](https://github.com/FeReiter/drone-inventory/pull/35) |
| 29.11.2026 | Drones, StudentGroups, Ausleihe, Rückgabe und Historie mit Einzel-PRs. Gesamttest und Szenarienmatrix ergänzt. [Browser-Test #56](https://github.com/FeReiter/drone-inventory/pull/56), [Szenarien #57](https://github.com/FeReiter/drone-inventory/pull/57) |
| 01.12.2026 | Angular-Willkommensseite entfernt, Oberfläche lokalisiert, technische Abschlussprüfung und Archivierung. [PR #60](https://github.com/FeReiter/drone-inventory/pull/60), [PR #61](https://github.com/FeReiter/drone-inventory/pull/61), [PR #62](https://github.com/FeReiter/drone-inventory/pull/62) |

Codex ist der Coding-Agent. Er liest den Projektkontext, arbeitet mit Dateien,
Git und Prüfkommandos und setzt den jeweils angewiesenen Task um.
[AGENTS.md](../AGENTS.md) versioniert Projektregeln, Domänensprache,
Architekturgrenzen, Umfang und PR-Ablauf. [config.yaml](../openspec/config.yaml)
gibt OpenSpec Kontext und Regeln für die Artefakte vor. Fachliche
Entscheidungen werden anhand von Spec-Szenarien getroffen.

OpenSpec initialisiert die Struktur und verwaltet Changes. Proposal begründet
Ziel und Umfang, Design hält die technische Lösung fest, Delta-Specs
beschreiben beobachtbares Verhalten und Tasks zerlegen die Arbeit. Beim
Implementieren zeigt OpenSpec über `status` und `instructions apply` den
Arbeitsstand an. Die strikte Validierung prüft die Artefakte. Die Archivierung
überträgt Deltas in die dauerhaften Specs und bewahrt die ursprünglichen
Dateien. [Proposal, Design, Tasks und ursprüngliche Specs](../openspec/changes/archive/2026-12-01-initial-drone-lending-system/)

| Selbst erstellter Skill | Zweck |
| --- | --- |
| [openspec-to-github](../.github/skills/openspec-to-github/SKILL.md) | Prüft einen Change, ordnet Tasks eindeutig Issues zu und pflegt das Project. |
| [openspec-apply-with-github](../.github/skills/openspec-apply-with-github/SKILL.md) | Bearbeitet ein Issue auf einem Branch, prüft die Ergebnisse und erstellt die PR zur Review-Phase. |
| [openspec-archive-with-github](../.github/skills/openspec-archive-with-github/SKILL.md) | Prüft Tasks, Issues, Merge-Commits und Nachweise. Archiviert den Change per CLI und erstellt die Archivierungs-PR. |

Repräsentative Prompt-Beispiele nach den im Repository dokumentierten
Aufrufmustern. Sie eignen sich zum Erklären im Vortrag. Ein wortgetreues
Protokoll sämtlicher Agentenläufe liegt im Repository nicht vor.

```text
Lies .github/skills/openspec-to-github/SKILL.md und führe ihn für
initial-drone-lending-system aus. Ordne die 26 Tasks GitHub-Issues zu.

Lies .github/skills/openspec-apply-with-github/SKILL.md und bearbeite
ausschließlich Issue #16 nach diesem Skill.

Lies .github/skills/openspec-archive-with-github/SKILL.md und prüfe
initial-drone-lending-system. Archiviere nach bestandenen Abschlussprüfungen.
```

## Nachweiskette zur Ausleihregel

1. **REQ-005** fordert höchstens eine aktive Loan je Drone.
2. **OpenSpec** konkretisiert den sequentiellen und den gleichzeitigen
   Zweitversuch. [Loan-Spezifikation](../openspec/specs/loan/spec.md)
3. **Task 1.2** sichert die Regel in SQLite ab. **Task 3.1** implementiert das
   API-Verhalten. **Task 3.3** prüft unabhängige gleichzeitige Verbindungen.
   [Archivierte Tasks](../openspec/changes/archive/2026-12-01-initial-drone-lending-system/tasks.md)
4. **Issue #7** führte zu Branch `feat/7-active-loan-index` und PR #34.
   **Issue #16** führte zu `feat/16-create-loan` und PR #43. **Issue #17**
   führte zu `feat/17-concurrent-loans` und PR #44.
   [#7](https://github.com/FeReiter/drone-inventory/issues/7) ·
   [#16](https://github.com/FeReiter/drone-inventory/issues/16) ·
   [#17](https://github.com/FeReiter/drone-inventory/issues/17) ·
   [PR #34](https://github.com/FeReiter/drone-inventory/pull/34) ·
   [PR #43](https://github.com/FeReiter/drone-inventory/pull/43) ·
   [PR #44](https://github.com/FeReiter/drone-inventory/pull/44)
5. **Code und Test** liegen in der Indexmigration, in `LoanEndpoints` und in
   `LoanEndpointsTests.ConcurrentRequestsUseDifferentConnectionsAndStoreOnlyTheWinner`.
   Der Test erwartet einen erfolgreichen Versuch, einmal HTTP 409 und genau eine
   gespeicherte aktive Loan. Firefox bestätigt den Konflikt zusätzlich über
   einen zweiten Tab mit veralteter Auswahl.
   [Migration](../backend/DroneInventory.Api/Persistence/Migrations/20261118085635_UniqueActiveLoanPerDrone.cs) ·
   [API](../backend/DroneInventory.Api/Endpoints/LoanEndpoints.cs) ·
   [Backend-Tests](../backend/DroneInventory.Api.Tests/LoanEndpointsTests.cs) ·
   [Browser-Test](../scripts/browser-e2e.mjs)

Das [Project](https://github.com/users/FeReiter/projects/1) verwendet
Backlog, Ready, In Progress, Review und Done. Die PR ist der Prüfpunkt
zwischen Implementierung und Merge. Frühe Merges erfolgten laut Projektverlauf
manuell, später wurden getrennte Task-Durchläufe automatisiert. Formale
menschliche GitHub-Reviews sind für die Umsetzungs-PRs nicht belegt.
Agenten-Reviews und Testberichte stehen in den PR-Bodies und im
[Projektablauf](projektablauf.md).

## Probleme und Ergebnisse

- Das systemweite SDK war unvollständig. Ein vorhandenes vollständiges lokales
  SDK machte reguläre Builds und Starts möglich. Der Frischklon-Test zeigte
  außerdem, dass EF vor der ersten Migration `dotnet restore` braucht.
- Fremdbesessene Git-Dateien erschwerten Branches und Commits. Isolierte
  Checkouts ermöglichten die Weiterarbeit mit nachvollziehbarer Basis.
- Historische GraphQL-Timeouts wurden im Projektverlauf berichtet. Ein
  Rohprotokoll zur Ursache liegt nicht vor. Beim Abschluss wurden die Ergebnisse
  paginierter Abfragen und die Project-Zuordnung getrennt geprüft.
- Die Angular-Willkommensseite konnte erscheinen, obwohl die Fachkomponenten
  im DOM lagen und Tests bestanden. Der erweiterte Browser-Test prüft den
  sichtbaren Einstieg. Die deutsche Oberfläche erhält eigene Assertions für
  Status, Kalendertage und OpenAPI.
- 90 Backend-Tests plus 37 Angular-Tests bestanden. Der separate
  Firefox-Gesamttest bestand einschließlich SQLite-Persistenz über zwei
  Backend-Neustarts. Beide Builds bestanden. npm Audit meldete 0
  Schwachstellen. Ein zusätzlicher manueller Funktionstest wurde nicht
  durchgeführt.
- 26 ursprüngliche Tasks und zwei nachgetragene UI-Tasks, insgesamt 28 erledigte
  Tasks. 28 Issues geschlossen und im Project auf Done. 28 zugehörige PRs
  plus 7 Planungs-, Zuordnungs- und Abschluss-PRs ergeben 35 PRs im Repository
  zum Projektabschluss.
- Die Archivierungs-PR #62 überführte 12 Anforderungen mit 33 Szenarien in vier
  Hauptspezifikationen. Das Archiv enthält Proposal, Design, Tasks, Metadaten
  und alle ursprünglichen Delta-Specs. Der Change ist aus der aktiven Liste
  verschwunden. [Archiv](../openspec/changes/archive/2026-12-01-initial-drone-lending-system/)
  · [Hauptspezifikationen](../openspec/specs/) ·
  [GitHub-PRs](https://github.com/FeReiter/drone-inventory/pulls?q=is%3Apr)

## Vorschlag für eine kurze Live-Demo

1. Die Anwendung öffnen und die direkte deutschsprachige Startseite zeigen.
2. TELLO-07 mit einer Freitextbeschreibung und Group 3 anlegen. Den Status
   „Verfügbar“ zeigen.
3. TELLO-07 mit vier Akkus und acht Propellern an Group 3 ausleihen. Die aktive
   Liste und „Ausgeliehen“ zeigen. Für den Konkurrenzfall den automatisierten
   Browser-Test oder den Backend-Test als Beleg verwenden.
4. Über „Zurückgeben“ die Loan beenden. Zeigen, dass die Drone wieder verfügbar
   ist und die Historie beide Daten und die Zubehörmengen enthält.
5. Die Seite erneut laden. Anschließend in PR #44 und im Archiv den Weg von
   REQ-005 zum Test zeigen.

## Ansichten für Screenshots

- Deutschsprachige Startseite mit Überschrift, Navigation und Formular.
- Drone-Liste vor der Ausleihe mit Beschreibung und „Verfügbar“.
- Aktive Ausleihe mit Group 3, TELLO-07, vier Akkus und acht Propellern.
- Historie nach Rückgabe mit beiden Kalendertagen und wieder verfügbarer Drone.
- Mobile Ansicht der Navigation und Tabellen bei 390 px.
- GitHub-Project mit Statusspalten und den abgeschlossenen Issues. Sichtbarkeit
  und enthaltene Kontodaten vor der Weitergabe prüfen.
- Issue #17 mit Task-Verweis und Akzeptanzkriterien. PR #44 mit Testnachweis und
  Merge. Indexmigration und Konkurrenztest als passende Codeansicht.
- Archivordner mit Proposal, Design, Tasks und Specs. Gegenüberstellung mit
  den dauerhaften Hauptspezifikationen.
- Terminalausgabe der Builds, 90 Backend-Tests, 37 Frontend-Tests,
  Firefox-Gesamttest und OpenSpec-Validierung.

## Nachträglicher Change Request zu REQ-011 und REQ-012

Nach dem ursprünglichen Projektabschluss wurde Soft Delete für Drones und
StudentGroups als eigener Change umgesetzt.

| Requirement | Verhalten | Spezifikation |
| --- | --- | --- |
| REQ-011 | Eine Drone ohne aktive Loan kann gelöscht werden. | [Drone](../openspec/specs/drone/spec.md) |
| REQ-012 | Eine StudentGroup ohne aktive Loan kann gelöscht werden. | [StudentGroup](../openspec/specs/student-group/spec.md) |

**So lässt sich Soft Delete erklären.** Ein Löschmerkmal nimmt den Datensatz
aus der laufenden Verwaltung und Ausleihwahl. Namen und Verweise bleiben in
SQLite gespeichert, sodass die Historie lesbar bleibt. Die beiden
DELETE-Operationen liefern HTTP 204 auch bei Wiederholung, HTTP 409 bei
aktiver Loan und HTTP 404 bei einer unbekannten Id. Die Loan-Erstellung
prüft das Löschmerkmal innerhalb derselben Art von SQLite-Schreibtransaktion
wie DELETE. So gewinnt bei gleichzeitigen Anfragen genau eine der
Operationen. Die Migration ergänzt das Merkmal mit false für vorhandene
Daten.

**Nachweiskette.** [Requirements](requirements.md#nachträglicher-change-request)
→ [Delta-Specs und Tasks](../openspec/changes/archive/2026-12-01-soft-delete-drones-and-student-groups/)
→ [Backend-Issue #64](https://github.com/FeReiter/drone-inventory/issues/64)
→ [Backend-PR #68](https://github.com/FeReiter/drone-inventory/pull/68)
→ [HTTP- und Konkurrenztests](../backend/DroneInventory.Api.Tests/LoanEndpointsTests.cs)
und [Upgrade-Test](../backend/DroneInventory.Api.Tests/InitialSchemaTests.cs).
Für die UI folgen [Issue #65](https://github.com/FeReiter/drone-inventory/issues/65)
und [PR #69](https://github.com/FeReiter/drone-inventory/pull/69) mit deutschen
Dialogen und [Komponententests](../frontend/drone-inventory-ui/src/app/inventory-delete.spec.ts).
[Issue #66](https://github.com/FeReiter/drone-inventory/issues/66), [PR #70](https://github.com/FeReiter/drone-inventory/pull/70)
und [Firefox-Skript](../scripts/browser-e2e.mjs) schließen die Kette mit dem
Nachweis am laufenden System. [Archivierungs-PR #71](https://github.com/FeReiter/drone-inventory/pull/71)
zeigt die Übernahme in die Hauptspezifikationen.

**Endstand der Erweiterung.** 12 nummerierte Requirements, 31 erledigte
Tasks, 31 geschlossene Issues auf Done, 41 gemergte PRs. 99 Backend-Tests
und 48 Angular-Tests sowie ein gesonderter Firefox-Gesamttest bestanden.
Die drei neuen Task-PRs erhielten jeweils ein separates automatisiertes
Agenten-Review. Die Kennzahlen im Abschnitt „Probleme und Ergebnisse“ gelten
für den vorherigen Projektstand.

**Erweiterung der Live-Demo.** Bei einer aktiven Ausleihe in der Drohnen-
und Schülergruppenliste auf „Löschen“ klicken. Den deutschen Dialog und die
Konfliktmeldung zeigen. Nach der Rückgabe beide Löschungen bestätigen. In
Listen und Ausleihwahl fehlen beide Einträge. In der Historie sind Namen,
Ausleih- und Rückgabedatum sowie Zubehörmengen weiterhin sichtbar.

**Zusätzliche Screenshots.**

- Bestätigungsdialog mit Datensatzname, Id und der Schaltfläche „Abbrechen“.
- Deutsche Konfliktmeldung bei aktiver Ausleihe. Die Einträge sind weiterhin in den Listen sichtbar.
- Leere Listen und Ausleihwahl nach beiden Löschungen sowie Historie mit den ursprünglichen Namen und Mengen.
- Auf Done stehende Issues #64 bis #66, [Migrationsdatei](../backend/DroneInventory.Api/Persistence/Migrations/20261201202220_SoftDeleteDronesAndStudentGroups.cs)
  und die beiden separaten OpenSpec-Archive.
- Terminalausgabe der vier neuen Firefox-Prüfpunkte und der 99 Backend- und 48 Angular-Tests.

Der Firefox-Gesamttest speichert die Ansichten für Dialog, Konflikt und
Historie als `04-loeschbestaetigung.png`, `05-loeschkonflikt.png` und
`06-historie-nach-loeschung.png` im von ihm ausgegebenen Testverzeichnis.
