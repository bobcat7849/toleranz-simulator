# ADR-007: GitHub-Pages-Unterpfad mit ausschließlich relativen URLs

**Status:** Accepted
**Date:** 2026-12-16
**Requirements:** C-001

## Context

C-001 verlangt statisches Hosting auf GitHub Pages. Das Repo ist kein User-Pages-Repo, also dient GitHub Pages die Seite aus einem Unterpfad (`/toleranz-simulator/`) — absolute Pfade mit führendem `/` würden auf eine falsche Wurzel zeigen.

## Decision

GitHub Pages dient aus Branch `main` (Wurzel); alle Asset- und Link-URLs der App sind relativ (kein führendes `/`, kein Base-Tag nötig). Deployment ist ein gewöhnlicher Push auf `main`; kein Build-, Kopier- oder Konfigurationsschritt.

## Consequences

- Die Seite funktioniert unter dem Pages-Unterpfad, lokal über jeden statischen Server und später sogar unter einer Custom Domain, ohne URL-Anpassungen.
- Kein Deployment-Tooling; ein versehentlich absoluter Pfadeintrag wäre der einzige klassische Fehler — der Review prüft darauf.
- **Alternatives considered:** Build-Step, der URLs für den Unterpfad umschreibt (widerspricht ADR-001); User-Pages-Repo (falsche Ownership-Semantik für dieses Projekt).
