// Substanzprofile als reine Daten (ADR-003, NFR-005).
// Mengen sind relative Vielfache der gewohnten Dosis, Zeiten in Stunden.
// Feintuning mit Literatur-Quellen: jede Parameterzeile verweist per [Sx] auf QUELLEN;
// die vollständige Zuordnung steht in PARAMETER_QUELLEN.

export const QUELLEN = {
  S1: 'Passie et al. 2008, "The Pharmacology of Lysergic Acid Diethylamide: A Review", CNS Neurosci Ther, PMC6494066 — Toleranz nach 2–3 Tagen täglicher Gabe; nach 3 Tagen Placebo typische Wirkung am 4. Tag wieder.',
  S2: 'Abramson et al. 1956 / Isbell et al. 1956, zusammengefasst in Liester 2016, "Tolerance to Lysergic Acid Diethylamide: Overview, Correlates, and Clinical Implications" — mentale Toleranz ab 24 h, Maximum um Tag 4, Rückbildung nach Tagen bis ~1–2 Wochen (C-005-Anker).',
  S3: 'Dolder et al. 2015, "Pharmacokinetics and Concentration-Effect Relationship of Oral LSD in Humans", Int J Neuropsychopharmacol 19:pyv072 — Eliminations-HW 3,6±0,9 h, subjektive Wirkung 8–12 h; keine signifikante akute Toleranz (Dolder et al. 2017, "Modern Clinical Research on LSD", PMC5603820).',
  S4: 'Chow et al. 1985, "Kinetics of cocaine distribution, elimination, and chronotropic effects", Clin Pharmacol Ther 38:318–324 — Eliminations-HW Kokain 48 min.',
  S5: 'Ambre et al. 1988, "Acute tolerance to cocaine in humans", Clin Pharmacol Ther 44:1–8, PMID 3390996 — akute Toleranz der chronotropen Wirkung mit HW 31±13 min auf 33 % des Peaks bei konstantem Spiegel.',
  S6: 'Ward et al. 1997, "Binge cocaine self-administration by humans: smoked cocaine", Behav Pharmacol 8:736–744, PMID 9832960 — akute Toleranz innerhalb der Session, Abbau innerhalb 3 h nach Sessionende.',
  S7: 'Fischman et al. 1985, "Acute tolerance development to the cardiovascular and subjective effects of cocaine", JPET 235:677–682, PMID 4078729 — akute Toleranz innerhalb 24 h weitgehend abgebaut.',
  S8: 'Tella et al. 1999, "Cardiovascular responses to cocaine self-administration: acute and chronic tolerance", Eur J Pharmacol 383:57–68, PMID 10556682 — chronische Toleranz, signifikante Änderungen bis Woche 4.',
  S9: 'Emmett-Oglesby et al. 1993, "Tolerance to self-administration of cocaine in rats: time course and dose–response", Drug Alcohol Depend 32:247–256, PMID 8348876 — Toleranz plateaubildend ab Tag 4, Erholung binnen 6 Tagen nach Beendigung.',
  S10: 'Wood & Emmett-Oglesby 1986, "Characteristics of tolerance, recovery from tolerance and cross-tolerance for cocaine used as a discriminative stimulus", JPET 237:120–125, PMID 3958961 — Toleranzaufbau und Erholung über ~18 Tage; Cross-Toleranz mit d-Amphetamin.',
  S11: 'Brauer et al. 1996, "Acute tolerance to subjective but not cardiovascular effects of d-amphetamine in normal, healthy men", J Clin Psychopharmacol 16:72–76, PMID 8834422 — akute Toleranz subjektiver Effekte innerhalb der Session; Wirkung Peak 1,5–2 h, Baseline 3–4 h.',
  S12: 'Dependence, withdrawal and rebound of CNS drugs: an update, PMC7425303 — Amphetamin-Plasma-HW ~9–11 h; Erholungsverlauf über Tage bis Wochen.',
  S13: 'ACNP, "Chronic Amphetamine Use and Abuse", Kapitel 162 — kontinuierliche Stimulanzgabe: Resttoleranz 7–14 Tage nach Entzug; Amphetamin hat längere Wirkdauer als Kokain.',
  S14: 'Peltier et al. 1996, JPET 277:212–218, PMID 8613921; Woolverton et al. 1978, JPET 205:525–535, PMID 660527 — Cross-Toleranz zwischen Kokain und Amphetamin (partiell modelliert).',
  S15: 'Kalibrierung an den 9 abgenommenen Prototyp-Szenarien (docs/architecture/solution.md, ADR-003/ADR-005) im Rahmen der C-005-Anker (docs/requirements.md).',
  SPEC: 'docs/requirements.md FR-011/FR-012 und docs/architecture/decisions/ADR-005 — Warnschwellen Standard 1,5 (Eskalation) und 1,25 (Pause).'
};

export const PROFILE = {
  kokain: {
    name: 'Kokain',
    klasse: 'stimulanz',
    wirkungHW: 0.75, // [S4] Eliminations-HW ~48 min
    akut: {
      hw: 1.0, // [S5][S6][S7][S15] akute Toleranz klingt innerhalb Stunden ab
      aufbau: 2.0, // [S5][S7][S15]
      gewicht: 0.4 // [S5][S7][S15]
    },
    chronisch: {
      hw: 120, // [S8][S9][S10] 5 Tage; zwischen Erholung ~6 Tagen und ~18 Tagen
      aufbau: 0.2, // [S8][S15]
      gewicht: 0.5 // [S8][S15]
    },
    cross: { amphetamin: 0.3 }, // [S10][S14] partielle Cross-Toleranz
    warnSchwellen: { eskalation: 1.5, pause: 1.25 } // [SPEC]
  },
  amphetamin: {
    name: 'Amphetamin',
    klasse: 'stimulanz',
    wirkungHW: 5, // [S11][S12] Wirkdauer einige Stunden, Plasma-HW ~9–11 h
    akut: {
      hw: 8, // [S11][S12][S15] akute Toleranz in der Session, HW in Stunden
      aufbau: 1.2, // [S11][S15]
      gewicht: 0.35 // [S11][S15]
    },
    chronisch: {
      hw: 192, // [S13] 8 Tage; Resttoleranz 7–14 Tage nach Entzug
      aufbau: 0.15, // [S13][S15]
      gewicht: 0.5 // [S13][S15]
    },
    cross: { kokain: 0.3 }, // [S10][S14] partielle Cross-Toleranz
    warnSchwellen: { eskalation: 1.5, pause: 1.25 } // [SPEC]
  },
  lsd: {
    name: 'LSD',
    klasse: 'psychedelikum',
    wirkungHW: 6, // [S3] subjektive Wirkung 8–12 h
    akut: {
      hw: 10, // [S3][S15] kurze Komponente; LSD zeigt kaum akute Toleranz
      aufbau: 0.3, // [S3][S15] reduziert gegenüber Prototyp (keine signifikante akute Toleranz)
      gewicht: 0.1 // [S3][S15]
    },
    chronisch: {
      hw: 60, // [S2][S15] 2,5 Tage; C-005-Anker 2–3 Tage, Erholung ~1–2 Wochen
      aufbau: 0.7, // [S1][S2][S15] Toleranz nach wenigen Tagen, Maximum um Tag 4
      gewicht: 0.8 // [S1][S2][S15]
    },
    cross: {}, // [S2] im v1-Umfang keine weitere psychedelische Substanz
    warnSchwellen: { eskalation: 1.5, pause: 1.25 } // [SPEC]
  }
};

// Parameter → Literatur-Quellen (Pfade relativ zu PROFILE).
export const PARAMETER_QUELLEN = {
  'kokain.wirkungHW': ['S4'],
  'kokain.akut.hw': ['S5', 'S6', 'S7', 'S15'],
  'kokain.akut.aufbau': ['S5', 'S7', 'S15'],
  'kokain.akut.gewicht': ['S5', 'S7', 'S15'],
  'kokain.chronisch.hw': ['S8', 'S9', 'S10'],
  'kokain.chronisch.aufbau': ['S8', 'S15'],
  'kokain.chronisch.gewicht': ['S8', 'S15'],
  'kokain.cross.amphetamin': ['S10', 'S14'],
  'kokain.warnSchwellen.eskalation': ['SPEC'],
  'kokain.warnSchwellen.pause': ['SPEC'],

  'amphetamin.wirkungHW': ['S11', 'S12'],
  'amphetamin.akut.hw': ['S11', 'S12', 'S15'],
  'amphetamin.akut.aufbau': ['S11', 'S15'],
  'amphetamin.akut.gewicht': ['S11', 'S15'],
  'amphetamin.chronisch.hw': ['S13'],
  'amphetamin.chronisch.aufbau': ['S13', 'S15'],
  'amphetamin.chronisch.gewicht': ['S13', 'S15'],
  'amphetamin.cross.kokain': ['S10', 'S14'],
  'amphetamin.warnSchwellen.eskalation': ['SPEC'],
  'amphetamin.warnSchwellen.pause': ['SPEC'],

  'lsd.wirkungHW': ['S3'],
  'lsd.akut.hw': ['S3', 'S15'],
  'lsd.akut.aufbau': ['S3', 'S15'],
  'lsd.akut.gewicht': ['S3', 'S15'],
  'lsd.chronisch.hw': ['S2', 'S15'],
  'lsd.chronisch.aufbau': ['S1', 'S2', 'S15'],
  'lsd.chronisch.gewicht': ['S1', 'S2', 'S15'],
  'lsd.cross': ['S2'],
  'lsd.warnSchwellen.eskalation': ['SPEC'],
  'lsd.warnSchwellen.pause': ['SPEC']
};

export const KLASSEN_NAMEN = {
  stimulanz: 'Stimulanzien',
  psychedelikum: 'Psychedelika'
};
