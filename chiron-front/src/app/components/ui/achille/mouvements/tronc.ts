import { Geste } from '../geste';
import { Bras, Jambe, Pose } from '../pose';
import { allonge, debout, enPlanche, entre, surLeBuste, suspendu } from './postures';

export const MAINS_AUX_TEMPES = surLeBuste([0.15, 1.62, 0.09], [1, 0.1, -0.1], [0, 1, 0]);
export const GENOUX_PLIES: Jambe = { pied: [0.13, 0, 0.45], genou: [0.1, 1, 0.3] };

export const PLANCHE_SUR_LES_COUDES: Pose = {
  ...enPlanche(0.34),
  bras: { bras: [0.05, -1, 0.06], avant: [-0.2, -0.04, 1], prise: [0, 1, 0] },
};

const courir = (devant: Jambe, derriere: Jambe, brasAvant: Bras, brasArriere: Bras): Pose => ({
  bassin: [0, 0.93, 0],
  penche: 9,
  bras: brasArriere,
  brasDroit: brasAvant,
  jambe: devant,
  jambeDroite: derriere,
});

const GENOU_HAUT: Jambe = {
  cuisse: [0.04, -0.45, 0.9],
  tibia: [0, -0.95, -0.3],
  pointe: [0, -0.2, 1],
};
const POUSSEE_AU_SOL: Jambe = {
  cuisse: [0.03, -0.92, -0.38],
  tibia: [0, -0.86, -0.5],
  pointe: [0, -0.85, 0.5],
};
export const COUDE_DEVANT: Bras = {
  bras: [0.18, -0.85, 0.5],
  avant: [-0.2, 0.5, 0.85],
  prise: [0, 1, 0],
};
export const COUDE_DERRIERE: Bras = {
  bras: [0.25, -0.7, -0.7],
  avant: [0, -0.35, 0.95],
  prise: [0, 1, 0],
};

export const marcher = (devant: Jambe, derriere: Jambe): Pose => ({
  bassin: [0, 0.865, 0],
  bras: { bras: [0.2, -1, 0], avant: [0.04, -1, 0.06], prise: [0, 0, 1] },
  jambe: devant,
  jambeDroite: derriere,
});

export const PAS_AVANT: Jambe = { pied: [0.09, 0, 0.26], talon: -10, genou: [0.05, 0, 1] };
export const PAS_ARRIERE: Jambe = { pied: [0.09, 0, -0.36], talon: 32, genou: [0.05, 0, 1] };

const grimpeur = (gauche: Jambe, droite: Jambe): Pose => ({
  ...enPlanche(0.6),
  jambe: gauche,
  jambeDroite: droite,
});

const JAMBE_TENDUE = enPlanche(0.6).jambe;
const JAMBE_RAMENEE: Jambe = { pied: [0.08, 0.13, -0.2], talon: 60, genou: [0.15, -0.35, 1] };

export const TRONC = {
  crunch: {
    azimut: 62,
    cles: entre(
      allonge({ bras: MAINS_AUX_TEMPES, jambe: GENOUX_PLIES }),
      allonge({ penche: -80, dos: 44, tete: 8, bras: MAINS_AUX_TEMPES, jambe: GENOUX_PLIES }),
      { enHaut: 0.35 },
    ),
  },
  releveDeBuste: {
    azimut: 62,
    cles: entre(
      allonge({ bras: MAINS_AUX_TEMPES, jambe: GENOUX_PLIES }),
      allonge({ penche: -22, dos: 34, tete: 4, bras: MAINS_AUX_TEMPES, jambe: GENOUX_PLIES }),
      { aller: 1.4, retour: 1.8 },
    ),
  },
  crunchCroise: {
    azimut: 58,
    cles: ([1, -1] as const).map((cote) => {
      const pliee: Jambe = { cuisse: [0.04, 0.85, 0.35], tibia: [0, 0, 1] };
      const tendue: Jambe = { cuisse: [0.04, 0.3, 1], tibia: [0, 0.2, 1] };
      return {
        duree: 0.9,
        pause: 0.15,
        pose: allonge({
          penche: -76,
          dos: 38,
          torsion: cote * 34,
          bras: MAINS_AUX_TEMPES,
          jambe: cote > 0 ? tendue : pliee,
          jambeDroite: cote > 0 ? pliee : tendue,
        }),
      };
    }),
  },
  releveDeJambes: {
    azimut: 64,
    cles: entre(
      allonge({ jambe: { cuisse: [0.05, 0.08, 1], tibia: [0, 0.08, 1], genou: [0, 1, 0] } }),
      allonge({ jambe: { cuisse: [0.05, 1, 0.12], tibia: [0, 1, 0.08], genou: [0, 0, -1] } }),
      { aller: 1.3, retour: 1.8 },
    ),
  },
  crunchInverse: {
    azimut: 64,
    cles: entre(
      allonge({ jambe: { cuisse: [0.05, 1, 0.3], tibia: [0, 0, 1] } }),
      allonge({
        bassin: [0, 0.2, -0.04],
        penche: -122,
        dos: 40,
        jambe: { cuisse: [0.05, 0.75, -0.65], tibia: [0, 0.65, 0.75] },
      }),
    ),
  },
  jambesSuspendues: {
    azimut: 66,
    decor: [{ type: 'barreFixe', hauteur: 2.32, z: 0.02 }],
    cles: entre(
      suspendu({ jambe: { cuisse: [0.05, -1, 0.05], tibia: [0, -1, -0.02] } }),
      suspendu({
        bassin: [0, 1.13, 0.02],
        penche: -22,
        dos: 14,
        jambe: { cuisse: [0.05, 0.12, 1], tibia: [0, 0.08, 1] },
      }),
      { aller: 1.2, retour: 1.7 },
    ),
  },
  genouxSuspendus: {
    azimut: 66,
    decor: [{ type: 'barreFixe', hauteur: 2.32, z: 0.02 }],
    cles: entre(
      suspendu({ jambe: { cuisse: [0.05, -1, 0.05], tibia: [0, -1, -0.1] } }),
      suspendu({
        bassin: [0, 1.13, 0.02],
        penche: -20,
        dos: 16,
        jambe: { cuisse: [0.05, 0.35, 1], tibia: [0, -1, 0.05] },
      }),
    ),
  },
  rotationRusse: {
    porte: 'jointes',
    azimut: 35,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 0.95,
      pause: 0.15,
      pose: {
        bassin: [0, 0.13, 0],
        penche: -40,
        dos: 16,
        torsion: cote * 48,
        bras: surLeBuste([0.05, 1.16, 0.36], [1, -0.5, 0], [0, 1, 0]),
        jambe: { cuisse: [0.08, 0.62, 0.8], tibia: [0, -0.28, 1] },
      },
    })),
  },
  planche: { azimut: 58, cles: [{ duree: 1, pose: PLANCHE_SUR_LES_COUDES }] },
  plancheBrasTendus: { azimut: 58, cles: [{ duree: 1, pose: enPlanche(0.6) }] },
  grimpeur: {
    azimut: 58,
    cles: [
      { duree: 0.55, pose: grimpeur(JAMBE_TENDUE, JAMBE_RAMENEE) },
      { duree: 0.55, pose: grimpeur(JAMBE_RAMENEE, JAMBE_TENDUE) },
    ],
  },
  roueAbdos: {
    azimut: 64,
    decor: [{ type: 'roue' }],
    cles: ([0, 1] as const).map((loin) => ({
      duree: 1.7,
      pause: 0.25,
      pose: {
        bassin: loin ? [0, 0.3, 0.34] : [0, 0.47, 0.05],
        penche: loin ? 80 : 62,
        dos: loin ? 4 : 18,
        tete: -8,
        bras: { main: [0.13, 0.095, loin ? 1.18 : 0.56], coude: [1, 0.2, 0] },
        jambe: loin
          ? { cuisse: [0.02, -0.56, -0.83], tibia: [0, 0.02, -1], genou: [0, 0, 1] }
          : { cuisse: [0.02, -1, -0.12], tibia: [0, 0.02, -1], genou: [0, 0, 1] },
      },
    })),
  },
  crunchPoulie: {
    porte: 'jointes',
    azimut: 60,
    ancre: [0, 2.1, 0.62],
    cles: ([0, 1] as const).map((plie) => ({
      duree: plie ? 1.2 : 1.6,
      pause: 0.3,
      pose: {
        bassin: [0, 0.47, plie ? -0.12 : -0.05],
        penche: plie ? 44 : 14,
        dos: plie ? 62 : 6,
        bras: surLeBuste([0.08, 1.66, 0.17], [0.7, -0.6, 0.7], [0, 1, 0]),
        jambe: {
          cuisse: [0.05, -1, plie ? 0.2 : 0.02],
          tibia: [0, -0.01, -1],
          genou: [0, 0, 1],
        },
      },
    })),
  },
  bucheron: {
    porte: 'jointes',
    azimut: 20,
    ancre: [1.15, 2.05, 0.1],
    ancreUnique: true,
    cles: ([1, -1] as const).map((cote) => ({
      duree: cote > 0 ? 1.6 : 1.1,
      pause: 0.25,
      pose: debout({
        bassin: [0, 0.84, 0],
        torsion: cote * 42,
        penche: cote > 0 ? 0 : 12,
        bras: surLeBuste(
          cote > 0 ? [0.05, 1.62, 0.44] : [0.05, 0.98, 0.42],
          [1, -0.4, 0],
          [0, 1, 0],
        ),
        jambe: { pied: [0.28, 0, 0], ouverture: 16, genou: [0.3, 0, 1] },
      }),
    })),
  },
  pallof: {
    porte: 'jointes',
    azimut: 22,
    ancre: [1.2, 1.24, 0.2],
    ancreUnique: true,
    cles: entre(
      debout({
        bassin: [0, 0.86, 0],
        bras: surLeBuste([0.05, 1.24, 0.19], [1, -0.7, 0], [0, 1, 0]),
        jambe: { pied: [0.22, 0, 0], ouverture: 12 },
      }),
      debout({
        bassin: [0, 0.86, 0],
        bras: surLeBuste([0.05, 1.28, 0.53], [1, -0.7, 0], [0, 1, 0]),
        jambe: { pied: [0.22, 0, 0], ouverture: 12 },
      }),
      { enHaut: 0.7 },
    ),
  },
  scarabee: {
    azimut: 58,
    cles: ([1, -1] as const).map((cote) => {
      const pliee: Jambe = { cuisse: [0.05, 1, 0.05], tibia: [0, 0.02, 1] };
      const tendue: Jambe = { cuisse: [0.05, 0.2, 1], tibia: [0, 0.12, 1] };
      const vertical: Bras = { bras: [0, 1, 0], avant: [0, 1, 0], paume: [0, 1, 0] };
      const baisse: Bras = { bras: [0.05, 0.25, -1], avant: [0, 0.15, -1], paume: [0, 0.1, -1] };
      return {
        duree: 1.4,
        pause: 0.25,
        pose: allonge({
          bras: cote > 0 ? vertical : baisse,
          brasDroit: cote > 0 ? baisse : vertical,
          jambe: cote > 0 ? tendue : pliee,
          jambeDroite: cote > 0 ? pliee : tendue,
        }),
      };
    }),
  },
  chienOiseau: {
    azimut: 62,
    cles: ([1, -1] as const).map((cote) => {
      const appui: Bras = { main: [0.2, 0.045, 0.48], coude: [0.6, 0, -1], paume: [0, 0, 1] };
      const leve: Bras = { bras: [0.05, 0.08, 1], avant: [0, 0.05, 1], paume: [0, 0, 1] };
      const genou: Jambe = { cuisse: [0.02, -1, 0], tibia: [0, -0.02, -1], genou: [0, 0, 1] };
      const tendue: Jambe = { cuisse: [0.02, 0.05, -1], tibia: [0, 0.02, -1], genou: [0, -1, 0] };
      return {
        duree: 1.3,
        pause: 0.6,
        pose: {
          bassin: [0, 0.475, 0],
          penche: 82,
          tete: -20,
          bras: cote > 0 ? leve : appui,
          brasDroit: cote > 0 ? appui : leve,
          jambe: cote > 0 ? genou : tendue,
          jambeDroite: cote > 0 ? tendue : genou,
        },
      };
    }),
  },
  course: {
    azimut: 66,
    cles: [
      { duree: 0.36, pose: courir(GENOU_HAUT, POUSSEE_AU_SOL, COUDE_DEVANT, COUDE_DERRIERE) },
      { duree: 0.36, pose: courir(POUSSEE_AU_SOL, GENOU_HAUT, COUDE_DERRIERE, COUDE_DEVANT) },
    ],
  },
  marcheChargee: {
    porte: 'mains',
    azimut: 50,
    cles: [
      { duree: 0.7, pose: marcher(PAS_AVANT, PAS_ARRIERE) },
      { duree: 0.7, pose: marcher(PAS_ARRIERE, PAS_AVANT) },
    ],
  },
  jumpingJack: {
    azimut: 15,
    cles: entre(
      debout({ jambe: { pied: [0.08, 0, 0], talon: 12, ouverture: 8 }, bassin: [0, 0.9, 0] }),
      debout({
        bassin: [0, 0.84, 0],
        bras: { bras: [0.65, 1, 0.05], avant: [-0.15, 1, 0.05], paume: [-0.1, 1, 0] },
        jambe: { pied: [0.4, 0, 0], talon: 12, ouverture: 14 },
      }),
      { aller: 0.45, retour: 0.45, enBas: 0.05, enHaut: 0.05 },
    ),
  },
  burpee: {
    azimut: 58,
    cles: [
      { duree: 0.6, pause: 0.2, pose: debout() },
      {
        duree: 0.5,
        pose: {
          bassin: [0, 0.42, -0.06],
          penche: 62,
          tete: -20,
          bras: { main: [0.26, 0.045, 0.42], coude: [0.8, 0.2, -0.6], paume: [0, 0, 1] },
          jambe: { pied: [0.16, 0, -0.06], talon: 34, genou: [0.4, 0, 1] },
        },
      },
      { duree: 0.4, pose: enPlanche(0.6, { ecart: 0.28 }) },
      { duree: 0.5, pose: enPlanche(0.28, { ecart: 0.28 }) },
      { duree: 0.45, pose: enPlanche(0.6, { ecart: 0.28 }) },
      {
        duree: 0.4,
        pose: {
          bassin: [0, 0.42, -0.06],
          penche: 62,
          tete: -20,
          bras: { main: [0.26, 0.045, 0.42], coude: [0.8, 0.2, -0.6], paume: [0, 0, 1] },
          jambe: { pied: [0.16, 0, -0.06], talon: 34, genou: [0.4, 0, 1] },
        },
      },
      {
        duree: 0.45,
        pose: {
          bassin: [0, 1.14, 0],
          bras: { bras: [0.25, 1, 0.1], avant: [0, 1, 0], paume: [0, 1, 0] },
          jambe: { pied: [0.13, 0.22, -0.06], talon: 62, genou: [0.2, 0, 1] },
        },
      },
    ],
  },
} satisfies Record<string, Geste>;
