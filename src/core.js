// Reiner, DOM-freier Simulationskern (ADR-003, ADR-004, ADR-005).
// Profil- und Verlaufsdaten kommen als Argumente hinein, Ergebnis ist ein reines Datenobjekt.

export const SCHRITT = 0.25; // feste Simulationsauflösung: 15 Minuten (ADR-004)
const TAGE = 24;

const istZahl = (x) => typeof x === 'number' && Number.isFinite(x);

function fehler(art, grund, extra = {}) {
  return { ok: false, fehler: art, grund, ...extra };
}

function normiereVerlauf(verlauf) {
  const v = verlauf || {};
  return {
    einzeldosen: Array.isArray(v.einzeldosen) ? v.einzeldosen : [],
    muster: Array.isArray(v.muster) ? v.muster : [],
    horizont: v.horizont
  };
}

function validiere(profile, verlauf) {
  if (!profile || typeof profile !== 'object' || Object.keys(profile).length === 0) {
    return fehler('profil', 'Es sind keine Substanzprofile vorhanden.');
  }
  for (const d of verlauf.einzeldosen) {
    if (!d || !profile[d.substanz]) {
      return fehler('unbekannteSubstanz', 'Unbekannte Substanz: ' + String(d && d.substanz) + '.');
    }
    if (!istZahl(d.menge) || d.menge <= 0) {
      return fehler('menge', 'Die relative Menge muss eine Zahl größer als 0 sein.');
    }
    if (!istZahl(d.zeitpunkt) || d.zeitpunkt < 0) {
      return fehler('zeitpunkt', 'Der Zeitpunkt muss eine Zahl ab 0 Stunden sein.');
    }
  }
  for (const m of verlauf.muster) {
    if (!m || !profile[m.substanz]) {
      return fehler('unbekannteSubstanz', 'Unbekannte Substanz: ' + String(m && m.substanz) + '.');
    }
    if (!istZahl(m.menge) || m.menge <= 0) {
      return fehler('menge', 'Die relative Menge muss eine Zahl größer als 0 sein.');
    }
    if (!istZahl(m.intervall) || m.intervall <= 0) {
      return fehler('intervall', 'Das Intervall muss eine Zahl größer als 0 Stunden sein.');
    }
    if (!istZahl(m.dauer) || m.dauer <= 0) {
      return fehler('dauer', 'Die Dauer muss eine Zahl größer als 0 Tage sein.');
    }
    const start = m.start === undefined ? 0 : m.start;
    if (!istZahl(start) || start < 0) {
      return fehler('start', 'Der Startzeitpunkt muss eine Zahl ab 0 Stunden sein.');
    }
  }
  if (verlauf.horizont !== undefined && verlauf.horizont !== null) {
    if (!istZahl(verlauf.horizont) || verlauf.horizont < 0) {
      return fehler('horizont', 'Der Beobachtungshorizont muss eine Zahl ab 0 Stunden sein.');
    }
  }
  return null;
}

function loeseMusterAuf(muster, reihenfolge) {
  const ereignisse = [];
  const start = muster.start === undefined ? 0 : muster.start;
  const ende = start + muster.dauer * TAGE;
  let k = 0;
  for (;;) {
    const t = start + k * muster.intervall;
    if (t >= ende - 1e-9) break;
    ereignisse.push({ t, substanz: muster.substanz, menge: muster.menge, reihenfolge: reihenfolge + k });
    k++;
  }
  return ereignisse;
}

function toleranzlevel(state, profile, substanz) {
  const p = profile[substanz];
  let akut = 0;
  let chronisch = 0;
  for (const name of Object.keys(profile)) {
    const f = name === substanz ? 1 : (p.cross[name] || 0);
    akut += f * state.pool[name].akut;
    chronisch += f * state.pool[name].chronisch;
  }
  return (1 + p.akut.gewicht * akut) * (1 + p.chronisch.gewicht * chronisch);
}

function chronischesLevel(state, profile, substanz) {
  const p = profile[substanz];
  let chronisch = 0;
  for (const name of Object.keys(profile)) {
    const f = name === substanz ? 1 : (p.cross[name] || 0);
    chronisch += f * state.pool[name].chronisch;
  }
  return 1 + p.chronisch.gewicht * chronisch; // Eskalationsmaß ohne akute Session-Spitzen (ADR-005)
}

function wirkspiegel(state, profile) {
  let summe = 0;
  for (const name of Object.keys(profile)) summe += state.wirkung[name];
  return summe;
}

function snapshot(state, profile, t) {
  const tf = {};
  for (const name of Object.keys(profile)) tf[name] = toleranzlevel(state, profile, name);
  return { t, wirkung: wirkspiegel(state, profile), tf };
}

function zerfall(state, profile, dt) {
  if (dt <= 0) return;
  for (const name of Object.keys(profile)) {
    const p = profile[name];
    state.pool[name].akut *= Math.pow(2, -dt / p.akut.hw);
    state.pool[name].chronisch *= Math.pow(2, -dt / p.chronisch.hw);
    state.wirkung[name] *= Math.pow(2, -dt / p.wirkungHW);
  }
}

export function simuliere(profile, verlaufEingabe) {
  const verlauf = normiereVerlauf(verlaufEingabe);
  const validierungsFehler = validiere(profile, verlauf);
  if (validierungsFehler) return validierungsFehler;

  const alleEreignisse = [];
  let nr = 0;
  for (const d of verlauf.einzeldosen) {
    alleEreignisse.push({ t: d.zeitpunkt, substanz: d.substanz, menge: d.menge, reihenfolge: nr++ });
  }
  for (const m of verlauf.muster) {
    const aufgeloest = loeseMusterAuf(m, nr);
    nr += Math.max(1, aufgeloest.length);
    alleEreignisse.push(...aufgeloest);
  }
  alleEreignisse.sort((a, b) => (a.t - b.t) || (a.reihenfolge - b.reihenfolge));

  let klasse = null;
  if (alleEreignisse.length > 0) {
    klasse = profile[alleEreignisse[0].substanz].klasse;
    for (const e of alleEreignisse) {
      const k = profile[e.substanz].klasse;
      if (k !== klasse) {
        return fehler('klasse',
          'Getrennte Verläufe: Die Einnahme von ' + (profile[e.substanz].name || e.substanz) +
          ' passt nicht zur Substanzklasse ' + klasse + '.',
          { substanz: e.substanz, klasse: k, verlaufKlasse: klasse });
      }
    }
  }

  const letzteZeit = alleEreignisse.length ? alleEreignisse[alleEreignisse.length - 1].t : 0;
  const horizont = (verlauf.horizont === undefined || verlauf.horizont === null)
    ? letzteZeit + 14 * TAGE
    : verlauf.horizont;

  const ereignisse = alleEreignisse.filter((e) => e.t <= horizont + 1e-9);

  const state = { pool: {}, wirkung: {}, letzte: {} };
  for (const name of Object.keys(profile)) {
    state.pool[name] = { akut: 0, chronisch: 0 };
    state.wirkung[name] = 0;
  }
  const genommen = new Set();

  const wendeEinnahmeAn = (e) => {
    const p = profile[e.substanz];
    const tfVorher = toleranzlevel(state, profile, e.substanz);
    state.wirkung[e.substanz] += e.menge / tfVorher;
    state.pool[e.substanz].akut += e.menge * p.akut.aufbau;
    state.pool[e.substanz].chronisch += e.menge * p.chronisch.aufbau;
    state.letzte[e.substanz] = { t: e.t, referenzLevel: tfVorher };
    genommen.add(e.substanz);
  };

  const kurve = [];
  let idx = 0;
  let jetzt = 0;
  const schritte = Math.ceil(horizont / SCHRITT - 1e-9);
  for (let i = 0; i <= schritte; i++) {
    const ziel = Math.min(i * SCHRITT, horizont);
    while (idx < ereignisse.length && ereignisse[idx].t <= ziel + 1e-9) {
      const t = ereignisse[idx].t;
      zerfall(state, profile, t - jetzt);
      jetzt = t;
      wendeEinnahmeAn(ereignisse[idx]);
      idx++;
    }
    zerfall(state, profile, ziel - jetzt);
    jetzt = ziel;
    kurve.push(snapshot(state, profile, ziel));
  }

  const substanzen = {};
  const warnungen = [];
  for (const name of Object.keys(profile)) {
    const p = profile[name];
    const level = toleranzlevel(state, profile, name);
    const eskalationsmass = chronischesLevel(state, profile, name);
    const letzte = state.letzte[name];
    const warnfaktor = letzte ? letzte.referenzLevel / level : 1;
    const zeitSeitLetzterEinnahme = letzte ? horizont - letzte.t : null;
    substanzen[name] = {
      name: p.name || name,
      klasse: p.klasse,
      toleranzlevel: level,
      aequequivalenteDosis: level,
      eskalationsmass,
      warnfaktor,
      zeitSeitLetzterEinnahme
    };
    if (!genommen.has(name)) continue;
    if (eskalationsmass >= p.warnSchwellen.eskalation) {
      warnungen.push({
        typ: 'eskalation',
        substanz: name,
        wert: eskalationsmass,
        schwelle: p.warnSchwellen.eskalation
      });
    }
    if (warnfaktor >= p.warnSchwellen.pause) {
      warnungen.push({
        typ: 'pause',
        substanz: name,
        wert: warnfaktor,
        schwelle: p.warnSchwellen.pause
      });
    }
  }

  return {
    ok: true,
    klasse,
    horizont,
    kurve,
    einnahmen: ereignisse.map((e) => ({ t: e.t, substanz: e.substanz, menge: e.menge })),
    kennzahlen: {
      horizont,
      klasse,
      wirkspiegel: wirkspiegel(state, profile),
      substanzen
    },
    warnungen
  };
}
