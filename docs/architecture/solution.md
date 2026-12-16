# Lösungsentwurf — Toleranz-Simulator

Stage-2-Design (Solution Design) zu Issue #1 „Simulator: äquivalente Dosis unter Toleranzentwicklung".
Anforderungskatalog: `docs/requirements.md` (FR-001–FR-015, NFR-001–NFR-005, C-001–C-006).
Entscheidungen im Detail: `docs/architecture/decisions/ADR-001` bis `ADR-008`.
Validierte Modellgrundlage: Prototyp auf Branch `prototype/toleranzmodell` (9/9 Plausibilitäts-Checks, mit dem User abgenommen).

## Problemstellung

Die Anforderungen sind geklärt (Stage 1). Offen ist, wie die App gebaut wird: wie das validierte Prototyp-Modell in produktionsfähige Module überführt wird, wie Kurve, Eingaben und Speicherung ohne Build-Tool und ohne Backend auf GitHub Pages funktionieren, und an welchen Schneisen (Seams) automatisiert getestet werden kann.

## Lösung

Eine statische, deutsche Single-Page-App aus nativen ES-Modulen — kein Build-Tool, keine Laufzeit-Abhängigkeit (ADR-001). Das Zwei-Komponenten-Toleranzmodell des Prototyps wird als reines, DOM-freies Simulationsmodul überführt; Substanzprofile sind reine Daten inklusive Warnschwellen (ADR-003). Die App-Schale setzt einen Verlauf aus Einzeldosen und Wiederholungsmustern zusammen, simuliert live bei jeder Eingabe und zeigt Kennzahlen, die Kurve als handgerolltes SVG (ADR-002) und die beiden Risikowarnungen. Eingaben liegen versioniert im localStorage, ein Knopf löscht alles (ADR-006). Deployment ist ein Push auf `main`; GitHub Pages dient die Seite aus dem Repo-Unterpfad (ADR-007). Simuliert wird mit festem 15-Minuten-Schritt (ADR-004).

## User Stories

Die 15 User Stories des Katalogs (FR-001–FR-015) werden vollständig abgedeckt; die Zuordnung je Ticket steht in der Traceability-Tabelle unten. Design-relevante Zusatzstories:

1. Als Anwender:in möchte ich bei jeder Eingabe sofort sehen, was sie bewirkt (Live-Simulation ohne Start-Knopf), damit ich ohne Umwege experimentieren kann.
2. Als Anwender:in möchte ich die Kurve auch auf dem Handy ohne horizontales Scrollen lesen (NFR-003 im Kurventicket).
3. Als Anwender:in möchte ich erkennen können, welche Modellparameter die Simulation treiben (FR-014 aus denselben Profildaten, die die Simulation nutzt).

## Implementierungsentscheidungen

### Module (Schichten)

| Modul | Verantwortung | Test |
|---|---|---|
| Substanzprofile (Daten) | Parameter je Substanz inkl. Warnschwellen; reine Daten, kein Code (NFR-005) | node |
| Simulationskern | Verlauf → Kurve, Kennzahlen, Warnungsdaten; DOM-frei; Profile als Argument | node (Haupt-Seam) |
| Kurven-Renderer | Kurvenpunkte → SVG-Markup; reine Funktion, keine DOM-Zugriffe | node |
| Speicher-Modul | Verlauf ↔ localStorage, versioniert; Backend injizierbar | node (Fake-Backend) |
| App-Schale (UI) | Deutsch, Formulare, Live-Simulation, rendert Kennzahlen/Warnungen/Kurve; bewusst dünn über den Modulen | manuelle Prüfliste |

### Simulationskern (aus dem Prototyp überführt)

Zustand je Substanz: Toleranz-Pools `{akut, chronisch}` und relative `wirkung`; je Verlauf: `zeit`, `klasse`, `referenz` (Toleranzlevel bei letzter Einnahme je Substanz). Formeln unverändert aus dem Prototyp:

```
Toleranzlevel(s)     = (1 + g_akut·Σ_s' f(s,s')·akut(s')) · (1 + g_chronisch·Σ_s' f(s,s')·chronisch(s'))
                       f(s,s)=1; f(s,s')=Cross-Faktor aus Profil (0 ohne Cross-Toleranz)
Einnahme(s,menge)    : wirkung(s) += menge/Toleranzlevel(s) [davor];
                       akut(s) += menge·aufbau_akut; chronisch(s) += menge·aufbau_chronisch
Zerfall je Schritt Δt: akut *= 2^(−Δt/hw_akut); chronisch *= 2^(−Δt/hw_chronisch); wirkung *= 2^(−Δt/wirkungHW)
Wirkspiegel          = Σ_s wirkung(s)
Äquivalente Dosis(s) = Toleranzlevel(s)            [Referenz: Wirkung 1,0 zu Simulationsbeginn — FR-009, OQ-003]
Eskalationsmaß(s)    = 1 + g_chronisch·Σ_s' f(s,s')·chronisch(s')   [ohne akute Session-Spitzen]
Warnfaktor(s)        = Toleranzlevel(s, letzte Einnahme von s) / Toleranzlevel(s, jetzt)
```

Einzige Verfeinerung gegenüber dem Prototyp: der Warnfaktor bezieht sich je Substanz auf deren letzte Einnahme (der Prototyp speicherte eine globale Referenz) — bei Stimulanzien-Mischverläufen korrekter. Der Kern liefert Warnungen als Datenobjekte `{typ, substanz, wert, schwelle}` (`typ`: eskalation | pause); deutschen Text formatiert nur die App-Schale. Kennzahlen und Warnungen gelten für das Ende des simulierten Verlaufs (Horizont-Ende = „heute").

### Substanzprofile als Daten

```
{ klasse: "stimulanz" | "psychedelikum", wirkungHW,
  akut: {hw, aufbau, gewicht}, chronisch: {hw, aufbau, gewicht},
  cross: {"<substanz>": 0..1},
  warnSchwellen: {eskalation: 1.5, pause: 1.25} }
```

Neu gegenüber dem Prototyp: die Warnschwellen wandern aus der UI in das Profil (FR-011/FR-012 nennen sie ausdrücklich je Substanzprofil). Umfang v1: genau Kokain, Amphetamin, LSD (C-004). Die Demo-Werte des Prototyps sind Startwerte; Literatur-Feintuning ist eigenes Ticket, rein datenseitig (C-005, NFR-005).

### Eingabemodell „Verlauf"

```
Verlauf = { einzeldosen: [{substanz, menge, zeitpunkt h ab Start}],
            muster:      [{substanz, menge, intervall h, dauer d}],   // beginnt bei Simulationsbeginn (0 h)
            horizont h }   // Standard 14 Tage über das letzte Ereignis
```

Zeitpunkte sind relativ zum Simulationsbeginn (UI bei Einzeldosen: Tage + Stunden). Muster beginnen bei Simulationsbeginn (UI ohne Startfelder; FR-005) und werden vom Kern beim Simulieren zu Einnahmen aufgelöst. Die Intervall-Eingabe ist in Stunden oder Tagen wählbar; gespeichert und gerechnet wird stets in Stunden. Eine Konsumpause braucht keine eigene Eingabeart: sie entsteht aus den Zeitabständen der Einträge plus Beobachtungshorizont (FR-010). Die Substanzklasse legt die erste Einnahme fest; Einträge der anderen Klasse lehnt der Kern als Fehlergebnis ab (FR-002), die Schale zeigt den deutschen Grund.

### Kennzahlen und Warnungen (ADR-005)

Eskalations-Warnung: Eskalationsmaß ≥ `warnSchwellen.eskalation` (Standard 1,5) — bewusst das chronische Toleranzlevel, denn die akute Komponente allein läge nach einer einzigen Kokain-Dosis über der Schwelle und machte die Warnung zur Dauermeldung. Pause-Warnung: Warnfaktor ≥ `warnSchwellen.pause` (Standard 1,25). Beide Schwellen je Substanzprofil. Die Kennzahl „äquivalente Dosis" (FR-008/FR-009) bleibt der volle Toleranzlevel — beide Größen werden benannt und unterschieden angezeigt.

### Kurve

SVG aus eigener Hand (ADR-002): Wirkspiegel durchgezogen, Toleranzlevel je genommener Substanz gestrichelt; X-Achse in Tagen, getrennte Y-Achsen in ×-Faktoren (links Wirkspiegel, rechts Toleranzlevel); Legende als Text. Für die Anzeige werden Serien auf höchstens ~1.500 Punkte dezimiert (ADR-004), damit NFR-001 (8 Wochen, 200 Einnahmen, < 1 s inkl. Anzeige) hält.

### Speicherung (ADR-006)

Ein localStorage-Schlüssel, versioniert:

```
{ "version": 2,
  "verlauf": { einzeldosen: [...], muster: [...], horizont: 336 } }
```

Speichern bei jeder Änderung; Laden beim Start; „Alle Daten löschen" mit Bestätigung entfernt den Schlüssel vollständig. Es liegt nur das Verlauf-Schema im Speicher — relative Mengen, nichts Absolutes (C-002), keine personenbezogenen Zusatzdaten.

### Deployment (ADR-007)

GitHub Pages aus Branch `main`, Wurzel: `https://<user>.github.io/toleranz-simulator/`. Alle Asset- und Link-URLs relativ (kein führendes `/`), keine absoluten Pfade, keine CDNs.

### Zeitschritt

Fix 0,25 h (15 Minuten; ADR-004): kürzeste relevante Kinetik ist Kokains Wirk-Halbwertszeit 0,75 h — der Schritt bleibt unter einem Drittel davon. 8 Wochen ergeben 5.376 Schritte; die Berechnung liegt weit unter 100 ms.

## Testentscheidungen

- Guter Test prüft externes Verhalten der Module (Kinetik-Eigenschaften laut C-005), nie Interna oder shipped Datenwerte.
- Ein automatisierter Seam: die reinen Module in Node mit `node --test` — Simulationskern, Kurven-Renderer (SVG als String), Speicher-Modul (Fake-Backend). Vorlage sind die 9 Plausibilitäts-Checks des Prototyps.
- Kinetik-Assertions in Bereichen laut C-005, nicht exakte Demo-Konstanten: das Feintuning-Ticket dreht nur an Profildaten und darf keine Tests brechen.
- Die DOM-Schale bleibt dünn und wird je Ticket mit einer deutschsprachigen manuellen Prüfliste auf der geöffneten/deployten Seite geprüft; die NFR-Endmessungen (Zeit, Kontrast, 320 px) laufen im Release-Ticket.
- Kein Test-Setup, keine Dev-Abhängigkeiten (ADR-008).

## Out of Scope

- Absolute Mengen in mg und jede Dosierungs- oder Konsumanleitung (C-002).
- Mischkonsum-Warnung über Klassengrenzen (bewusst mit dem User entschieden; FR-002 lehnt stattdessen ab).
- Start-Toleranzlevel-Eingabe: Referenz bleibt der wirkstoff-naive Simulationsbeginn (OQ-003-Annahme, so formuliert in FR-009).
- Geführte Szenarien: Prototyp-Validierungswerkzeug, keine Anforderung der App.
- Weitere Substanzen oder Substanzklassen über Kokain, Amphetamin, LSD hinaus (C-004).
- Offline-Nutzung nach dem ersten Laden, Chart-Zoom/Pan/Tooltips, CI-Automatisierung (jeweils spätere Ausbaustufen).

## Weitere Anmerkungen

- Die Annahmen aus OQ-001 (Zielbrowser = C-006), OQ-002 (eine Rolle Anwender:in) und OQ-003 (naiver Referenzbeginn) gelten unverändert weiter; keine ist blockend.
- Der Prototyp bleibt auf seinem Branch als Referenz; Produktionscode entsteht getrennt von ihm.
- Parameter-Feintuning mit Literatur ist eigenes Ticket und datenseitig rückwärtskompatibel zu allen Tests.

## Traceability

| Anforderung | Tickets |
|---|---|
| FR-001, FR-003, FR-004 | [#1.2] |
| FR-002 | [#1.1], [#1.2], [#1.4] |
| FR-005 | [#1.1] (Auflösung), [#1.4] (Erfassung), [#1.7] (Persistenz) |
| FR-006, FR-008 | [#1.1], [#1.2] |
| FR-007 | [#1.3] |
| FR-009 | [#1.1] (Berechnung), [#1.2] (Anzeige) |
| FR-010 | [#1.1], [#1.2] |
| FR-011, FR-012 | [#1.1] (Metriken), [#1.5] (Anzeige) |
| FR-013 | [#1.1] |
| FR-014 | [#1.6] |
| FR-015 | [#1.7] |
| NFR-001 | [#1.1] (Berechnung), [#1.3] (Anzeige), [#1.4], [#1.9] (Messung) |
| NFR-002 | [#1.2], [#1.7], [#1.9] |
| NFR-003 | [#1.2] (Grundlayout), [#1.3], [#1.6], [#1.9] (komplett) |
| NFR-004 | [#1.3] (Legende), [#1.5] (Warnungen), [#1.9] |
| NFR-005 | [#1.1], [#1.6], [#1.8] |
| C-001 | [#1.2] (Pages), [#1.9] |
| C-002, C-003 | [#1.2], [#1.9] |
| C-004 | [#1.1] |
| C-005 | [#1.1], [#1.8], [#1.9] |
| C-006 | [#1.9] (Matrix) |
