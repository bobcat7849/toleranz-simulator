// Reiner SVG-Kurven-Renderer ohne DOM-Zugriff (ADR-002, ADR-004).
// Nimmt Kurvenpunkte + Zielbreite und liefert SVG-Markup als String.

const MAX_PUNKTE_SERIE = 1500;
const FARBEN = ['#274a8c', '#5e3d8c', '#1e5c2e', '#8a4b0f', '#0f6b73', '#7a2d55'];

function escapeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function zahlDe(x, n = 1) {
  return Number(x).toFixed(n).replace('.', ',');
}

function tagDe(x, n = 1) {
  return Number(x).toFixed(n).replace(/\.?0+$/, '').replace('.', ',');
}

function koordinate(x) {
  return Number(x).toFixed(1);
}

function dezimiereIndizes(laenge, maxPunkte = MAX_PUNKTE_SERIE) {
  if (laenge <= maxPunkte) {
    const alle = new Array(laenge);
    for (let i = 0; i < laenge; i++) alle[i] = i;
    return alle;
  }
  const indizes = [];
  const schritt = (laenge - 1) / (maxPunkte - 1);
  let letzter = -1;
  for (let i = 0; i < maxPunkte; i++) {
    const idx = Math.round(i * schritt);
    if (idx !== letzter) {
      indizes.push(idx);
      letzter = idx;
    }
  }
  if (indizes[indizes.length - 1] !== laenge - 1) indizes.push(laenge - 1);
  return indizes;
}

function xTickSchritt(daysMax) {
  const roh = daysMax / 6;
  const kandidaten = [0.25, 0.5, 1, 2, 3, 5, 7, 10, 14, 21, 28, 56, 112];
  for (const k of kandidaten) {
    if (k >= roh) return k;
  }
  return Math.ceil(roh / 56) * 56;
}

function yTickSchritt(yMax) {
  const roh = yMax / 4;
  if (roh <= 0) return 1;
  const potenz = Math.pow(10, Math.floor(Math.log10(roh)));
  const norm = roh / potenz;
  if (norm <= 1) return potenz;
  if (norm <= 2) return 2 * potenz;
  if (norm <= 5) return 5 * potenz;
  return 10 * potenz;
}

export function erzeugeKurvenSvg({
  kurve = [],
  substanzen = [],
  namen = {},
  breite = 640,
  hoehe = 280
} = {}) {
  const W = Math.max(240, Number(breite) || 640);
  const H = Math.max(180, Number(hoehe) || 280);
  const randLinks = 48;
  const randRechts = 14;
  const randOben = 16;
  const randUnten = 34;
  const plotB = Math.max(40, W - randLinks - randRechts);
  const plotH = Math.max(40, H - randOben - randUnten);

  const punkte = Array.isArray(kurve) ? kurve : [];
  const tMaxRoh = punkte.length ? punkte[punkte.length - 1].t : 0;
  const tMax = Math.max(Number(tMaxRoh) || 0, 24);

  let yMaxRoh = 1.2;
  for (const pt of punkte) {
    if (Number.isFinite(pt.wirkung)) yMaxRoh = Math.max(yMaxRoh, pt.wirkung * 1.08);
    for (const id of substanzen) {
      const v = pt.tf && pt.tf[id];
      if (Number.isFinite(v)) yMaxRoh = Math.max(yMaxRoh, v * 1.08);
    }
  }
  const ySchritt = yTickSchritt(yMaxRoh);
  const yMax = Math.max(ySchritt, Math.ceil(yMaxRoh / ySchritt) * ySchritt);

  const X = (t) => randLinks + (Math.max(0, Math.min(tMax, t)) / tMax) * plotB;
  const Y = (w) => randOben + (1 - Math.max(0, Math.min(yMax, w)) / yMax) * plotH;

  const teile = [];
  teile.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeXml(ariaLabel(punkte, substanzen, namen, tMax))}" class="kurven-svg">`);

  // Achsenbeschriftungen und Raster
  teile.push(`<rect x="${randLinks}" y="${randOben}" width="${plotB}" height="${plotH}" fill="#ffffff" stroke="#cfd5df" stroke-width="1" />`);

  for (let v = 0; v <= yMax + 1e-9; v += ySchritt) {
    const y = Y(v);
    teile.push(`<line x1="${randLinks}" y1="${koordinate(y)}" x2="${randLinks + plotB}" y2="${koordinate(y)}" stroke="#e4e8ef" stroke-width="1" />`);
    teile.push(`<text x="${randLinks - 6}" y="${koordinate(y + 4)}" text-anchor="end" font-size="11" fill="#4d5563">${escapeXml(zahlDe(v, 1) + '×')}</text>`);
  }

  const daysMax = tMax / 24;
  const xSchritt = xTickSchritt(daysMax);
  for (let d = 0; d <= daysMax + 1e-9; d += xSchritt) {
    const x = X(d * 24);
    const anker = x <= randLinks + 2 ? 'start' : (x >= randLinks + plotB - 2 ? 'end' : 'middle');
    teile.push(`<line x1="${koordinate(x)}" y1="${randOben}" x2="${koordinate(x)}" y2="${randOben + plotH}" stroke="#eef1f5" stroke-width="1" />`);
    teile.push(`<text x="${koordinate(x)}" y="${randOben + plotH + 16}" text-anchor="${anker}" font-size="11" fill="#4d5563">${escapeXml(tagDe(d, 2) + ' d')}</text>`);
  }

  teile.push(`<text x="${randLinks + plotB / 2}" y="${H - 4}" text-anchor="middle" font-size="12" fill="#1d2430">Zeit (Tage)</text>`);
  teile.push(`<text x="12" y="${randOben + plotH / 2}" text-anchor="middle" font-size="12" fill="#1d2430" transform="rotate(-90 12 ${randOben + plotH / 2})">Werte (×-Faktoren)</text>`);

  if (punkte.length === 0) {
    teile.push(`<text x="${randLinks + plotB / 2}" y="${randOben + plotH / 2}" text-anchor="middle" font-size="13" fill="#4d5563">Noch keine Kurvenpunkte</text>`);
  } else {
    const idxs = dezimiereIndizes(punkte.length);
    const wirksam = idxs
      .map((i) => `${koordinate(X(punkte[i].t))},${koordinate(Y(punkte[i].wirkung || 0))}`)
      .join(' ');
    teile.push(`<polyline class="serie-wirkung" data-serie="wirkung" fill="none" stroke="#a11d17" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${wirksam}" />`);

    substanzen.forEach((id, sIndex) => {
      const farbe = FARBEN[sIndex % FARBEN.length];
      const punkteSerie = idxs
        .map((i) => {
          const v = (punkte[i].tf && Number.isFinite(punkte[i].tf[id])) ? punkte[i].tf[id] : 1;
          return `${koordinate(X(punkte[i].t))},${koordinate(Y(v))}`;
        })
        .join(' ');
      teile.push(`<polyline class="serie-toleranz" data-serie="toleranz-${escapeXml(id)}" fill="none" stroke="${farbe}" stroke-width="1.5" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round" points="${punkteSerie}" />`);
    });
  }

  // Legende als Text mit Strichart-Hinweis (nicht allein über Farbe)
  teile.push(`<g class="legende" font-size="11" fill="#1d2430">`);
  const lx = randLinks;
  const ly = randOben + plotH - 8;
  const legendeBreite = Math.max(60, plotB);
  const proZeile = Math.max(1, Math.floor(legendeBreite / 170));
  const eintraege = [
    { text: 'Wirkspiegel (relativ, durchgezogen)', farbe: '#a11d17', strich: null },
    ...substanzen.map((id, i) => ({
      text: 'Toleranzlevel ' + (namen[id] || id) + ' (gestrichelt)',
      farbe: FARBEN[i % FARBEN.length],
      strich: '6 4'
    }))
  ];
  eintraege.forEach((e, i) => {
    const spalte = i % proZeile;
    const zeile = Math.floor(i / proZeile);
    const px = lx + spalte * (legendeBreite / proZeile);
    const py = Math.max(randOben + 12, ly - zeile * 13);
    teile.push(`<line x1="${koordinate(px)}" y1="${koordinate(py)}" x2="${koordinate(px + 16)}" y2="${koordinate(py)}" stroke="${e.farbe}" stroke-width="2"${e.strich ? ` stroke-dasharray="${e.strich}"` : ''} />`);
    teile.push(`<text x="${koordinate(px + 20)}" y="${koordinate(py + 4)}">${escapeXml(e.text)}</text>`);
  });
  teile.push(`</g>`);

  teile.push(`</svg>`);
  return teile.join('');
}

function ariaLabel(punkte, substanzen, namen, tMax) {
  if (punkte.length === 0) {
    return 'Leere Kurve ohne Kurvenpunkte; Achsen in Tagen und ×-Faktoren.';
  }
  const tage = tagDe(tMax / 24, 1);
  let maxWirkung = 0;
  for (const pt of punkte) maxWirkung = Math.max(maxWirkung, pt.wirkung || 0);
  const namenListe = substanzen.map((id) => namen[id] || id);
  const toleranzText = namenListe.length
    ? ' und Toleranzlevel für ' + namenListe.join(', ')
    : '';
  return `Kurve über ${tage} Tage: Wirkspiegel${toleranzText}; ` +
    `maximaler Wirkspiegel ${zahlDe(maxWirkung, 2)}×; durchgezogene Wirklinie, gestrichelte Toleranzlinien.`;
}
