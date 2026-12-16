import test from 'node:test';
import assert from 'node:assert/strict';
import { simuliere, SCHRITT } from '../src/core.js';

function fixtureA(overrides = {}) {
  return {
    name: 'FixtureA',
    klasse: 'stimulanz',
    wirkungHW: 2,
    akut: { hw: 2, aufbau: 2.0, gewicht: 0.4 },
    chronisch: { hw: 48, aufbau: 0.5, gewicht: 0.5 },
    cross: { fixtureB: 0.4 },
    warnSchwellen: { eskalation: 1.5, pause: 1.25 },
    ...overrides
  };
}

function fixtureB(overrides = {}) {
  return {
    name: 'FixtureB',
    klasse: 'stimulanz',
    wirkungHW: 2,
    akut: { hw: 2, aufbau: 2.0, gewicht: 0.4 },
    chronisch: { hw: 48, aufbau: 0.5, gewicht: 0.5 },
    cross: { fixtureA: 0.4 },
    warnSchwellen: { eskalation: 1.5, pause: 1.25 },
    ...overrides
  };
}

function fixtureP(overrides = {}) {
  return {
    name: 'FixtureP',
    klasse: 'psychedelikum',
    wirkungHW: 3,
    akut: { hw: 10, aufbau: 0.8, gewicht: 0.15 },
    chronisch: { hw: 60, aufbau: 0.7, gewicht: 1 },
    cross: {},
    warnSchwellen: { eskalation: 1.5, pause: 1.25 },
    ...overrides
  };
}

const profileAB = () => ({ fixtureA: fixtureA(), fixtureB: fixtureB() });
const profileP = () => ({ fixtureP: fixtureP() });

test('T2.1 Kern ohne DOM: reines Datenobjekt aus Fixture-Profil und Fixture-Verlauf', () => {
  const res = simuliere(profileAB(), {
    einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 24
  });
  assert.equal(res.ok, true);
  assert.equal(res.klasse, 'stimulanz');
  assert.ok(Array.isArray(res.kurve));
  assert.ok(res.kurve.length > 0);
  assert.equal(typeof res.kurve[0].wirkung, 'number');
  assert.equal(typeof res.kennzahlen.substanzen.fixtureA.toleranzlevel, 'number');
  assert.ok(Array.isArray(res.warnungen));
  // reine Daten: JSON-serialisierbar
  assert.deepEqual(JSON.parse(JSON.stringify(res)), res);
});

test('T2.2 Klassentrennung: Fremdklasse ergibt Fehlergebnis mit Grund, keine Exception', () => {
  const verlauf = {
    einzeldosen: [
      { substanz: 'fixtureA', menge: 1, zeitpunkt: 0 },
      { substanz: 'fixtureP', menge: 1, zeitpunkt: 2 }
    ],
    muster: [],
    horizont: 24
  };
  let res;
  assert.doesNotThrow(() => { res = simuliere({ ...profileAB(), fixtureP: fixtureP() }, verlauf); });
  assert.equal(res.ok, false);
  assert.equal(res.fehler, 'klasse');
  assert.equal(typeof res.grund, 'string');
  assert.ok(res.grund.length > 0);
  assert.equal(res.kurve, undefined);
});

test('T2.3 Akute Toleranz in Session: zweite Dosis wirkt deutlich schwächer, monoton in Aufbau×Gewicht', () => {
  const ratioFuer = (aufbau) => {
    const p = { fixtureA: fixtureA({ akut: { hw: 2, aufbau, gewicht: 0.4 } }) };
    const res = simuliere(p, {
      einzeldosen: [
        { substanz: 'fixtureA', menge: 1, zeitpunkt: 0 },
        { substanz: 'fixtureA', menge: 1, zeitpunkt: 0.5 }
      ],
      muster: [],
      horizont: 1
    });
    const bei0 = res.kurve.find((pt) => pt.t === 0).wirkung;
    const bei025 = res.kurve.find((pt) => pt.t === 0.25).wirkung;
    const bei05 = res.kurve.find((pt) => pt.t === 0.5).wirkung;
    const vorZweiter = bei025 * Math.pow(2, -SCHRITT / 2);
    const zusatzZweite = bei05 - vorZweiter;
    return zusatzZweite / bei0;
  };
  const klein = ratioFuer(1);
  const mittel = ratioFuer(2);
  const gross = ratioFuer(4);
  assert.ok(mittel < 1, 'zweite Dosis schwächer als erste');
  assert.ok(mittel <= 0.7, 'zweite Dosis wirkt höchstens rund 0,7× so stark');
  assert.ok(klein > mittel && mittel > gross, 'Ratio fällt monoton mit Aufbau');
});

test('T2.4 Chronische Kinetik (Bereiche): Fixture-LSD nach 3 Tagen im C-005-Band, nach 14 Tagen ≤ 1,05', () => {
  const p = fixtureP();
  const res3 = simuliere(profileP(), {
    einzeldosen: [{ substanz: 'fixtureP', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 72
  });
  const level3 = res3.kennzahlen.substanzen.fixtureP.eskalationsmass;
  const aufbau = p.chronisch.aufbau;
  const bandUnten = 1 + aufbau * Math.pow(2, -72 / 48);
  const bandOben = 1 + aufbau * Math.pow(2, -72 / 72);
  assert.ok(level3 >= bandUnten - 1e-9 && level3 <= bandOben + 1e-9,
    `Level nach 3 Tagen ${level3} im Band [${bandUnten}, ${bandOben}]`);

  const res14 = simuliere(profileP(), {
    einzeldosen: [{ substanz: 'fixtureP', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 14 * 24
  });
  const level14 = res14.kennzahlen.substanzen.fixtureP.toleranzlevel;
  assert.ok(level14 > 1);
  assert.ok(level14 <= 1.05, `Level nach 14 Tagen ${level14} ≤ 1,05`);
});

test('T2.5 Muster-Auflösung: erwartete Zeitpunkte/Anzahl und Schnitt am Horizont', () => {
  const res = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 21, start: 0 }]
  });
  assert.equal(res.einnahmen.length, 21);
  for (let i = 0; i < 21; i++) {
    assert.ok(Math.abs(res.einnahmen[i].t - i * 24) < 1e-9);
    assert.equal(res.einnahmen[i].menge, 1);
  }
  assert.equal(res.horizont, 20 * 24 + 14 * 24);

  const geschnitten = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 21, start: 0 }],
    horizont: 100
  });
  assert.equal(geschnitten.einnahmen.length, 5);
  assert.deepEqual(geschnitten.einnahmen.map((e) => e.t), [0, 24, 48, 72, 96]);
});

test('T2.6 Eskalations-Warnung auf chronischem Level, ≥-Konvention, kein Alarm nach Einzeldosen', () => {
  const verlauf = {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 21, start: 0 }],
    horizont: 504
  };
  const res = simuliere(profileAB(), verlauf);
  const k = res.kennzahlen.substanzen.fixtureA;
  assert.ok(k.eskalationsmass >= 1.5);
  const esk = res.warnungen.find((w) => w.typ === 'eskalation' && w.substanz === 'fixtureA');
  assert.ok(esk);
  assert.equal(esk.schwelle, 1.5);

  // nur akute Toleranz: voller Faktor > Schwelle, aber keine Eskalations-Warnung
  const einzel = simuliere(profileAB(), {
    einzeldosen: [
      { substanz: 'fixtureA', menge: 1, zeitpunkt: 0 },
      { substanz: 'fixtureA', menge: 1, zeitpunkt: 0.5 }
    ],
    muster: [],
    horizont: 2
  });
  const ke = einzel.kennzahlen.substanzen.fixtureA;
  assert.ok(ke.toleranzlevel > 1.5, 'voller Toleranzfaktor über Schwelle');
  assert.ok(ke.eskalationsmass < 1.5, 'chronisches Level unter Schwelle');
  assert.equal(einzel.warnungen.some((w) => w.typ === 'eskalation'), false);

  // exakt an der Schwelle -> Warnung an (≥-Konvention)
  const exakt = simuliere({ fixtureA: fixtureA({ warnSchwellen: { eskalation: k.eskalationsmass, pause: 1.25 } }) }, verlauf);
  assert.ok(exakt.warnungen.some((w) => w.typ === 'eskalation'));
  const knappDarueber = simuliere({ fixtureA: fixtureA({ warnSchwellen: { eskalation: k.eskalationsmass + 1e-6, pause: 1.25 } }) }, verlauf);
  assert.equal(knappDarueber.warnungen.some((w) => w.typ === 'eskalation'), false);
});

test('T2.7 Warnfaktor nach Pause, ≥-Konvention, Referenz je Substanz', () => {
  const verlauf = {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 14, start: 0 }],
    horizont: 14 * 24 + 5 * 24
  };
  const res = simuliere(profileAB(), verlauf);
  const k = res.kennzahlen.substanzen.fixtureA;
  assert.ok(k.warnfaktor >= 1.25, `Warnfaktor ${k.warnfaktor} ≥ 1,25`);
  const pause = res.warnungen.find((w) => w.typ === 'pause' && w.substanz === 'fixtureA');
  assert.ok(pause);
  assert.equal(pause.schwelle, 1.25);
  assert.equal(pause.wert, k.warnfaktor);

  const exakt = simuliere({ fixtureA: fixtureA({ warnSchwellen: { eskalation: 1.5, pause: k.warnfaktor } }) }, verlauf);
  assert.ok(exakt.warnungen.some((w) => w.typ === 'pause'));
  const knappDarueber = simuliere({ fixtureA: fixtureA({ warnSchwellen: { eskalation: 1.5, pause: k.warnfaktor + 1e-6 } }) }, verlauf);
  assert.equal(knappDarueber.warnungen.some((w) => w.typ === 'pause'), false);

  // zwei Stimulanzien: Referenz ist je Substanz deren letzte Einnahme
  const zwei = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 10, start: 0 }],
    horizont: 288
  });
  // B-Einnahme nach dem Muster, dann Pause
  const mitB = simuliere(profileAB(), {
    einzeldosen: [
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => ({ substanz: 'fixtureA', menge: 1, zeitpunkt: d * 24 }))
    ],
    muster: [],
    horizont: 288
  });
  assert.equal(zwei.ok, true);
  assert.equal(mitB.ok, true);
  const verlaufAB = {
    einzeldosen: [
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((d) => ({ substanz: 'fixtureA', menge: 1, zeitpunkt: d * 24 })),
      { substanz: 'fixtureB', menge: 1, zeitpunkt: 240 }
    ],
    muster: [],
    horizont: 288
  };
  const ab = simuliere(profileAB(), verlaufAB);
  const wA = ab.kennzahlen.substanzen.fixtureA.warnfaktor;
  const wB = ab.kennzahlen.substanzen.fixtureB.warnfaktor;
  assert.ok(wA > 1 && wB < 1);
  assert.notEqual(wA, wB);
});

test('T2.8 Partielle Cross-Toleranz: f ∈ (0,1) dämpft B, f = 0 nicht', () => {
  const res = simuliere(profileAB(), {
    einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 24
  });
  const a = res.kennzahlen.substanzen.fixtureA.toleranzlevel;
  const b = res.kennzahlen.substanzen.fixtureB.toleranzlevel;
  assert.ok(b > 1);
  assert.ok(b < a);

  const ohne = simuliere({
    fixtureA: fixtureA({ cross: {} }),
    fixtureB: fixtureB({ cross: {} })
  }, {
    einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 24
  });
  assert.equal(ohne.kennzahlen.substanzen.fixtureB.toleranzlevel, 1);
});

test('T2.9 Äquivalente Dosis: naiv 1,0, danach == Toleranzlevel > 1', () => {
  const leer = simuliere(profileAB(), { einzeldosen: [], muster: [], horizont: 24 });
  assert.equal(leer.kennzahlen.substanzen.fixtureA.aequequivalenteDosis, 1);
  assert.equal(leer.kennzahlen.substanzen.fixtureA.toleranzlevel, 1);

  const aufgebaut = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 10, start: 0 }],
    horizont: 216
  });
  const k = aufgebaut.kennzahlen.substanzen.fixtureA;
  assert.ok(k.toleranzlevel > 1);
  assert.equal(k.aequequivalenteDosis, k.toleranzlevel);
});

test('T2.10 Leerer Verlauf und Dose mit langer Pause', () => {
  const leer = simuliere(profileAB(), { einzeldosen: [], muster: [], horizont: 336 });
  assert.ok(leer.kurve.length > 0);
  for (const pt of leer.kurve) {
    assert.equal(pt.wirkung, 0);
    assert.equal(pt.tf.fixtureA, 1);
    assert.equal(pt.tf.fixtureB, 1);
  }
  assert.deepEqual(leer.warnungen, []);
  assert.equal(leer.klasse, null);

  const pause = simuliere(profileAB(), {
    einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 336
  });
  const ende = pause.kurve[pause.kurve.length - 1];
  assert.ok(ende.wirkung < 1e-4);
  assert.ok(ende.tf.fixtureA < 1.05);
  assert.ok(ende.tf.fixtureA >= 1);
});

test('T2.11 NFR-001-Perf: 8 Wochen, 200 Einnahmen deutlich unter 1 s', () => {
  const einzeldosen = [];
  for (let i = 0; i < 200; i++) {
    einzeldosen.push({ substanz: 'fixtureA', menge: 1, zeitpunkt: i * (1344 / 200) });
  }
  const t0 = performance.now();
  const res = simuliere(profileAB(), { einzeldosen, muster: [], horizont: 1344 });
  const dauer = performance.now() - t0;
  assert.equal(res.ok, true);
  assert.equal(res.einnahmen.length, 200);
  assert.ok(res.kurve.length > 5000);
  assert.ok(dauer < 500, `Simulation dauerte ${dauer.toFixed(1)} ms`);
});

test('T2.12 NFR-005-Demo: vierte Test-Substanz als reines Profildatenobjekt', () => {
  const profile = {
    ...profileAB(),
    fixtureD: {
      name: 'FixtureD',
      klasse: 'psychedelikum',
      wirkungHW: 4,
      akut: { hw: 6, aufbau: 0.5, gewicht: 0.2 },
      chronisch: { hw: 36, aufbau: 0.3, gewicht: 0.6 },
      cross: {},
      warnSchwellen: { eskalation: 1.4, pause: 1.2 }
    }
  };
  const res = simuliere(profile, {
    einzeldosen: [{ substanz: 'fixtureD', menge: 1.5, zeitpunkt: 0 }],
    muster: [],
    horizont: 48
  });
  assert.equal(res.ok, true);
  assert.equal(res.klasse, 'psychedelikum');
  assert.ok(res.kennzahlen.substanzen.fixtureD.toleranzlevel > 1);
  assert.ok(res.kurve.some((pt) => pt.wirkung > 0));
});

test('T2.13 Eingabevalidierung: ungültige Werte ergeben Fehlergebnis ohne Exception', () => {
  const faelle = [
    [{ einzeldosen: [{ substanz: 'fixtureA', menge: 0, zeitpunkt: 0 }] }, 'menge'],
    [{ einzeldosen: [{ substanz: 'fixtureA', menge: -1, zeitpunkt: 0 }] }, 'menge'],
    [{ einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: -1 }] }, 'zeitpunkt'],
    [{ einzeldosen: [{ substanz: 'gibtsnicht', menge: 1, zeitpunkt: 0 }] }, 'unbekannteSubstanz'],
    [{ muster: [{ substanz: 'fixtureA', menge: 1, intervall: 0, dauer: 1, start: 0 }] }, 'intervall'],
    [{ muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 0, start: 0 }] }, 'dauer'],
    [{ muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 1, start: -1 }] }, 'start'],
    [{ einzeldosen: [{ substanz: 'fixtureA', menge: 1, zeitpunkt: 0 }], horizont: -5 }, 'horizont']
  ];
  for (const [verlauf, art] of faelle) {
    let res;
    assert.doesNotThrow(() => { res = simuliere(profileAB(), verlauf); });
    assert.equal(res.ok, false, `Fehlerart ${art}`);
    assert.equal(res.fehler, art);
    assert.equal(typeof res.grund, 'string');
  }
});

test('T5.6 Edge: Muster mit Start hinter Horizont oder Intervall > Dauer erzeugt keine Einnahmen', () => {
  const hinter = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 24, dauer: 5, start: 500 }],
    horizont: 100
  });
  assert.equal(hinter.ok, true);
  assert.equal(hinter.einnahmen.length, 0);
  assert.ok(hinter.kurve.every((pt) => pt.wirkung === 0));
  assert.deepEqual(hinter.warnungen, []);

  const lang = simuliere(profileAB(), {
    einzeldosen: [],
    muster: [{ substanz: 'fixtureA', menge: 1, intervall: 48, dauer: 1, start: 0 }],
    horizont: 100
  });
  assert.equal(lang.ok, true);
  assert.equal(lang.einnahmen.length, 1);
  assert.equal(lang.einnahmen[0].t, 0);
});
