## 1. Backend

- [x] 1.1 Soft Delete für Drone und StudentGroup samt API, SQLite-Migration und transaktionssicherer Loan-Erstellung umsetzen (REQ-011, REQ-012; berührt REQ-004, REQ-005 und REQ-010). API- und SQLite-Tests prüfen 204, Wiederholung, 404, 409, Listen, neue Loans, beide Konkurrenzreihenfolgen, Migration eines bestehenden Datenbestands und Historie. (GitHub: #64)

## 2. Frontend

- [x] 2.1 Deutschsprachige Löschbedienung für Drones und StudentGroups ergänzen (REQ-011 und REQ-012; nach 1.1). Angular-Tests prüfen Bestätigung, Abbruch, Erfolgs- und Fehlermeldungen sowie aktualisierte Listen und Ausleihoptionen. (GitHub: #65)

## 3. Gesamtprüfung

- [x] 3.1 Den vorhandenen Firefox-Gesamttest um beide Löschvorgänge ergänzen (REQ-011 und REQ-012; nach 2.1). Bestätigung, Abbruch, aktiven Konflikt, ausgeblendete Auswahl, fortbestehende Historie und Persistenz über echten Backend-Neustart nachweisen. Die vorhandenen Prüfungen für REQ-001 bis REQ-010 bleiben erhalten. (GitHub: #66)
