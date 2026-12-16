# ADR-003: Simulationskern als reines, DOM-freies Modul; Substanzprofile als Daten

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** NFR-005, NFR-001, C-005

## Context

Das Zwei-Komponenten-Modell (akut + chronisch, Cross-Toleranz innerhalb der Stimulanzien, getrennte Verläufe je Substanzklasse) ist im Prototyp bereits DOM-frei validiert (9/9 Checks). NFR-005 verlangt, dass ein neues Substanzprofil reine Datenstruktur bleibt; der Designauftrag nennt den Kern ausdrücklich als hebbare, überführbare Einheit, deren Parameterwerte später noch Literatur-Feintuning brauchen.

## Decision

Der Simulationskern wird als eigenes ES-Modul überführt, das nur Daten hineinnimmt und nur Daten herausgibt: Substanzprofile (inkl. Warnschwellen) als Argument, Verlauf (Einzeldosen, Wiederholungsmuster, Horizont) als Argument; Ergebnis Kurve, Kennzahlen und Warnungsdaten. Kein DOM-, Storage- oder Sprachbezug im Kern: Warnungen liefert er als Datenobjekte, deutschen Text formatiert allein die App-Schale. Ein neues Profil ist ein Datenobjekt, ohne Änderung der Kernlogik.

## Consequences

- Der Kern läuft und testet in Node ohne Browser (Haupt-Test-Seam, ADR-008), ist in andere Apps hebbar, und das Literatur-Feintuning wird zur reinen Datenänderung.
- Anzeigeformate (deutsche Zahlen, Einheiten) liegen komplett in der Schale — bewusste Verdopplung der Verantwortung.
- **Alternatives considered:** Logik in die UI integriert wie im Prototyp (schnell, aber untestbar ohne Browser und nicht hebbar); Warnschwellen im UI-Code belassen (widerspricht FR-011/FR-012 „je Substanzprofil" und NFR-005).
