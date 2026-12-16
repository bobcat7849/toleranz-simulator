import test from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeKurvenSvg } from '../src/chart.js';

function fixtureKurve(anzahlPunkte = 9, tMax = 48) {
  const punkte = [];
  for (let i = 0; i < anzahlPunkte; i++) {
    const t = (i / Math.max(1, anzahlPunkte - 1)) * tMax;
    punkte.push({
      t,
      wirkung: 1 + Math.sin((i / Math.max(1, anzahlPunkte - 1)) * Math.PI),
      tf: {
        kokain: 1 + (t / tMax) * 1.5,
        amphetamin: 1 + (t / tMax) * 0.8
      }
    });
  }
  return punkte;
}

function pruefeWohlgeformt(svg) {
  assert.equal(typeof svg, 'string');
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.endsWith('</svg>'));
  assert.ok(!/NaN|undefined/.test(svg), 'keine NaN/undefined-Attribute');
  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z][\w:-]*)([^>]*)>/g;
  let m;
  while ((m = tagRe.exec(svg))) {
    const schliessend = m[1] === '/';
    const name = m[2];
    const selfClosing = /\/\s*$/.test(m[3]);
    if (schliessend) {
      assert.equal(stack.pop(), name, 'Schließtag passt');
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], 'alle Tags geschlossen');
}

function punkteJePolyline(svg) {
  const ergebnis = [];
  const re = /<polyline\b[^>]*\bpoints="([^"]*)"/g;
  let m;
  while ((m = re.exec(svg))) {
    const punkte = m[1].trim().split(/\s+/).filter(Boolean);
    ergebnis.push({ tag: m[0], punkte });
  }
  return ergebnis;
}

test('T4.1 Wohlgeformtes SVG: String mit viewBox, ohne DOM in Node', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(),
    substanzen: ['kokain', 'amphetamin'],
    namen: { kokain: 'Kokain', amphetamin: 'Amphetamin' },
    breite: 640
  });
  pruefeWohlgeformt(svg);
  assert.match(svg, /viewBox="0 0 640 280"/);
});

test('T4.2 Serienanzahl: Wirkung + 2 Toleranz-Serien = 3 Linien, Legende nennt alle drei', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(),
    substanzen: ['kokain', 'amphetamin'],
    namen: { kokain: 'Kokain', amphetamin: 'Amphetamin' }
  });
  const teile = punkteJePolyline(svg);
  assert.equal(teile.length, 3);
  assert.ok(svg.includes('Wirkspiegel (relativ, durchgezogen)'));
  assert.ok(svg.includes('Toleranzlevel Kokain (gestrichelt)'));
  assert.ok(svg.includes('Toleranzlevel Amphetamin (gestrichelt)'));
});

test('T4.3 Dezimierung: 5.000 Punkte → je Serie höchstens ~1.500 Punkte', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(5000, 1344),
    substanzen: ['kokain', 'amphetamin'],
    namen: { kokain: 'Kokain', amphetamin: 'Amphetamin' }
  });
  const teile = punkteJePolyline(svg);
  assert.equal(teile.length, 3);
  for (const serie of teile) {
    assert.ok(serie.punkte.length <= 1500, `Serie hat ${serie.punkte.length} Punkte`);
    assert.ok(serie.punkte.length >= 2);
  }
});

test('T4.4 Leere Eingabe: gültiges leeres SVG mit Achsen, kein Crash', () => {
  const svg = erzeugeKurvenSvg({ kurve: [], substanzen: [] });
  pruefeWohlgeformt(svg);
  assert.ok(svg.includes('Zeit (Tage)'));
  assert.ok(svg.includes('Wirkspiegel (×-Faktoren)'));
  assert.ok(svg.includes('Toleranzlevel (×-Faktoren)'));
  assert.ok(svg.includes('0 d'));
  assert.ok(svg.includes('×'));
  assert.equal(punkteJePolyline(svg).length, 0);
});

test('T4.5 Responsivität: Zielbreite 320 → viewBox, keine feste Breite über 320', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(),
    substanzen: ['kokain'],
    namen: { kokain: 'Kokain' },
    breite: 320,
    hoehe: 240
  });
  pruefeWohlgeformt(svg);
  assert.match(svg, /viewBox="0 0 320 240"/);
  const breitenAttr = [...svg.matchAll(/\bwidth="([^"]+)"/g)].map((m) => m[1]);
  for (const w of breitenAttr) {
    if (/^\d+(\.\d+)?$/.test(w)) assert.ok(Number(w) <= 320, `Breite ${w} ≤ 320`);
  }
  assert.ok(!/\bwidth="(3[2-9]\d|[4-9]\d\d|\d{4,})"/.test(svg));
});

test('T4.6 Deutsche Achsen: Zeit-Ticks in Tagen (48 h → 2 d), Wert-Achse in ×-Faktoren', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(9, 48),
    substanzen: ['kokain'],
    namen: { kokain: 'Kokain' }
  });
  assert.ok(svg.includes('>2 d</text>'));
  assert.ok(svg.includes('>1 d</text>'));
  assert.ok(svg.includes('>0 d</text>'));
  assert.ok(svg.includes('×</text>'));
  assert.ok(svg.includes('Zeit (Tage)'));
  assert.ok(svg.includes('Wirkspiegel (×-Faktoren)'));
  assert.ok(svg.includes('Toleranzlevel (×-Faktoren)'));
});

test('T4.10 Getrennte Y-Achsen: Wirkspiegel links, Toleranzlevel rechts mit eigener Skala', () => {
  const svg = erzeugeKurvenSvg({
    kurve: [
      { t: 0, wirkung: 1, tf: { kokain: 10 } },
      { t: 24, wirkung: 0.5, tf: { kokain: 6 } }
    ],
    substanzen: ['kokain'],
    namen: { kokain: 'Kokain' }
  });
  pruefeWohlgeformt(svg);
  const ticks = (klasse) => [...svg.matchAll(new RegExp(`class="${klasse}"[^>]*\\by="([^"]+)"[^>]*>([^<]+)</text>`, 'g'))]
    .map((m) => ({ y: Number(m[1]) - 4, wert: Number(m[2].replace('×', '').replace(',', '.')) }));
  const links = ticks('achse-links');
  const rechts = ticks('achse-rechts');
  assert.ok(links.length > 0 && rechts.length > 0);
  assert.ok(!links.some((t) => t.wert === 15), 'linke Achse bleibt auf Wirkspiegel-Skala');
  assert.ok(rechts.some((t) => t.wert === 15), 'rechte Achse zeigt Toleranzlevel-Skala');

  const yAufSkala = (achse, wert) => {
    const unten = achse.reduce((a, b) => (b.wert < a.wert ? b : a));
    const oben = achse.reduce((a, b) => (b.wert > a.wert ? b : a));
    return unten.y + (oben.y - unten.y) * ((wert - unten.wert) / (oben.wert - unten.wert));
  };
  const serien = punkteJePolyline(svg);
  const wirkung = serien.find((s) => s.tag.includes('serie-wirkung'));
  const toleranz = serien.find((s) => s.tag.includes('data-serie="toleranz-kokain"'));
  assert.ok(wirkung && toleranz);
  const wirkungPunkte = wirkung.punkte.map((p) => p.split(',').map(Number));
  const toleranzPunkte = toleranz.punkte.map((p) => p.split(',').map(Number));
  assert.equal(wirkungPunkte.length, 2);
  assert.equal(toleranzPunkte.length, 2);
  assert.ok(Math.abs(wirkungPunkte[0][1] - yAufSkala(links, 1)) <= 0.2, 'Wirkspiegel 1,0 auf linker Skala');
  assert.ok(Math.abs(wirkungPunkte[1][1] - yAufSkala(links, 0.5)) <= 0.2, 'Wirkspiegel 0,5 auf linker Skala');
  assert.ok(Math.abs(toleranzPunkte[0][1] - yAufSkala(rechts, 10)) <= 0.2, 'Toleranzlevel 10 auf rechter Skala');
  assert.ok(Math.abs(toleranzPunkte[1][1] - yAufSkala(rechts, 6)) <= 0.2, 'Toleranzlevel 6 auf rechter Skala');
  assert.ok(Math.abs(wirkungPunkte[1][1] - toleranzPunkte[1][1]) > 1, 'Serien liegen auf verschiedenen Skalen');
});

test('T4.7 Strichlierung: Wirkspiegel durchgezogen, Toleranz gestrichelt, nicht nur Farbe', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(),
    substanzen: ['kokain', 'amphetamin'],
    namen: { kokain: 'Kokain', amphetamin: 'Amphetamin' }
  });
  const wirkung = svg.match(/<polyline\b[^>]*class="serie-wirkung"[^>]*>/)[0];
  assert.ok(!wirkung.includes('stroke-dasharray'));
  const toleranzen = [...svg.matchAll(/<polyline\b[^>]*class="serie-toleranz"[^>]*>/g)].map((m) => m[0]);
  assert.equal(toleranzen.length, 2);
  for (const tag of toleranzen) {
    assert.match(tag, /stroke-dasharray="[^"]+"/);
  }
  assert.ok(svg.includes('durchgezogen'));
  assert.ok(svg.includes('gestrichelt'));
});

test('T4.8 aria: role="img" und deutschsprachiges aria-label', () => {
  const svg = erzeugeKurvenSvg({
    kurve: fixtureKurve(),
    substanzen: ['kokain'],
    namen: { kokain: 'Kokain' }
  });
  assert.match(svg, /role="img"/);
  const m = svg.match(/aria-label="([^"]+)"/);
  assert.ok(m);
  assert.ok(m[1].includes('Kurve über 2 Tage'));
  assert.ok(m[1].includes('Wirkspiegel'));
  assert.ok(m[1].includes('Kokain'));
});

test('T4.9 Render-Perf (Node): 8-Wochen-Kurve mit 200 Einnahmen deutlich unter 1 s', () => {
  const punkte = [];
  const schritte = Math.round(1344 / 0.25);
  for (let i = 0; i <= schritte; i++) {
    const t = i * 0.25;
    punkte.push({
      t,
      wirkung: 0.2 + (i % 50) / 100,
      tf: { kokain: 1 + t / 1344, amphetamin: 1 + t / 2688 }
    });
  }
  assert.ok(punkte.length > 5000);
  const t0 = performance.now();
  const svg = erzeugeKurvenSvg({
    kurve: punkte,
    substanzen: ['kokain', 'amphetamin'],
    namen: { kokain: 'Kokain', amphetamin: 'Amphetamin' },
    breite: 640
  });
  const dauer = performance.now() - t0;
  pruefeWohlgeformt(svg);
  assert.ok(dauer < 500, `Rendering dauerte ${dauer.toFixed(1)} ms`);
});
