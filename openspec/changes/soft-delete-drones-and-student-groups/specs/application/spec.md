## ADDED Requirements

### Requirement: Löschen in der deutschen Bedienoberfläche

Die Bedienoberfläche SHALL für Drones und StudentGroups eine sichtbare Aktion zum Löschen bereitstellen, eine Bestätigung verlangen und das Ergebnis auf Deutsch anzeigen.

#### Scenario: Löschung abbrechen

- GIVEN eine sichtbare Drone oder StudentGroup.
- WHEN die Löschaktion gestartet und der Bestätigungsdialog abgebrochen wird.
- THEN bleibt der Datensatz unverändert sichtbar und es erfolgt keine Löschanfrage.

#### Scenario: Löschung bestätigen und Listen aktualisieren

- GIVEN eine Drone oder StudentGroup ohne aktive Loan.
- WHEN die Löschaktion bestätigt und erfolgreich abgeschlossen wird.
- THEN erscheint eine deutsche Erfolgsmeldung.
- AND die Liste und Ausleihoptionen enthalten den Datensatz nicht mehr.
- AND frühere Loans bleiben in der Historie sichtbar.

#### Scenario: Fehlgeschlagene Löschung anzeigen

- GIVEN eine Löschung schlägt fehl.
- WHEN die API einen Fehler zurückgibt.
- THEN erscheint eine verständliche deutsche Fehlermeldung. Bei HTTP 409 bleibt der Datensatz sichtbar.
