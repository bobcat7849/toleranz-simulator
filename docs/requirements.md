# Anforderungen — Toleranz-Simulator

Harm-Reduction-Simulator für Kokain, Amphetamin und LSD als statische Web-App (GitHub Pages, Deutsch). Er zeigt in
relativen Mengen, wie Wirkspiegel und Toleranz über Zeit zusammenhängen, und macht Risiken sichtbar: die
Dosis-Eskalation bei regelmäßigem Konsum und das Überdosierungs-Risiko der gewohnten Dosis nach einer Konsumpause.
Rolle: die Anwender:in (siehe Glossar).

## Funktionale Anforderungen (FR)

| ID | Titel | User Story | Priorität | Status |
|----|-------|------------|-----------|--------|
| FR-001 | Substanz wählen | Als Anwender:in möchte ich Kokain, Amphetamin oder LSD als Substanz meines Verlaufs wählen, damit die Simulation mit der passenden Pharmakologie rechnet. | Hoch | Offen |
| FR-002 | Verlauf je Substanzklasse | Als Anwender:in möchte ich, dass mein Verlauf genau eine Substanzklasse umfasst (Stimulanzien oder Psychedelika) und Einnahmen der anderen Klasse abgelehnt werden, damit der Simulator Mischkonsum über Klassengrenzen nicht als simulierbar darstellt. | Hoch | Offen |
| FR-003 | Gewohnte Dosis als Referenz | Als Anwender:in möchte ich meine gewohnte Dosis als Referenzmenge (Faktor 1,0) festlegen, damit alle Mengen als relative Vielfache meiner gewohnten Dosis eingegeben werden. | Hoch | Offen |
| FR-004 | Einzeldosen erfassen | Als Anwender:in möchte ich einzelne Einnahmen mit Zeitpunkt, Substanz und relativer Menge in den Verlauf eintragen, damit ich realen Konsum nachbilden kann. | Hoch | Offen |
| FR-005 | Wiederholungsmuster erfassen | Als Anwender:in möchte ich regelmäßigen Konsum als Wiederholungsmuster (Substanz, relative Menge, Intervall in Stunden oder Tagen wählbar, Dauer) ab Simulationsbeginn in den Verlauf einfügen, damit ich Wochen-Verläufe ohne viele Einzeleinträge simulieren kann. | Hoch | Offen |
| FR-006 | Verlauf simulieren | Als Anwender:in möchte ich, dass die App Wirkspiegel und Toleranzlevel über die Zeit simuliert — mit akuter Toleranz (Stunden-Kinetik) und chronischer Toleranz (Tage–Wochen-Kinetik) je Substanzprofil —, damit ich sehe, wie Toleranz entsteht, wirkt und abgebaut wird. | Hoch | Offen |
| FR-007 | Kurve mit getrennten Achsen anzeigen | Als Anwender:in möchte ich Wirkspiegel und Toleranzlevel als Kurve über die Zeit mit getrennten Y-Achsen sehen (links Wirkspiegel, rechts Toleranzlevel), damit ich beide trotz unterschiedlicher Größenordnung ablesen kann. | Hoch | Offen |
| FR-008 | Kennzahlen anzeigen | Als Anwender:in möchte ich Kennzahlen zum simulierten Zustand sehen (Toleranzlevel, äquivalente Dosis, Warnfaktor, Zeit seit letzter Einnahme), damit ich meinen Zustand in Zahlen fasse. | Hoch | Offen |
| FR-009 | Äquivalente Dosis berechnen | Als Anwender:in möchte ich die äquivalente Dosis für den heutigen simulierten Zustand berechnet bekommen, damit ich sehe, wie viel mehr unter Toleranz nötig wäre — und warum Dosiserhöhung gefährlich ist. | Hoch | Offen |
| FR-010 | Konsumpause simulieren | Als Anwender:in möchte ich eine Konsumpause im Verlauf simulieren (Zeitspanne ohne Einnahmen), damit ich den Toleranzabbau über Zeit verfolge. | Hoch | Offen |
| FR-011 | Risikowarnung nach Konsumpause | Als Anwender:in möchte ich gewarnt werden, sobald die gewohnte Dosis nach einer Konsumpause um mehr als die Warnschwelle stärker wirkt, damit ich das Überdosierungs-Risiko der alten gewohnten Dosis erkenne. | Hoch | Offen |
| FR-012 | Risikowarnung Dosis-Eskalation | Als Anwender:in möchte ich gewarnt werden, sobald die äquivalente Dosis die Warnschwelle des Substanzprofils überschreitet (Standard 1,5), damit der Weg in die Dosis-Eskalation sichtbar wird. | Hoch | Offen |
| FR-013 | Cross-Toleranz simulieren | Als Anwender:in möchte ich innerhalb eines Stimulanzien-Verlaufs Kokain und Amphetamin kombinieren, damit die partielle Cross-Toleranz zwischen beiden realistisch in die Simulation eingeht. | Hoch | Offen |
| FR-014 | Substanzprofil einsehen | Als Anwender:in möchte ich die Parameter des gewählten Substanzprofils einsehen (Wirk-Kinetik, akute und chronische Toleranz-Kinetik, Cross-Toleranz-Faktoren, Warnschwellen), damit die Simulation nachvollziehbar bleibt. | Mittel | Offen |
| FR-015 | Eingaben lokal speichern und löschen | Als Anwender:in möchte ich meine Eingaben im Browser gespeichert bekommen (localStorage) und per Knopf vollständig löschen können, damit ich bei einem Reload nicht alles neu eingebe und meine Daten jederzeit selbst entferne. | Mittel | Offen |

## Nicht-funktionale Anforderungen (NFR)

| ID | Titel | Anforderung | Kategorie | Priorität | Status |
|----|-------|-------------|-----------|-----------|--------|
| NFR-001 | Simulationsgeschwindigkeit | Eine Simulation eines 8-Wochen-Verlaufs mit bis zu 200 Einnahmen ist in unter 1 Sekunde berechnet und angezeigt (Desktop-Browser). | Performance | Hoch | Offen |
| NFR-002 | Daten bleiben im Browser | Nach dem vollständigen Laden der Seite sendet die App keine Verlaufsdaten mehr über das Netzwerk; Eingaben liegen ausschließlich lokal im Browser (localStorage). | Sicherheit | Hoch | Offen |
| NFR-003 | Mobil bedienbar | Alle Funktionen sind bei einer Viewport-Breite ab 320 px ohne horizontales Scrollen bedienbar. | Benutzbarkeit | Mittel | Offen |
| NFR-004 | Warnungen barrierefrei erkennbar | Jede Risikowarnung steht als Text mit einem Kontrastverhältnis von mindestens 4,5:1 zum Hintergrund und ist nicht allein farblich markiert (WCAG 2.1 AA). | Benutzbarkeit | Mittel | Offen |
| NFR-005 | Substanzprofile als Daten | Ein neues Substanzprofil ist als reine Datenstruktur hinzufügbar, ohne die Simulationslogik zu ändern. | Wartbarkeit | Mittel | Offen |

## Constraints (C)

| ID | Titel | Constraint | Kategorie | Priorität | Status |
|----|-------|------------|-----------|-----------|--------|
| C-001 | Statisches Hosting | Die App wird als statische Website ohne Backend auf GitHub Pages deployt. | Technisch | Hoch | Offen |
| C-002 | Keine absoluten Mengen | Der Simulator rechnet ausschließlich mit relativen Mengen (Vielfache der gewohnten Dosis); er zeigt keine absoluten mg-Dosen und gibt keine Dosierungs- oder Konsumanleitung. | Fachlich | Hoch | Offen |
| C-003 | Sprache Deutsch | Benutzeroberfläche und Dokumentation sind vollständig auf Deutsch. | Fachlich | Hoch | Offen |
| C-004 | Substanzumfang v1 | Diese Version umfasst genau Kokain, Amphetamin und LSD. | Fachlich | Hoch | Offen |
| C-005 | Pharmakologie-Kinetik | Die Substanzprofile bilden die dokumentierte Kinetik ab: LSD — chronische Toleranz mit Halbwertszeit ca. 2–3 Tagen und praktischer Erholung nach 1–2 Wochen; Kokain und Amphetamin — akute Toleranz innerhalb einer Session plus chronischer Aufbau. | Technisch | Hoch | Offen |
| C-006 | Zielbrowser | Unterstützt werden die aktuellen zwei Versionen von Chrome, Firefox, Safari und Edge (Desktop und mobil). | Technisch | Hoch | Offen |
