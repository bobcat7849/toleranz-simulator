# ADR-004: Fester Zeitschritt von 15 Minuten; Dezimierung nur fürs Rendering

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** NFR-001, C-005

## Context

NFR-001 begrenzt Berechnung plus Anzeige eines 8-Wochen-Verlaufs mit bis zu 200 Einnahmen auf 1 Sekunde. Die kürzeste relevante Kinetik im Profilumfang ist Kokains Wirk-Halbwertszeit von 0,75 h — der Schritt muss deutlich darunter liegen. Der Prototyp rechnete mit 0,25 h und bestand alle 9 Plausibilitäts-Checks.

## Decision

Die Simulation rechnet fix mit 0,25 h (15 Minuten); 8 Wochen ergeben 5.376 Schritte. Nur fürs Rendering dezimiert der Kurven-Renderer jede Serie auf höchstens ~1.500 Punkte (gleichmäßige Auswahl), damit das SVG auch auf Mobilgeräten flüssig bleibt; die Berechnung selbst behält volle Auflösung.

## Consequences

- Deterministisch, einfach, schnell: Berechnung liegt weit unter 100 ms, NFR-001 hält mit großem Spielraum.
- käme eine künftige Substanz mit Kinetik unter ~1 Stunde hinzu, müsste der Schritt verkleinert und die Performance neu gemessen werden.
- **Alternatives considered:** Ereignisgesteuerte Integration zwischen Einnahmen (exakter und schneller, aber komplexer und für die geforderte Genauigkeit unnötig); variabler Schritt fein nach Einnahme, grob danach (dieselbe Genauigkeit wie der feste Schritt, mehr Komplexität ohne messbaren Nutzen).
