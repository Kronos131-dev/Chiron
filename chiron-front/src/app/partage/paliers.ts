export type Univers = 'novice' | 'athlete' | 'legend';

export type ArretMetal = readonly [position: number, couleur: string];

export interface Palier {
  niveau: number;
  couleur: string;
  accent: string;
  bordure: string;
  halo: string;
  metal: readonly ArretMetal[];
  univers: Univers;
  lueur: string | null;
}

const BRONZE: Palier = {
  niveau: 0,
  couleur: '#ffb779',
  accent: '#ffd9b0',
  bordure: 'rgba(255, 183, 121, 0.4)',
  halo: 'rgba(255, 183, 121, 0.12)',
  metal: [
    [0, '#7a4a1c'],
    [0.46, '#ffb779'],
    [0.54, '#ffd9b0'],
    [1, '#a8672a'],
  ],
  univers: 'novice',
  lueur: null,
};

const PALIERS: Record<number, Palier> = {
  1: {
    niveau: 1,
    couleur: '#c4693f',
    accent: '#e8a27a',
    bordure: 'rgba(196, 105, 63, 0.38)',
    halo: 'rgba(196, 105, 63, 0.12)',
    metal: [
      [0, '#5a2413'],
      [0.46, '#b5562f'],
      [0.54, '#e08a5a'],
      [1, '#7a3219'],
    ],
    univers: 'novice',
    lueur: null,
  },
  2: {
    niveau: 2,
    couleur: '#4fa293',
    accent: '#94d3c4',
    bordure: 'rgba(79, 162, 147, 0.4)',
    halo: 'rgba(79, 162, 147, 0.12)',
    metal: [
      [0, '#1f4a44'],
      [0.46, '#3f8a7c'],
      [0.54, '#8fcfbe'],
      [1, '#2c625a'],
    ],
    univers: 'novice',
    lueur: null,
  },
  3: {
    niveau: 3,
    couleur: '#c98d4a',
    accent: '#ecbd80',
    bordure: 'rgba(201, 141, 74, 0.42)',
    halo: 'rgba(201, 141, 74, 0.13)',
    metal: [
      [0, '#5c3a16'],
      [0.46, '#a8702f'],
      [0.54, '#e6b068'],
      [1, '#74491d'],
    ],
    univers: 'athlete',
    lueur: null,
  },
  4: {
    niveau: 4,
    couleur: '#b9505c',
    accent: '#e59a9f',
    bordure: 'rgba(185, 80, 92, 0.44)',
    halo: 'rgba(185, 80, 92, 0.15)',
    metal: [
      [0, '#1d1c20'],
      [0.46, '#4a474e'],
      [0.54, '#97666b'],
      [1, '#2a282d'],
    ],
    univers: 'athlete',
    lueur: null,
  },
  5: {
    niveau: 5,
    couleur: '#d0432f',
    accent: '#f29a7e',
    bordure: 'rgba(208, 67, 47, 0.46)',
    halo: 'rgba(208, 67, 47, 0.15)',
    metal: [
      [0, '#3a140c'],
      [0.46, '#8f2a1c'],
      [0.54, '#cf5a3c'],
      [1, '#4e1a10'],
    ],
    univers: 'athlete',
    lueur: 'rgba(208, 67, 47, 0.35)',
  },
  6: {
    niveau: 6,
    couleur: '#d08468',
    accent: '#f5c4ac',
    bordure: 'rgba(208, 132, 104, 0.44)',
    halo: 'rgba(208, 132, 104, 0.14)',
    metal: [
      [0, '#6a3326'],
      [0.46, '#b96a52'],
      [0.54, '#f0b49c'],
      [1, '#86453a'],
    ],
    univers: 'legend',
    lueur: null,
  },
  7: {
    niveau: 7,
    couleur: '#d3b566',
    accent: '#f1e3b8',
    bordure: 'rgba(211, 181, 102, 0.5)',
    halo: 'rgba(211, 181, 102, 0.16)',
    metal: [
      [0, '#6f521a'],
      [0.46, '#b08e3c'],
      [0.54, '#ece6d4'],
      [1, '#7e5f22'],
    ],
    univers: 'legend',
    lueur: 'rgba(211, 181, 102, 0.4)',
  },
  8: {
    niveau: 8,
    couleur: '#f0be4a',
    accent: '#ffe9ae',
    bordure: 'rgba(240, 190, 74, 0.56)',
    halo: 'rgba(240, 190, 74, 0.18)',
    metal: [
      [0, '#7a5410'],
      [0.46, '#d09a28'],
      [0.54, '#ffe9a8'],
      [1, '#8e6418'],
    ],
    univers: 'legend',
    lueur: 'rgba(240, 190, 74, 0.5)',
  },
};

export const NIVEAU_MAX = 8;

export function palierDe(niveau: number | null | undefined): Palier {
  const borne = Math.round(Number(niveau));
  if (!Number.isFinite(borne) || borne < 1) return BRONZE;
  return PALIERS[Math.min(NIVEAU_MAX, borne)];
}
