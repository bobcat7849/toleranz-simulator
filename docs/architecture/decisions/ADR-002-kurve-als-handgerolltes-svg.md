# ADR-002: Kurve als handgerolltes SVG statt Chart-Library

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** NFR-001, NFR-003, C-001

## Context

FR-007 verlangt Wirkspiegel und Toleranzlevel als Kurve. NFR-001 setzt dem gesamten Weg — Berechnung plus Anzeige — 1 Sekunde für 8 Wochen mit 200 Einnahmen; NFR-003 Bedienbarkeit ab 320 px. ADR-001 schließt Bundler aus; eine Chart-Library bliebe als CDN-Ladung oder als mitgelagerte Bundle-Datei.

## Decision

Der Kurven-Renderer ist eigener, handgerollter Code als reine Funktion: Kurvenpunkte (bereits dezimiert, ADR-004) plus Zielbreite → SVG-Markup als String, das die Schale nur noch einhängt. Responsiv über `viewBox` (320 px bis Desktop), Achsen deutsch (Tage; getrennte Y-Achsen links Wirkspiegel, rechts Toleranzlevel, ×-Faktoren), Legende als Text, Linien zusätzlich über Strichlierung unterschieden.

## Consequences

- Keine Abhängigkeit, volle Kontrolle über deutsche Achsen, Warnmarken und aria-Beschriftung; als reine Funktion ohne DOM in Node testbar; scharf auf Retina.
- Eigenaufwand von grob einer Bildschirmseite Code; Zoom/Pan/Tooltips gibt es nicht gratis — kein Bedarf aus den Anforderungen.
- **Alternatives considered:** Chart.js oder uPlot via CDN (wenig eigener Code, aber Netzabhängigkeit beim Laden, ~200 KB Overhead und Anpassungsaufwand für deutsche Achsen/Dezimierung trotzdem nötig); Canvas wie im Prototyp (funktioniert, aber keine DOM-testierbare Struktur, Zugänglichkeit schwächer).
