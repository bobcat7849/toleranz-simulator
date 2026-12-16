# ADR-005: Metrik der Risikowarnungen — chronisches Toleranzlevel und zustandsbezogener Warnfaktor

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** C-005, FR-011, FR-012, FR-009

## Context

FR-012 nennt die „äquivalente Dosis" als Trigger der Eskalations-Warnung. Wörtlich genommen wäre die Warnung Dauer-An: Mit Kokains akuter Aufbau (2,0) und Gewicht (0,4) läge der volle Toleranzfaktor schon nach einer einzigen Dosis bei 1,8 und damit dauerhaft über der Schwelle 1,5 — die Warnung würde nichts mehr anzeigen. C-005 trennt ausdrücklich akute (in Session) und chronische (Tage–Wochen) Kinetik; „der Weg in die Dosis-Eskalation" ist ein chronischer Prozess. Der mit dem User abgenommene Prototyp nutzt daher den chronischen Toleranzfaktor und löste die Eskalations-Warnung erst nach etwa 7 bis 8 Tagen täglichem Konsum aus (nachgerechnet: mit den Kokain-Parametern überschreitet das chronische Level die Schwelle 1,5 nach der 8. täglichen Dosis). Für die Pause-Warnung benennt das Glossar den Vergleichszustand: „stärker wirkt als im gewohnten Zustand".

## Decision

Eskalations-Warnung (FR-012): ausgelöst, wenn das chronische Toleranzlevel (Eskalationsmaß ohne akute Session-Spitzen) die Profilschwelle überschreitet (Standard 1,5). Pause-Warnung (FR-011): ausgelöst, wenn der Warnfaktor die Profilschwelle überschreitet (Standard 1,25), mit Warnfaktor = Toleranzlevel bei der letzten Einnahme dieser Substanz / aktuelles Toleranzlevel. Die Kennzahl „äquivalente Dosis" (FR-008/FR-009) bleibt der volle Toleranzlevel; beide Größen werden benannt und unterschieden angezeigt, damit die Operationalisierung transparent bleibt.

## Consequences

- Beide Warnungen treffen die Intention der FRs; die Schwellen liegen je Substanzprofil und sind reine Daten (NFR-005).
- FR-012 ist enger operationalisiert als die wörtliche Lesart; Tests (Stage 3) prüfen die chronische Metrik, und die Anzeige nennt beide Größen getrennt, damit keine Anwender:in die Eskalationsschwelle mit der akuten Session-Toleranz verwechselt.
- **Alternatives considered:** Vollständiger Toleranzfaktor als Trigger (wörtliche Lesart — Warnung wäre nach einer Einzeldosis Kokain dauerhaft aktiv und bedeutungslos); gleitender Durchschnitt des Toleranzlevels über Tage (glättet zusätzlich, ist aber weniger erklärbar als die saubere chronische Komponente, die das Modell ohnehin führt).
