// Dünne DOM-Schale (ADR-003): Eingaben, Anzeige und deutsche Texte.
// Simulation, Daten und Formatierung der Modellwerte liegen in den reinen Modulen.
import { simuliere } from './core.js';
import { PROFILE, KLASSEN_NAMEN } from './profiles.js';
import { erzeugeKurvenSvg } from './chart.js';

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
  kennzahlen: document.getElementById('kennzahlen'),
  kurve: document.getElementById('kurve'),
  verlauf: document.getElementById('verlauf')
};

const zahl = (x, n = 2) => Number(x).toFixed(n).replace('.', ',');
const faktor = (x, n = 2) => zahl(x, n) + '×';

function zeitText(t) {
  const stunden = Math.max(0, t);
  if (stunden < 48) return zahl(stunden, 1) + ' h';
  const tage = Math.floor(stunden / 24);
  const rest = Math.round(stunden - tage * 24);
  return rest === 0 ? tage + ' d' : tage + ' d ' + rest + ' h';
}

function letztesEreignis() {
  let letzte = 0;
  for (const d of zustand.verlauf.einzeldosen) {
    if (d.zeitpunkt > letzte) letzte = d.zeitpunkt;
  }
  return letzte;
}

function effektiverHorizont() {
  return letztesEreignis() + zustand.horizontTage * 24;
}

function setzeMeldung(text, istFehler = false) {
  el.meldung.textContent = text;
  el.meldung.classList.toggle('fehler', istFehler);
}

function fuellSubstanzAuswahl() {
  const auswahl = el.substanz;
  auswahl.textContent = '';
  for (const [id, p] of Object.entries(PROFILE)) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = p.name || id;
    auswahl.appendChild(option);
  }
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
  const eintraege = zustand.verlauf.einzeldosen;
  if (eintraege.length === 0) {
    const p = document.createElement('p');
    p.className = 'leer';
    p.textContent = 'Noch keine Einnahmen im Verlauf.';
    el.verlauf.appendChild(p);
    return;
  }
  const liste = document.createElement('ul');
  liste.className = 'verlauf-liste';
  eintraege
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
      entfernen.setAttribute('aria-label', 'Einnahme entfernen: ' + text.textContent);
      entfernen.addEventListener('click', () => {
        zustand.verlauf.einzeldosen.splice(d.index, 1);
        setzeMeldung('Einnahme entfernt.');
        zeigeAlles();
      });
      li.append(text, entfernen);
      liste.appendChild(li);
    });
  el.verlauf.appendChild(liste);
}

function rendere() {
  const res = simuliere(PROFILE, verlaufFuerKern());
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
    muster: zustand.verlauf.muster,
    horizont: effektiverHorizont()
  };
  const pruefung = simuliere(PROFILE, kandidat);
  if (!pruefung.ok) {
    setzeMeldung(pruefung.grund, true);
    return;
  }
  zustand.verlauf.einzeldosen.push({ substanz, menge, zeitpunkt: tag * 24 + stunde });
  setzeMeldung('Einnahme hinzugefügt.');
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
  rendere();
}

fuellSubstanzAuswahl();
el.form.addEventListener('submit', fuegeEinzeldoseHinzu);
el.horizont.addEventListener('input', fuegeHorizontHinzu);
zeigeAlles();
