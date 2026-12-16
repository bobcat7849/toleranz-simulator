// Substanzprofile als reine Daten (ADR-003, NFR-005).
// Mengen sind relative Vielfache der gewohnten Dosis, Zeiten in Stunden.
export const PROFILE = {
  kokain: {
    name: 'Kokain',
    klasse: 'stimulanz',
    wirkungHW: 0.75,
    akut: { hw: 1.5, aufbau: 2.0, gewicht: 0.4 },
    chronisch: { hw: 120, aufbau: 0.2, gewicht: 0.5 },
    cross: { amphetamin: 0.3 },
    warnSchwellen: { eskalation: 1.5, pause: 1.25 }
  },
  amphetamin: {
    name: 'Amphetamin',
    klasse: 'stimulanz',
    wirkungHW: 5,
    akut: { hw: 8, aufbau: 1.2, gewicht: 0.35 },
    chronisch: { hw: 168, aufbau: 0.15, gewicht: 0.5 },
    cross: { kokain: 0.3 },
    warnSchwellen: { eskalation: 1.5, pause: 1.25 }
  },
  lsd: {
    name: 'LSD',
    klasse: 'psychedelikum',
    wirkungHW: 6,
    akut: { hw: 10, aufbau: 0.8, gewicht: 0.15 },
    chronisch: { hw: 60, aufbau: 0.7, gewicht: 0.8 },
    cross: {},
    warnSchwellen: { eskalation: 1.5, pause: 1.25 }
  }
};

export const KLASSEN_NAMEN = {
  stimulanz: 'Stimulanzien',
  psychedelikum: 'Psychedelika'
};
