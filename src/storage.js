// Versioniertes Speichern des Verlaufs im Browser (ADR-006).
// Das Storage-Backend wird injiziert und ist in Node mit einem Fake testbar.

export const SCHLUESSEL = 'toleranz-simulator.verlauf';
export const VERSION = 1;
const STANDARD_HORIZONT = 14 * 24;

export function leererVerlauf() {
  return { einzeldosen: [], muster: [], horizont: STANDARD_HORIZONT };
}

function normalisiereEinzeldose(d) {
  return {
    substanz: d.substanz,
    menge: d.menge,
    zeitpunkt: d.zeitpunkt
  };
}

function normalisiereMuster(m) {
  return {
    substanz: m.substanz,
    menge: m.menge,
    intervall: m.intervall,
    dauer: m.dauer,
    start: Number.isFinite(m.start) ? m.start : 0
  };
}

export function normalisiereVerlauf(verlauf) {
  const v = verlauf || {};
  return {
    einzeldosen: Array.isArray(v.einzeldosen) ? v.einzeldosen.map(normalisiereEinzeldose) : [],
    muster: Array.isArray(v.muster) ? v.muster.map(normalisiereMuster) : [],
    horizont: Number.isFinite(v.horizont) ? v.horizont : STANDARD_HORIZONT
  };
}

function gueltigeEinzeldose(d) {
  return d && typeof d === 'object' && !Array.isArray(d) &&
    typeof d.substanz === 'string' &&
    Number.isFinite(d.menge) && Number.isFinite(d.zeitpunkt);
}

function gueltigesMuster(m) {
  return m && typeof m === 'object' && !Array.isArray(m) &&
    typeof m.substanz === 'string' &&
    Number.isFinite(m.menge) && Number.isFinite(m.intervall) && Number.isFinite(m.dauer) &&
    (m.start === undefined || Number.isFinite(m.start));
}

function gueltigerVerlauf(v) {
  return v && typeof v === 'object' && !Array.isArray(v) &&
    Array.isArray(v.einzeldosen) && Array.isArray(v.muster) &&
    Number.isFinite(v.horizont) &&
    v.einzeldosen.every(gueltigeEinzeldose) &&
    v.muster.every(gueltigesMuster);
}

export function speichere(backend, verlauf) {
  const daten = { version: VERSION, verlauf: normalisiereVerlauf(verlauf) };
  const json = JSON.stringify(daten);
  backend.setItem(SCHLUESSEL, json);
  return json;
}

export function lade(backend) {
  const roh = backend.getItem(SCHLUESSEL);
  if (roh === null || roh === undefined) {
    return { ok: true, vorhanden: false, verlauf: leererVerlauf() };
  }
  let parsed;
  try {
    parsed = JSON.parse(roh);
  } catch {
    return {
      ok: false,
      vorhanden: true,
      fehler: 'json',
      grund: 'Die gespeicherten Daten sind nicht lesbar und werden als leerer Verlauf behandelt.',
      verlauf: leererVerlauf()
    };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      vorhanden: true,
      fehler: 'schema',
      grund: 'Die gespeicherten Daten haben ein ungültiges Format und werden als leerer Verlauf behandelt.',
      verlauf: leererVerlauf()
    };
  }
  if (parsed.version !== VERSION) {
    return {
      ok: false,
      vorhanden: true,
      fehler: 'version',
      grund: 'Die gespeicherten Daten haben eine unbekannte Version und werden als leerer Verlauf behandelt.',
      version: parsed.version,
      verlauf: leererVerlauf()
    };
  }
  if (!gueltigerVerlauf(parsed.verlauf)) {
    return {
      ok: false,
      vorhanden: true,
      fehler: 'schema',
      grund: 'Die gespeicherten Daten haben ein ungültiges Format und werden als leerer Verlauf behandelt.',
      verlauf: leererVerlauf()
    };
  }
  return {
    ok: true,
    vorhanden: true,
    version: parsed.version,
    verlauf: normalisiereVerlauf(parsed.verlauf)
  };
}

export function loesche(backend) {
  backend.removeItem(SCHLUESSEL);
}
