# ADR-001: Native ES-Module ohne Build-Tool und ohne Laufzeit-Abhängigkeiten

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** C-001, C-006, NFR-002

## Context

C-001 verlangt statisches Hosting ohne Backend auf GitHub Pages; C-006 die aktuellen zwei Versionen der vier großen Browser. Der Prototyp lief ohne jede Installation. Eine Build-Kette (Bundler, Framework) oder eine CDN-Library brächte Lieferketten- und Netzabhängigkeiten in eine App, deren Anwender:in sich auf Verfügbarkeit verlassen will; NFR-002 verbietet Netzverkehr nach dem Laden ohnehin.

## Decision

Die App besteht aus `index.html` plus nativen ES-Modulen (`<script type="module">`), direkt ohne Browserschritt ausgeliefert: kein Bundler, kein Framework, keine Laufzeit-Abhängigkeit — auch keine via CDN. Ein minimales `package.json` (nur `type: module` und der Test-Aufruf, keine Abhängigkeiten) dient allein dem lokalen Testlauf.

## Consequences

- Keine Lieferkette, kein Versionsdrift, keine Netzabhängigkeit nach dem Laden (NFR-002 trivial erfüllt); Deploy ist ein reiner Datei-Push (C-001).
- DOM-Arbeit ist Handarbeit; die Schale wird deshalb bewusst dünn über reinen Modulen gehalten (ADR-003).
- **Alternatives considered:** Vite + Framework (schnelleres UI-Erstellen, aber Build-Tool und Node-Toolchain für jede Änderung — widerspricht dem statisch-ohne-Installation-Ansatz); Chart-Renderer via CDN (siehe ADR-002, abgelehnt).
