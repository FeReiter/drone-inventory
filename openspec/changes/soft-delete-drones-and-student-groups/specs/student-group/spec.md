## ADDED Requirements

### Requirement: REQ-012 – StudentGroup löschen

Das System SHALL eine bekannte StudentGroup ohne aktive Loan auf Wunsch per Soft Delete entfernen. Die Id und geschichtlichen Zuordnungen SHALL erhalten bleiben.

#### Scenario: Bekannte StudentGroup ohne aktive Loan löschen

- GIVEN eine bekannte StudentGroup ohne aktive Loan, gegebenenfalls mit zurückgegebenen Loans.
- WHEN ihre Löschung angefordert wird.
- THEN antwortet die API mit HTTP 204 und die StudentGroup verschwindet aus der normalen Liste und der Ausleihoption.

#### Scenario: Aktive Loan verhindert die Löschung

- GIVEN mindestens eine aktive Loan für diese StudentGroup.
- WHEN ihre Löschung angefordert wird.
- THEN liefert die API HTTP 409 mit Problem-JSON und die StudentGroup bleibt sichtbar.

#### Scenario: Unbekannte Id löschen

- GIVEN eine Id ohne zugehörige StudentGroup.
- WHEN die Löschung angefordert wird.
- THEN liefert die API HTTP 404 mit Problem-JSON.

#### Scenario: Löschung wiederholen

- GIVEN eine bereits per Soft Delete entfernte StudentGroup.
- WHEN ihre Löschung mit derselben Id wiederholt wird.
- THEN antwortet die API erneut mit HTTP 204 und der gespeicherte Zustand bleibt erhalten.
