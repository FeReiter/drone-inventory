# Projektablauf: Drone Inventory

Stand: 11. November 2026. Diese Dokumentation dient als Grundlage für die
SYP-Abgabe und Präsentation. Sie beschreibt die Vorbereitung und die vorhandenen
Grundgerüste, keine bereits fertige Drohnenverwaltung.

## Quellen und Grenzen der Nachweise

Ausgewertet wurden die Git-Historie, die README.md, die Projektdateien,
AGENTS.md, openspec/config.yaml, die lokale Werkzeugumgebung und lesende
GitHub-CLI-Abfragen. Die Commit-Zeiten unten sind in Europe/Vienna (UTC+1)
angegeben. Sie belegen den Zeitpunkt des Commits, nicht die genaue Arbeitsdauer
oder den Zeitpunkt eines Pushs.

- **Verifiziert:** durch Dateien, Git-Metadaten oder aktuelle Befehlsausgaben bestätigt.
- **In README dokumentiert:** frühere Durchführung beschrieben, aber ohne
  gespeicherte Rohprotokolle; Ergebnis bei dieser Recherche nicht erneut ausgeführt.
- **Nicht verifiziert:** Ablauf, Zeitpunkt oder Ergebnis nicht ausreichend belegt.

Die Reihenfolge von Installation, Anmeldung und Project-Erstellung lässt sich
nicht vollständig rekonstruieren. Die ersten drei Abschnitte ordnen diese
Vorbereitungen sachlich ein; nur belegte Zeitpunkte werden als solche genannt.
Der [Projektauftrag](source/INF4_SYP_19_Projektauftrag_Drohnenverwaltung.pdf) wurde später im Repository ergänzt. Frühere Abschnitte halten den damaligen Stand fest.

## 1. Entwicklungsumgebung vorbereiten

Für das Projekt werden eine Laufzeit für das Backend, Werkzeuge für das Frontend
und eine Versionsverwaltung benötigt. Die aktuelle Umgebung wurde mit folgenden
Befehlen geprüft; daraus folgt nicht, wann oder mit welchem Installationsbefehl
die Werkzeuge ursprünglich installiert wurden.

| Werkzeug | Zweck | Nachweis am Dokumentationsstand |
| --- | --- | --- |
| CachyOS | Linux-Arbeitsumgebung | `/etc/os-release`: CachyOS, Arch-basiert, Rolling Release |
| .NET | ASP.NET Core 10 Backend bauen und starten | SDK 10.0.114; lokal nur Microsoft.NETCore.App 10.0.14 registriert |
| Node.js und npm | Angular-Werkzeuge und Pakete ausführen | Node.js v26.13.0, npm 12.2.1 |
| Angular CLI | Frontend erzeugen, bauen und testen | Frontend-README nennt Generator 22.2.6; package.json enthält lokale CLI `^22.2.6` |
| Git | Änderungen lokal speichern und übertragen | Git 2.56.0 |
| GitHub CLI | GitHub-Anmeldung und Project-Abfragen | gh 2.102.1 |
| Codex | Unterstützung bei Repository-Arbeiten | codex-cli 0.159.2; konkrete frühere Installationsschritte nicht verifiziert |
| OpenSpec | Anforderungen vor der Implementierung planen | OpenSpec 1.16.0; Einrichtung später in Abschnitt 7 |

Wichtige Prüfbefehle:

```bash
cat /etc/os-release
dotnet --info
dotnet --list-runtimes
node --version
npm --version
git --version
gh --version
codex --version
openspec --version
```

Eine globale Angular CLI ist laut README nicht erforderlich. Das Frontend nutzt
die in `frontend/drone-inventory-ui/package.json` deklarierte CLI über npm.
Eine frühere globale Installation ist **nicht verifiziert**. Ebenso fehlen
Installationsprotokolle für CachyOS und die übrigen Werkzeuge; konkrete
Paketmanager- oder Downloadbefehle werden deshalb nicht nachträglich behauptet.

## 2. GitHub-Anmeldung und Project-Berechtigungen

GitHub speichert das entfernte Repository und die Aufgabenplanung. Die GitHub CLI
ermöglicht den Zugriff aus dem Terminal. Die erfolgreiche aktuelle Prüfung mit
`gh auth status` bestätigt die Anmeldung als **FeReiter**, Speicherung im Keyring
und HTTPS als Git-Protokoll. Der Token besitzt unter anderem die Bereiche
`repo`, `project` und `read:org`; zusätzlich wurden `gist` und `workflow` angezeigt.
Tokenwerte werden nicht dokumentiert.

Der Bereich `project` erlaubt dem Werkzeug den entsprechenden Project-Zugriff;
zusätzlich gelten die Rechte des angemeldeten Kontos. Das Project gehört
FeReiter. Das Lesen seiner Felder und Einträge war erfolgreich. Änderungen an
Berechtigungen wurden für diese Recherche nicht vorgenommen oder getestet.

Typische Befehle zur Einrichtung wären `gh auth login` und
`gh auth refresh -s project`. **Nicht verifiziert:** ob und wann diese Befehle
ursprünglich ausgeführt wurden, welches Anmeldeverfahren genutzt wurde und ob
Project-Rechte nachträglich ergänzt werden mussten.

Bei der Recherche schlug die Anmeldungskontrolle zunächst in der Sandbox fehl.
Mit freigegebenem Netzwerkzugriff war dieselbe Anmeldung gültig. Es wurde keine
Neuanmeldung vorgenommen; die erste Meldung belegt keinen tatsächlich ungültigen Token.

## 3. Öffentliches Repository und GitHub Project

Das öffentliche Repository [FeReiter/drone-inventory](https://github.com/FeReiter/drone-inventory)
wurde laut GitHub am **11.11.2026 um 07:55:18 Uhr** erstellt. Es dient als
zentraler Ablageort für Quellcode, Dokumentation und nachvollziehbare Änderungen.
Der genaue Erstellungsbefehl und der Zeitpunkt der Sichtbarkeitseinstellung sind
**nicht verifiziert**.

Das [GitHub Project „Drone Inventory“](https://github.com/users/FeReiter/projects/1)
ist als Project Nr. 1 unter FeReiter vorhanden, geöffnet und **privat**.
Die Öffentlichkeit des Repositorys gilt also nicht automatisch auch für das
Project. Sein genaues Erstellungsdatum wurde nicht ermittelt. Zum damaligen Recherchezeitpunkt enthielt es
keine Einträge. Die Repository-Abfrage liefert keine verknüpften Projects;
eine ausdrückliche Verknüpfung mit dem Repository ist damit nicht nachgewiesen.

Das Statusfeld enthält nachweislich diese fünf Werte. Die Bedeutungen erklären
den vorgesehenen Arbeitsablauf, nicht bereits durchlaufene Aufgaben:

| Status | Bedeutung für die Arbeit |
| --- | --- |
| Backlog | Gesammelte, noch nicht vorbereitete Aufgaben |
| Ready | Ausreichend geklärt und bereit zur Bearbeitung |
| In Progress | Aufgabe wird bearbeitet |
| Review | Ergebnis wartet auf Prüfung |
| Done | Aufgabe ist abgeschlossen |

Für die Recherche verwendete lesende Befehle:

```bash
gh auth status
gh repo view FeReiter/drone-inventory --json nameWithOwner,url,visibility,createdAt,projectsV2
gh project list --owner FeReiter --format json
gh project field-list 1 --owner FeReiter --format json
gh project item-list 1 --owner FeReiter --format json
```

## 4. README erstellen und veröffentlichen – fcf27aa

Am **11.11.2026 um 07:57:09 Uhr** entstand der Commit
[`fcf27aa`](https://github.com/FeReiter/drone-inventory/commit/fcf27aab369f8850f522334fd342a34cb90bd428)
mit der Nachricht `Add project README`.

Er enthielt ausschließlich die vierzeilige `README.md`: Titel, Schulprojekt zur
Verwaltung von Drohnen und Hinweis auf die Projektbeschreibung als Ausgangspunkt.
Damit hatte das Repository zunächst eine verständliche Einstiegsseite. Backend
und Frontend waren in diesem Commit noch nicht enthalten.

Der Inhalt ist mit `git show fcf27aa:README.md` überprüfbar. Dass der Commit nach
GitHub übertragen wurde, ist durch die GitHub-Commit-Abfrage belegt. Der genaue
Push-Zeitpunkt und der damalige Push-Befehl sind **nicht verifiziert**.

## 5. Backend und Frontend anlegen – 2f9794f

Am **11.11.2026 um 08:03:52 Uhr** folgte der Commit
[`2f9794f`](https://github.com/FeReiter/drone-inventory/commit/2f9794f2e0d4b171c5a58f4ea90d588e42f6b11c)
mit der Nachricht `chore: scaffold ASP.NET Core API and Angular frontend`.
Er ergänzte zwei getrennte Grundgerüste, die `.gitignore` und eine ausführliche
README mit Start-, Build- und Testanleitung. Der Commit ist auf GitHub im Branch
`main` nachgewiesen; der genaue ursprüngliche Push-Zeitpunkt ist nicht verifiziert.

### Backend

`backend/DroneInventory.Api/DroneInventory.Api.csproj` verwendet
`Microsoft.NET.Sdk.Web`, das Ziel `net10.0` und das Paket
`Microsoft.AspNetCore.OpenApi` in Version 10.0.14.
`Program.cs` startet die API, aktiviert OpenAPI im Entwicklungsmodus und richtet
HTTPS-Weiterleitung ein. Das Wetterbeispiel wurde laut README entfernt; es gibt
keine fachlichen Endpunkte. Das Grundgerüst schafft den späteren Einstiegspunkt
für die Geschäftsregeln und die REST/JSON-Kommunikation.

`Properties/launchSettings.json` legt die Startprofile fest. Laut README sind
HTTP-Port 5250 und HTTPS-Port 7293 vorgesehen. Der genaue ursprüngliche
`dotnet new`-Aufruf ist **nicht verifiziert**.

### Frontend

`frontend/drone-inventory-ui/` enthält Angular 22 mit TypeScript, CSS und Routing.
Die Frontend-README nennt Angular CLI 22.2.6 als Generator. Die npm-Skripte stehen
in `package.json`; `package-lock.json` hält die Paketauflösung fest.
`src/main.ts` startet die Anwendung. `src/app/app.html` enthält die
Angular-Begrüßungsseite, `app.routes.ts` noch keine fachlichen Routen.
Der genaue ursprüngliche `ng new`-Aufruf ist **nicht verifiziert**.

Die Trennung ermöglicht, API und Oberfläche unabhängig zu starten und später
über REST/JSON zu verbinden. Entity Framework Core und SQLite sind vorgesehen,
aber noch nicht eingerichtet. Es gibt keine fachlichen Models, Datenbank oder
Geschäftslogik. Die vereinbarten Domänenbegriffe sind Drone, StudentGroup, Loan
und LoanItem.

Reproduzierbare Startbefehle aus der README, jeweils in getrennten Terminals:

```bash
# Backend, ausgehend vom Repository-Stamm
cd backend/DroneInventory.Api
dotnet restore
dotnet run --launch-profile http
```

```bash
# Frontend, ausgehend vom Repository-Stamm
cd frontend/drone-inventory-ui
npm ci
npm start
```

Die `.gitignore` verhindert unter anderem, dass Build-Ausgaben, `node_modules`,
Datenbanken und persönliche Einstellungen versehentlich versioniert werden.

## 6. Builds, Tests und Probleme der Erstellungsumgebung

Die folgende Tabelle gibt die **in README.md dokumentierten früheren Ergebnisse**
wieder. Es liegen keine versionierten Build- oder Testprotokolle vor. Bei dieser
Dokumentationsarbeit wurden die Anwendungs-Builds, Tests und HTTP-Prüfungen nicht
erneut ausgeführt; ihre früheren Ergebnisse sind deshalb **nicht unabhängig
verifiziert**. Die vorhandenen Konfigurationen und Testdefinitionen wurden gelesen.

| Prüfung | Befehl bzw. Ziel | In README dokumentiertes Ergebnis |
| --- | --- | --- |
| Backend-Build | `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj -p:AllowMissingPrunePackageData=true` | Erfolgreich, ohne Warnungen oder Fehler |
| Backend starten/OpenAPI lesen | HTTP-Startprofil; `http://localhost:5250/openapi/v1.json` | Start und Dokumentabruf geprüft; kein genauer Statuscode dokumentiert |
| Frontend-Produktionsbuild | Im Frontend: `npm run build` | Erfolgreich |
| Frontend-Komponententests | Im Frontend: `npm test -- --watch=false` | Beide Tests erfolgreich |
| Frontend-Entwicklungsserver | `npm start`; `http://localhost:4200/` | HTTP 200 |

Die beiden Tests in `frontend/drone-inventory-ui/src/app/app.spec.ts` prüfen,
ob die Wurzelkomponente erzeugt wird und die Begrüßungsüberschrift erscheint.
Sie prüfen noch keine Ausleihregeln. Ein Backend-Testprojekt ist nicht vorhanden.
Der README-Befehl `dotnet test backend/DroneInventory.Api/DroneInventory.Api.csproj`
ist daher kein Nachweis bestandener Backend-Tests. Es gibt auch keine belegten
Ende-zu-Ende- oder Lint-Ergebnisse.

### Unvollständige .NET-Installation und vorübergehende Lösung

Die README beschreibt zwei Probleme der lokalen SDK-Installation 10.0.114:

1. Fehlende ASP.NET-Core-Runtime: Ohne sie kann die Web API nicht regulär starten.
   Aktuell bestätigt `dotnet --list-runtimes` nur `Microsoft.NETCore.App 10.0.14`;
   `Microsoft.AspNetCore.App` fehlt weiterhin in dieser Installation.
2. Unvollständige Prune-Metadaten: Laut README wurde für den Build vorübergehend
   `-p:AllowMissingPrunePackageData=true` verwendet. Diese Option erlaubt den
   Build trotz fehlender Metadaten zur Paketbereinigung. Die frühere konkrete
   Fehlermeldung und eine erneute Reproduktion sind **nicht verifiziert**.

Für die damalige Startprüfung wurde laut README eine ASP.NET-Core-10.0.14-Runtime
unter `/tmp` bereitgestellt. Der genaue Unterordner, Downloadbefehl und die
Laufzeitaktivierung sind **nicht verifiziert**. Die temporäre Runtime und die
Build-Option wurden nicht in die Projektkonfiguration übernommen.
Die Prüfung mit Hilfsmitteln ist somit kein Nachweis einer vollständig reparierten
systemweiten .NET-Installation. Laut README gelten die normalen Start- und
Build-Befehle bei einer vollständigen .NET-10-Installation.

## 7. OpenSpec und verbindliche Arbeitsregeln – 3074b01

Am **11.11.2026 um 08:12:31 Uhr** entstand der Commit
[`3074b01`](https://github.com/FeReiter/drone-inventory/commit/3074b019f48b25f409878aac172a65d60ff06fca)
mit der Nachricht `chore: configure OpenSpec with Codex and SYP project rules`.
Er ist auf dem entfernten Branch `main` nachgewiesen.

OpenSpec wurde mit der Codex-Integration eingerichtet:

```bash
openspec init --tools codex --language German --no-animation
```

Im vorherigen Einrichtungslauf scheiterte die erste Ausführung am geschützten
Verzeichnis `.agents/skills`; nach freigegebenem Schreibzugriff war die Einrichtung
erfolgreich. Diese Beobachtung stammt aus dem vorhandenen Sitzungsverlauf.
Die `.gitignore` wurde gezielt angepasst, damit die OpenSpec-Skills versioniert
werden können und andere persönliche Agent-Einstellungen ausgeschlossen bleiben.

Die Dateien dienen folgenden Zwecken:

- `openspec/config.yaml`: Schema `spec-driven`, Technologie-Kontext, Fachregeln,
  Domänensprache und Vorgaben für verhaltensorientierte Given/When/Then-Szenarien.
- `AGENTS.md`: Architektur, Regeln und GitHub-Issue-Workflow; OpenSpec ist vor
  fachlichen Implementierungen verpflichtend.
- `.agents/skills/openspec-*/SKILL.md`: sechs Codex-Anleitungen für den
  OpenSpec-Workflow; `.openspec-target` kennzeichnet die Codex-Integration.
- `openspec/specs/.gitkeep` und `openspec/changes/archive/.gitkeep`: Platzhalter,
  damit die noch leeren Ordner in Git erhalten bleiben.

Diese Vorbereitung soll Anforderungen und Verhalten vor der Umsetzung klären.
Fachliche Changes und Spezifikationen wurden noch nicht angelegt; REQ-001 bis
REQ-010 wurden nicht implementiert. Login, Benutzerrollen, einzelne Akku-IDs,
Reservierungen, Schadensverwaltung, Statistiken und Exporte sind ausgeschlossen.

Bei der Dokumentationsrecherche erneut ausgeführte OpenSpec-Prüfungen:

```bash
openspec doctor
openspec schema validate spec-driven
openspec list
openspec list --specs
openspec validate --all --strict --no-interactive
```

**Verifizierte Ergebnisse:** Projektwurzel erkannt, Schema gültig, keine aktiven
Changes und keine Spezifikationen. Die Validierung meldet deshalb lediglich
`No items found to validate.`; das ist kein Test fachlicher Anforderungen.

## 8. Stand für die Abgabe und weitere Nachvollziehbarkeit

Vor Erstellung dieser Dokumentation waren die drei genannten Commits auf
`origin/main` vorhanden. GitHub nennt allerdings **master** als Standardbranch;
die späteren Grundgerüste und OpenSpec liegen auf **main**. Für die Bewertung daher
gezielt `main` öffnen. Die Standardbranch-Einstellung wurde nicht verändert.

Die damalige Dokumentationsarbeit ergänzte ausschließlich `docs/projektablauf.md`;
Anwendungscode blieb unverändert. Es wurden keine GitHub Issues oder Project-Einträge angelegt.

Wichtige Befehle zur Nachprüfung:

```bash
git log --all --format=fuller --stat
git show fcf27aa:README.md
git show --stat 2f9794f
git show --stat 3074b01
git ls-remote origin refs/heads/main
gh api 'repos/FeReiter/drone-inventory/commits?sha=main&per_page=10'
git diff --check
```

Für die Präsentation lässt sich der Ablauf so erklären: Zuerst wurden die
Arbeitsgrundlagen und die GitHub-Ablage vorbereitet. Danach folgten eine kurze
Projektbeschreibung und getrennte Grundgerüste für API und Oberfläche. Die README
hält erste technische Prüfungen und die nötigen .NET-Hilfslösungen fest. Anschließend
wurden mit OpenSpec die Regeln für die spätere fachliche Planung eingerichtet.
Die eigentliche Drohnenverwaltung muss auf dieser Grundlage noch entwickelt werden.


## 9. OpenSpec-Einrichtung prüfen und Arbeitsregeln vervollständigen

Bei der erneuten Einrichtung am 11. November 2026 waren `openspec/config.yaml`,
die leeren Verzeichnisse für Spezifikationen und Changes sowie alle sechs
Codex-Skills bereits vorhanden. Deshalb war kein erneutes `openspec init` nötig.
Die bestehende Integration wurde beibehalten, statt generierte Dateien unnötig
neu zu schreiben.

`openspec/config.yaml` verwendet weiterhin `schema: spec-driven`. Der Kontext
nennt nun ausdrücklich Angular mit TypeScript neben ASP.NET Core 10 Web API,
Entity Framework Core, SQLite und REST/JSON. Die vier Domänenbegriffe, alle sieben
Fachregeln und die ausgeschlossenen Funktionen bleiben verbindlich dokumentiert.
Entity Framework Core und SQLite sind weiterhin nur vorgesehen.

`AGENTS.md` und die Konfiguration erklären OpenSpec ausdrücklich zur Source of
Truth für vereinbartes fachliches Verhalten. Geschäftslogik gehört ins Backend;
das Frontend nutzt ausschließlich die REST/JSON-API. Anforderungen erhalten
GIVEN/WHEN/THEN-Szenarien. Je Implementierung wird ein abgegrenzter Task mit
eigenem Branch und eigener Pull Request bearbeitet. GitHub Issues und das
vorhandene Project dienen zur Planung. Vor einem Commit werden passende Tests,
`git diff` und `git diff --check` geprüft. Für diese reine Einrichtung sind
Konfigurationsprüfungen passend; Anwendungs-Builds und Anwendungstests wurden
nicht erneut ausgeführt.

Die Einrichtung wird auf `docs/openspec-arbeitsregeln` versioniert. Die Prüfungen
`openspec doctor` und `openspec schema validate spec-driven` waren erfolgreich.
`openspec list` und `openspec list --specs` bestätigten, dass keine aktiven Changes
und keine Spezifikationen vorhanden sind. `openspec validate --all --strict
--no-interactive` meldete erwartungsgemäß `No items found to validate.`; dies
validiert keine Fachanforderungen. Die YAML-Struktur und die Codex-Skilldateien
wurden zusätzlich geprüft; `git diff --check` meldete keine Formatfehler.

Ein separater SYP-Projektauftrag ist weiterhin nicht im Repository vorhanden.
Deshalb werden keine zusätzlichen Anforderungen oder REQ-Inhalte angenommen.
REQ-001 bis REQ-010 bleiben unimplementiert. Es wurden keine Changes, Issues oder
Project-Einträge angelegt und keine Anwendungscode-Dateien verändert.


## 10. Requirements und DDD aus dem Originalauftrag dokumentieren

Am 11. November 2026 wurde der vollständige Projektauftrag unter
`docs/source/INF4_SYP_19_Projektauftrag_Drohnenverwaltung.pdf` bereitgestellt.
Die früheren Hinweise auf eine fehlende Quelle beschreiben den damaligen Stand;
ab diesem Schritt ist das PDF die verbindliche Quelle. Alle 43 PDF-Seiten wurden
mit `pdftotext -layout` vollständig ausgelesen und gelesen. `pdfinfo` bestätigt
43 Seiten und 305862 Bytes. Die Originaldatei wird unverändert mitversioniert.
SHA-256:
`ae7a1582059b765d6fb3a1c399084846479cf85fe1f9e1ba114e790b745851b5`.

Auf dem Branch `docs/requirements-ddd` entstanden:

- `docs/requirements.md`: alle zehn REQ-Kennungen aus Seite 13, ausgearbeitet mit SHALL und testbaren GIVEN/WHEN/THEN-Szenarien gemäß Seiten 14–18; sieben Fachregeln, Out of Scope und ausdrücklich offene Fragen.
- `docs/ddd.md`: die vier Entities, sämtliche auf Seite 11 vorgegebenen Attribute, Beziehungen, ein Mermaid-Domänenmodell und die fachliche Einordnung von Identität, Mengenwerten und Aggregat.

Die Quelle klärt einen Widerspruch zur bisherigen Vorbereitung: Loan enthält
DroneId und StudentGroupId. LoanItem ist eine Zubehörposition mit Type und
Quantity, keine Zuordnung zwischen Drone und Loan. Deshalb wurden AGENTS.md und
openspec/config.yaml gezielt korrigiert und um den Quellenverweis ergänzt.
Benutzerkonten, Rückgabedifferenzen und Auswertungen wurden gemäß Seite 19 als
weitere ausdrücklich ausgeschlossene Funktionen benannt.

Verfügbarkeit wird aus aktiven Loans abgeleitet. Loan.Status kennt Active und
Returned; Drone zeigt Available oder Loaned. Zubehör hat keine Geräteidentität;
die vorgegebene LoanItem.Id identifiziert eine Position. Loan mit ihren LoanItems
wird begründet als fachliches Aggregat beschrieben. Historische Loans und
LoanItems bleiben erhalten. Kein zusätzliches Statusfeld oder Zubehörmodell
wurde als Implementierung eingeführt.

Unklarheiten werden nicht stillschweigend entschieden: unter anderem ID-Typen,
Namensvalidierung, Datumsermittlung, wiederholte Rückgabe und die Speicherung
von Nullmengen. Der auf Seite 43 erwähnte zusätzliche Leitfaden liegt nicht vor.
Die auf Seiten 37–38 diskutierten künftigen Change Requests sind kein aktueller
Auftrag. Eine Schadensnotiz im Freitext löst keine Ausleihsperre aus.

Prüfnachweise: Die REQ-Zuordnung wurde gegen Seite 13 und jede Ausarbeitung gegen
Seiten 14–18 abgeglichen; Attribute gegen Seite 11, Fachregeln gegen Seite 12,
Ausschlüsse gegen Seite 19. Das Beispiel auf Seite 18 dient als Gegenprobe für
Loan und die zwei LoanItems. Strukturprüfungen kontrollieren alle zehn eindeutigen
REQ-Abschnitte mit SHALL und GIVEN/WHEN/THEN, die Attributlisten, lokalen Links,
YAML-Struktur und PDF-Prüfsumme. Die Mermaid-Beziehungen wurden fachlich gegen
die beschriebenen Kardinalitäten geprüft. Ein grafischer Mermaid-Render ist
kein Bestandteil dieser Prüfung. Der vollständige Diff
und `git diff --check` wurden vor dem Commit geprüft. Anwendungs-Builds und Anwendungstests sind für
diese reine Dokumentationsänderung nicht erforderlich und wurden nicht ausgeführt.

Es wurden keine OpenSpec-Changes, Issues oder Anwendungscode erstellt.
Die Requirements sind noch nicht implementiert. Commit und Push veröffentlichen
die Dokumentation einschließlich Original-PDF; eine Pull Request dient dem
Review und wird nicht automatisch gemergt. Der Branch baut auf der vorherigen,
noch offenen Einrichtungs-PR #1 auf; diese Abhängigkeit wird in der PR benannt.


## 11. Drei GitHub-Workflow-Skills erstellen

Am 11.11.2026 wurden die drei Anleitungen unter `.github/skills/` ergänzt.
Grundlage sind der Projektauftrag unter `docs/source/` (insbesondere PDF-Seiten
28 und 32–36 sowie die Spielregeln auf Seite 39), `docs/requirements.md`,
`docs/ddd.md`, `AGENTS.md` und `openspec/config.yaml`. Die Einrichtung selbst
erstellt keine Issues oder OpenSpec-Changes und implementiert keine REQ.

Der neue Branch `docs-github-workflow-skills` basiert auf dem zu Beginn aktuell
abgerufenen `origin/main`, Commit `16bf8a5a40da1bf6ad41ece3eb398298da280760`.
Backend, Frontend und bestehende OpenSpec-Integration bleiben unverändert.
Der ursprünglich vorgesehene Branchname unter `docs/` war durch fremdbesessene
lokale Git-Verzeichnisse gesperrt; deshalb wurde ein eindeutiger Name ohne
diesen Verzeichnisprefix gewählt. Der Abruf erfolgte mit
`git fetch --no-write-fetch-head origin main`, da `.git/FETCH_HEAD` ebenfalls
einem anderen lokalen Benutzer gehört. Bestehende Dateirechte wurden nicht geändert.
Auch der Commit scheiterte an fremdbesessenen Verzeichnissen in `.git/objects`.
Die Rechtekorrektur war ohne lokale sudo-Authentifizierung nicht möglich.
Commit und Veröffentlichung erfolgen deshalb aus einem isolierten Checkout unter
`/tmp` mit denselben vier geprüften Dateien und derselben main-Basis.

### Entscheidungen und Verhalten

| Skill | Aufgabe | Wesentliche Grenze |
| --- | --- | --- |
| `openspec-to-github` | Pro geprüftem Task ein Issue zuordnen, ins Project aufnehmen und Nummer in der Task-Datei sichern | Erstellung nur auf ausdrücklichen Auftrag; offene und geschlossene Issues vollständig auf Duplikate prüfen |
| `openspec-apply-with-github` | Genau ein Issue auf eigenem Branch umsetzen, Tests und Diff prüfen, PR gegen main erstellen | Keine weiteren Tasks, kein Merge, kein vorzeitiges Done |
| `openspec-archive-with-github` | Tasks, Testnachweise, gemergte PRs und integrierte Commits prüfen, dann Specs aktualisieren und archivieren | Fehlende Belege oder offene Arbeit blockieren die Archivierung |

Die Zuordnung verwendet Change-Name und Task-ID; eine REQ allein ist kein
Task-Schlüssel. Wiederholungen verwenden vorhandene Issues und Project-Einträge.
Bei Teilfehlern werden bereits erzeugte Nummern gesichert und vor einem erneuten
Versuch abgeglichen. Bestehende Checkboxen bleiben beim Übertragen unverändert.
Der Apply-Skill hakt nur den vollständig umgesetzten und erfolgreich geprüften
Task ab. Der Archive-Skill prüft zusätzlich den Merge; eine Checkbox oder ein
geschlossenes Issue genügt nicht. Tests ohne tatsächlich ausgeführte Testfälle
gelten nicht als Nachweis. Project-Statuswerte werden aktuell ausgelesen.

Die generierte Apply-Anleitung wird auf einen Task begrenzt. Beim Archivieren
gelten strengere Abschlussbedingungen als die generierte Anleitung erlaubt:
keine Ausnahme für offene Tasks, keine Umgehung der Validierung. Die Archivierung
verwendet den installierten CLI-Befehl mit Spec-Aktualisierung anstelle eines
manuellen Verschiebens. Die Archivierungsänderung erhält eine eigene PR;
auch diese wird nicht automatisch gemergt.

### Kompatibilität und Aufruf

Geprüfte lokale Versionen: **codex-cli 0.159.2**, **OpenSpec 1.16.0** und
**gh 2.102.1**. Die Skills haben YAML-Frontmatter mit `name` und `description`.
Es sind Anleitungen für den Agenten, keine GitHub Actions oder OpenSpec-Befehle.

Die [offizielle Codex-Dokumentation](https://learn.chatgpt.com/docs/build-skills)
beschreibt `.agents/skills/` als Repository-Suchpfad und `$skill-name` bzw.
`/skills` als Codex-Aufruf. Die im Projektauftrag gezeigten Slash-Aufrufe sind
deshalb nicht unverändert als Codex-Kommandos vorauszusetzen. Die verlangte
Ablage `.github/skills/` wurde beibehalten. Die lokale Diagnose
`codex debug prompt-input` bestätigt: Die drei neuen Skills erscheinen dort
nicht im automatisch geladenen Skill-Katalog, `openspec-apply-change` dagegen
schon. Der Diagnoseaufruf erforderte außerhalb der Sandbox Zugriff auf die
lokale Codex-Laufzeit; es wurde kein Modelllauf zur Umsetzung gestartet.

**Sofort nutzbar im Codex-Chat**, aus dem Repository-Stamm:

```text
Lies .github/skills/openspec-to-github/SKILL.md und führe ihn für Change <change> aus. Erstelle die fehlenden Issues und übertrage sie ins Project.

Lies .github/skills/openspec-apply-with-github/SKILL.md und bearbeite ausschließlich Issue #<nummer> nach diesem Skill.

Lies .github/skills/openspec-archive-with-github/SKILL.md und prüfe Change <change>. Archiviere ihn nur, wenn alle Abschlussbedingungen erfüllt sind.
```

`<change>` und `<nummer>` werden später durch tatsächliche Werte ersetzt.
Diese Beispiele wurden bei der Einrichtung nicht ausgeführt. Wer Kurzaufrufe
nutzen möchte, kann die drei Skill-Ordner zusätzlich unter `.agents/skills/`
verlinken (relative Ziele: `../../.github/skills/<skill-name>`), danach die
Erkennung in `/skills` prüfen und gegebenenfalls Codex neu starten. Erst bei
bestätigter Erkennung sind `$openspec-to-github <change>`,
`$openspec-apply-with-github` mit Issue-Nummer im Prompt und
`$openspec-archive-with-github <change>` sinnvoll. Solche Links wurden hier
nicht angelegt; es gibt keine zweite zu pflegende Kopie der Anleitungen.

### Prüfergebnisse und Grenzen

- Alle drei Skills bestehen `quick_validate.py` aus dem installierten
  `skill-creator` (`Skill is valid!`). Geprüft sind Frontmatter und Skill-Struktur.
- Die lokalen Hilfen bestätigen `openspec instructions` für apply/archive,
  `status`, `list`, strikte Validierung sowie `archive` mit Spec-Aktualisierung
  und `validate --archived`. Die vorhandenen generierten Skills stammen aus 1.16.0.
- `gh project item-add --help` und `item-edit --help` bestätigen die verwendete
  Syntax einschließlich Statusänderung über Projekt, Issue-URL, Feld und Wert.
- Lesende GitHub-Abfragen bestätigen FeReiter/Project Nr. 1 „Drone Inventory“,
  privat und geöffnet, ohne Einträge, mit Backlog, Ready, In Progress, Review,
  Done. Es wurden keine Project-Daten verändert.
- `openspec doctor` erkennt die Projektwurzel; `openspec schema validate
  spec-driven` ist erfolgreich. `openspec list --json` enthält keine Changes.
  `openspec validate --all --strict --no-interactive` meldet
  `No items found to validate.`, `openspec validate --archived --no-interactive`
  meldet `No archived changes found.` Das belegt keine fachliche Umsetzung.
- Die Abläufe wurden anhand des Projektauftrags und der generierten Skills
  inhaltlich geprüft: Wiederholung und Teilfehler beim Export, Scope-Grenze beim
  Apply, offene/ungemergte PRs und fehlende Tests beim Archivieren. Es wurde
  kein vollständiger GitHub-Schreiblauf der Skills durchgeführt, um die Vorgabe
  ohne Issues und Changes einzuhalten. Schreibrechte wurden damit nicht praktisch getestet.
- Vollständiger Diff und `git diff --check` werden vor dem Commit geprüft.
  Anwendungstests sind für diese reine Anleitungsänderung nicht erforderlich.

Die Änderungen werden als Commit und Push veröffentlicht und in einer Pull
Request gegen `main` zur Prüfung bereitgestellt. Ein Merge erfolgt nicht automatisch.


## 12. Schritt 8: vorhandenen OpenSpec-Change vervollständigen

Am 12. November 2026 wurde auf dem bereits vorhandenen Branch
`plan-initial-drone-lending-system` der bestehende Change
`initial-drone-lending-system` vervollständigt. Zu Beginn enthielt er nur
`.openspec.yaml`. Es wurde weder ein neuer Branch noch ein neuer Change angelegt.

Die bereits lokal veränderte Projektauftrag-PDF wurde nicht überschrieben oder
als Anforderungsquelle verwendet. Ihre SHA-256-Prüfsumme blieb
`6691cb598df930ac473ec1f79178f9302d0596681b23aea58cf046e083258b3c`.
Gelesen wurden `docs/requirements.md`, `docs/ddd.md`, `openspec/config.yaml`, die
Projektgrundgerüste und das mit `git show HEAD:docs/source/INF4_SYP_19_Projektauftrag_Drohnenverwaltung.pdf`
ausgelesene Original-PDF. Dessen SHA-256 entspricht weiterhin der in Abschnitt 10
festgehaltenen Original-Prüfsumme; alle 43 Seiten wurden mit pdftotext gelesen.

Erstellt wurden Proposal mit Motivation und Umfang, Design mit Architektur,
Domänenmodell, SQLite-Konzept und begründeten Entscheidungen sowie drei Delta-
Spezifikationen unter `specs/drone/`, `specs/student-group/` und `specs/loan/`.
Sie übernehmen alle zehn REQ aus der dokumentierten Quelle. 14 Szenarien enthalten
jeweils explizite GIVEN/WHEN/THEN-Schritte, einschließlich Konkurrenz,
ungültiger Zubehörmengen, Rückgabe und erneuter Loan. Die 22 Tasks umfassen
Backend, Frontend und Tests; jeder Task nennt REQ-Bezüge, Prüfung und erforderliche
Voraussetzungen. Zwei Zuordnungstabellen dokumentieren REQ-001 bis REQ-010 und
DR-01 bis DR-07. Alle 22 Checkboxen sind offen.

Offen bleiben insbesondere Namensvalidierung, Datumsermittlung/-darstellung,
Antworten bei wiederholter Rückgabe oder ungültigen Referenzen und die konkrete
Darstellung von Nullmengen/mehrfachen Positionen. Diese Punkte sind vor den jeweils
betroffenen Implementierungstasks zu entscheiden; fehlende Anforderungen wurden
nicht stillschweigend ergänzt. Die Planung ist als Review-Grundlage vollständig,
keine Freigabe zur ungeprüften Implementierung.

Tatsächlich ausgeführte Prüfungen:

- `openspec context --json` und `openspec list --json`: bestehende Projektwurzel
  und bestehenden Change erkannt; `openspec list --specs`: noch keine Hauptspecs.
- `openspec instructions` für proposal, specs, design und tasks gelesen; Artefakte
  in Abhängigkeitsreihenfolge erstellt und Status dazwischen kontrolliert.
- `openspec validate initial-drone-lending-system --strict`: erfolgreich.
- `openspec validate --all --strict --no-interactive`: 1 bestanden, 0 fehlgeschlagen.
- `openspec status --change initial-drone-lending-system`: 4/4 Planungsartefakte
  vollständig. Diese Anzeige bezeichnet keine erledigten Umsetzungstasks.
- `openspec doctor`: Projektwurzel erkannt; `openspec schema validate spec-driven`:
  Schema gültig.
- Zusätzliche Python-Strukturprüfung: genau drei Specs, zehn eindeutige REQ mit
  SHALL, 14 Szenarien mit GIVEN/WHEN/THEN, 22 eindeutige offene Task-IDs mit
  Prüfhinweis und REQ-Bezug; lokale und committed PDF-Prüfsummen bestätigt.
- Fachliche Gegenprüfung der Specs gegen Requirements/DDD und Original-PDF sowie
  der Zuordnung aller sieben Domain Rules durchgeführt.
- `git diff`, `git status` und `git diff --check` geprüft; Formatprüfung erfolgreich.
  Die neuen Dateien wurden zusätzlich über `git diff --no-index` gegen
  `/dev/null` geprüft; ein Commit-Diff war wegen des Schreibschutzes nicht möglich. Keine Anwendungstests
  ausgeführt, da nur Planungs- und Dokumentationsdateien geändert wurden.

Die lesenden Abfragen `gh pr view 3` und `gh issue list` scheiterten am
Netzwerkzugriff auf api.github.com. Der aktuelle Merge-Status von PR #3 und
vorhandene Issue-Nummern konnten daher nicht verifiziert werden. Die drei
GitHub-Workflow-Skills fehlen auf diesem Branch; die Planung hält dies als
Voraussetzung für spätere Umsetzung fest. Es wurden keine Issues angelegt,
keine Funktionen implementiert, keine Hauptspecs synchronisiert und nichts
archiviert oder gemergt. Als Nächstes folgen das gemeinsame Spec-Review
(Schritt 9) und die Task-Prüfung (Schritt 10 des PDF-Workflows).

Veröffentlichungsgrenze dieses Laufs: Das explizite `git add` ausschließlich der
sieben OpenSpec-Dateien (einschließlich der bestehenden Metadatei) und dieser
Dokumentation scheiterte mit `Unable to create .git/index.lock: Read-only file
system`. Es wurde nichts gestaged oder committed. Die PDF war nicht Teil der
Dateiliste. Ohne Commit der Planung wurden Push und PR-Erstellung nicht
angestoßen; es gibt keinen neuen PR-Link. Die fertigen Dateien bleiben im
Arbeitsverzeichnis für einen späteren Commit erhalten. Weder Dateirechte noch
Branch oder Checkout wurden geändert.

## 13. Spec-Review entscheiden und Planung aktualisieren

Am 12. November 2026 bestätigte der Benutzer alle fünf Empfehlungen aus dem
Spec-Review unverändert und beauftragte die Aktualisierung sowie Veröffentlichung
auf dem vorhandenen Branch `plan-initial-drone-lending-system` gegen `main`.
Der Change bleibt `initial-drone-lending-system`; Anwendungscode wird nicht
geändert, keine Issues werden angelegt und keine Tasks als erledigt markiert.

Bestätigte Ergänzungen zum PDF-Ausgangsstand:

1. Drone.Name und StudentGroup.Name sind Pflichtfelder. Äußere Leerzeichen werden
   entfernt; danach sind 1–100 Zeichen zulässig, ohne besonderes Zeichenmuster.
   Gleiche Namen sind erlaubt, Ids unterscheiden sie; Auswahl zeigt bei gleichen
   Namen zusätzlich die Id.
2. Das Backend ermittelt LoanDate und ReturnDate automatisch als Kalendertag in
   Europe/Vienna. Keine manuelle Datumseingabe; API YYYY-MM-DD, ReturnDate null
   bei Active. Rückgabe vor LoanDate wird mit 400 ohne Änderung abgelehnt.
3. Erneute Rückgabe liefert 409 ohne Änderungen, auch wenn dieselbe Drone bereits
   eine neue Active Loan besitzt. Das ursprüngliche ReturnDate bleibt erhalten.
4. Fehlervertrag: 400 bei ungültigen Eingaben, 404 bei unbekannten Referenzen,
   409 bei Loaned Drone oder Returned Loan. Einheitliches Problem-JSON mit
   status/title/detail und bei Feldfehlern errors; technische Störungen werden
   nicht pauschal als Fachkonflikt behandelt.
5. Menge 0 ist gültig, wird aber nicht als Position gespeichert. Fehlende Typen
   erscheinen als 0. Doppelte eingereichte Zubehörtypen werden auch mit Menge 0
   mit 400 abgelehnt, ohne Summierung. Eine Loan ohne LoanItems ist gültig.

Design, Proposal und die drei Delta-Specs sind abgeglichen. Requirements und DDD
behalten die ursprüngliche Quellenanalyse und verweisen auf die bestätigten
Präzisierungen im Change. Atomarität umfasst die vollständige Ablehnung einer
ungültigen Loan, Rollback bei Speicherfehlern sowie unveränderte Daten bei einer
fehlgeschlagenen Rückgabe. Zwei gleichzeitige gültige Loan-Anfragen für dieselbe
verfügbare Drone ergeben ohne unabhängige technische Störung genau einen Erfolg,
eine Antwort 409 und keine Teilpositionen des Verlierers.

Die Liste umfasst jetzt **25 offene Tasks** statt 22. Bestehende IDs bleiben
stabil: 1.1 wurde auf Einrichtung, Schema (1.3) und Uhr/Fehlervertrag (1.4)
verteilt. 3.2 liefert die Validierung vor der ersten Loan-Operation 3.1; deren
API-Tests prüfen die vollständige Durchsetzung. 3.6 ergänzt den Rollback-Nachweis.
2.5 hängt nun auch von 2.4 ab. 6.1 setzt sämtliche Tasks der Gruppen 1–5 voraus,
inklusive Konkurrenz- und Rollback-Prüfung; 6.2 folgt danach. Alle zehn REQs und
alle sieben Domain Rules bleiben in den Zuordnungstabellen abgedeckt.

`openspec/config.yaml` enthielt noch den früheren Auftrag „ausschließlich
Requirements- und DDD-Dokumentation, keinen Change vorschlagen“. Dieser Abschnitt
wurde auf die aktuelle Planungs-/Review-Phase des bestehenden Changes angepasst.
Architektur, Fachregeln und ausgeschlossener Funktionsumfang bleiben erhalten.

Tatsächliche Prüfungen dieses Aktualisierungslaufs:

- `gh pr view 3 --json number,state,mergedAt,url,title` mit freigegebenem
  Netzwerkzugriff: **MERGED**, Merge-Zeit **2026-11-12T13:40:24Z**;
  [PR #3](https://github.com/FeReiter/drone-inventory/pull/3). Kein Merge durch
  diesen Lauf. Die Skills waren auf dem älteren Planungsbranch noch nicht vorhanden; sie wurden
  beim anschließenden Abgleich mit main unverändert übernommen.
- `git fetch origin main` scheiterte auch außerhalb der Sandbox an der bestehenden,
  einem anderen Benutzer gehörenden `.git/FETCH_HEAD`. Die anschließende Variante
  `git fetch --no-write-fetch-head origin main` war erfolgreich; keine Dateirechte
  geändert und FETCH_HEAD nicht überschrieben. origin/main wurde auf a98abb3
  aktualisiert. Der anschließende Abgleich des Planungsbranches ist unten dokumentiert.
- Die erste strikte Validierung beanstandete zu lange Anforderungseinleitungen.
  Nach Gliederung der Detailregeln bei den zugehörigen Szenarien:
  `openspec validate initial-drone-lending-system --strict` erfolgreich ohne
  Warnungen; `openspec validate --all --strict --no-interactive`: **1 bestanden,
  0 fehlgeschlagen**.
- Python-Strukturprüfung erfolgreich: drei Specs, zehn eindeutige REQ-Abschnitte,
  29 Szenarien mit GIVEN/WHEN/THEN, 25 eindeutige offene Task-IDs, Prüfhinweise
  und REQ-Bezüge in allen Tasks, Abhängigkeiten in Ausführungsreihenfolge und
  Zuordnungstabellen für DR-01 bis DR-07.
- Fachlicher Abgleich der Szenarien und Tasks: Namensgrenzen, ungültige
  Referenzen, Zubehörmengen/-typen, Nullpositionen, doppelte Typen, erneute
  Rückgabe, Datumsgrenzen, Atomarität und Konkurrenz sind als Prüfungen geplant.
- `git diff --check`: erfolgreich. Anwendungs-Builds und Anwendungstests wurden
  für diese reine Planungsänderung nicht ausgeführt; die geplanten Fachtests
  sind damit ausdrücklich noch nicht bestanden.
- Die SHA-256-Prüfsumme der lokalen PDF wurde vor und nach der Bearbeitung
  verglichen: unverändert gegenüber Abschnitt 12. Sie wird weder gestaged noch
  committed. Der Commit umfasst ausschließlich OpenSpec-Planung und zugehörige
  Textdokumente; der gestagte Diff wird vor dem Commit nochmals geprüft.

Die Veröffentlichung erfolgt als Planungs-PR gegen main ohne automatische
Zusammenführung. Keine Hauptspecs werden synchronisiert und nichts archiviert;
die spätere Implementierung benötigt weiterhin ihre Issue-Zuordnung und den
vorgeschriebenen Task-/Branch-/PR-Workflow.

Abgleich vor Veröffentlichung: Nach dem Planungscommit cdf572b wurde origin/main
(a98abb3) in den bestehenden Planungsbranch integriert. Nur die gleichzeitig
erweiterte `docs/projektablauf.md` hatte einen Konflikt. Beide Einträge wurden
vollständig erhalten und die neuen Abschnitte fortlaufend nummeriert. Die drei
Workflow-Skills aus PR #3 wurden unverändert übernommen. main und PR #3 wurden
dabei nicht verändert. Gegen main enthält der Planungs-PR ausschließlich die
elf Planungs-/Textdateien. Die lokale PDF bleibt unverändert und uncommitted.
Strikte Change-/Gesamtvalidierung sowie `git diff --check` und
`git diff --cached --check` wurden nach Auflösung erneut erfolgreich ausgeführt.


### Abschließende Gegenprüfung und Ergänzung

Die erneute GitHub-Abfrage bestätigt PR #3 weiterhin als MERGED mit
mergedAt 2026-11-12T13:40:24Z. Der bereits vorbereitete Merge von main liegt
lokal mit aufgelösten Konflikten vor und wird mit der Planung abgeschlossen.

Ein explizites Szenario für zwei gleichzeitige Rückgaben ergänzt REQ-008.
Task 5.6 trennt den übergreifenden Rückgabe-Rollback- und Konkurrenznachweis
von der Rückgabeoperation 5.1. Der endgültige Stand umfasst **26 offene Tasks**
und **30 Szenarien**; keine Checkbox wurde abgehakt. Alle zehn REQs und sieben
Domain Rules sind weiterhin zugeordnet. Die vorhandene config.yaml passt nach
der bereits enthaltenen Phasenanpassung; keine weitere Änderung erforderlich.

Erneut tatsächlich ausgeführt: strikte Change-Validierung erfolgreich;
`openspec validate --all --strict --no-interactive`: 1 bestanden, 0 fehlgeschlagen.
Python-Strukturprüfung: drei Specs, zehn eindeutige REQs, 30 Szenarien mit
GIVEN/WHEN/THEN, 26 eindeutige offene Tasks mit Prüfhinweisen/REQ-Bezügen,
Abhängigkeiten in Ausführungsreihenfolge und sieben DR-Zuordnungen bestätigt.
`git diff --check` und `git diff --cached --check` erfolgreich; Diffs geprüft.
Die PDF-Prüfsumme ist weiterhin
6691cb598df930ac473ec1f79178f9302d0596681b23aea58cf046e083258b3c.
Keine Anwendungstests ausgeführt, kein Anwendungscode geändert.

Veröffentlichung: Staging scheiterte erneut am fremdbesessenen .git/objects,
auch außerhalb der Sandbox. Deshalb wird derselbe vorhandene Planungsbranch
aus einem isolierten lokalen Clone unter /tmp/drone-plan-publish-20261112
veröffentlicht. Der Clone enthält die committed Original-PDF; die lokal
veränderte PDF wird nicht kopiert. Der main-Abgleich wird dort mit den
geprüften Textdateien abgeschlossen. Keine Dateirechte wurden verändert.


## 14. Schritt 9: OpenSpec-Tasks nach GitHub übertragen

Am 12.11.2026 wurde auf ausdrücklichen Auftrag der Skill
`.github/skills/openspec-to-github/SKILL.md` für den bestehenden Change
`initial-drone-lending-system` ausgeführt. Die Bezeichnung Schritt 9 folgt dem
aktuellen Arbeitsauftrag; der PDF-Leitfaden bezeichnet den Issue-Export als
Schritt 11. Es wurden keine Fachfunktionen implementiert.

### Sicherung und Synchronisierung

Vor jedem Schreibzugriff wurden Status, lokale Branches und origin/main geprüft.
Neun uncommittete Dateien wurden mit Verzeichnispfaden unter
`/tmp/drone-inventory-backup-20261112-154431/files/` gesichert und per SHA-256
verglichen. Zusätzlich enthält die Sicherung staged.patch, unstaged.patch,
Git-Status, Index und Merge-Metadaten. Die vorhandenen Änderungen und der bereits
begonnene Merge im ursprünglichen Checkout wurden nicht verworfen oder beendet.
Die lokal geänderte PDF bleibt dort erhalten; ihr SHA-256 ist weiterhin
6691cb598df930ac473ec1f79178f9302d0596681b23aea58cf046e083258b3c.
Die Sicherung unter /tmp ist eine zusätzliche lokale Kopie, kein dauerhaftes Archiv.

`git fetch --no-write-fetch-head origin main` war erfolgreich. PR #4 ist laut
GitHub seit 2026-11-12T14:42:44Z gemergt. Der lokale, nicht ausgecheckte main
wurde auf origin/main, d97bfce2efda722de38e4e17019aaabe18c0d75a, gesetzt.
Der Ref-Schreibzugriff erforderte wegen der Sandbox eine Freigabe; anschließend
stimmten beide Commit-IDs überein. Alle neun gesicherten Arbeitsdateien sind
nachweislich unverändert. Ein Branch-Wechsel im ursprünglichen Checkout wurde
vermieden. Im isolierten Checkout `/tmp/drone-issues-step9` wurde main per
Fast-forward auf denselben Commit synchronisiert und der neue Branch
`docs/openspec-task-issues` angelegt. Die drei Workflow-Skills sowie 26 offene
Tasks wurden dort bestätigt; die veränderte PDF wurde nicht kopiert.

### Issue-Export und Project

Requirements, DDD, config.yaml, Proposal, Design, drei Delta-Specs und die
vollständige Task-Datei wurden gelesen; der committed Projektauftrag wurde mit
pdftotext ausgewertet. Es existieren noch keine Hauptspecs. GitHub-Repository
FeReiter/drone-inventory, Anmeldung mit repo-/project-Rechten, Project Nr. 1
„Drone Inventory“ sowie Backlog, Ready, In Progress, Review und Done wurden
verifiziert. Der ausdrückliche aktuelle Auftrag erlaubt den Issue-Export trotz
der früheren, auf die reine Planungsphase beschränkten Nicht-Erstellen-Hinweise.

Die REST-Abfrage aller offenen und geschlossenen Einträge wurde vollständig
paginiert; Pull Requests wurden ausgeschlossen. Vorher gab es keine Issues.
26 Issues wurden neu erstellt, keine wiederverwendet. Jeder Body enthält den
stabilen Schlüssel aus Repository, Change und Task-ID, den unveränderten
Taskumfang mit Abhängigkeiten, REQ-Bezüge und Links zu den passenden
Spec-Anforderungen, Proposal, Design, Akzeptanzkriterien und Testhinweise.
Die Nummer wurde jeweils unmittelbar nach erfolgreicher Erstellung in tasks.md
und zusätzlich in einem lokalen Exportprotokoll gespeichert. Anschließend wurde
das Issue zum bestehenden Project hinzugefügt und auf Backlog gesetzt.

| OpenSpec-Task | GitHub Issue | Project-Status |
| --- | --- | --- |
| 1.1 | [#5](https://github.com/FeReiter/drone-inventory/issues/5) | Backlog |
| 1.3 | [#6](https://github.com/FeReiter/drone-inventory/issues/6) | Backlog |
| 1.2 | [#7](https://github.com/FeReiter/drone-inventory/issues/7) | Backlog |
| 1.4 | [#8](https://github.com/FeReiter/drone-inventory/issues/8) | Backlog |
| 2.1 | [#9](https://github.com/FeReiter/drone-inventory/issues/9) | Backlog |
| 2.2 | [#10](https://github.com/FeReiter/drone-inventory/issues/10) | Backlog |
| 2.3 | [#11](https://github.com/FeReiter/drone-inventory/issues/11) | Backlog |
| 2.4 | [#12](https://github.com/FeReiter/drone-inventory/issues/12) | Backlog |
| 2.5 | [#13](https://github.com/FeReiter/drone-inventory/issues/13) | Backlog |
| 2.6 | [#14](https://github.com/FeReiter/drone-inventory/issues/14) | Backlog |
| 3.2 | [#15](https://github.com/FeReiter/drone-inventory/issues/15) | Backlog |
| 3.1 | [#16](https://github.com/FeReiter/drone-inventory/issues/16) | Backlog |
| 3.3 | [#17](https://github.com/FeReiter/drone-inventory/issues/17) | Backlog |
| 3.6 | [#18](https://github.com/FeReiter/drone-inventory/issues/18) | Backlog |
| 3.4 | [#19](https://github.com/FeReiter/drone-inventory/issues/19) | Backlog |
| 3.5 | [#20](https://github.com/FeReiter/drone-inventory/issues/20) | Backlog |
| 4.1 | [#21](https://github.com/FeReiter/drone-inventory/issues/21) | Backlog |
| 4.2 | [#22](https://github.com/FeReiter/drone-inventory/issues/22) | Backlog |
| 5.1 | [#23](https://github.com/FeReiter/drone-inventory/issues/23) | Backlog |
| 5.6 | [#24](https://github.com/FeReiter/drone-inventory/issues/24) | Backlog |
| 5.2 | [#25](https://github.com/FeReiter/drone-inventory/issues/25) | Backlog |
| 5.3 | [#26](https://github.com/FeReiter/drone-inventory/issues/26) | Backlog |
| 5.4 | [#27](https://github.com/FeReiter/drone-inventory/issues/27) | Backlog |
| 5.5 | [#28](https://github.com/FeReiter/drone-inventory/issues/28) | Backlog |
| 6.1 | [#29](https://github.com/FeReiter/drone-inventory/issues/29) | Backlog |
| 6.2 | [#30](https://github.com/FeReiter/drone-inventory/issues/30) | Backlog |

### Tatsächliche Prüfungen

- Erneute vollständige Abfrage offener/geschlossener Issues: für jede der 26
  Task-IDs exakt ein passendes offenes Issue, keine doppelten Schlüssel oder
  mehrfach verwendeten Issue-Nummern.
- Project-Einträge erneut gelesen; vollständige Ergebnismenge anhand totalCount
  geprüft. Alle 26 verknüpften Issues sind genau einmal im Project auf Backlog.
- Task-Zuordnungsprüfung: 26/26 verknüpft, alle Checkboxen offen. Die ursprünglichen
  Tasktexte bleiben abgesehen vom angehängten GitHub-Verweis unverändert.
- `openspec list`, `status` und `instructions apply` bestätigen den bestehenden
  Change mit vollständiger Planung und 0/26 erledigten Tasks. Apply wurde nur
  zur Statusprüfung gelesen; keine Implementierung gestartet.
- Strikte Change-Validierung und strikte Gesamtvalidierung erfolgreich;
  Gesamtvalidierung: 1 bestanden, 0 fehlgeschlagen.
- `git diff` geprüft; `git diff --check` und `git diff --cached --check` erfolgreich.
  Der Commit enthält ausschließlich tasks.md und diese Dokumentation.
- Keine Anwendungstests ausgeführt: Dieser Schritt ändert nur Aufgabenverweise
  und Textdokumentation. Akzeptanzkriterien der Issues sind geplante Prüfungen,
  keine bereits bestandenen Fachtests.

Veröffentlichung auf dem neuen Dokumentationsbranch mit PR gegen main.
Kein automatischer Merge, kein Schließen von Issues, keine erledigten Tasks,
keine Archivierung und keine Änderung von Anwendungscode oder PDF.

## Implementierungsbeginn am 18. November 2026

[Issue #5](https://github.com/FeReiter/drone-inventory/issues/5) gehört zu
OpenSpec-Task 1.1 im Change `initial-drone-lending-system`. Es war offen und
war der erste Task ohne Vorbedingungen. Nach Prüfung des Issues und der
OpenSpec-Artefakte wurde der Project-Status `In Progress` bestätigt.
Der Branch `feat/5-ef-core-sqlite` basiert auf `origin/main` bei `844bcbe`
(Merge von PR #31). Ein separater Checkout ließ die uncommitteten Dateien
einschließlich der Projektauftrag-PDF im ursprünglichen Checkout liegen.

Das API-Projekt referenziert den EF-Core-SQLite-Provider in Version 10.0.14.
Das neue xUnit-Testprojekt für .NET 10 referenziert das API-Projekt und nutzt
damit denselben Provider. Der Test erstellt einen eigenen temporären Ordner,
öffnet über EF Core eine SQLite-Datei, prüft Dateiexistenz und Verbindungsstatus,
schließt die Verbindung und räumt den Ordner auch im Fehlerfall auf. Der Test
deckt das technische Akzeptanzkriterium aus Issue #5 ab. Schema und Migration
folgen in Task 1.3. Die fachlichen Szenarien aus REQ-001 bis REQ-010 werden in
den zugehörigen Funktionstasks geprüft.

| Prüfung | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj` | Erfolgreich mit lokalem SDK 10.0.401, 0 Warnungen und 0 Fehler |
| `dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj` | 1 SQLite-Test bestanden, 0 fehlgeschlagen |
| `npm ci`, `npm run build` und `npm test -- --watch=false` im Frontend | Installation und Build erfolgreich, 2 bestehende Tests bestanden. npm meldete 12 Findings mit Schweregrad High im bestehenden Abhängigkeitsbaum. |
| `openspec validate initial-drone-lending-system --strict --no-interactive` | Change gültig |
| `git diff --check` und `git diff --cached --check` | Ohne Befund |

Das systemweite SDK 10.0.114 meldete beim Build NETSDK1226 für fehlende
ASP.NET-Core-Pruning-Daten. Für Build und Backend-Test wurde daher das bereits
vorhandene `$HOME/.dotnet/dotnet` mit ASP.NET-Core-Runtime 10.0.12 verwendet.

Task 1.1 ist auf dem Feature-Branch umgesetzt und geprüft. Review und Merge
stehen aus.

## SQLite-Schema und erste Migration am 18. November 2026

Der Merge von PR #32 in `main` wurde als Commit `81c5be8` bestätigt.
Issue #5 wurde nach Prüfung der Akzeptanzkriterien mit einem Merge-Kommentar
geschlossen und im Project auf `Done` gesetzt. Danach begann
[Issue #6](https://github.com/FeReiter/drone-inventory/issues/6) auf
`feat/6-initial-sqlite-schema` im isolierten Checkout. Es gehört zum ersten
offenen OpenSpec-Task 1.3 und setzt Task 1.1 voraus.

`DroneInventoryDbContext` bildet Drone, StudentGroup, Loan und LoanItem ab.
Die erste EF-Core-Migration `20261118083000_InitialSchema` erstellt diese
Tabellen mit generierten IDs, Fremdschlüsseln und restriktiven Löschregeln.
Status und Type werden als lesbare Texte mit erlaubten Werten gespeichert.
Quantity ist ein nichtnegativer SQLite-Integer im Wertebereich des C#-Typs
`int`. Der eindeutige Index auf `(LoanId, Type)` verhindert doppelte
Zubehörpositionen desselben Typs je Loan. LoanDate und ReturnDate verwenden
`DateOnly`, wobei ReturnDate für eine aktive Loan null sein kann.
Description ist als optionaler Freitext abgebildet. Der partielle Index für
aktive Loans gehört zu Task 1.2.

Das API-Projekt registriert den Kontext mit der konfigurierbaren Verbindung
`ConnectionStrings:DroneInventory`. Standard ist die lokale Datei
`drone-inventory.db` mit aktivierten Fremdschlüsseln. Die Migration wird
explizit ausgeführt. Für die Prüfung kam `dotnet-ef` 10.0.14 zum Einsatz.
Vom Repository-Stamm aus lässt sich die Prüfung mit installiertem Tool
und einer frischen temporären Datei wiederholen:

```bash
migration_check_dir=$(mktemp -d)
dotnet ef database update --project backend/DroneInventory.Api \
  --connection "Data Source=$migration_check_dir/schema.db;Foreign Keys=True"
dotnet ef migrations has-pending-model-changes --project backend/DroneInventory.Api
```

| Prüfung | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj` | 0 Warnungen und 0 Fehler mit SDK 10.0.401 |
| `dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj` | 15 bestanden. 1 vorhandener Verbindungstest, 1 Migrationstest mit Wiederöffnen und 13 Fälle für Datenbankregeln. |
| `dotnet ef database update` und `dotnet ef migrations has-pending-model-changes` | Migration auf temporärer Datei angewendet. Modell und Snapshot stimmen überein. |
| `npm run build` und `npm test -- --watch=false` im Frontend | Build erfolgreich, 2 vorhandene Tests bestanden |
| `npm audit --json` | 12 bestehende High-Befunde, 0 Critical. Frontend-Abhängigkeiten wurden im Rahmen dieses Tasks nicht aktualisiert. |
| `openspec validate initial-drone-lending-system --strict --no-interactive` | Change gültig |
| `git diff --check` und `git diff --cached --check` | Ohne Befund |

Der Migrationstest lädt nach erneutem Öffnen eine aktive und eine
zurückgegebene Loan mit Zuordnungen, Datumswerten und ursprünglichen LoanItems.
Direkte SQL-Schreibversuche prüfen fehlende Referenzen, Löschschutz,
ungültige Status- und Type-Werte, negative, gebrochene und nichtnumerische
Mengen, Überlauf des C#-Wertebereichs und doppelte Zubehörpositionen.
Die Prüfung deckt die Persistenzanteile von REQ-001, REQ-003, REQ-004,
REQ-006, REQ-009 und REQ-010 ab. API-Verhalten folgt in den Funktionstasks.

Das systemweite SDK 10.0.114 meldete erneut NETSDK1226 wegen fehlender
ASP.NET-Core-Pruning-Daten. Für EF-Werkzeug, Build und Tests wurde das lokal
vorhandene SDK 10.0.401 mit ASP.NET-Core-Runtime 10.0.12 verwendet.

Task 1.3 ist auf dem Feature-Branch geprüft. Review und Merge stehen aus.

## Datenbankregel für aktive Loans am 18. November 2026

PR #33 wurde als `8132a56` in `main` gemergt. Issue #6 wurde nach Prüfung
der dokumentierten Akzeptanzkriterien geschlossen und auf `Done` gesetzt.
Anschließend begann [Issue #7](https://github.com/FeReiter/drone-inventory/issues/7)
auf `feat/7-active-loan-index` im isolierten Checkout. OpenSpec-Task 1.2
setzt das Schema aus Task 1.3 voraus und deckt den Datenbankteil von REQ-005 ab.

Die EF-Core-Migration `20261118085635_UniqueActiveLoanPerDrone` ergänzt
`IX_Loans_DroneId_Active` auf `Loans(DroneId)`. Der eindeutige Index
berücksichtigt nur Zeilen mit `Status = 'Active'`. Damit können mehrere
zurückgegebene Loans derselben Drone sowie aktive Loans verschiedener
Drones gespeichert werden. Der bestehende allgemeine Index auf DroneId
bleibt für Abfragen über alle Loans erhalten. Die HTTP-Konfliktantwort
und konkurrierende API-Aufrufe werden in Tasks 3.1 und 3.3 geprüft.

Der neue Test startet mit dem früheren Schema und befüllt es vor dem
Upgrade. Nach der Migration speichert er eine weitere Returned Loan derselben
Drone und eine Active Loan für eine andere Drone. SQLite lehnt anschließend
die zweite Active Loan für dieselbe Drone mit `SQLITE_CONSTRAINT_UNIQUE`
(2067) ab. Eine neue Verbindung liest die ursprüngliche aktive Loan und die
erwarteten übrigen Datensätze. Ein bestehender Fremdschlüsseltest wurde
angepasst, damit er gezielt auf eine ungültige StudentGroup prüft. Beim ersten
Lauf löste sein früherer INSERT bereits die neue Eindeutigkeitsregel aus.

Gezielter Prüfbefehl vom Repository-Stamm:

```bash
dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj \
  --filter FullyQualifiedName~IndexAllowsOnlyOneActiveLoanPerDroneAfterUpgrade
```

| Prüfung | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj` | 0 Warnungen und 0 Fehler mit lokalem SDK 10.0.401 |
| `dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj` | 16 Tests bestanden, einschließlich Migration mit vorhandenen Daten |
| `npm run build` und `npm test -- --watch=false` im Frontend | Build erfolgreich, 2 Tests bestanden |
| `npm audit --json` | Weiterhin 12 High-Befunde und 0 Critical in den bestehenden Abhängigkeiten |
| `openspec validate initial-drone-lending-system --strict --no-interactive` | Change gültig |
| `git diff --check` und `git diff --cached --check` | Ohne Befund |

Das systemweite SDK 10.0.114 meldete erneut `NETSDK1226` wegen fehlender
ASP.NET-Core-Pruning-Daten. Migrationserstellung, Backend-Build und Tests
liefen mit dem vorhandenen lokalen SDK 10.0.401. Die Abhängigkeiten wurden
für diesen Task nicht aktualisiert.

Task 1.2 ist auf dem Feature-Branch geprüft. Review und Merge stehen aus.

## Backend-Uhr und Problem-JSON am 18. November 2026

Der Merge von PR #34 in `main` wurde als `49e83c8` bestätigt.
Issue #7 wurde nach Prüfung seiner Akzeptanzkriterien mit Merge-Kommentar
geschlossen und auf `Done` gesetzt. Danach begann
[Issue #8](https://github.com/FeReiter/drone-inventory/issues/8) auf
`feat/8-clock-problem-details` im isolierten Checkout.
Der zugehörige OpenSpec-Task 1.4 setzt Task 1.1 voraus.

Für REQ-004 und REQ-009 wandelt `ViennaCalendar` die UTC-Zeit eines
injizierten `TimeProvider` in den Kalendertag für `Europe/Vienna` um.
Das Backend registriert im Betrieb `TimeProvider.System`. Die Datumswerte
sind `DateOnly` und werden als JSON-String im Format `YYYY-MM-DD`
serialisiert. LoanDate und ReturnDate werden in den späteren Endpunkten
automatisch aus dieser Uhr gesetzt. Bei Active bleibt ReturnDate null.

Der gemeinsame HTTP-Vertrag für REQ-001, REQ-003, REQ-004, REQ-008 und
REQ-009 nutzt ASP.NET Core ProblemDetails. `application/problem+json`
enthält `status`, `title` und `detail`. Bei Feldfehlern bildet `errors`
Feldnamen auf Meldungslisten ab. Die späteren Endpunkte können dazu
`TypedResults.ValidationProblem` für Feldfehler und
`TypedResults.Problem` für sonstige fachliche Fehler verwenden.
Der Vertrag sieht 400 bei ungültigen Eingaben, 404 bei unbekannten
Referenzen und 409 bei fachlichen Konflikten vor. Die Middleware ergänzt
einen allgemeinen Detailtext, wenn keiner angegeben wurde, und liefert
bei unbehandelten technischen Ausnahmen HTTP 500 ohne interne Ausnahmedetails.

Die Uhrtests setzen feste UTC-Zeitpunkte vor und nach Wiener Mitternacht
in Winter- und Sommerzeit sowie an der UTC-Tagesgrenze. Die HTTP-Tests
verwenden einen lokalen Testhost mit derselben ProblemDetails-Konfiguration
und prüfen 400 mit Feldfehlern, 404, einen expliziten 409 und einen 500 nach
einer technischen Ausnahme. Die fachlichen Vorgänge, die diese Antworten
später auslösen, gehören zu den jeweiligen Funktionstasks.

| Prüfung | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj` | 0 Warnungen und 0 Fehler mit lokalem SDK 10.0.401 |
| `dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj` | 26 Tests bestanden, davon 6 Uhr- und 4 HTTP-Fälle neu |
| `npm run build` und `npm test -- --watch=false` im Frontend | Build erfolgreich, 2 Tests bestanden |
| `npm audit --json` | 12 bestehende High-Befunde und 0 Critical |
| `openspec validate initial-drone-lending-system --strict --no-interactive` | Change gültig |
| `git diff --check` und `git diff --cached --check` | Ohne Befund |

Das systemweite SDK 10.0.114 meldete erneut `NETSDK1226` wegen fehlender
ASP.NET-Core-Pruning-Daten. Für Backend-Build und Tests wurde das vorhandene
lokale SDK 10.0.401 verwendet. Es wurden keine Abhängigkeiten aktualisiert.

Task 1.4 ist auf dem Feature-Branch geprüft. Review und Merge stehen aus.

## Task 2.1 – Drone über die API anlegen

Issue [#9](https://github.com/FeReiter/drone-inventory/issues/9) ordnet
Task 2.1 dem Szenario „Drone mit Beschreibung anlegen“ und den
Namensszenarien aus REQ-001 zu.

`POST /api/drones` empfängt `name` und optional `description`. Der Handler
in `Endpoints/DroneEndpoints.cs` trimmt den Namen, validiert seine Länge und
speichert den Freitext unverändert. Die Antwort enthält mit HTTP 201 die
generierte `id`, `name` und `description`. Namensfehler liefern HTTP 400
mit `errors.name`. `Program.cs` bindet die Route ein. Der JSON-Vertrag
steht im OpenSpec-Design. Die SQLite-Migration wird wie im Abschnitt zur
ersten Migration beschrieben vor dem API-Start angewendet.

`DroneCreationTests.cs` testet die HTTP-Route mit einer frisch migrierten
SQLite-Datei. Die acht Fälle prüfen das TELLO-Beispiel, doppelte getrimmte
Namen, fehlenden, leeren und ungültig langen Namen, ausbleibende Speicherung
nach Fehlern sowie die gültigen Längengrenzen mit Sonderzeichen.

| Prüfung | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api` mit SDK 10.0.401 | Erfolgreich, 0 Warnungen, 0 Fehler |
| `dotnet test backend/DroneInventory.Api.Tests` | 34 bestanden |
| `npm run build` und `npm test -- --watch=false` | Build erfolgreich, 2 Tests bestanden |
| `npm audit --json` | Aktuell 0 Befunde. PR #35 dokumentierte 12 High-Befunde. Der Lockfile blieb unverändert. |
| Strikte OpenSpec-Validierung und Git-Diff-Prüfungen | Erfolgreich |

Praktische Prüfung mit installiertem `dotnet-ef` 10.0.14. Migration und
API-Start erfolgen im selben Ordner, damit beide dieselbe SQLite-Datei verwenden.

```bash
cd backend/DroneInventory.Api
dotnet ef database update
dotnet run --launch-profile http
```

In einem zweiten Terminal:

```bash
curl -i http://localhost:5250/api/drones -H 'Content-Type: application/json' \
  -d '{"name":"TELLO-07","description":"SSID: TELLO-9FA21B, rechter Propellerschutz beschädigt"}'
```

Der Prüfaufruf gegen das gestartete Backend mit frisch migrierter temporärer
Datei ergab HTTP 201, Id 1 und den unveränderten Beschreibungstext.

## Task 2.2 – Drone-Liste über die API abrufen

[Issue #10](https://github.com/FeReiter/drone-inventory/issues/10) setzt
REQ-002 um. `GET /api/drones` liefert HTTP 200 mit `id`, `name`,
`description` und `availability`. `DroneEndpoints.cs` ermittelt
`Loaned` aus einer aktiven Loan und liefert sonst `Available`. Eine
Returned Loan allein ändert den Status nicht. Das OpenSpec-Design hält den
JSON-Vertrag fest. Abruf per `curl http://localhost:5250/api/drones`.

`DroneEndpointsTests.cs` prüft über HTTP und migriertes SQLite die leere
Liste sowie Name, Beschreibung und Verfügbarkeit bei aktiver Loan, Returned
Loan und ohne Loan. Die bisherigen Anlegetests bleiben in derselben Suite.

Backend-Build mit SDK 10.0.401 ohne Warnungen und Fehler, 36 Backend-Tests
bestanden. Angular-Build und 2 Frontend-Tests bestanden. Strikte
OpenSpec-Validierung und Git-Diff-Prüfungen erfolgreich. Separates Review
ohne Befunde. npm Audit meldete 0 Befunde bei unverändertem Lockfile.

## Task 2.3 – StudentGroups über die API anlegen und abrufen

[Issue #11](https://github.com/FeReiter/drone-inventory/issues/11) setzt
REQ-003 und die Auswahlgrundlage für REQ-004 um. `POST /api/student-groups`
nimmt `name` entgegen und liefert HTTP 201 mit `id` und `name`.
`GET /api/student-groups` liefert HTTP 200 mit der Liste derselben Felder.
`StudentGroupEndpoints.cs` validiert und trimmt Namen. Doppelte Namen bleiben
anhand ihrer Id unterscheidbar. `Program.cs` bindet beide Routen ein und das
OpenSpec-Design dokumentiert den Vertrag.

`StudentGroupEndpointsTests.cs` prüft Group 3 und erneuten Abruf über HTTP
mit SQLite, doppelte Namen, 1 und 100 Zeichen, ungültige Eingaben samt
Feldfehler und ausbleibender Speicherung. Ein SQLite-Test belegt zwei aktive
Loans für dieselbe StudentGroup mit unterschiedlichen Drones.

Backend-Build mit SDK 10.0.401 ohne Warnungen und Fehler, 45 Backend-Tests
bestanden. Angular-Build und 2 Frontend-Tests bestanden. Strikte OpenSpec-
Validierung und Git-Diff-Prüfungen erfolgreich. Separates Review ohne
blockierende Befunde. npm Audit meldete 0 Befunde bei unverändertem Lockfile.

## Task 2.4 – Drone im Angular-Formular anlegen

[Issue #12](https://github.com/FeReiter/drone-inventory/issues/12) setzt den
Oberflächenteil von REQ-001 auf `feat/12-drone-form` um. Das Formular sendet
den getrimmten `name` und den unveränderten Freitext `description` per
`POST /api/drones`. Es prüft die Namenslänge nach dem Trimmen, zeigt
`errors.name` aus HTTP 400 an und behält bei Fehlern die Eingabe. Nach
Erfolg erscheint eine Bestätigung. Während der Anfrage ist die Aktion gesperrt.

`drone-form.ts` enthält Formular und Anfrage. `app.ts` und `app.html` binden
das Formular ein. `app.config.ts` registriert HttpClient. `angular.json`
und `proxy.conf.json` leiten lokale API-Aufrufe an Port 5250 weiter. Die
bestehenden App-Tests verwenden dieselbe HttpClient-Registrierung.

Backend nach dem Abschnitt zu Task 2.1 starten. Danach im Frontend-Ordner
`npm start` ausführen, http://localhost:4200 öffnen und unter „Drone anlegen“
Name und optional Beschreibung eingeben. Mit „Anlegen“ speichern.

Die sechs neuen HTTP-Komponententestfälle prüfen 1 und 100 Zeichen mit
Trimming, Pflichtfeld, Leerzeichen, 101 Zeichen und Backend-Feldfehler.
Sie prüfen auch den exakten Request, die Bestätigung und den Erhalt der
Eingabe nach HTTP 400. Angular-Build erfolgreich, 8 Tests bestanden.
Backend-Build mit SDK 10.0.401 erfolgreich, 45 Tests bestanden. npm Audit
meldete 0 Befunde. Strikte OpenSpec-Validierung und Git-Diff-Prüfungen
waren erfolgreich. Das separate Review prüfte die Produktionsverdrahtung,
den HTTP-Vertrag, die Fehleranzeige und die vorhandenen Tests.

## Task 2.5 – Drones und Verfügbarkeit in Angular anzeigen

[Issue #13](https://github.com/FeReiter/drone-inventory/issues/13) setzt
REQ-002 in der Oberfläche auf `feat/13-drone-list` um. `drone-list.ts`
liest `GET /api/drones` und zeigt Name, Beschreibung und den API-Wert
`Available` oder `Loaned`. `app.html` verbindet die Erfolgsmeldung des
Formulars mit einem erneuten Abruf. `switchMap` verwirft ältere laufende
Abrufe bei einer Aktualisierung. Für eine leere Liste und einen fehlgeschlagenen
Abruf gibt es eigene Hinweise. Ein fehlgeschlagener Abruf kann wiederholt werden.

Unter http://localhost:4200 zeigt der Bereich „Drones“ die Liste. Nach
erfolgreichem Anlegen erscheint die neue Drone automatisch. Die Anwendung
berechnet die Verfügbarkeit im Backend.

Die HTTP-Komponententests in `drone-list.spec.ts` prüfen beide Statuswerte,
Name und Beschreibung, den GET nach erfolgreichem POST sowie Fehler,
Wiederholung und leere Liste. Angular-Build erfolgreich, 10 Tests bestanden.
Backend-Build mit SDK 10.0.401 erfolgreich, 45 Tests bestanden. npm Audit
meldete 0 Befunde. Strikte OpenSpec-Validierung und Git-Diff-Prüfungen waren
erfolgreich. Das separate Review prüfte die Aktualisierung, die Auflösung
überholter Abrufe und die unveränderten fachlichen Tests.

## Task 2.6 – StudentGroup im Angular-Formular anlegen

[Issue #14](https://github.com/FeReiter/drone-inventory/issues/14) ergänzt
REQ-003 auf `feat/14-student-group-form`. `student-group-form.ts` sendet
den getrimmten Namen über `POST /api/student-groups`. Das Formular zeigt
eine Bestätigung oder eine Fehlermeldung und erhält die Eingabe nach Fehlern.
`app.ts` und `app.html` binden es in die Startseite ein.

Unter http://localhost:4200 im Bereich „StudentGroup anlegen“ zum Beispiel
„Group 3“ eingeben und „Anlegen“ wählen. `student-group-form.spec.ts` prüft
Group 3 und die Namensgrenzen, den exakten Request, ein leeres Pflichtfeld,
Leerzeichen, 101 Zeichen und die Anzeige eines Backend-Feldfehlers.

Backend-Build mit SDK 10.0.401 und 45 Tests erfolgreich. Angular-Build und
17 Tests erfolgreich. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review von Request, Formularzuständen und
Fehlerbehandlung waren erfolgreich.

## Task 3.2 – LoanItems validieren und normalisieren

[Issue #15](https://github.com/FeReiter/drone-inventory/issues/15) setzt den
Validierungsanteil von REQ-004 und REQ-006 auf `feat/15-loan-validation` um.
`LoanItemValidation.cs` verarbeitet den JSON-Wert für `loanItems`.
Eine fehlende oder leere Liste ist gültig. Zugelassen sind Battery und
Propeller mit einer nichtnegativen ganzzahligen Quantity im SQLite-Modellbereich.
Fehler nennen über `loanItems[i].type` oder `loanItems[i].quantity` die
Position und das Feld. Bei Strukturfehlern verweist die Meldung auf die Liste
oder Position. Die Typprüfung erkennt Duplikate auch bei Menge 0. Erst
fehlerfreie Eingaben liefern eine normalisierte Liste mit positiven Mengen.
Die API bindet diese Prüfung in Task 3.1 ein.

`LoanItemValidationTests.cs` prüft 15 Fälle mit gültigen Nullmengen,
leerer und fehlender Liste, gemischten Mengen, ungültigem Type, Duplikaten,
negativer oder gebrochener Quantity und fehlerhaften JSON-Werten. Das
separate Review prüfte insbesondere die Reihenfolge von Duplikatprüfung
und Normalisierung sowie das leere Ergebnis bei jedem Feldfehler.
Backend-Build mit SDK 10.0.401 und 60 Tests erfolgreich. Angular-Build
und 17 Tests erfolgreich. npm Audit meldete 0 Befunde. Strikte
OpenSpec-Validierung und Git-Diff-Prüfungen erfolgreich.

## Task 3.1 – Loan mit API und SQLite erstellen

[Issue #16](https://github.com/FeReiter/drone-inventory/issues/16) verbindet
REQ-004, REQ-005 und REQ-006 auf `feat/16-create-loan` mit dem Endpunkt
`POST /api/loans`. `LoanEndpoints.cs` prüft beide IDs und die LoanItems,
prüft Referenzen und Verfügbarkeit in einer SQLite-Schreibtransaktion und
speichert die Loan samt normalisierten Positionen in derselben Transaktion.
Der gemeinsame ProblemDetails-Vertrag liefert bei Feldfehlern 400, bei
fehlenden Referenzen 404 und bei einer aktiven Loan 409. Der technische
Fehlerpfad bleibt der gemeinsamen Fehlerbehandlung überlassen.
`Program.cs` registriert die Route.

Beispiel für bereits vorhandene IDs 1:

```bash
curl -i http://localhost:5250/api/loans -H 'Content-Type: application/json' \
  -d '{"droneId":1,"studentGroupId":1,"loanItems":[{"type":"Battery","quantity":4},{"type":"Propeller","quantity":8}]}'
```

HTTP 201 liefert `id`, `droneId`, `studentGroupId`, `loanDate`,
`returnDate`, `status` und `loanItems`. Die API verwendet das Datum der
Wiener Uhr, setzt Active und überträgt ReturnDate als null. Auch eine Loan
ohne Positionen ist gültig. Das OpenSpec-Design hält den Vertrag fest.

`LoanEndpointsTests.cs` prüft das Beispiel mit echter SQLite-Datei und
fester Wiener Uhr an der UTC-Tagesgrenze, eine weitere Drone für dieselbe
StudentGroup, den abgeleiteten Status, 400/404/409 ohne Teilzeilen und
das Weglassen von Nullpositionen. Das separate Review prüfte den
Transaktionsumfang und den Ablauf zwischen Validierung und Speicherung.
Backend-Build mit SDK 10.0.401 und 80 Tests erfolgreich. Angular-Build
und 17 Tests erfolgreich. npm Audit meldete 0 Befunde. Strikte
OpenSpec-Validierung und Git-Diff-Prüfungen erfolgreich.

## Task 3.3 – Konkurrierende Loans mit getrennten SQLite-Verbindungen prüfen

[Issue #17](https://github.com/FeReiter/drone-inventory/issues/17) belegt
REQ-004 und REQ-005 auf `feat/17-concurrent-loans`. Der neue Test in
`LoanEndpointsTests.cs` startet zwei HTTP-POSTs für dieselbe Drone mit
verschiedenen StudentGroups und LoanItems. Ein testseitiger Interceptor
wartet bis beide getrennten, ungepoolten SQLite-Verbindungen geöffnet sind.
Dann dürfen beide Anfragen ihre Schreibtransaktion starten.

Der Test verlangt genau einmal HTTP 201 und einmal HTTP 409 mit
Problem-JSON. Ein späterer Versuch für dieselbe Drone ergibt ebenfalls
409. Eine neu geöffnete Verbindung liest genau eine aktive Loan samt
der StudentGroup und der Zubehörposition des Gewinner-Requests. Der
Test akzeptiert beide möglichen Reihenfolgen. Das separate Review
prüfte Synchronisation, Zeitgrenze und beide Gewinnerpfade. Die
Produktionslogik aus Task 3.1 erfüllte den Konkurrenztest.

Backend-Build mit SDK 10.0.401 und 81 Tests erfolgreich. Der Konkurrenztest
bestand in fünf zusätzlichen gezielten Läufen. Angular-Build und 17 Tests
erfolgreich. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung und
Git-Diff-Prüfungen erfolgreich.

## Task 3.6 – Rollback der Loan-Erstellung bei einem SQLite-Schreibfehler

[Issue #18](https://github.com/FeReiter/drone-inventory/issues/18) schließt
auf `feat/18-loan-rollback` den Rollback-Nachweis für REQ-004 und REQ-006
ab. `LoanEndpointsTests.cs` installiert ausschließlich in der temporären
SQLite-Datei einen Trigger. Er bricht das Einfügen der zweiten Zubehörposition
ab, sobald die Loan und die erste Position in der Transaktion existieren.

Der HTTP-Aufruf muss 500 mit Problem-JSON liefern. Die interne SQLite-Meldung
erscheint nicht in der Antwort. Nach erneutem Öffnen der Datei sind die
Tabellen für Loans und LoanItems leer und die API meldet die Drone weiterhin
als Available. Nach Entfernen des Testtriggers speichert derselbe Request
eine Loan mit zwei Positionen. Das separate Review prüfte, dass die Auslösung
hinter dem ersten erfolgreichen Schreibvorgang liegt und die Anwendung
denselben Transaktions- und Fehlerpfad wie im Betrieb verwendet.

Backend-Build mit SDK 10.0.401 und 82 Tests erfolgreich. Angular-Build und
17 Tests erfolgreich. npm Audit meldete 0 Befunde. Strikte
OpenSpec-Validierung und Git-Diff-Prüfungen erfolgreich.

## Task 3.4 – Angular-Formular zur Loan-Erstellung

[Issue #19](https://github.com/FeReiter/drone-inventory/issues/19), umgesetzt in [PR #46](https://github.com/FeReiter/drone-inventory/pull/46).

REQ-004/005. Das Angular-Formular lädt Drones und StudentGroups, zeigt IDs bei
Namensgleichheit und sperrt Loaned Drones in der Auswahl. Wähle unter „Loan
anlegen“ beide Einträge und klicke „Ausleihen“. Nur beide IDs gehen an die API.
Nach Erfolg laden Auswahl und Drone-Liste neu. Die Komponententests prüfen
Request, Aktualisierung, fehlende Auswahl sowie 400, 404 und 409. Im Review
fehlte zunächst die Anzeige von Backend-Feldmeldungen. Sie wurde ergänzt und
mit HTTP 400 geprüft.

Beide Builds erfolgreich. 82 Backend- und 22 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 3.5 – Zubehörmengen im Loan-Formular erfassen

[Issue #20](https://github.com/FeReiter/drone-inventory/issues/20), umgesetzt in [PR #47](https://github.com/FeReiter/drone-inventory/pull/47).

REQ-006. Das Formular bietet je ein Mengenfeld für Battery und Propeller.
Leere Felder und Nullmengen ergeben keine Position. Mengen müssen ganzzahlig
zwischen 0 und 2147483647 liegen. Die HTTP-Tests prüfen 4/8, leere und
Nullmengen, ungültige Mengen und Backend-Feldmeldungen. Zum Ausprobieren
beide Mengen im Bereich „Loan anlegen“ eingeben und „Ausleihen“ wählen.

Beide Builds erfolgreich. 82 Backend- und 29 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

Das Review identifizierte unvollständige Zahlen wie `1e`. Der Browser kann
dabei einen leeren Wert und gleichzeitig `validity.badInput` liefern. Das
Formular prüft diesen Zustand vor der Normalisierung. Der Test deckt ihn ab.

## Task 4.1 – Aktive Loans über die API anzeigen

[Issue #21](https://github.com/FeReiter/drone-inventory/issues/21), umgesetzt in [PR #48](https://github.com/FeReiter/drone-inventory/pull/48).

REQ-007. GET /api/loans/active liefert Id, Namen der Drone und StudentGroup,
LoanDate sowie Battery- und Propeller-Mengen. Die SQLite-Abfrage berücksichtigt
nur aktive Loans und zeigt fehlende Mengen als 0. Der HTTP-Test prüft die
leere Liste, aktive und zurückgegebene Loans, beide Mengen und das ISO-Datum.
Abruf per curl http://localhost:5250/api/loans/active.

Beide Builds erfolgreich. 83 Backend- und 29 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 4.2 – Aktive Loans in Angular anzeigen

[Issue #22](https://github.com/FeReiter/drone-inventory/issues/22), umgesetzt in [PR #49](https://github.com/FeReiter/drone-inventory/pull/49).

REQ-007. Die Tabelle „Aktive Loans“ zeigt Drone, StudentGroup, LoanDate und
beide Mengen. Nach erfolgreichem Anlegen lädt sie neu. Bei Ladefehlern bietet
sie einen erneuten Abruf. Der App-Komponententest löst den POST im Formular
aus, erwartet den erneuten GET und prüft die fünf Tabellenwerte.

Beide Builds erfolgreich. 83 Backend- und 31 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.1 – Loan über die API zurückgeben

[Issue #23](https://github.com/FeReiter/drone-inventory/issues/23), umgesetzt in [PR #50](https://github.com/FeReiter/drone-inventory/pull/50).

REQ-008/009. POST /api/loans/{id}/return ohne Body setzt Status und Wiener
ReturnDate in einer SQLite-Schreibtransaktion. HTTP 200 liefert Id, Returned
und das Datum. Die Tests prüfen den Tag an der UTC-Grenze, die erneut
gelesenen unveränderten Zuordnungen und Mengen, Availability und 400/404/409.
Wiederholung mit einer später gestellten Uhr und mit oder ohne neue aktive
Loan überschreibt keine Daten. Aufruf per curl -X POST
http://localhost:5250/api/loans/1/return für eine vorhandene aktive Loan.

Beide Builds erfolgreich. 86 Backend- und 31 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.6 – Atomare und konkurrierende Rückgaben mit SQLite prüfen

[Issue #24](https://github.com/FeReiter/drone-inventory/issues/24), umgesetzt in [PR #51](https://github.com/FeReiter/drone-inventory/pull/51).

REQ-008/009. Der HTTP-Konkurrenztest verwendet zwei gleichzeitig geöffnete,
ungepoolte SQLite-Verbindungen und unterschiedliche Wiener Kalendertage.
Genau ein POST liefert 200, der zweite 409. Nach erneutem Lesen sind das Datum
des Gewinners und die ursprünglichen LoanItems gespeichert. Ein SQLite-Trigger
löst technisch nach dem UPDATE einen Fehler aus. Der HTTP-Test erwartet 500
und liest Active, ReturnDate null, unveränderte LoanItems und Loaned erneut.

Beide Builds erfolgreich. 88 Backend- und 31 Angular-Tests bestanden. Beide Rückgabetests bestanden in drei zusätzlichen Läufen. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.2 – Ausleihhistorie über die API anzeigen

[Issue #25](https://github.com/FeReiter/drone-inventory/issues/25), umgesetzt in [PR #52](https://github.com/FeReiter/drone-inventory/pull/52).

REQ-010. GET /api/loans/history liefert nur Returned Loans einschließlich
Id, Drone, StudentGroup, LoanDate, ReturnDate, Status und beider Mengen.
Fehlende Positionen zählen als 0. Der HTTP-Test liest über eine neu geöffnete
ungepoolte SQLite-Verbindung zwei persistierte Rückgaben, einschließlich 4/8
und 0/3, und schließt eine neue aktive Loan derselben Drone aus.

Beide Builds erfolgreich. 89 Backend- und 31 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.3 – Loan in Angular zurückgeben

[Issue #26](https://github.com/FeReiter/drone-inventory/issues/26), umgesetzt in [PR #53](https://github.com/FeReiter/drone-inventory/pull/53).

REQ-008/009. In „Aktive Loans“ löst „Zurückgeben“ die Aktion per POST ohne
Body aus. Nach Erfolg verschwindet die Zeile, die aktive Liste und die
Drone-Verfügbarkeit laden neu und die Auswahl berücksichtigt die Rückgabe.
HTTP-Komponententests prüfen den vollständigen Erfolgsweg und 400/404/409.
Bei Fehlern verbleibt die Zeile und es erscheint die passende Meldung.

Beide Builds erfolgreich. 89 Backend- und 35 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.4 – Ausleihhistorie in Angular anzeigen

[Issue #27](https://github.com/FeReiter/drone-inventory/issues/27), umgesetzt in [PR #54](https://github.com/FeReiter/drone-inventory/pull/54).

REQ-010. Im Bereich „Ausleihhistorie“ erscheint eine zurückgegebene Loan
mit Drone, StudentGroup, Status, beiden Daten und beiden Zubehörmengen.
Die Historie lädt beim Öffnen der Seite und nach erfolgreicher Rückgabe.
HTTP-Komponententests prüfen alle sieben Werte nach erneutem Laden und
den Wiederholungsweg nach einem Ladefehler. Der Rückgabe-Komponententest
prüft zusätzlich, dass das Ereignis den Historienabruf auslöst.

Beide Builds erfolgreich. 89 Backend- und 37 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 5.5 – Erneute Ausleihe nach Rückgabe in SQLite prüfen

[Issue #28](https://github.com/FeReiter/drone-inventory/issues/28), umgesetzt in [PR #55](https://github.com/FeReiter/drone-inventory/pull/55).

REQ-002/004/008/009/010. Der HTTP-Integrationstest legt eine Loan an,
gibt sie zurück und liest sie über eine neue ungepoolte Verbindung aus
derselben SQLite-Datei. Danach leiht er dieselbe Drone erneut aus. Er
prüft die neue aktive Id, die abgeleitete Verfügbarkeit und die
unveränderte Historie samt ReturnDate und LoanItems.

Beide Builds erfolgreich. 90 Backend- und 37 Angular-Tests bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 6.1 – Browser-Gesamtablauf mit frischer SQLite-Datei prüfen

[Issue #29](https://github.com/FeReiter/drone-inventory/issues/29), umgesetzt in [PR #56](https://github.com/FeReiter/drone-inventory/pull/56).

REQ-001 bis REQ-010. scripts/browser-e2e.mjs startet Angular, ASP.NET und
Firefox über WebDriver BiDi. Der Test migriert eine neue temporäre SQLite-Datei,
legt TELLO-07 samt Freitext und Group 3 in den Formularen an, erfasst 4 Battery
und 8 Propeller und prüft Available, Loaned und alle Felder der aktiven Liste.
Der zweite Tab stellt mit einer veralteten Auswahl einen echten POST und
erhält HTTP 409. Die Rückgabe aktualisiert Liste, Verfügbarkeit und Historie.
Ein Backend-Neustart mit derselben Datei und ein neuer Seitenaufruf erhalten
alle Werte. Die erneute Ausleihe gelingt bei unveränderter Historie.

Der Test lief erfolgreich mit Firefox 160.0, Node.js 26.13.1, SDK 10.0.401
und dotnet-ef 10.0.14. Chromium konnte auf diesem Rechner die lokale
Testseite nicht laden. Das Review adressierte zwei unabhängige HTTP-Abrufe,
indem der Test ihren sichtbaren Abschluss explizit abwartet.

Beide Builds erfolgreich. 90 Backend- und 37 Angular-Tests sowie der Firefox-Gesamttest bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Task 6.2 – OpenSpec-Szenarien und Startanleitung abschließend prüfen

[Issue #30](https://github.com/FeReiter/drone-inventory/issues/30), umgesetzt in [PR #57](https://github.com/FeReiter/drone-inventory/pull/57).

REQ-001 bis REQ-010. Die folgende Zuordnung nennt für jedes der 30
OpenSpec-Szenarien einen ausgeführten Test. Die Backend-Klassen stehen in
`backend/DroneInventory.Api.Tests`. Die Angular-Tests stehen in
`frontend/drone-inventory-ui/src/app`. „Firefox“ bezeichnet den erfolgreich
ausgeführten Gesamttest in `scripts/browser-e2e.mjs` mit echter API und
frischer SQLite-Datei. Alle aufgeführten Nachweise bestanden.

| REQ | OpenSpec-Szenario | Ausgeführter Nachweis |
| --- | --- | --- |
| 001 | Drone mit Beschreibung anlegen | `DroneEndpointsTests.StoresDescriptionAndAllowsDuplicateNormalizedNames`, Firefox |
| 001 | Namen normalisieren und doppelte Namen zulassen | `DroneEndpointsTests.StoresDescriptionAndAllowsDuplicateNormalizedNames`, Duplikat-Auswahl in `loan-form.spec.ts` |
| 001 | Ungültige Namen ablehnen | `DroneEndpointsTests.RejectsInvalidNamesWithoutPersisting`, Feldfehler in `drone-form.spec.ts` |
| 001 | Gültige Namensgrenzen akzeptieren | `DroneEndpointsTests.AcceptsNameBoundariesWithSpecialCharacters`, Grenzfälle in `drone-form.spec.ts` |
| 002 | Verfügbarkeit in der Liste erkennen | `DroneEndpointsTests.ListsAvailabilityFromActiveLoansOnly`, `drone-list.spec.ts`, Firefox |
| 003 | StudentGroup anlegen | `StudentGroupEndpointsTests.StoresGroupsAndReturnsDuplicateNamesWithDifferentIds`, Firefox |
| 003 | Namen normalisieren und doppelte Namen zulassen | `StudentGroupEndpointsTests.StoresGroupsAndReturnsDuplicateNamesWithDifferentIds`, Duplikat-Auswahl in `loan-form.spec.ts` |
| 003 | Ungültige Namen ablehnen | `StudentGroupEndpointsTests.RejectsInvalidNamesWithoutPersisting`, Feldfehler in `student-group-form.spec.ts` |
| 003 | Gültige Namensgrenzen akzeptieren | `StudentGroupEndpointsTests.AcceptsNameBoundariesWithSpecialCharacters`, Grenzfälle in `student-group-form.spec.ts` |
| 004 | Verfügbare Drone ausleihen | `LoanEndpointsTests.PersistsLoanWithViennaDateAndItemsAndAllowsAnotherDroneForSameGroup`, Firefox |
| 004 | Datum aus der Backend-Uhr und Loan ohne Zubehör | `LoanEndpointsTests.AcceptsEmptyAndZeroQuantitiesWithoutStoringItems`, fehlende Positionen |
| 004 | Unbekannte Referenzen ablehnen | `LoanEndpointsTests.RejectsUnknownReferencesWithoutPersisting` |
| 004 | Speicherfehler beim Erstellen verwirft die gesamte Loan | `LoanEndpointsTests.ItemInsertFailureRollsBackLoanAndEarlierItem` |
| 005 | Zweite aktive Loan ablehnen | `LoanEndpointsTests.RejectsSecondLoanWithoutChangingOriginal`, nachfolgender Versuch einer anderen StudentGroup in `ConcurrentRequestsUseDifferentConnectionsAndStoreOnlyTheWinner`, Firefox |
| 005 | Gleichzeitige Versuche erhalten die Fachregel | `LoanEndpointsTests.ConcurrentRequestsUseDifferentConnectionsAndStoreOnlyTheWinner` |
| 006 | Zubehörmengen zuordnen | `LoanEndpointsTests.PersistsLoanWithViennaDateAndItemsAndAllowsAnotherDroneForSameGroup`, Mengen in `loan-form.spec.ts`, Firefox |
| 006 | Menge null zulassen | `LoanEndpointsTests.AcceptsEmptyAndZeroQuantitiesWithoutStoringItems`, Nullmengen nach Speicherung und Rückgabe |
| 006 | Ungültige Zubehörangaben ablehnen | `LoanEndpointsTests.RejectsInvalidItemsWithFieldErrorAndNoPartialRows`, `LoanItemValidationTests`, Mengen in `loan-form.spec.ts` |
| 006 | Doppelte Zubehörtypen ablehnen | `LoanEndpointsTests.RejectsInvalidItemsWithFieldErrorAndNoPartialRows`, `LoanItemValidationTests` |
| 007 | Aktive Loan mit Zubehör anzeigen | `LoanEndpointsTests.ActiveListShowsNamesDateAndQuantitiesAndExcludesReturned`, `active-loan-list.spec.ts`, Firefox |
| 008 | Rückgabe gibt die Drone frei | `LoanEndpointsTests.ReturnPreservesOriginalDataAndRejectsRepetition`, `active-loan-list.spec.ts`, Firefox |
| 008 | Nach Rückgabe erneut ausleihen | `LoanEndpointsTests.ReopenDatabaseAndLoanSameDroneAgainWithoutChangingHistory`, Firefox |
| 008 | Wiederholte Rückgabe ohne neue Loan ablehnen | `LoanEndpointsTests.ReturnPreservesOriginalDataAndRejectsRepetition`, Fall ohne neue Loan |
| 008 | Alte Rückgabe beeinflusst neue Loan nicht | `LoanEndpointsTests.ReturnPreservesOriginalDataAndRejectsRepetition`, Fall mit neuer Loan |
| 008 | Gleichzeitige Rückgaben | `LoanEndpointsTests.ConcurrentReturnsKeepOnlyTheWinnersReturnDate` |
| 008 | Unbekannte Loan zurückgeben | `LoanEndpointsTests.ReturnRejectsUnknownIdAndEarlierDateWithoutChangingLoan`, HTTP 404 |
| 008 | Speicherfehler bei Rückgabe erhält den Ausgangszustand | `LoanEndpointsTests.StorageFailureDuringReturnLeavesOriginalLoanAndItemsActive` |
| 009 | Rückgabedatum bleibt erhalten | `LoanEndpointsTests.ReturnPreservesOriginalDataAndRejectsRepetition`, Firefox mit Backend-Neustart |
| 009 | Rückgabedatum vor LoanDate ablehnen | `LoanEndpointsTests.ReturnRejectsUnknownIdAndEarlierDateWithoutChangingLoan`, HTTP 400 |
| 010 | Historie nach Rückgabe und erneutem Laden anzeigen | `LoanEndpointsTests.HistoryReadsReturnedLoansAfterReopeningAndShowsMissingTypesAsZero`, `loan-history.spec.ts`, Firefox |

Der bestehende HTTP-Test für leere und Nullmengen prüft zusätzlich das
automatische Datum und die Anzeige beider Mengen als 0 in aktiver Liste und
Historie. Er prüft dabei auch eine Rückgabe am selben Kalendertag. Die README
dokumentiert SDK, Migration, beide Entwicklungsserver und die Befehle für
die Wiederholung des Browser-Tests. Die Migration gegen eine neue Datei
und das erneute Lesen derselben Datei nach Prozessneustart waren erfolgreich.
Ein Start nach README mit einer neuen Testdatei lieferte auf Port 5250 das
OpenAPI-Dokument und auf Port 4200 die Angular-Seite mit funktionierendem Proxy.

Die Tests zielen auf den lokalen SYP-Betrieb. SQLite serialisiert Schreibvorgänge.
Die Konkurrenztests prüfen je zwei unabhängige Verbindungen, die
Fachantworten und die resultierenden Daten. Chromium erreichte in dieser
Umgebung die lokale Anwendung nicht. Der Browser-Nachweis stammt von Firefox.

Beide Builds erfolgreich. 90 Backend- und 37 Angular-Tests sowie der Firefox-Gesamttest bestanden. npm Audit meldete 0 Befunde. Strikte OpenSpec-Validierung,
Git-Diff-Prüfungen und separates Review erfolgreich.

## Nachprüfung der Angular-Startseite

Auf `main` und GitHub stand vor der Korrektur `9614da0`. Das gebootstrappte
Root-Template enthielt die Angular-Willkommensseite einschließlich ihrer
bildschirmfüllenden Gestaltung. Alle sechs Fachkomponenten standen darunter.
Das leere Routing war unbeteiligt. Der Root-Test erwartete den Platzhalter.
Der Browser-Test suchte das Formular im DOM und prüfte weder seine Position
im ersten Bildschirm noch die Abwesenheit des Angular-Beispiels.
Die 26 abgeschlossenen Tasks und grünen Tests deckten diese Lücke daher nicht ab.

[#58](https://github.com/FeReiter/drone-inventory/issues/58) entfernt das
Beispieltemplate und sichert den Root-Einstieg mit echten Angular-Komponenten
und simulierten HTTP-Antworten ab. Firefox prüft Überschrift, Formularposition
und vollständigen Ausleihablauf auf localhost:4200 gegen eine temporäre
SQLite-Datei mit Backend-Neustart (Port 5251, da 5250 bereits belegt war).
Angular-Build und 37 Tests, .NET-Build und 90 Tests, Firefox-Gesamttest sowie
strikte OpenSpec-Validierung waren erfolgreich.

## Deutschsprachige Oberfläche und Browser-Abnahme

[#59](https://github.com/FeReiter/drone-inventory/issues/59) übersetzt
Bedienung, Rückmeldungen, Status und OpenAPI-Beschreibungen. Die Oberfläche
zeigt Kalendertage als TT.MM.JJJJ. REST-Pfade, JSON-Felder, technische
Statuswerte und SQLite-Schema bleiben kompatibel. Sprungnavigation und
scrollbare Tabellen erlauben die Bedienung auf schmalen Bildschirmen.

`BROWSER_UI_PORT=4200 node scripts/browser-e2e.mjs` startete Firefox, Angular
auf Port 4200 mit dem regulären Entwicklungsproxy und die API auf Port 5250
mit einer frisch migrierten temporären SQLite-Datei. Geprüft wurden der
sichtbare Start auf Deutsch, das Anlegen von Drone und StudentGroup, die
Loan mit vier Akkus und acht Propellern, die Anzeige als Ausgeliehen und
in der aktiven Liste, HTTP 409 bei Doppelversuch im zweiten Tab, Rückgabe,
Verfügbarkeit, Historie, erneute Loan und Persistenz über zwei
Backend-Neustarts. Der Test prüfte österreichische Datumsanzeigen, die
mobile Breite von 390 px ohne seitenweiten Überlauf und die deutschen
OpenAPI-Beschreibungen. Drei Screenshots wurden außerhalb des Repositorys
im ausgegebenen Testverzeichnis gespeichert.

.NET-Build ohne Warnungen, 90 Backend-Tests, Angular-Build, 37 Frontend-Tests,
`npm audit` ohne gemeldete Schwachstellen und strikte OpenSpec-Validierung
waren erfolgreich. GitHub meldete für die Lokalisierungs-PR #61 keine CI-Checks.

## 15. Integrierter Stand und Projektabschluss am 1. Dezember 2026

### Auftrag, Planung und tatsächliche Umsetzung

Der [Projektauftrag](source/INF4_SYP_19_Projektauftrag_Drohnenverwaltung.pdf)
fordert REQ-001 bis REQ-010, eine nachvollziehbare Entwicklung vom Requirement
bis zum Test sowie ein abgabefähiges Repository mit GitHub-Issues, gefülltem
Project, PRs mit Reviews, lauffähiger Anwendung und archivierten Specs. Die
[Requirements](requirements.md) halten die PDF-Vorgaben und die bestätigten
Präzisierungen fest. Das [DDD-Modell](ddd.md) verwendet Drone, StudentGroup,
Loan und LoanItem. Angular kommuniziert über REST/JSON mit ASP.NET Core 10.
Dort werden die Fachregeln durchgesetzt. EF Core und SQLite sichern die
dauerhafte Aufbewahrung und begrenzen aktive Loans je Drone über einen
partiellen eindeutigen Index.

Das Grundgerüst wurde am 11.11.2026 vor dem fachlichen Change eingecheckt.
Es folgten OpenSpec mit Codex-Integration, die Regeln in AGENTS.md und die
drei GitHub-Workflow-Skills. PR #4 dokumentiert die nach Benutzerfreigabe
überarbeitete Planung mit Proposal, Design, Specs und Tasks. PR #31
verknüpft die 26 ursprünglichen Tasks mit Issues #5 bis #30. Ergänzungen wie
Einzelinventarisierung, Verantwortliche, Schadensverwaltung oder SSID als
eigenes Feld sind Beispiele für spätere Change Requests. Im Repository gibt
es keinen Auftrag zu einem dieser zusätzlichen Changes und das PDF verlangt
keine Milestones. [Planung #4](https://github.com/FeReiter/drone-inventory/pull/4)
· [Issue-Zuordnung #31](https://github.com/FeReiter/drone-inventory/pull/31)

Die PRs #32 bis #35 integrierten am 18.11.2026 EF Core/SQLite, Migrationen
und Backend-Grundlagen. Die PRs #36 bis #57 integrierten am 29.11.2026 die
REST-Operationen, Angular-Funktionen und Szenariennachweise. Laut
Projektverlauf wurden die frühen PRs manuell gemergt. Später liefen
Implementierung, Agentenprüfung und Merge in angeleiteten automatisierten
Durchläufen, weiterhin mit eigener PR je Task. Die Git-Historie belegt
Reihenfolge, Branches und Merge-Commits. Ob ein einzelner Merge in der
Weboberfläche oder per CLI ausgelöst wurde, lässt sich aus einem Merge-Commit
allein nicht ablesen. Die in den PR-Beschreibungen und früheren Abschnitten
genannten separaten Reviews sind Nachweise aus dem Agenten-Workflow. Die
28 Implementierungs-PRs enthalten keine formalen GitHub-Review-Einträge.
Das bestätigte fachliche Spec-Review vor der Implementierung ist in PR #4
und Abschnitt 13 dokumentiert. Eine menschliche Codefreigabe für jede PR
ist aus den vorliegenden GitHub-Daten nicht belegbar.

PR #60 korrigierte die Angular-Startseite und sicherte den echten ersten
Bildschirm ab. PR #61 lokalisierte Bedienung und OpenAPI-Texte und erweiterte
den Browser-Nachweis. Die 26 ursprünglichen Tasks und die zwei nachgetragenen
Frontend-Tasks waren beim Abschluss vollständig integriert.
[Startseite #60](https://github.com/FeReiter/drone-inventory/pull/60) ·
[Lokalisierung #61](https://github.com/FeReiter/drone-inventory/pull/61)

### Aufgetretene Hindernisse

| Problem | Nachgewiesene Behandlung |
| --- | --- |
| Systemweites .NET SDK 10.0.114 ohne vollständige ASP.NET-Core-Installation und mit NETSDK1226 | Die abschließenden Prüfungen liefen mit dem vorhandenen lokalen SDK 10.0.401 und EF-CLI 10.0.14. |
| Fremdbesessene lokale Git-Verzeichnisse und FETCH_HEAD im älteren Checkout | Abschnitt 10 dokumentiert den anderen Branchnamen, Fetch ohne FETCH_HEAD und einen isolierten Checkout für Commit und Push. |
| In der Projektarbeit berichtete GitHub-GraphQL-Timeouts | Für historische Fehlermeldungen, genaue Ursachen und Wiederholungszahlen liegt kein Rohprotokoll vor. Der Abschluss nutzte paginierte REST-Abfragen für Issues und PRs sowie eine eigenständige Project-Abfrage. Schreibzugriffe wurden überprüft. |
| Temporäre Checkouts während der Planung und Umsetzung | Abschnitte 10 und 14 dokumentieren die isolierten Arbeitskopien. Beim Abschluss diente ein separater Git-Worktree als sauberer Prüfstand. Die regulären Startbefehle setzen nur einen normalen Klon voraus. |
| Angular-Standardseite vor den Fachkomponenten | Root-Template vereinfacht, Angular-Root-Test und Browserprüfung der sichtbaren Einstiegsansicht ergänzt. |
| Fehlende NuGet-Assets bei der ersten Migration aus einem frischen Klon | Der erste Versuch meldete NETSDK1004. Ein zweiter frischer Klon bestätigte `dotnet restore`, Migration, Backend-Start, Angular-Start und den API-Proxy mit den korrigierten README-Befehlen. |

### GitHub-Abgleich

Das öffentliche Repository verwendet jetzt `main` als Standardbranch. `master`
bleibt vorhanden. Im Project „Drone Inventory“ stehen alle 28 Issues auf Done.
Die Issues sind geschlossen. Für jede zugehörige PR wurde der Merge-Commit auf
`origin/main` nachgewiesen. Die Issue-Bodies verweisen auf die archivierten
Artefakte und ihre Umsetzungs-PR. Die vollständige Zuordnung steht unten.
Das Project ist mit dem Repository verknüpft und privat. Für die spätere Prüfung muss der Zugriff auf das
Project mit der Schule geklärt sein. Der Projektauftrag verlangt ein gefülltes
Project, aber keine öffentliche Sichtbarkeit des Boards.
[Repository](https://github.com/FeReiter/drone-inventory) ·
[Project](https://github.com/users/FeReiter/projects/1)

### Ausgeführte Abschlussprüfungen

Die Integrationsprüfung startete auf `d0f7d4016bcc2de7c82484d631cab3e06d655d24`.
Die Testzuordnung für die 30 ursprünglichen fachlichen Szenarien steht unter
Task 6.2. Angular-Root-Test und Firefox decken zusätzlich den direkten
Einstieg, die deutsche mobile Ansicht und die deutschen OpenAPI-Texte ab.

| Befehl | Ergebnis |
| --- | --- |
| `dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj` | Erfolgreich, 0 Warnungen, 0 Fehler |
| `dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj` | 90 bestanden, 0 fehlgeschlagen, 0 übersprungen |
| `npm ci`, `npm run build`, `npm test -- --watch=false` im Frontend | Installation und Build erfolgreich, 37 Tests in 7 Dateien bestanden |
| `npm audit` im Frontend | 0 gemeldete Schwachstellen |
| `dotnet ef migrations has-pending-model-changes` | Modell entspricht dem letzten Migrations-Snapshot |
| `node scripts/browser-e2e.mjs` | Vor und nach Archivierung erfolgreich. Frische SQLite-Datei, direkter Einstieg ohne Angular-Beispiel, Ausleihe mit Zubehör, HTTP 409, Rückgabe, Historie, erneute Ausleihe und zwei Backend-Neustarts. Deutsche Datums- und OpenAPI-Texte sowie mobile Ansicht geprüft. |
| `openspec validate initial-drone-lending-system --strict --no-interactive` | Aktiver Change vor der Archivierung gültig |
| `openspec validate --all --strict --no-interactive` und `openspec validate --archived --strict --no-interactive` | 4 Hauptspezifikationen und 1 archivierter Change gültig |
| `openspec list --json` | Nach der Archivierung keine aktiven Changes |

GitHub meldete für die 28 Implementierungs-PRs keine CI-Checks im
StatusCheckRollup. Die Ergebnisse in dieser Tabelle stammen aus tatsächlich
ausgeführten lokalen Prüfungen. Es wurde kein zusätzlicher manueller
Funktionstest durchgeführt.

### Archivierung und Abgabe

Nach Prüfung aller 28 Tasks, Issues, Merge-Commits und Testnachweise
archivierte OpenSpec 1.16.0 den Change mit
`openspec archive initial-drone-lending-system --yes`. Die acht Dateien
einschließlich Metadaten liegen bytegleich im Archiv. Die CLI übernahm zwölf
Anforderungen in die vier dauerhaften Spezifikationen. Die automatisch
generierte Purpose-Vorlage für `application` wurde anhand der bestehenden
Szenarien ausgefüllt. Der Inhaltsvergleich bestätigte die Übernahme aller
Anforderungen und Szenarien. Die Archivierung wurde separat veröffentlicht und
nach Prüfung regulär gemergt.
[Archivierungs-PR #62](https://github.com/FeReiter/drone-inventory/pull/62) ·
[Archiv](../openspec/changes/archive/2026-12-01-initial-drone-lending-system/) ·
[Hauptspezifikationen](../openspec/specs/)

Der technische Lieferstand ist im Repository enthalten. Die Schulabgabe und
Präsentation stehen aus. Das PDF verweist auf einen zusätzlichen SYP-Leitfaden,
der nicht im Repository vorliegt. Etwaige dort geregelte Formalitäten können
hier nicht überprüft werden. Die Präsentation soll insbesondere das
Verständnis des DDD-Modells, der Ausleihregel, der Spezifikationen und der
Tests zeigen. Dafür gibt es eine [Präsentationsgrundlage](praesentationsgrundlage.md).

### Zuordnung aller Implementierungs-Tasks

Die Akzeptanzkriterien sind in den Issue-Bodies und archivierten Tasks erhalten.
Die PRs enthalten die je Task dokumentierten Prüfungen. Die Abschnitte zu den
einzelnen Tasks und die Szenarienmatrix ergänzen die Zuordnung zum ausgeführten
Testcode. Alle unten aufgeführten Merge-Commits sind in `main` enthalten.

| Task | Issue mit Akzeptanzkriterien | REQ | Branch | PR mit Testnachweis | Merge-Commit |
| --- | --- | --- | --- | --- | --- |
| 1.1 | [#5](https://github.com/FeReiter/drone-inventory/issues/5) | REQ-001–010 | `feat/5-ef-core-sqlite` | [#32](https://github.com/FeReiter/drone-inventory/pull/32) | [`81c5be87ef`](https://github.com/FeReiter/drone-inventory/commit/81c5be87ef4b987a073010e31d3b20d4b1ddf9dc) |
| 1.3 | [#6](https://github.com/FeReiter/drone-inventory/issues/6) | REQ-001, REQ-003, REQ-004, REQ-006, REQ-009, REQ-010 | `feat/6-initial-sqlite-schema` | [#33](https://github.com/FeReiter/drone-inventory/pull/33) | [`8132a56a7c`](https://github.com/FeReiter/drone-inventory/commit/8132a56a7c0d5bae667ba8812676ed270b045de5) |
| 1.2 | [#7](https://github.com/FeReiter/drone-inventory/issues/7) | REQ-005 | `feat/7-active-loan-index` | [#34](https://github.com/FeReiter/drone-inventory/pull/34) | [`49e83c8e2c`](https://github.com/FeReiter/drone-inventory/commit/49e83c8e2c274687bdc1c5240cadc8bf651ce381) |
| 1.4 | [#8](https://github.com/FeReiter/drone-inventory/issues/8) | REQ-001, REQ-003, REQ-004, REQ-008, REQ-009 | `feat/8-clock-problem-details` | [#35](https://github.com/FeReiter/drone-inventory/pull/35) | [`051a3023be`](https://github.com/FeReiter/drone-inventory/commit/051a3023bed2df9327673097c4a365f2f8b1cb92) |
| 2.1 | [#9](https://github.com/FeReiter/drone-inventory/issues/9) | REQ-001 | `feat/9-create-drone` | [#36](https://github.com/FeReiter/drone-inventory/pull/36) | [`8c609ea89b`](https://github.com/FeReiter/drone-inventory/commit/8c609ea89b78d6e44dcc8ec99708b4114ef87faf) |
| 2.2 | [#10](https://github.com/FeReiter/drone-inventory/issues/10) | REQ-002 | `feat/10-list-drones` | [#37](https://github.com/FeReiter/drone-inventory/pull/37) | [`8f71868795`](https://github.com/FeReiter/drone-inventory/commit/8f71868795da4f95e5fea26e80d1406836b9e64c) |
| 2.3 | [#11](https://github.com/FeReiter/drone-inventory/issues/11) | REQ-003, REQ-004 | `feat/11-student-groups` | [#38](https://github.com/FeReiter/drone-inventory/pull/38) | [`5c5e8c3b96`](https://github.com/FeReiter/drone-inventory/commit/5c5e8c3b964b419d5ce063bff0664f40b3d7bde3) |
| 2.4 | [#12](https://github.com/FeReiter/drone-inventory/issues/12) | REQ-001 | `feat/12-drone-form` | [#39](https://github.com/FeReiter/drone-inventory/pull/39) | [`02ad6d608f`](https://github.com/FeReiter/drone-inventory/commit/02ad6d608f342177d58d14e603b63efd64f4fcb7) |
| 2.5 | [#13](https://github.com/FeReiter/drone-inventory/issues/13) | REQ-002 | `feat/13-drone-list` | [#40](https://github.com/FeReiter/drone-inventory/pull/40) | [`928a331fa2`](https://github.com/FeReiter/drone-inventory/commit/928a331fa25d74e7eda9e28931902d0ca958285e) |
| 2.6 | [#14](https://github.com/FeReiter/drone-inventory/issues/14) | REQ-003 | `feat/14-student-group-form` | [#41](https://github.com/FeReiter/drone-inventory/pull/41) | [`300d9955a3`](https://github.com/FeReiter/drone-inventory/commit/300d9955a3bda88134457a85147ea2b11aa6698b) |
| 3.2 | [#15](https://github.com/FeReiter/drone-inventory/issues/15) | REQ-004, REQ-006 | `feat/15-loan-validation` | [#42](https://github.com/FeReiter/drone-inventory/pull/42) | [`e52247ebf2`](https://github.com/FeReiter/drone-inventory/commit/e52247ebf29d571f6b858b9be3a2a758f41b22f1) |
| 3.1 | [#16](https://github.com/FeReiter/drone-inventory/issues/16) | REQ-004, REQ-005, REQ-006 | `feat/16-create-loan` | [#43](https://github.com/FeReiter/drone-inventory/pull/43) | [`190868d003`](https://github.com/FeReiter/drone-inventory/commit/190868d00310056b4a50c9f1478815023f392057) |
| 3.3 | [#17](https://github.com/FeReiter/drone-inventory/issues/17) | REQ-004, REQ-005 | `feat/17-concurrent-loans` | [#44](https://github.com/FeReiter/drone-inventory/pull/44) | [`9c92ad5051`](https://github.com/FeReiter/drone-inventory/commit/9c92ad50518a243dd12ecedea7c729024c64270a) |
| 3.6 | [#18](https://github.com/FeReiter/drone-inventory/issues/18) | REQ-004, REQ-006 | `feat/18-loan-rollback` | [#45](https://github.com/FeReiter/drone-inventory/pull/45) | [`a3eab769c1`](https://github.com/FeReiter/drone-inventory/commit/a3eab769c11703e6dedf946cef55ab90258880b1) |
| 3.4 | [#19](https://github.com/FeReiter/drone-inventory/issues/19) | REQ-004, REQ-005 | `feat/19-loan-form` | [#46](https://github.com/FeReiter/drone-inventory/pull/46) | [`7944fdc75f`](https://github.com/FeReiter/drone-inventory/commit/7944fdc75f8e06fbe3892652f905dc2403a5a8d2) |
| 3.5 | [#20](https://github.com/FeReiter/drone-inventory/issues/20) | REQ-006 | `feat/20-loan-items` | [#47](https://github.com/FeReiter/drone-inventory/pull/47) | [`bdcc8552a1`](https://github.com/FeReiter/drone-inventory/commit/bdcc8552a1010b32a6b919e47196883a30aa59ce) |
| 4.1 | [#21](https://github.com/FeReiter/drone-inventory/issues/21) | REQ-007 | `feat/21-active-loan-api` | [#48](https://github.com/FeReiter/drone-inventory/pull/48) | [`3371fda08f`](https://github.com/FeReiter/drone-inventory/commit/3371fda08f1bbfe08971aacd7f531a094bad0a23) |
| 4.2 | [#22](https://github.com/FeReiter/drone-inventory/issues/22) | REQ-007 | `feat/22-active-loan-ui` | [#49](https://github.com/FeReiter/drone-inventory/pull/49) | [`7c2b1c13c6`](https://github.com/FeReiter/drone-inventory/commit/7c2b1c13c6b4e4dc3e9974b3d6f6ee88924b7362) |
| 5.1 | [#23](https://github.com/FeReiter/drone-inventory/issues/23) | REQ-008, REQ-009 | `feat/23-return-loan-api` | [#50](https://github.com/FeReiter/drone-inventory/pull/50) | [`fddc35e493`](https://github.com/FeReiter/drone-inventory/commit/fddc35e49332cfd1027ee1e097d4a6c8c322c532) |
| 5.6 | [#24](https://github.com/FeReiter/drone-inventory/issues/24) | REQ-008, REQ-009 | `feat/24-return-atomicity` | [#51](https://github.com/FeReiter/drone-inventory/pull/51) | [`ff2943d0a5`](https://github.com/FeReiter/drone-inventory/commit/ff2943d0a546725ca1aa377633238b3ac19beac6) |
| 5.2 | [#25](https://github.com/FeReiter/drone-inventory/issues/25) | REQ-010 | `feat/25-history-api` | [#52](https://github.com/FeReiter/drone-inventory/pull/52) | [`3dedec0ec9`](https://github.com/FeReiter/drone-inventory/commit/3dedec0ec98d02b3ae1fd56ced492c8800901466) |
| 5.3 | [#26](https://github.com/FeReiter/drone-inventory/issues/26) | REQ-008, REQ-009 | `feat/26-return-loan-ui` | [#53](https://github.com/FeReiter/drone-inventory/pull/53) | [`f34781f3d8`](https://github.com/FeReiter/drone-inventory/commit/f34781f3d8a00b1fd52159a76f6354d506cf475d) |
| 5.4 | [#27](https://github.com/FeReiter/drone-inventory/issues/27) | REQ-010 | `feat/27-history-ui` | [#54](https://github.com/FeReiter/drone-inventory/pull/54) | [`0f17a1fe4b`](https://github.com/FeReiter/drone-inventory/commit/0f17a1fe4be44bf3976cb2b88377c5a592876c37) |
| 5.5 | [#28](https://github.com/FeReiter/drone-inventory/issues/28) | REQ-002, REQ-004, REQ-008, REQ-009, REQ-010 | `feat/28-reloans-sqlite` | [#55](https://github.com/FeReiter/drone-inventory/pull/55) | [`66ebea7ab7`](https://github.com/FeReiter/drone-inventory/commit/66ebea7ab75bf14d6ceb1e4cbbcf358d64b6d1ad) |
| 6.1 | [#29](https://github.com/FeReiter/drone-inventory/issues/29) | REQ-001–010 | `feat/29-browser-e2e` | [#56](https://github.com/FeReiter/drone-inventory/pull/56) | [`ec7f4d08b5`](https://github.com/FeReiter/drone-inventory/commit/ec7f4d08b588a6d19f1472ab0e4d16204ac61535) |
| 6.2 | [#30](https://github.com/FeReiter/drone-inventory/issues/30) | REQ-001–010 | `feat/30-scenario-verification` | [#57](https://github.com/FeReiter/drone-inventory/pull/57) | [`9614da08d9`](https://github.com/FeReiter/drone-inventory/commit/9614da08d934d5c5cfd82ff75efbd49d93390cda) |
| 7.1 | [#58](https://github.com/FeReiter/drone-inventory/issues/58) | REQ-001–010 (Einstieg) | `fix/58-angular-startseite` | [#60](https://github.com/FeReiter/drone-inventory/pull/60) | [`583625eddb`](https://github.com/FeReiter/drone-inventory/commit/583625eddbd6549489bd1646ad931f1e440685fe) |
| 7.2 | [#59](https://github.com/FeReiter/drone-inventory/issues/59) | REQ-001–010 | `feat/59-deutsche-oberflaeche` | [#61](https://github.com/FeReiter/drone-inventory/pull/61) | [`d0f7d4016b`](https://github.com/FeReiter/drone-inventory/commit/d0f7d4016bcc2de7c82484d631cab3e06d655d24) |

## 16. Nachträglicher Change Request zu REQ-011 und REQ-012

Nach Abschluss und Archivierung des ursprünglichen Auftrags wurde beauftragt,
Drones und StudentGroups ohne aktive Loan löschen zu können. Der neue Change
`soft-delete-drones-and-student-groups` übernahm diese zwei Anforderungen.
Proposal, Design, Delta-Specs und die drei Tasks wurden vor der Implementierung
strikt validiert und mit dem GitHub-Export-Skill in Issues und Project überführt.
Das ursprüngliche Archiv zu REQ-001 bis REQ-010 blieb bytegleich.
[Planungs-PR #67](https://github.com/FeReiter/drone-inventory/pull/67)

### Fachverhalten und technische Lösung

Soft Delete setzt `IsDeleted` auf der Drone oder StudentGroup. Id, Name,
historische Loans und LoanItems bleiben gespeichert. Normale Listen und die
Ausleihwahl blenden die Markierungen aus. Neue Loans weisen eine als gelöscht
markierte Zuordnung mit HTTP 404 zurück. Die DELETE-Endpunkte liefern HTTP 204
auch bei Wiederholung. Eine unbekannte Id liefert HTTP 404. Eine aktive Loan
für den Datensatz führt zu HTTP 409. Fehler verwenden deutsches Problem-JSON.

SQLite serialisiert die Schreibtransaktionen für DELETE und POST /api/loans.
Damit kann zwischen der jeweiligen Prüfung und der Speicherung keine
konkurrierende Änderung an der Ausleihbarkeit durchrutschen. Wenn die Löschung
gewinnt, liefert die Loan-Anfrage HTTP 404. Wenn die Loan gewinnt, liefert die
Löschung HTTP 409. Die additive Migration setzt die Löschmarkierung für
bestehende Datensätze auf false. Die Historienabfrage liest die unverändert
gespeicherten Referenzen einschließlich ihrer Namen.

### Nachweisketten und Review

| Scope | OpenSpec-Task | Issue, Branch und Pull Request | Code und ausgeführte Nachweise |
| --- | --- | --- | --- |
| REQ-011 und REQ-012, API und Persistenz | 1.1 | [#64](https://github.com/FeReiter/drone-inventory/issues/64), `feat/64-soft-delete-backend`, [PR #68](https://github.com/FeReiter/drone-inventory/pull/68) | [DroneEndpoints](../backend/DroneInventory.Api/Endpoints/DroneEndpoints.cs), [StudentGroupEndpoints](../backend/DroneInventory.Api/Endpoints/StudentGroupEndpoints.cs), [LoanEndpointsTests](../backend/DroneInventory.Api.Tests/LoanEndpointsTests.cs), [Migrationstest](../backend/DroneInventory.Api.Tests/InitialSchemaTests.cs) |
| Beide Requirements, deutsche Bedienung | 2.1 | [#65](https://github.com/FeReiter/drone-inventory/issues/65), `feat/65-soft-delete-frontend`, [PR #69](https://github.com/FeReiter/drone-inventory/pull/69) | [Bestätigungsdialog](../frontend/drone-inventory-ui/src/app/inventory-delete.ts), [Schülergruppenliste](../frontend/drone-inventory-ui/src/app/student-group-list.ts), [Angular-Integrationstests](../frontend/drone-inventory-ui/src/app/inventory-delete.spec.ts) |
| Beide Requirements und Regression für REQ-001 bis REQ-010 | 3.1 | [#66](https://github.com/FeReiter/drone-inventory/issues/66), `feat/66-soft-delete-browser`, [PR #70](https://github.com/FeReiter/drone-inventory/pull/70) | [Firefox-Gesamttest](../scripts/browser-e2e.mjs) |

Die drei Issues wurden einzeln auf In Progress gestellt, in eigenen Branches
umgesetzt, auf Review gesetzt, nach erfolgreichen Prüfungen gemergt und auf
Done gestellt. Jede Implementierungs-PR erhielt ein separates automatisiertes
Agenten-Code-Review. Beim Backend wurde die Vorbereitung eines Tests für das
historische Schema auf SQL umgestellt. Die ursprünglichen Index-Assertions
blieben erhalten. Beim Frontend prüfte das Review unter anderem Fokus,
Bestätigung und die Listenaktualisierung. Beim Browser-Test führten die
Review-Befunde zu einem Vergleich unabhängig von der Historienreihenfolge
und zur expliziten Prüfung der Leerzustände. Die PRs dokumentieren die
Review-Ergebnisse. Es fanden keine menschlichen Code-Reviews für den Change statt.

### Abschlussprüfung und Archivierung

Beide Builds und sämtliche Backend- und Angular-Tests bestanden. Der Stand
umfasst 99 Backend-Tests und 48 Frontend-Tests in acht Testdateien. npm Audit
meldete null Schwachstellen. Die Tests migrierten sowohl eine leere
SQLite-Datei als auch eine alte Datei mit vorhandenen aktiven und
zurückgegebenen Loans. Der Firefox-Gesamttest auf Port 4200 schloss sämtliche
bisherigen Abläufe ein und prüfte beide Bestätigungsdialoge, Abbruch,
HTTP 409 und HTTP 204, Listen und Ausleihoptionen. Nach dem dritten
Backend-Neustart blieben beide Datensätze ausgeblendet und beide historischen
Loans mit Namen, Daten und Mengen sichtbar.

OpenSpec archivierte den Change regulär über die
[Archivierungs-PR #71](https://github.com/FeReiter/drone-inventory/pull/71).
Die [vier Hauptspezifikationen](../openspec/specs/) wurden mit den Deltas
synchronisiert und strikt validiert. Die [Planungsartefakte und Tasks](../openspec/changes/archive/2026-12-01-soft-delete-drones-and-student-groups/)
liegen im zweiten Archiv. Der ursprüngliche Change blieb unverändert. Im
Repository gibt es 12 nummerierte Requirements, 31 abgeschlossene Tasks
und 31 geschlossene Issues auf Done. Einschließlich der beiden
Abschluss-PRs dieser Erweiterung umfasst die GitHub-Historie 41 gemergte
Pull Requests. Der private Project-Zugriff ist für die Schulabgabe separat
zu klären.
