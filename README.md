# Drohnenverwaltung

SYP-Schulprojekt zur Drohnenverwaltung. Erfasst Drohnen und Schülergruppen, speichert Ausleihen mit Akku- und
Propellermengen und zeigt aktive Ausleihen sowie Rückgaben in der Historie an. Angular spricht über REST/JSON
mit einer ASP.NET Core API. EF Core speichert die Daten in SQLite.

## Voraussetzungen

- .NET 10 SDK mit ASP.NET Core 10 Runtime. Geprüft mit SDK 10.0.401.
- Node.js ^22.22.3, ^24.15.0 oder 26.x. Geprüft mit Node.js 26.13.1 und npm 12.2.2.
- EF-Core-CLI 10.0.14 für die SQLite-Migration. Installiere das Werkzeug einmal,
  falls es noch fehlt.

```bash
dotnet tool install --global dotnet-ef --version 10.0.14
```

Unter Linux muss der Ordner `$HOME/.dotnet/tools` im `PATH` liegen, damit
`dotnet ef` das globale Werkzeug findet.

## Anwendung starten

Ein frischer Klon verwendet den Standardbranch `main`.

```bash
git clone https://github.com/FeReiter/drone-inventory.git
cd drone-inventory
```

Die folgenden Befehle beginnen jeweils im Repository-Stamm. Backend und
Frontend laufen in separaten Terminals.

**Terminal 1 – Backend und SQLite**

```bash
cd backend/DroneInventory.Api
dotnet restore
dotnet ef database update
dotnet run --launch-profile http
```

Migration und API-Start aus demselben Ordner ausführen. Beide verwenden
standardmäßig `backend/DroneInventory.Api/drone-inventory.db`. Diese lokale
Datei enthält die Daten und bleibt beim Neustart erhalten. Die REST-API ist
unter http://localhost:5250 erreichbar. Das OpenAPI-Dokument liegt unter
http://localhost:5250/openapi/v1.json.

**Terminal 2 – Angular**

```bash
cd frontend/drone-inventory-ui
npm ci
npm start
```

Öffne http://localhost:4200. Der Entwicklungsproxy leitet `/api/**` an das
Backend weiter. Lege eine Drohne und eine Schülergruppe an, erfasse eine Ausleihe mit optionalen
Zubehörmengen und gib die Drohne über die Liste der aktiven Ausleihen zurück.
Die Historie zeigt die abgeschlossene Ausleihe mit ihren Mengen.
Zum Beenden beider Dienste in den Terminals `Strg+C` drücken.

## Drohnen und Schülergruppen löschen

In beiden Listen öffnet „Löschen“ einen Bestätigungsdialog. Wenn für den
Datensatz eine aktive Ausleihe besteht, ist das Löschen erst nach der
Rückgabe möglich. Nach erfolgreicher Löschung verschwinden Drohne oder
Schülergruppe aus ihrer Liste und aus der Ausleihwahl. Namen und frühere
Ausleihen bleiben in der Historie sichtbar.

Die REST-Endpunkte sind `DELETE /api/drones/{id}` und
`DELETE /api/student-groups/{id}`. Erfolg und Wiederholung liefern HTTP 204.
Eine unbekannte Id liefert HTTP 404. Eine aktive Ausleihe führt zu HTTP 409.
Die Fehlerantworten verwenden Problem-JSON. Neue Ausleihen mit gelöschten
Zuordnungen werden mit HTTP 404 abgelehnt.

Bei einem Update mit vorhandener SQLite-Datei die API vorübergehend beenden
und `dotnet ef database update` wie oben im Backend-Ordner ausführen.
Die Migration ergänzt das Löschmerkmal und erhält bestehende Daten,
Zuordnungen und Zubehörmengen.

## Builds und Tests

Vom Repository-Stamm aus ausführen:

```bash
dotnet build backend/DroneInventory.Api/DroneInventory.Api.csproj
dotnet test backend/DroneInventory.Api.Tests/DroneInventory.Api.Tests.csproj
(cd frontend/drone-inventory-ui && npm ci && npm run build && npm test -- --watch=false)
(cd frontend/drone-inventory-ui && npm audit)
openspec validate --all --strict --no-interactive
openspec validate --archived --strict --no-interactive
```

Der Browser-Gesamttest benötigt zusätzlich Firefox und freie lokale Ports
5250 und 4420. Nach Backend-Build und `npm ci` im Repository-Stamm ausführen:

```bash
node scripts/browser-e2e.mjs
```

Das Skript migriert eine neue temporäre SQLite-Datei und startet Backend,
Angular sowie Firefox. Es prüft Ausleihe, Rückgabe, beide Löschvorgänge und
die Historie nach einem Backend-Neustart. Die temporäre Datenbank, Logs und Screenshots verbleiben im ausgegebenen
Pfad außerhalb des Repositorys. Bei belegten Ports können beispielsweise
`BROWSER_API_PORT=5251 BROWSER_UI_PORT=4200` gesetzt werden. Optional wählen `DOTNET`, `DOTNET_EF` und `FIREFOX`
die lokalen Programme für den Test.

## Projektstruktur

| Pfad | Inhalt |
| --- | --- |
| `backend/DroneInventory.Api/` | C# mit ASP.NET Core 10, REST/JSON, OpenAPI, EF Core 10 und SQLite-Migrationen |
| `backend/DroneInventory.Api.Tests/` | xUnit-Tests für API, Fachregeln und SQLite |
| `frontend/drone-inventory-ui/` | Angular 22, TypeScript, Tests mit Vitest und Entwicklungsproxy |
| `scripts/browser-e2e.mjs` | Automatisierter Firefox-Gesamttest mit WebDriver BiDi |
| `openspec/specs/` | Verbindliche Hauptspezifikationen |
| `openspec/changes/archive/` | Abgeschlossene OpenSpec-Changes |
| `docs/` | Projektauftrag, Anforderungen, DDD-Modell und Nachweise |

Git, GitHub und GitHub CLI dokumentieren die Umsetzung vom Issue bis zur Pull
Request. OpenSpec 1.16.0 wurde für den Spezifikationsworkflow und die Befehle
zur OpenSpec-Validierung verwendet. Die Anwendung selbst benötigt OpenSpec
und GitHub CLI beim Start nicht.

## Projektunterlagen

- [Requirements](docs/requirements.md)
- [Domänenmodell](docs/ddd.md)
- [Projektablauf und Testnachweise](docs/projektablauf.md)
- [Präsentationsgrundlage](docs/praesentationsgrundlage.md)
- [Dauerhafte OpenSpec-Spezifikationen](openspec/specs/)
- [Nachträglicher OpenSpec-Change zu REQ-011 und REQ-012](openspec/changes/archive/2026-12-01-soft-delete-drones-and-student-groups/)
- [Ursprüngliche OpenSpec-Tasks](openspec/changes/archive/2026-12-01-initial-drone-lending-system/tasks.md)
