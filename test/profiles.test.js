import test from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE } from '../src/profiles.js';
import { simuliere, SCHRITT } from '../src/core.js';

function peakZusatzRatio(substanz) {
  const p = PROFILE[substanz];
  const res = simuliere(PROFILE, {
    einzeldosen: [
      { substanz, menge: 1, zeitpunkt: 0 },
      { substanz, menge: 1, zeitpunkt: 0.5 }
    ],
    muster: [],
    horizont: 1
  });
  assert.equal(res.ok, true);
  const bei0 = res.kurve.find((pt) => pt.t === 0).wirkung;
  const bei025 = res.kurve.find((pt) => pt.t === 0.25).wirkung;
  const bei05 = res.kurve.find((pt) => pt.t === 0.5).wirkung;
  const vorZweiter = bei025 * Math.pow(2, -SCHRITT / p.wirkungHW);
  return (bei05 - vorZweiter) / bei0;
}

test('T9.2 C-005-Anker LSD: chronische Halbwertszeit 2–3 Tage, nach 14 Tagen Pause ≤ 1,05', () => {
  const res24 = simuliere(PROFILE, {
    einzeldosen: [{ substanz: 'lsd', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 24
  });
  const res48 = simuliere(PROFILE, {
    einzeldosen: [{ substanz: 'lsd', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 48
  });
  const ex24 = res24.kennzahlen.substanzen.lsd.eskalationsmass - 1;
  const ex48 = res48.kennzahlen.substanzen.lsd.eskalationsmass - 1;
  assert.ok(ex24 > 0 && ex48 > 0);
  const hwStunden = 24 / Math.log2(ex24 / ex48);
  assert.ok(hwStunden >= 48 && hwStunden <= 72,
    `LSD chronische HW ${hwStunden.toFixed(1)} h in [48, 72] h (2–3 Tage)`);

  const res14 = simuliere(PROFILE, {
    einzeldosen: [{ substanz: 'lsd', menge: 1, zeitpunkt: 0 }],
    muster: [],
    horizont: 14 * 24
  });
  const lsdEnde = res14.kennzahlen.substanzen.lsd;
  assert.ok(lsdEnde.eskalationsmass >= 1);
  assert.ok(lsdEnde.eskalationsmass <= 1.05);
  assert.ok(lsdEnde.toleranzlevel <= 1.05);
});

test('T9.2 C-005-Anker Kokain/Amphetamin: akute Toleranz in der Session plus chronischer Aufbau', () => {
  for (const substanz of ['kokain', 'amphetamin']) {
    const ratio = peakZusatzRatio(substanz);
    assert.ok(ratio < 0.75, `${substanz}: zweite Dosis in Session wirkt schwächer (${ratio.toFixed(2)})`);

    const kurz = simuliere(PROFILE, {
      einzeldosen: [],
      muster: [{ substanz, menge: 1, intervall: 24, dauer: 2, start: 0 }],
      horizont: 24
    });
    const lang = simuliere(PROFILE, {
      einzeldosen: [],
      muster: [{ substanz, menge: 1, intervall: 24, dauer: 21, start: 0 }],
      horizont: 480
    });
    const eKurz = kurz.kennzahlen.substanzen[substanz].eskalationsmass;
    const eLang = lang.kennzahlen.substanzen[substanz].eskalationsmass;
    assert.ok(eLang > 1.2, `${substanz}: chronischer Aufbau sichtbar (${eLang.toFixed(2)})`);
    assert.ok(eLang > eKurz, `${substanz}: chronisches Level steigt über die Zeit`);
  }
});
