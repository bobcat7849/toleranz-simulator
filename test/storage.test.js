import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHLUESSEL,
  VERSION,
  speichere,
  lade,
  loesche,
  leererVerlauf
} from '../src/storage.js';

function fakeBackend(start = {}) {
  const daten = new Map(Object.entries(start));
  return {
    getItem(schluessel) {
      return daten.has(schluessel) ? daten.get(schluessel) : null;
    },
    setItem(schluessel, wert) {
      daten.set(schluessel, String(wert));
    },
    removeItem(schluessel) {
      daten.delete(schluessel);
    },
    _daten: daten
  };
}

function fixtureVerlauf() {
  return {
    einzeldosen: [
      { substanz: 'kokain', menge: 1, zeitpunkt: 0 },
      { substanz: 'amphetamin', menge: 0.5, zeitpunkt: 6.5 }
    ],
    muster: [
      { substanz: 'kokain', menge: 1, intervall: 24, dauer: 7 },
      { substanz: 'kokain', menge: 0.75, intervall: 48, dauer: 14 }
    ],
    horizont: 336
  };
}

test('T8.1 Roundtrip: speichern → laden liefert identische Daten, version == 2', () => {
  const backend = fakeBackend();
  const verlauf = fixtureVerlauf();
  speichere(backend, verlauf);
  const roh = JSON.parse(backend.getItem(SCHLUESSEL));
  assert.equal(roh.version, 2);
  assert.equal(roh.version, VERSION);
  const res = lade(backend);
  assert.equal(res.ok, true);
  assert.equal(res.vorhanden, true);
  assert.equal(res.version, 2);
  assert.deepEqual(res.verlauf, verlauf);
});

test('T8.2 Speichern bei jeder Änderung: Backend hat nach jedem Speichern den aktuellen Stand', () => {
  const backend = fakeBackend();
  const verlauf = fixtureVerlauf();
  verlauf.einzeldosen.push({ substanz: 'kokain', menge: 1.5, zeitpunkt: 12 });
  speichere(backend, verlauf);
  assert.deepEqual(lade(backend).verlauf, verlauf);

  verlauf.einzeldosen[0].menge = 2;
  speichere(backend, verlauf);
  assert.deepEqual(lade(backend).verlauf, verlauf);

  verlauf.horizont = 480;
  verlauf.muster.push({ substanz: 'kokain', menge: 0.5, intervall: 12, dauer: 2 });
  speichere(backend, verlauf);
  assert.deepEqual(lade(backend).verlauf, verlauf);

  verlauf.muster.splice(0, 1);
  speichere(backend, verlauf);
  assert.deepEqual(lade(backend).verlauf, verlauf);
});

test('T8.3 Vollständiges Löschen entfernt den Schlüssel; Laden liefert leeren Verlauf', () => {
  const backend = fakeBackend();
  speichere(backend, fixtureVerlauf());
  assert.ok(backend.getItem(SCHLUESSEL) !== null);

  loesche(backend);
  assert.equal(backend.getItem(SCHLUESSEL), null);

  const res = lade(backend);
  assert.equal(res.ok, true);
  assert.equal(res.vorhanden, false);
  assert.deepEqual(res.verlauf, leererVerlauf());
  assert.deepEqual(res.verlauf.einzeldosen, []);
  assert.deepEqual(res.verlauf.muster, []);
});

test('T8.4 Nur relatives Schema: Persistierter String enthält nur erlaubte Felder, nichts Absolutes', () => {
  const backend = fakeBackend();
  const verlauf = fixtureVerlauf();
  verlauf.notiz = 'privat';
  verlauf.einzeldosen[0].mg = 500;
  verlauf.einzeldosen[0].notiz = 'x';
  verlauf.muster[0].extra = 'y';
  verlauf.muster[0].quelle = 'z';
  verlauf.muster.push({ substanz: 'kokain', menge: 1, intervall: 24, dauer: 7, einheit: 'd' });

  const json = speichere(backend, verlauf);
  const roh = JSON.parse(json);
  assert.deepEqual(Object.keys(roh).sort(), ['verlauf', 'version']);
  assert.equal(roh.version, 2);
  assert.deepEqual(Object.keys(roh.verlauf).sort(), ['einzeldosen', 'horizont', 'muster']);
  for (const d of roh.verlauf.einzeldosen) {
    assert.deepEqual(Object.keys(d).sort(), ['menge', 'substanz', 'zeitpunkt']);
    assert.equal('mg' in d, false);
  }
  for (const m of roh.verlauf.muster) {
    assert.deepEqual(Object.keys(m).sort(), ['dauer', 'intervall', 'menge', 'substanz']);
    assert.equal('einheit' in m, false);
  }
  assert.equal('notiz' in roh.verlauf, false);
  assert.equal('mg' in roh.verlauf.einzeldosen[0], false);
});

test('T8.5 Version-Konflikt/korruptes JSON: definiertes Fehlerergebnis, kein Crash, nichts überschrieben', () => {
  const alt = JSON.stringify({ version: 3, verlauf: fixtureVerlauf() });
  const backendAlt = fakeBackend({ [SCHLUESSEL]: alt });
  const resAlt = lade(backendAlt);
  assert.equal(resAlt.ok, false);
  assert.equal(resAlt.fehler, 'version');
  assert.equal(typeof resAlt.grund, 'string');
  assert.deepEqual(resAlt.verlauf, leererVerlauf());
  assert.equal(backendAlt.getItem(SCHLUESSEL), alt, 'Speicherstand bleibt unangetastet');

  const kaputt = '{kaputtes json';
  const backendKaputt = fakeBackend({ [SCHLUESSEL]: kaputt });
  const resKaputt = lade(backendKaputt);
  assert.equal(resKaputt.ok, false);
  assert.equal(resKaputt.fehler, 'json');
  assert.equal(typeof resKaputt.grund, 'string');
  assert.deepEqual(resKaputt.verlauf, leererVerlauf());
  assert.equal(backendKaputt.getItem(SCHLUESSEL), kaputt, 'korrupter Stand bleibt unangetastet');

  const schemaFalsch = JSON.stringify({ version: 1, verlauf: { einzeldosen: 'nein', muster: [], horizont: 336 } });
  const backendSchema = fakeBackend({ [SCHLUESSEL]: schemaFalsch });
  const resSchema = lade(backendSchema);
  assert.equal(resSchema.ok, false);
  assert.equal(resSchema.fehler, 'schema');
  assert.deepEqual(resSchema.verlauf, leererVerlauf());
  assert.equal(backendSchema.getItem(SCHLUESSEL), schemaFalsch);
});

test('T8.6 Migration Version 1 → 2: Muster mit start werden mit start = 0 übernommen, nichts geht verloren', () => {
  const altVerlauf = {
    einzeldosen: [{ substanz: 'kokain', menge: 1.5, zeitpunkt: 6 }],
    muster: [
      { substanz: 'kokain', menge: 1, intervall: 24, dauer: 7, start: 12 },
      { substanz: 'amphetamin', menge: 0.5, intervall: 48, dauer: 14, start: 0 }
    ],
    horizont: 480
  };
  const alt = JSON.stringify({ version: 1, verlauf: altVerlauf });
  const backend = fakeBackend({ [SCHLUESSEL]: alt });
  const res = lade(backend);
  assert.equal(res.ok, true);
  assert.equal(res.vorhanden, true);
  assert.equal(res.version, 2);
  assert.deepEqual(res.verlauf, {
    einzeldosen: altVerlauf.einzeldosen,
    muster: [
      { substanz: 'kokain', menge: 1, intervall: 24, dauer: 7 },
      { substanz: 'amphetamin', menge: 0.5, intervall: 48, dauer: 14 }
    ],
    horizont: 480
  });
  for (const m of res.verlauf.muster) {
    assert.equal('start' in m, false, 'Muster beginnt bei Simulationsbeginn (start = 0)');
  }
  assert.equal(backend.getItem(SCHLUESSEL), alt, 'alter Speicherstand bleibt bis zum nächsten Speichern unangetastet');
});
