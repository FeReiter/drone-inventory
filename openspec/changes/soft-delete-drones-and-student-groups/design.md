## Context

Drones und StudentGroups werden über REST geladen. Die Loan-Erstellung verwendet eine SQLite-Schreibtransaktion. Die Historie liest die referenzierten Namen aus den bestehenden Datensätzen. Das soll unverändert möglich bleiben.

## Goals / Non-Goals

REQ-011 und REQ-012 über API und Angular bereitstellen, Daten aus bestehenden SQLite-Dateien erhalten und gleichzeitiges Löschen und Ausleihen konsistent behandeln. Wiederherstellung und physisches Löschen sind außerhalb des Umfangs.

## Decisions

- `IsDeleted` ist ein englisch benanntes boolesches Attribut von Drone und StudentGroup. Die additive Migration setzt es für bestehende Datensätze auf false. Normale Listen und Loan-Erstellung filtern explizit. Die Historienabfrage behält ihre Joins ohne Filter.
- `DELETE /api/drones/{id}` und `DELETE /api/student-groups/{id}` antworten mit 204. Wiederholung bei bereits markierter, bekannter Id liefert ebenfalls 204 und ändert keine Daten. Unbekannte Id liefert 404 und eine aktive Loan 409, jeweils mit deutschem Problem-JSON.
- Löschprüfung und Markierung laufen gemeinsam in einer nicht verzögerten SQLite-Schreibtransaktion. Die bestehende nicht verzögerte Schreibtransaktion für POST /api/loans umfasst die Prüfung beider Markierungen sowie das Anlegen der Loan und ihrer LoanItems. Beide Operationen serialisieren damit auch über getrennte Verbindungen. Gewinnt die Löschung, liefert POST 404. Gewinnt die Loan, liefert DELETE 409.
- Angular verwendet die vorhandenen Listenmuster und REST-Optionen. Die StudentGroup erhält eine Übersicht neben dem bestehenden Formular. Beide Listen lösen nach Erfolg eine Aktualisierung der Ausleihoptionen aus. Ein Bestätigungsdialog zeigt Name und Id und bietet eine Abbruchmöglichkeit. Er erlaubt pro Liste einen laufenden Löschvorgang.

## Risks / Trade-offs

Ein impliziter globaler Filter würde die historischen Joins verändern. Die ausdrücklich gefilterten Lesewege werden mit API-Tests abgesichert. Migrations- und Neustarttests belegen Datenbestand und Historie. Konkurrenztests verwenden getrennte HTTP-Anfragen und SQLite-Verbindungen.

## Migration Plan

Die additive EF-Core-Migration vor Start der aktualisierten API ausführen. Bestehende Daten und Beziehungen bleiben erhalten. Ein altes Schema kann das neue Löschmerkmal nicht darstellen. Vor einem Downgrade deshalb eine Sicherung der SQLite-Datei verwenden.
