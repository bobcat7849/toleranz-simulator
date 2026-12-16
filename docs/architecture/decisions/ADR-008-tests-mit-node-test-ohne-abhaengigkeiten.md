# ADR-008: Tests mit node --test ohne Abhängigkeiten; DOM-Schale manuell

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** C-001, NFR-001

## Context

ADR-001 schließt Build-Tool und Abhängigkeiten aus; ADR-002, ADR-003 und ADR-006 machen Kern, Kurven-Renderer und Speicher-Modul zu reinen, DOM-freien Einheiten. Für sie lohnt sich automatisierte Prüfung; für die dünne DOM-Schale gäbe es nur Browser-Automatisierung — ein Abhängigkeits- und Wartungsapparat, den dieses Projekt nicht tragen will. Vorlage für aussagekräftige Tests existiert bereits: die 9 Plausibilitäts-Checks des Prototyps.

## Decision

Automatisierte Tests laufen mit dem eingebauten `node --test` gegen die reinen Module — keine Dev-Abhängigkeit, kein Setup. Die Kinetik-Tests prüfen Eigenschaften laut C-005 in Bereichen (nicht exakte Demo-Konstanten), damit das Literatur-Feintuning der Profildaten keine Tests bricht. Die DOM-Schale wird je Ticket mit einer deutschsprachigen manuellen Prüfliste auf der geöffneten oder deployten Seite geprüft; die NFR-Endmessungen (Zeit, Kontrast, 320 px) laufen gebündelt im Release-Ticket.

## Consequences

- `node --test` läuft überall sofort, auch ohne Installation; der Perf-Fall von NFR-001 (8 Wochen, 200 Einnahmen) ist als automatisierter Test im Kern messbar.
- Keine UI-Automatisierung: Regressionen in der Schale fallen erst manuell auf — die Schale bleibt deshalb bewusst dünn (Logik liegt in den getesteten Modulen).
- **Alternatives considered:** Vitest (komfortabel, aber Dev-Abhängigkeit und Node-Toolchain); Playwright für die Schale (echte Abdeckung, aber Browser-Binary-Abhängigkeiten und Wartungsaufwand, der zum Projektumfang außer Verhältnis steht).
