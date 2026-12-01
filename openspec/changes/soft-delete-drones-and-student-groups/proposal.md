## Why

Nicht mehr benötigte Drones und StudentGroups sollen aus der laufenden Verwaltung entfernt werden können. Frühere Loans bleiben mit ihren vollständigen Angaben nachvollziehbar. Der nachträgliche Change Request ergänzt REQ-011 und REQ-012.

## What Changes

- Löschen erlauben, sobald keine aktive Loan für den betreffenden Datensatz besteht.
- Gelöschte Datensätze aus Listen und Ausleihoptionen ausblenden und für neue Loans ablehnen.
- Historische Loans und Namen erhalten. Den Löschvorgang in der deutschen Oberfläche bestätigen und rückmelden.

## Capabilities

### New Capabilities

### Modified Capabilities

- `drone`: Löschvorgang und Sichtbarkeit von Drones.
- `student-group`: Übersicht und Löschvorgang für StudentGroups.
- `loan`: Ausleihe mit gültigen Referenzen, Konkurrenzschutz und unveränderte Historie.
- `application`: Deutsche Löschbedienung mit Bestätigung.

## Impact

Betroffen sind die REST-API, das EF-Core-Modell, SQLite-Migrationen, Angular und die automatisierten Tests. Wiederherstellung und endgültiges physisches Löschen liegen außerhalb dieses Changes. Die initiale Archivierung bleibt historischer Nachweis.
