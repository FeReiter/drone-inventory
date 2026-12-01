## ADDED Requirements

### Requirement: REQ-011 – Drone löschen

Das System SHALL eine bekannte Drone ohne aktive Loan auf Wunsch per Soft Delete entfernen. Die Id und geschichtlichen Zuordnungen SHALL erhalten bleiben.

#### Scenario: Bekannte Drone ohne aktive Loan löschen

- GIVEN eine bekannte Drone ohne aktive Loan, gegebenenfalls mit zurückgegebenen Loans.
- WHEN ihre Löschung angefordert wird.
- THEN antwortet die API mit HTTP 204 und die Drone verschwindet aus der normalen Liste und der Ausleihoption.

#### Scenario: Aktive Loan verhindert die Löschung

- GIVEN mindestens eine aktive Loan für diese Drone.
- WHEN ihre Löschung angefordert wird.
- THEN liefert die API HTTP 409 mit Problem-JSON und die Drone bleibt sichtbar.

#### Scenario: Unbekannte Id löschen

- GIVEN eine Id ohne zugehörige Drone.
- WHEN die Löschung angefordert wird.
- THEN liefert die API HTTP 404 mit Problem-JSON.

#### Scenario: Löschung wiederholen

- GIVEN eine bereits per Soft Delete entfernte Drone.
- WHEN ihre Löschung mit derselben Id wiederholt wird.
- THEN antwortet die API erneut mit HTTP 204 und der gespeicherte Zustand bleibt erhalten.
