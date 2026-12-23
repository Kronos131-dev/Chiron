import { Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { allonge, debout, enPlanche, entre, surLeBuste } from './postures';

const NEUTRE: Triplet = [0, 1, 0];
const SUPINATION: Triplet = [1, 0, 0];
const TIRER = { aller: 1.2, retour: 1.6, enHaut: 0.3 };
const LENT_A_LA_DESCENTE = { aller: 1.7, retour: 1.1, enBas: 0.3, enHaut: 0.2 };
const JAMBE = 0.82;

const renverse = (degres: number, bras: Bras): Pose => {
  const angle = (degres * Math.PI) / 180;
  return {
    bassin: [0, 0.08 + JAMBE * Math.cos(angle), -JAMBE * Math.sin(angle)],
    penche: -degres,
    tete: 10,
    bras,
    jambe: { pied: [0.12, 0.05, 0], talon: -degres * 0.6, genou: [0.1, 0.4, 1] },
  };
};

const incline = (degres: number, bras: Bras): Pose => {
  const angle = (degres * Math.PI) / 180;
  return {
    bassin: [0, 0.13 + JAMBE * Math.cos(angle), 0.05 + JAMBE * Math.sin(angle)],
    penche: degres,
    tete: -14,
    bras,
    jambe: { pied: [0.1, 0, 0], talon: 34 + degres * 0.5, genou: [0, -0.4, 1] },
  };
};

const DEVANT_SOI = surLeBuste([0.14, 1.44, 0.55], [1, -0.4, 0], NEUTRE);
const face = (arrivee: Bras, de = 36, a = 24, depart = DEVANT_SOI): Geste['cles'] =>
  entre(renverse(de, depart), renverse(a, arrivee), TIRER);
const DE_FACE = { porte: 'jointes', azimut: 62, ancre: [0, 2.35, 0.8] as Triplet } as const;
const DE_DOS = { porte: 'jointes', azimut: 62, ancre: [0.1, 2.45, 1.05] as Triplet } as const;

const PIEDS_EN_L_AIR = { pieds: 0.32 };
const PLANCHE = enPlanche(0.6, PIEDS_EN_L_AIR);
const AUX_PIEDS = { porte: 'chevilles', azimut: 60, ancre: [0.1, 2.3, -0.6] as Triplet } as const;
const RAMENEE: Jambe = { cuisse: [0.05, -0.62, 0.8], tibia: [0, 0.03, -1], pointe: [0, -1, -0.1] };
const TENDUE: Jambe = { cuisse: [0.03, -0.06, -1], tibia: [0, -0.06, -1], pointe: [0, -1, -0.1] };
const enPlancheSuspendue = (jambe: Jambe, droite = jambe, reste: Partial<Pose> = {}): Pose => ({
  ...PLANCHE,
  jambe,
  jambeDroite: droite,
  ...reste,
});

const TALONS_ACCROCHES = {
  porte: 'chevilles',
  azimut: 66,
  ancre: [0.1, 2.3, 0.62] as Triplet,
} as const;
const surLeDos = (haut: boolean, jambe: Jambe): Pose =>
  allonge({ ...(haut && { bassin: [0, 0.3, 0.02] as Triplet, penche: -110, tete: 20 }), jambe });

const accroche = (main: Triplet): Bras => ({ main, coude: [0.8, -0.8, 0], prise: NEUTRE });
const PIEDS_OUVERTS: Jambe = { pied: [0.19, 0, 0], ouverture: 20, genou: [0.5, 0, 1] };

export const SANGLES = {
  pompeSuspendue: {
    ...DE_DOS,
    cles: entre(
      incline(52, surLeBuste([0.18, 1.34, 0.54], [1, -0.3, 0], [-1, 0, 0])),
      incline(62, surLeBuste([0.32, 1.3, 0.16], [0.9, -0.5, -0.8], [-1, 0, 0])),
      LENT_A_LA_DESCENTE,
    ),
  },
  ecarteSuspendu: {
    ...DE_DOS,
    cles: entre(
      incline(46, surLeBuste([0.1, 1.36, 0.54], [1, -0.2, 0], NEUTRE)),
      incline(56, surLeBuste([0.66, 1.4, 0.2], [0.3, -0.2, -1], NEUTRE)),
      LENT_A_LA_DESCENTE,
    ),
  },
  chuteSuspendue: {
    ...DE_DOS,
    cles: entre(
      incline(34, surLeBuste([0.14, 1.3, 0.56], [1, -0.4, 0], [-1, 0, 0])),
      incline(56, surLeBuste([0.16, 1.92, 0.32], [1, -0.2, 0.3], [-1, 0, 0])),
      LENT_A_LA_DESCENTE,
    ),
  },
  extensionSuspendue: {
    ...DE_DOS,
    cles: entre(
      incline(42, surLeBuste([0.12, 1.46, 0.58], [0.4, -0.6, 0.4], [-1, 0, 0])),
      incline(54, surLeBuste([0.12, 1.66, 0.2], [0.3, -0.3, 1], [-1, 0, 0])),
      LENT_A_LA_DESCENTE,
    ),
  },
  curlSuspendu: {
    ...DE_FACE,
    cles: face(
      surLeBuste([0.13, 1.54, 0.2], [0.3, -0.5, 1], SUPINATION),
      38,
      26,
      surLeBuste([0.13, 1.42, 0.57], [0.3, -1, 0], SUPINATION),
    ),
  },
  curlSuspenduPronation: {
    ...DE_FACE,
    cles: face(
      surLeBuste([0.13, 1.54, 0.22], [0.3, -0.5, 1], [-1, 0, 0]),
      38,
      26,
      surLeBuste([0.13, 1.42, 0.57], [0.3, -1, 0], [-1, 0, 0]),
    ),
  },
  tirageVisageSuspendu: {
    ...DE_FACE,
    cles: face(surLeBuste([0.28, 1.6, 0.16], [1, 0.1, -0.4], NEUTRE)),
  },
  leveesEnY: {
    ...DE_FACE,
    cles: face(surLeBuste([0.42, 1.88, 0.12], [1, 0.2, -0.3], [-0.6, 0, -1]), 34, 18),
  },
  leveesEnT: {
    ...DE_FACE,
    cles: face(surLeBuste([0.74, 1.46, 0.05], [0.3, -0.2, -1], NEUTRE), 34, 18),
  },
  leveesEnW: {
    ...DE_FACE,
    cles: face(surLeBuste([0.46, 1.62, 0.02], [0.8, -1, -0.2], NEUTRE), 34, 20),
  },
  squatSuspendu: {
    ...DE_FACE,
    cles: entre(
      debout({ bassin: [0, 0.88, -0.05], jambe: PIEDS_OUVERTS, bras: accroche([0.12, 1.2, 0.4]) }),
      {
        bassin: [0, 0.44, -0.3],
        penche: 22,
        tete: -8,
        jambe: PIEDS_OUVERTS,
        bras: accroche([0.12, 1.08, 0.42]),
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  pistoletSuspendu: {
    ...DE_FACE,
    cles: entre(
      debout({
        bassin: [0, 0.89, -0.05],
        bras: accroche([0.12, 1.2, 0.4]),
        jambe: { pied: [0.06, 0, 0], genou: [0.15, 0, 1] },
        jambeDroite: { cuisse: [0.05, -0.85, 0.55], tibia: [0, -0.7, 0.7] },
      }),
      {
        bassin: [0, 0.42, -0.26],
        penche: 24,
        tete: -8,
        bras: accroche([0.12, 1.08, 0.42]),
        jambe: { pied: [0.06, 0, 0], genou: [0.2, 0, 1] },
        jambeDroite: { cuisse: [0.05, 0.04, 1], tibia: [0, -0.02, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  fenteSuspendue: {
    ...DE_FACE,
    cles: entre(
      debout({ bassin: [0, 0.89, 0], bras: accroche([0.12, 1.2, 0.42]) }),
      {
        bassin: [0, 0.5, -0.36],
        penche: 10,
        bras: accroche([0.12, 1.08, 0.2]),
        jambe: { pied: [0.13, 0, -0.02], genou: [0.1, 0, 1] },
        jambeDroite: { pied: [0.11, 0, -0.88], talon: 48, genou: [0.05, -0.2, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  plancheSuspendue: { ...AUX_PIEDS, cles: [{ duree: 1, pose: enPlancheSuspendue(TENDUE) }] },
  pompePiedsSuspendus: {
    ...AUX_PIEDS,
    cles: entre(
      enPlanche(0.6, PIEDS_EN_L_AIR),
      enPlanche(0.27, PIEDS_EN_L_AIR),
      LENT_A_LA_DESCENTE,
    ),
  },
  genouxRamenes: {
    ...AUX_PIEDS,
    cles: entre(
      enPlancheSuspendue(TENDUE),
      enPlancheSuspendue(RAMENEE, RAMENEE, { bassin: [0, 0.68, 0], penche: 96, dos: 10 }),
      TIRER,
    ),
  },
  grimpeurSuspendu: {
    ...AUX_PIEDS,
    cles: [
      { duree: 0.6, pose: enPlancheSuspendue(TENDUE, RAMENEE, { bassin: [0, 0.6, 0.02] }) },
      { duree: 0.6, pose: enPlancheSuspendue(RAMENEE, TENDUE, { bassin: [0, 0.6, 0.02] }) },
    ],
  },
  carpeSuspendue: {
    ...AUX_PIEDS,
    cles: entre(
      enPlancheSuspendue(TENDUE),
      enPlancheSuspendue(
        { cuisse: [0.03, -0.6, -0.8], tibia: [0, -0.6, -0.8], pointe: [0, -1, 0.4] },
        undefined,
        { bassin: [0, 0.94, 0.04], penche: 130 },
      ),
      TIRER,
    ),
  },
  legCurlSuspendu: {
    ...TALONS_ACCROCHES,
    cles: entre(
      surLeDos(true, { cuisse: [0.05, 0.05, 1], tibia: [0, 0.05, 1], pointe: [0, 1, 0.2] }),
      surLeDos(true, { cuisse: [0.05, 0.85, 0.6], tibia: [0, -0.62, 0.6], pointe: [0, 0.7, 1] }),
      TIRER,
    ),
  },
  pontSuspendu: {
    ...TALONS_ACCROCHES,
    cles: entre(
      surLeDos(false, { cuisse: [0.05, 1, 0.45], tibia: [0, -0.28, 1], pointe: [0, 1, 0.4] }),
      surLeDos(true, { cuisse: [0.05, 0.6, 0.85], tibia: [0, -0.28, 1], pointe: [0, 1, 0.4] }),
      { enHaut: 0.5 },
    ),
  },
} satisfies Record<string, Geste>;
