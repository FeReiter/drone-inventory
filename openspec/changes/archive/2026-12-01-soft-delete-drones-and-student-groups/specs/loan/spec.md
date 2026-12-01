## MODIFIED Requirements

### Requirement: REQ-004 – Drone ausleihen

Quelle: Seiten 11, 13, 15 und 18.

Das System SHALL eine verfügbare Drone an eine bestehende StudentGroup
über eine aktive Loan ausleihen können. Die Loan SHALL genau diese Drone und
StudentGroup sowie LoanDate und Status Active festhalten.

#### Scenario: Verfügbare Drone ausleihen

- GIVEN „TELLO-07“ ist Available und die StudentGroup „Group 3“ existiert.
- WHEN „TELLO-07“ am 19.08.2026 an „Group 3“ ausgeliehen wird.
- THEN besteht eine Loan für diese Drone und StudentGroup mit Status Active und LoanDate 19.08.2026.
- AND die abgeleitete Verfügbarkeit von „TELLO-07“ ist Loaned.

Bestätigte Präzisierungen vom 12.11.2026: Das Backend SHALL LoanDate automatisch
als aktuellen Kalendertag in Europe/Vienna setzen, ohne manuelle Datumseingabe.
Datumswerte SHALL als YYYY-MM-DD übertragen werden; ReturnDate SHALL bei Active
null sein. Eine Loan ohne LoanItems SHALL erlaubt sein. Loan und sämtliche
LoanItems SHALL gemeinsam vollständig gespeichert oder vollständig verworfen
werden. Bei unbekannter Drone oder StudentGroup SHALL HTTP 404 ohne gespeicherte
Teil-Loan zurückgegeben werden. Fehlerantworten SHALL Problem-JSON mit status,
title und detail sowie bei Feldfehlern errors enthalten. Ungültige Eingaben
SHALL HTTP 400 liefern; technische Fehler SHALL nicht pauschal als Fachkonflikt
ausgegeben werden.

#### Scenario: Datum aus der Backend-Uhr und Loan ohne Zubehör

- GIVEN eine verfügbare Drone, eine bestehende StudentGroup und die Backend-Uhr zeigt 2026-08-18T22:30:00Z, also den 19.08.2026 in Europe/Vienna.
- WHEN eine Loan ohne LoanItems und ohne manuelle Datumsangabe erstellt wird.
- THEN besitzt die aktive Loan LoanDate "2026-08-19", ReturnDate null und keine LoanItems.

#### Scenario: Unbekannte Referenzen ablehnen

- GIVEN eine verfügbare Drone und eine bestehende StudentGroup.
- WHEN eine Loan mit einer unbekannten DroneId oder einer unbekannten StudentGroupId angefordert wird.
- THEN antwortet das Backend jeweils mit HTTP 404 und Problem-JSON.
- AND es werden weder Loan noch LoanItems gespeichert.

#### Scenario: Speicherfehler beim Erstellen verwirft die gesamte Loan

- GIVEN eine verfügbare Drone, eine bestehende StudentGroup und gültige Zubehörpositionen.
- WHEN während der Speicherung nach Beginn der Loan-Erstellung ein technischer Fehler auftritt.
- THEN bleiben nach erneutem Laden weder die neue Loan noch ihre LoanItems gespeichert und die Drone bleibt Available.
- AND die technische Störung wird nicht als fachlicher HTTP-409-Konflikt ausgegeben.

#### Scenario: Gelöschte Zuordnung ablehnen

- GIVEN die ausgewählte Drone oder StudentGroup wurde gelöscht.
- WHEN eine neue Loan mit dieser Id angefordert wird.
- THEN liefert die API HTTP 404 mit Problem-JSON und speichert keine Loan oder LoanItems.

### Requirement: REQ-005 – Keine doppelte Loan

Quelle: Seiten 6, 12–13 und 15.

Das System SHALL höchstens eine aktive Loan je Drone zulassen und jede weitere
Loan für eine bereits ausgeliehene Drone im Backend mit HTTP 409 und Problem-JSON ablehnen.

#### Scenario: Zweite aktive Loan ablehnen

- GIVEN „TELLO-07“ hat bereits eine aktive Loan an „Group 3“.
- WHEN eine andere bestehende StudentGroup dieselbe Drone ausleihen möchte.
- THEN wird die neue Loan mit HTTP 409 und Problem-JSON abgelehnt.
- AND es besteht weiterhin nur die ursprüngliche aktive Loan für „TELLO-07“.

#### Scenario: Gleichzeitige Versuche erhalten die Fachregel

- GIVEN „TELLO-07“ ist Available und zwei StudentGroups existieren.
- WHEN beide StudentGroups gleichzeitig mit gültigen Angaben versuchen, „TELLO-07“ auszuleihen und keine unabhängige technische Störung vorliegt.
- THEN gelingt genau ein Versuch und genau eine aktive Loan entsteht.
- AND der andere Versuch erhält HTTP 409 und Problem-JSON und hinterlässt weder Loan noch LoanItems.

Das zweite Szenario prüft dieselbe Fachregel auch bei konkurrierenden Aktionen;
es legt keinen technischen Sperrmechanismus fest.

#### Scenario: Löschen und Ausleihen konkurrieren

- GIVEN eine vorhandene Drone und StudentGroup ohne aktive Loan.
- WHEN eine Löschung eines der beiden Datensätze und eine Loan mit beiden gleichzeitig angefordert werden.
- THEN gewinnt genau eine Operation.
- AND bei erfolgreicher Löschung liefert die Loan-Anfrage HTTP 404.
- AND bei erfolgreicher Loan liefert die Löschung HTTP 409.
- AND keine aktive Loan verweist auf eine gelöschte Drone oder StudentGroup.

### Requirement: REQ-010 – Ausleihhistorie anzeigen

Quelle: Seiten 5–6, 12–13 und 17–18.

Das System SHALL zurückgegebene Loans mit ihren LoanItems dauerhaft aufbewahren
und als Historie anzeigen können. Eine Rückgabe SHALL keine Löschung auslösen.

#### Scenario: Historie nach Rückgabe und erneutem Laden anzeigen

- GIVEN eine Loan von „TELLO-07“ an „Group 3“ vom 19.08.2026 mit 4 Battery und 8 Propeller wurde am 20.08.2026 zurückgegeben.
- WHEN die gespeicherten Daten erneut geladen werden und die Historie angezeigt wird.
- THEN ist dieselbe Loan mit Status Returned, ihren Zuordnungen, LoanDate, ReturnDate und den unveränderten LoanItems weiterhin nachvollziehbar.

Die Anzeige dient der im Auftrag geforderten Nachvollziehbarkeit. Ein konkretes
Tabellenlayout, Filter oder Sortierungen sind nicht festgelegt.

#### Scenario: Historie nach Löschung und Neustart

- GIVEN eine zurückgegebene Loan mit LoanItems, deren Drone und StudentGroup gelöscht wurden.
- WHEN die Historie nach einem Neustart abgerufen wird.
- THEN bleiben die ursprünglichen Namen, Zuordnungen, beide Daten, Status und Zubehörmengen erhalten.
