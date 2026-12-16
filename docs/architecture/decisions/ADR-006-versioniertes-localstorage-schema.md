# ADR-006: Versioniertes localStorage-Schema mit injizierbarem Backend

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** NFR-002, FR-015, FR-005

## Context

FR-015 verlangt lokales Speichern der Eingaben mit vollständigem Löschen; NFR-002, dass Verlaufsdaten nur im Browser liegen. Der Verlauf umfasst Einzeldosen, Wiederholungsmuster und den Beobachtungshorizont (FR-005) — das Schema muss alle drei umfassen, sonst müsste es bei Einführung der Muster migriert werden.

## Decision

Ein localStorage-Schlüssel mit versioniertem Schema: `{version: 2, verlauf: {einzeldosen, muster, horizont}}` (Muster ohne `start`; Intervall kanonisch in Stunden) — nur relative Mengen und relative Zeiten, nichts Absolutes (C-002). Gespeichert wird bei jeder Änderung; geladen beim Start. „Alle Daten löschen" fragt kurz nach und entfernt den Schlüssel vollständig. Das Speicher-Modul bekommt das Storage-Backend injiziert statt es selbst zu greifen.

## Consequences

- Reload verliert nichts; Version 2 führt Muster aus Version 1 mit `start = 0` zusammen (Intervall bleibt Stunden), das Versionsfeld sichert künftige Migrationen.
- Durch das injizierbare Backend ist das Speicher-Modul in Node mit einem Fake testbar (ADR-008).
- Schema-Änderungen brauchen künftig Migrationscode (erst ab `version > 1` relevant).
- **Alternatives considered:** Je Eintragsart ein eigener Schlüssel (feinkörniger, aber Löschung und Konsistenz werden komplexer); Speichern nur auf Knopfdruck (weniger robust gegen versehentliches Schließen der Seite).
