// Dünne DOM-Schale (ADR-003): Eingaben, Anzeige und deutsche Texte.
// Simulation, Daten und Formatierung der Modellwerte liegen in den reinen Modulen.
import { simuliere } from './core.js';
import { PROFILE, KLASSEN_NAMEN } from './profiles.js';
import { erzeugeKurvenSvg } from './chart.js';
import { lade, speichere, loesche } from './storage.js';

const zustand = {
  verlauf: {
    einzeldosen: [],
    muster: []
  },
  horizontTage: 14
};

const el = {
  form: document.getElementById('einzeldose-form'),
  substanz: document.getElementById('eingabe-substanz'),
  menge: document.getElementById('eingabe-menge'),
  tag: document.getElementById('eingabe-tag'),
  stunde: document.getElementById('eingabe-stunde'),
  horizont: document.getElementById('eingabe-horizont'),
  meldung: document.getElementById('meldung'),
  musterForm: document.getElementById('muster-form'),
  musterSubstanz: document.getElementById('muster-substanz'),
  musterMenge: document.getElementById('muster-menge'),
  musterIntervall: document.getElementById('muster-intervall'),
  musterDauer: document.getElementById('muster-dauer'),
  musterStartTag: document.getElementById('muster-start-tag'),
  musterStartStunde: document.getElementById('muster-start-stunde'),
  musterMeldung: document.getElementById('muster-meldung'),
  warnungen: document.getElementById('warnungen'),
  kennzahlen: document.getElementById('kennzahlen'),
  kurve: document.getElementById('kurve'),
  profilSubstanz: document.getElementById('profil-substanz'),
  profilInhalt: document.getElementById('profil-inhalt'),
  verlauf: document.getElementById('verlauf'),
  speicherHinweis: document.getElementById('speicher-hinweis'),
  loeschen: document.getElementById('alle-daten-loeschen')
};

let SPEICHER_BACKEND = null;
try {
  SPEICHER_BACKEND = window.localStorage;
} catch {
  SPEICHER_BACKEND = null;
}

const zahl = (x, n = 2) => Number(x).toFixed(n).replace('.', ',');
const faktor = (x, n = 2) => zahl(x, n) + '×';

function zahlKurz(x) {
  return Number(x).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}

function faktorKurz(x) {
  return zahlKurz(x) + '×';
}

function dauerWert(stunden) {
  const basis = zahlKurz(stunden) + ' h';
  if (stunden >= 24) return basis + ' (' + zahlKurz(stunden / 24) + ' Tage)';
  return basis;
}

function zeitText(t) {
  const stunden = Math.max(0, t);
  if (stunden < 48) return zahl(stunden, 1) + ' h';
  const tage = Math.floor(stunden / 24);
  const rest = Math.round(stunden - tage * 24);
  return rest === 0 ? tage + ' d' : tage + ' d ' + rest + ' h';
}

function letzteMusterZeit(m) {
  const start = Number.isFinite(m.start) ? m.start : 0;
  const dauerStunden = m.dauer * 24;
  if (!(m.intervall > 0) || !(dauerStunden > 0)) return start;
  const kMax = Math.max(0, Math.ceil((dauerStunden - 1e-9) / m.intervall) - 1);
  return start + kMax * m.intervall;
}

function letztesEreignis(verlauf = zustand.verlauf) {
  let letzte = 0;
  for (const d of verlauf.einzeldosen) {
    if (d.zeitpunkt > letzte) letzte = d.zeitpunkt;
  }
  for (const m of verlauf.muster) {
    const ende = letzteMusterZeit(m);
    if (ende > letzte) letzte = ende;
  }
  return letzte;
}

function effektiverHorizont(verlauf = zustand.verlauf) {
  return letztesEreignis(verlauf) + zustand.horizontTage * 24;
}

function horizontTageAusVerlauf(verlauf) {
  const letzte = letztesEreignis(verlauf);
  if (Number.isFinite(verlauf.horizont) && verlauf.horizont >= letzte) {
    return (verlauf.horizont - letzte) / 24;
  }
  return 14;
}

function speichereStand() {
  try {
    speichere(SPEICHER_BACKEND, {
      einzeldosen: zustand.verlauf.einzeldosen,
      muster: zustand.verlauf.muster,
      horizont: effektiverHorizont()
    });
  } catch {
    setzeMeldung('Speichern im Browser nicht möglich; der Verlauf bleibt nur in dieser Sitzung.', true, el.speicherHinweis);
  }
}

function ladeGespeichertenStand() {
  let res;
  try {
    res = lade(SPEICHER_BACKEND);
  } catch {
    setzeMeldung('Lokaler Speicher nicht verfügbar; der Verlauf bleibt nur in dieser Sitzung.', true, el.speicherHinweis);
    return;
  }
  if (res.ok) {
    if (res.vorhanden) {
      zustand.verlauf.einzeldosen = res.verlauf.einzeldosen;
      zustand.verlauf.muster = res.verlauf.muster;
      zustand.horizontTage = horizontTageAusVerlauf(res.verlauf);
    }
    return;
  }
  zustand.verlauf.einzeldosen = [];
  zustand.verlauf.muster = [];
  zustand.horizontTage = 14;
  setzeMeldung(res.grund, true, el.speicherHinweis);
}

function setzeMeldung(text, istFehler = false, ziel = el.meldung) {
  ziel.textContent = text;
  ziel.classList.toggle('fehler', istFehler);
}

function fuelleAuswahl(auswahl) {
  auswahl.textContent = '';
  for (const [id, p] of Object.entries(PROFILE)) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = p.name || id;
    auswahl.appendChild(option);
  }
}

function fuellSubstanzAuswahl() {
  fuelleAuswahl(el.substanz);
  fuelleAuswahl(el.musterSubstanz);
  fuelleAuswahl(el.profilSubstanz);
}

function zeigeProfil() {
  const id = el.profilSubstanz.value;
  const p = PROFILE[id];
  el.profilInhalt.textContent = '';
  if (!p) return;
  const karte = document.createElement('div');
  karte.className = 'substanzkarte';
  const titel = document.createElement('h3');
  titel.textContent = (p.name || id) + ' — ' + (KLASSEN_NAMEN[p.klasse] || p.klasse);
  karte.appendChild(titel);
  const liste = document.createElement('dl');
  liste.className = 'kennzahlen-liste';
  const zeilen = [
    ['Wirk-Halbwertszeit', dauerWert(p.wirkungHW)],
    ['Akute Toleranz: Halbwertszeit', dauerWert(p.akut.hw)],
    ['Akute Toleranz: Aufbau', zahlKurz(p.akut.aufbau)],
    ['Akute Toleranz: Gewicht', zahlKurz(p.akut.gewicht)],
    ['Chronische Toleranz: Halbwertszeit', dauerWert(p.chronisch.hw)],
    ['Chronische Toleranz: Aufbau', zahlKurz(p.chronisch.aufbau)],
    ['Chronische Toleranz: Gewicht', zahlKurz(p.chronisch.gewicht)]
  ];
  const cross = Object.entries(p.cross || {});
  if (cross.length === 0) {
    zeilen.push(['Cross-Toleranz-Faktoren', '— (keine)']);
  } else {
    for (const [ziel, wert] of cross) {
      const zielName = (PROFILE[ziel] && PROFILE[ziel].name) || ziel;
      zeilen.push(['Cross-Toleranz auf ' + zielName, faktorKurz(wert)]);
    }
  }
  zeilen.push(
    ['Warnschwelle Dosis-Eskalation', faktorKurz(p.warnSchwellen.eskalation)],
    ['Warnschwelle nach Konsumpause', faktorKurz(p.warnSchwellen.pause)]
  );
  for (const [name, wert] of zeilen) {
    const dt = document.createElement('dt');
    dt.textContent = name;
    const dd = document.createElement('dd');
    dd.textContent = wert;
    liste.append(dt, dd);
  }
  karte.appendChild(liste);
  el.profilInhalt.appendChild(karte);
}

function verlaufFuerKern() {
  return {
    einzeldosen: zustand.verlauf.einzeldosen,
    muster: zustand.verlauf.muster,
    horizont: effektiverHorizont()
  };
}

function erzeugeKennzahl(name, wert) {
  const box = document.createElement('div');
  box.className = 'kennzahl';
  const n = document.createElement('span');
  n.className = 'name';
  n.textContent = name;
  const w = document.createElement('span');
  w.className = 'wert';
  w.textContent = wert;
  box.append(n, w);
  return box;
}

function zeigeLeerenAnfangszustand() {
  const allgemein = document.createElement('div');
  allgemein.className = 'kennzahlen-allgemein';
  allgemein.append(
    erzeugeKennzahl('Substanzklasse des Verlaufs', '—'),
    erzeugeKennzahl('Wirkspiegel (relativ)', '0,00'),
    erzeugeKennzahl('Äquivalente Dosis', '1,00× (Anfangszustand)')
  );
  const hinweis = document.createElement('p');
  hinweis.className = 'leer';
  hinweis.textContent = 'Noch keine Einnahme erfasst — der Verlauf beginnt wirkstoff-naiv.';
  el.kennzahlen.append(allgemein, hinweis);
}

function zeigeKennzahlen(res) {
  el.kennzahlen.textContent = '';
  if (!res.ok) {
    const p = document.createElement('p');
    p.className = 'meldung fehler';
    p.textContent = res.grund;
    el.kennzahlen.appendChild(p);
    return;
  }
  const genommen = Object.entries(res.kennzahlen.substanzen)
    .filter(([, k]) => k.zeitSeitLetzterEinnahme !== null);

  if (genommen.length === 0) {
    zeigeLeerenAnfangszustand();
    return;
  }

  const allgemein = document.createElement('div');
  allgemein.className = 'kennzahlen-allgemein';
  allgemein.append(
    erzeugeKennzahl('Substanzklasse des Verlaufs', KLASSEN_NAMEN[res.klasse] || res.klasse || '—'),
    erzeugeKennzahl('Wirkspiegel (relativ)', zahl(res.kennzahlen.wirkspiegel)),
    erzeugeKennzahl('Beobachtungshorizont', zeitText(res.horizont))
  );
  el.kennzahlen.appendChild(allgemein);

  for (const [id, k] of genommen) {
    const karte = document.createElement('div');
    karte.className = 'substanzkarte';
    const titel = document.createElement('h3');
    titel.textContent = (PROFILE[id] && PROFILE[id].name) || k.name || id;
    karte.appendChild(titel);
    const liste = document.createElement('dl');
    liste.className = 'kennzahlen-liste';
    const zeilen = [
      ['Toleranzlevel', faktor(k.toleranzlevel)],
      ['Äquivalente Dosis', faktor(k.aequequivalenteDosis)],
      ['Eskalationsmaß (chronisch)', faktor(k.eskalationsmass)],
      ['Warnfaktor', faktor(k.warnfaktor)],
      ['Zeit seit letzter Einnahme', zeitText(k.zeitSeitLetzterEinnahme)]
    ];
    for (const [name, wert] of zeilen) {
      const dt = document.createElement('dt');
      dt.textContent = name;
      const dd = document.createElement('dd');
      dd.textContent = wert;
      liste.append(dt, dd);
    }
    karte.appendChild(liste);
    el.kennzahlen.appendChild(karte);
  }
}

function zeigeWarnungen(res) {
  el.warnungen.textContent = '';
  if (!res.ok) return;
  if (res.warnungen.length === 0) {
    const p = document.createElement('p');
    p.className = 'keine-warnung';
    p.textContent = 'Keine Risikowarnung aktiv.';
    el.warnungen.appendChild(p);
    return;
  }
  for (const w of res.warnungen) {
    const box = document.createElement('p');
    box.className = 'warnung';
    const symbol = document.createElement('span');
    symbol.className = 'warn-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = '⚠';
    const text = document.createElement('span');
    const name = (PROFILE[w.substanz] && PROFILE[w.substanz].name) || w.substanz;
    if (w.typ === 'eskalation') {
      text.textContent = 'Dosis-Eskalation (' + name + '): Das chronische Toleranzlevel liegt bei ' +
        faktor(w.wert) + ' und erreicht die Warnschwelle ' + faktor(w.schwelle) + '.';
    } else if (w.typ === 'pause') {
      text.textContent = 'Risiko nach Konsumpause (' + name + '): Die gewohnte Dosis wirkt ' +
        faktor(w.wert) + ' stärker als zuletzt gewohnt und überschreitet die Warnschwelle ' +
        faktor(w.schwelle) + '.';
    } else {
      text.textContent = 'Warnung (' + name + '): Wert ' + faktor(w.wert) +
        ', Schwelle ' + faktor(w.schwelle) + '.';
    }
    box.append(symbol, text);
    el.warnungen.appendChild(box);
  }
}

function zeigeKurve(res) {
  el.kurve.textContent = '';
  if (!res.ok) return;
  const substanzen = Object.entries(res.kennzahlen.substanzen)
    .filter(([, k]) => k.zeitSeitLetzterEinnahme !== null)
    .map(([id]) => id);
  const namen = {};
  for (const [id, p] of Object.entries(PROFILE)) namen[id] = p.name || id;
  const svg = erzeugeKurvenSvg({
    kurve: res.kurve,
    substanzen,
    namen,
    breite: 640,
    hoehe: 300
  });
  el.kurve.innerHTML = svg;
}

function zeigeVerlauf() {
  el.verlauf.textContent = '';
  const dosen = zustand.verlauf.einzeldosen;
  const muster = zustand.verlauf.muster;
  if (dosen.length === 0 && muster.length === 0) {
    const p = document.createElement('p');
    p.className = 'leer';
    p.textContent = 'Noch keine Einträge im Verlauf.';
    el.verlauf.appendChild(p);
    return;
  }

  if (dosen.length > 0) {
    const titel = document.createElement('h3');
    titel.textContent = 'Einzeldosen';
    el.verlauf.appendChild(titel);
    const liste = document.createElement('ul');
    liste.className = 'verlauf-liste';
    dosen
      .map((d, index) => ({ ...d, index }))
      .sort((a, b) => a.zeitpunkt - b.zeitpunkt || a.index - b.index)
      .forEach((d) => {
        const li = document.createElement('li');
        const text = document.createElement('span');
        const name = (PROFILE[d.substanz] && PROFILE[d.substanz].name) || d.substanz;
        text.textContent = 'Tag ' + Math.floor(d.zeitpunkt / 24) + ', Stunde ' +
          zahl(d.zeitpunkt % 24, 1) + ' — ' + name + ', Faktor ' + zahl(d.menge, 2);
        const entfernen = document.createElement('button');
        entfernen.type = 'button';
        entfernen.textContent = 'Entfernen';
        entfernen.setAttribute('aria-label', 'Einzeldose entfernen: ' + text.textContent);
        entfernen.addEventListener('click', () => {
          zustand.verlauf.einzeldosen.splice(d.index, 1);
          speichereStand();
          setzeMeldung('Einzeldose entfernt.');
          zeigeAlles();
        });
        li.append(text, entfernen);
        liste.appendChild(li);
      });
    el.verlauf.appendChild(liste);
  }

  if (muster.length > 0) {
    const titel = document.createElement('h3');
    titel.textContent = 'Wiederholungsmuster';
    el.verlauf.appendChild(titel);
    const liste = document.createElement('ul');
    liste.className = 'verlauf-liste';
    muster.forEach((m, index) => {
      const li = document.createElement('li');
      const text = document.createElement('span');
      const name = (PROFILE[m.substanz] && PROFILE[m.substanz].name) || m.substanz;
      const start = Number.isFinite(m.start) ? m.start : 0;
      text.textContent = name + ', Faktor ' + zahl(m.menge, 2) +
        ', alle ' + zahl(m.intervall, 2) + ' h, Dauer ' + zahl(m.dauer, 2) + ' Tage, ' +
        'Start Tag ' + Math.floor(start / 24) + ', Stunde ' + zahl(start % 24, 1);
      const entfernen = document.createElement('button');
      entfernen.type = 'button';
      entfernen.textContent = 'Entfernen';
      entfernen.setAttribute('aria-label', 'Muster entfernen: ' + text.textContent);
      entfernen.addEventListener('click', () => {
        zustand.verlauf.muster.splice(index, 1);
        speichereStand();
        setzeMeldung('Muster entfernt.', false, el.musterMeldung);
        zeigeAlles();
      });
      li.append(text, entfernen);
      liste.appendChild(li);
    });
    el.verlauf.appendChild(liste);
  }
}

function rendere() {
  const res = simuliere(PROFILE, verlaufFuerKern());
  zeigeWarnungen(res);
  zeigeKennzahlen(res);
  zeigeKurve(res);
  zeigeVerlauf();
}

function zeigeAlles() {
  zustand.horizontTage = begrenzterHorizont(zustand.horizontTage);
  el.horizont.value = String(zustand.horizontTage);
  rendere();
}

function begrenzterHorizont(wert) {
  const n = Number(wert);
  if (!Number.isFinite(n) || n < 0) return 14;
  return n;
}

function fuegeEinzeldoseHinzu(ereignis) {
  ereignis.preventDefault();
  const substanz = el.substanz.value;
  const menge = Number(el.menge.value);
  const tag = Number(el.tag.value);
  const stunde = Number(el.stunde.value);

  if (!Number.isFinite(tag) || tag < 0 || !Number.isFinite(stunde) || stunde < 0) {
    setzeMeldung('Tag und Stunde müssen Zahlen ab 0 sein.', true);
    return;
  }
  if (!Number.isFinite(menge) || menge <= 0) {
    setzeMeldung('Die relative Menge muss eine Zahl größer als 0 sein.', true);
    return;
  }

  const kandidat = {
    einzeldosen: [
      ...zustand.verlauf.einzeldosen,
      { substanz, menge, zeitpunkt: tag * 24 + stunde }
    ],
    muster: zustand.verlauf.muster
  };
  kandidat.horizont = effektiverHorizont(kandidat);
  const pruefung = simuliere(PROFILE, kandidat);
  if (!pruefung.ok) {
    setzeMeldung(pruefung.grund, true);
    return;
  }
  zustand.verlauf.einzeldosen.push({ substanz, menge, zeitpunkt: tag * 24 + stunde });
  speichereStand();
  setzeMeldung('Einnahme hinzugefügt.');
  rendere();
}

function fuegeMusterHinzu(ereignis) {
  ereignis.preventDefault();
  const substanz = el.musterSubstanz.value;
  const menge = Number(el.musterMenge.value);
  const intervall = Number(el.musterIntervall.value);
  const dauer = Number(el.musterDauer.value);
  const startTag = Number(el.musterStartTag.value);
  const startStunde = Number(el.musterStartStunde.value);

  if (!Number.isFinite(startTag) || startTag < 0 || !Number.isFinite(startStunde) || startStunde < 0) {
    setzeMeldung('Start-Tag und Start-Stunde müssen Zahlen ab 0 sein.', true, el.musterMeldung);
    return;
  }
  if (!Number.isFinite(menge) || menge <= 0) {
    setzeMeldung('Die relative Menge muss eine Zahl größer als 0 sein.', true, el.musterMeldung);
    return;
  }
  if (!Number.isFinite(intervall) || intervall <= 0) {
    setzeMeldung('Das Intervall muss eine Zahl größer als 0 Stunden sein.', true, el.musterMeldung);
    return;
  }
  if (!Number.isFinite(dauer) || dauer <= 0) {
    setzeMeldung('Die Dauer muss eine Zahl größer als 0 Tage sein.', true, el.musterMeldung);
    return;
  }

  const neuesMuster = { substanz, menge, intervall, dauer, start: startTag * 24 + startStunde };
  const kandidat = {
    einzeldosen: zustand.verlauf.einzeldosen,
    muster: [...zustand.verlauf.muster, neuesMuster]
  };
  kandidat.horizont = effektiverHorizont(kandidat);
  const pruefung = simuliere(PROFILE, kandidat);
  if (!pruefung.ok) {
    setzeMeldung(pruefung.grund, true, el.musterMeldung);
    return;
  }
  zustand.verlauf.muster.push(neuesMuster);
  speichereStand();
  setzeMeldung('Muster hinzugefügt.', false, el.musterMeldung);
  rendere();
}

function fuegeHorizontHinzu() {
  const roh = Number(el.horizont.value);
  if (!Number.isFinite(roh) || roh < 0) {
    setzeMeldung('Der Beobachtungshorizont muss eine Zahl ab 0 Tagen sein.', true);
    el.horizont.value = String(zustand.horizontTage);
    return;
  }
  zustand.horizontTage = roh;
  speichereStand();
  rendere();
}

function loescheAlleDaten() {
  const ok = window.confirm('Alle gespeicherten Daten im Browser wirklich löschen?');
  if (!ok) return;
  try {
    loesche(SPEICHER_BACKEND);
  } catch {
    setzeMeldung('Löschen im Browser nicht möglich.', true, el.speicherHinweis);
    return;
  }
  zustand.verlauf.einzeldosen.length = 0;
  zustand.verlauf.muster.length = 0;
  zustand.horizontTage = 14;
  setzeMeldung('Alle Daten wurden aus dem Browser gelöscht.', false, el.speicherHinweis);
  setzeMeldung('');
  setzeMeldung('', false, el.musterMeldung);
  zeigeAlles();
}

fuellSubstanzAuswahl();
ladeGespeichertenStand();
el.form.addEventListener('submit', fuegeEinzeldoseHinzu);
el.musterForm.addEventListener('submit', fuegeMusterHinzu);
el.horizont.addEventListener('input', fuegeHorizontHinzu);
el.profilSubstanz.addEventListener('change', zeigeProfil);
el.loeschen.addEventListener('click', loescheAlleDaten);
zeigeProfil();
zeigeAlles();
