import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BARRE_SUR_LES_CLAVICULES,
  Sagittal,
  equilibrer,
  repeter,
  selon,
  sousLesBras,
  surLesPieds,
} from './appuis';
import {
  DEBOUT,
  LE_LONG,
  MAIN_LIBRE,
  allonge,
  assis,
  debout,
  entre,
  surLeBuste,
  TABOURET,
} from './postures';
import {
  BANC_ARRIERE,
  BANC_DES_OMOPLATES,
  BARRE_DEVANT,
  BARRE_SUR_LE_DOS,
  BRAS_PENDANTS,
  CONTRE_LA_POITRINE,
  DOS_CHARGE,
  LE_LONG_DU_CORPS,
  MARCHE,
  MOLLETS,
  MONTEE,
  SANS_CHARGE,
  SIEGE_HAUT,
  CALE_ASSISE,
  assisSurMachine,
  enBulgare,
  monterSurLaMarche,
  piedArriere,
  pousserLaCharge,
  presse,
  squat,
  surLaCale,
  surUneJambe,
  talonsLibres,
} from './jambes';

export const LENT_A_LA_DESCENTE = { aller: 1.8, retour: 1.2, enBas: 0.45, enHaut: 0.12 };
export const MAINS_AUX_HANCHES: Bras = {
  main: [0.2, 0.99, 0.06],
  coude: [1, 0, -0.4],
  avecLeBuste: true,
  paume: [-0.6, -0.6, 0.5],
};

const PIED_D_APPUI: Jambe = { pied: [0.11, 0, 0], ouverture: 5, genou: [0.1, 0, 1] };
const PIED_ARRIERE = -0.9;

export const reculer =
  (bras: Bras) =>
  (part: number): Pose => ({
    bassin: [
      0,
      selon(part, 0.9, 0.885, 0.85, 0.77, 0.64, 0.505),
      selon(part, 0, -0.05, -0.15, -0.26, -0.33, -0.36),
    ],
    penche: selon(part, 2, 7, 12),
    tete: selon(part, 0, -3, -5),
    bras,
    jambe: PIED_D_APPUI,
    jambeDroite: {
      pied: [
        0.11,
        selon(part, 0, 0.09, 0.07, 0, 0, 0),
        selon(part, 0, -0.26, -0.66, PIED_ARRIERE, PIED_ARRIERE, PIED_ARRIERE),
      ],
      talon: selon(part, 0, 34, 40, 44, 50, 55),
      genou: [0.08, 0, 1],
    },
  });

const PAS_EN_AVANT = 0.92;
export const avancer =
  (bras: Bras) =>
  (part: number): Pose => ({
    bassin: [
      0,
      selon(part, 0.9, 0.885, 0.84, 0.76, 0.63, 0.505),
      selon(part, -0.56, -0.44, -0.27, -0.13, -0.05, -0.01),
    ],
    penche: selon(part, 2, 6, 11),
    tete: selon(part, 0, -3, -5),
    bras,
    jambe: {
      pied: [
        0.11,
        selon(part, 0, 0.13, 0.08, 0, 0, 0),
        selon(part, 0, 0.36, 0.76, PAS_EN_AVANT, PAS_EN_AVANT, PAS_EN_AVANT) - 0.56,
      ],
      talon: selon(part, 0, 14, -12, 0, 0, 0),
      ouverture: 4,
      genou: [0.08, 0, 1],
    },
    jambeDroite: piedArriere(-0.56, selon(part, 0, 14, 32, 42, 50, 55)),
  });

export const FENTE = { aller: 1.6, retour: 1.2, enHaut: 0.12, enBas: 0.4, paliers: 9 };

export function marcherEnFente(bras: Bras): Cle[] {
  const enchainer = (part: number, versLaGauche: boolean): Pose => {
    const quiReste: Jambe = {
      pied: [0.11, 0, selon(part, 0.35, 0.2, 0, -0.26, -0.55)],
      talon: selon(part, 0, 0, 0, 0, 8, 36, 54),
      genou: [0.08, 0, 1],
    };
    const quiPasse: Jambe = {
      pied: [
        0.11,
        selon(part, 0, 0.05, 0.16, 0.14, 0, 0),
        selon(part, -0.55, -0.42, -0.08, 0.3, 0.42, 0.35),
      ],
      talon: selon(part, 54, 60, 34, 0, -6, 0),
      genou: [0.08, 0, 1],
    };
    return {
      bassin: [
        0,
        selon(part, 0.505, 0.68, 0.86, 0.88, 0.7, 0.505),
        selon(part, -0.01, 0, 0, 0, -0.02, -0.01),
      ],
      penche: selon(part, 12, 9, 5, 9, 12),
      tete: -4,
      bras,
      jambe: versLaGauche ? quiPasse : quiReste,
      jambeDroite: versLaGauche ? quiReste : quiPasse,
    };
  };
  const parts = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((rang) => rang / 10);
  return [true, false].map((versLaGauche) => ({
    pose: enchainer(1, versLaGauche),
    par: parts.map((part) => ({ part, pose: enchainer(part, versLaGauche) })),
    duree: 1.9,
    pause: 0.15,
    effort: 'passage',
  }));
}

const BALANCIER: Bras = { bras: [0.18, -0.85, 0.4], avant: [-0.1, 0.4, 0.9], prise: [0, 1, 0] };
const BALANCIER_ARRIERE: Bras = {
  bras: [0.2, -0.8, -0.55],
  avant: [0, -0.2, 0.95],
  prise: [0, 1, 0],
};

function sauterEnFente(): Cle[] {
  const enVol = (pied: number, z: number): Jambe => ({
    pied: [0.11, pied, z],
    talon: 48,
    genou: [0.1, 0, 1],
  });
  const devant: Jambe = { pied: [0.11, 0, 0.32], genou: [0.1, 0, 1] };
  const derriere = piedArriere(-0.52, 54);
  const [bas, sommet] = [0.54, 1.13];
  const poser = (gaucheDevant: boolean): Pose => ({
    bassin: [0, bas, -0.03],
    penche: 10,
    tete: -4,
    bras: gaucheDevant ? BALANCIER_ARRIERE : BALANCIER,
    brasDroit: gaucheDevant ? BALANCIER : BALANCIER_ARRIERE,
    jambe: gaucheDevant ? devant : derriere,
    jambeDroite: gaucheDevant ? derriere : devant,
  });
  const extension = (gaucheDevant: boolean): Pose => {
    const poussee: Jambe = { ...devant, talon: 34 };
    const arriere = piedArriere(-0.52, 66);
    return {
      ...poser(gaucheDevant),
      bassin: [0, 0.84, -0.05],
      penche: 3,
      jambe: gaucheDevant ? poussee : arriere,
      jambeDroite: gaucheDevant ? arriere : poussee,
    };
  };
  const ciseau: Pose = {
    ...poser(true),
    bassin: [0, sommet, -0.04],
    penche: 2,
    bras: BALANCIER,
    brasDroit: BALANCIER,
    jambe: enVol(0.26, 0),
    jambeDroite: enVol(0.26, 0),
  };
  return [true, false].flatMap((gaucheDevant): Cle[] => [
    {
      pose: poser(gaucheDevant),
      par: [{ part: 0.55, pose: extension(gaucheDevant) }],
      duree: 0.42,
      pause: 0.1,
      effort: 'passage',
      suite: true,
    },
    {
      pose: ciseau,
      par: [{ part: 0.5, pose: extension(gaucheDevant) }],
      duree: 0.42,
      effort: 'explosif',
    },
  ]);
}

export const leverLeGenou = (part: number): Jambe => {
  if (part < 0.4) {
    return {
      pied: [0.11, selon(part / 0.4, 0, 0.02, 0.2), selon(part / 0.4, -0.02, -0.02, 0)],
      talon: selon(part / 0.4, 8, 46, 42),
      genou: [0.1, 0, 1],
    };
  }
  const reste = (part - 0.4) / 0.6;
  return {
    cuisse: [0.04, selon(reste, -0.8, -0.5, -0.12, 0.08), selon(reste, 0.55, 0.85, 1, 1)],
    tibia: [0, selon(reste, -0.7, -0.8, -1, -1), selon(reste, -0.7, -0.5, -0.1, 0.04)],
    pointe: [0, selon(reste, -0.6, -0.4, -0.1), selon(reste, 0.8, 1, 1)],
    genou: [0, 0, 1],
  };
};

const CAISSE_BASSE: Decor[] = [
  { type: 'caisson', lieu: [0, 0.18, -0.4], taille: [0.52, 0.36, 0.42] },
];
const SUR_LA_CAISSE = { tibia: [3, 16], cuisse: [4, 88.5] } satisfies {
  tibia: [number, number];
  cuisse: [number, number];
};
const S_ASSEOIR = { aller: 2, retour: 1.2, enBas: 0.45, enHaut: 0.5 };

const PIEDS_AU_PLATEAU: Jambe = {
  pied: [0.17, 0.22, 0.62],
  genou: [0.35, 0.6, 1],
  pointe: [0.16, 0.5, 0.86],
};
const PIEDS_SERRES_AU_PLATEAU: Jambe = {
  pied: [0.08, 0.22, 0.62],
  genou: [0.12, 0.6, 1],
  pointe: [0.04, 0.5, 0.86],
};
export const surChariot = (hauteur: number, z: number, jambe = PIEDS_AU_PLATEAU): Pose => ({
  bassin: [0, hauteur, z],
  penche: -30,
  tete: 16,
  bras: surLeBuste([0.27, 1.5, 0.1], [0.6, -1, 0.2], [0, 1, 0]),
  jambe,
});

export const enPendule = (recul: number, flexion: number): Jambe => {
  const [hanche, genou] = [recul, recul + flexion].map((degres) => (degres * Math.PI) / 180);
  return {
    cuisse: [0.04, -Math.cos(hanche), -Math.sin(hanche)],
    tibia: [0, -Math.cos(genou), -Math.sin(genou)],
    pointe: [0, -Math.sin(genou), Math.cos(genou)],
    genou: [0, 0, 1],
  };
};

export const jambeLibre = (cuisse: Triplet, tibia: Triplet = cuisse): Pose =>
  debout({
    bassin: [0.05, 0.912, 0],
    bras: MAINS_AUX_HANCHES,
    jambe: { pied: [0.09, 0, 0], genou: [0.1, 0, 1] },
    jambeDroite: { cuisse, tibia, genou: [0, 0, 1], pointe: [0.06, -0.1, 1] },
  });

export const aQuatrePattes = (cuisse: Triplet, tibia: Triplet, genou: Triplet): Pose => ({
  bassin: [0, 0.475, 0],
  penche: 85,
  tete: -14,
  bras: { main: [0.2, 0.045, 0.48], coude: [0.6, 0, -1], paume: [0, 0, 1] },
  jambe: {
    cuisse: [0.02, -1, 0],
    tibia: [0, 0.05, -1],
    genou: [0, 0, 1],
    pointe: [0, -0.12, -1],
  },
  jambeDroite: { cuisse, tibia, genou, pointe: [0, -0.12, -1] },
});
export const A_GENOUX: [Triplet, Triplet, Triplet] = [
  [0.02, -1, 0],
  [0, 0.05, -1],
  [0, 0, 1],
];

export const PONT: Jambe = { pied: [0.13, 0, 0.42], genou: [0.15, 1, 0.3] };
export const pont =
  (reste: (part: number) => Partial<Pose>) =>
  (part: number): Pose =>
    allonge({
      bassin: [0, selon(part, 0.125, 0.335), selon(part, 0, 0.035)],
      penche: selon(part, -88, -115),
      tete: selon(part, 0, 25),
      jambe: PONT,
      ...reste(part),
    });
export const TENIR_LE_PONT = { aller: 1, retour: 1.5, enHaut: 0.7, enBas: 0.2 };
export const JAMBE_EN_L_AIR = (part: number): Jambe => ({
  cuisse: [0.05, selon(part, 0.62, 0.4), 0.95],
  tibia: [0, selon(part, 0.62, 0.4), 0.95],
  genou: [0, 1, 0],
});

export const ELAN: Bras = {
  bras: [0.2, -0.6, -0.95],
  avant: [0.1, -0.9, -0.5],
  paume: [0, -1, -0.3],
};
export const BRAS_DEVANT: Bras = { bras: [0.15, -0.1, 1], avant: [0, 0.4, 1], paume: [0, 0.3, 1] };
export const BRAS_EN_HAUT: Bras = {
  bras: [0.2, 0.7, 0.8],
  avant: [0.05, 1, 0.4],
  paume: [0, 1, 0.2],
};
export const EN_CROUPE: Pose = {
  bassin: [0, 0.6, -0.2],
  penche: 40,
  dos: -4,
  tete: -16,
  bras: ELAN,
  jambe: { ...DEBOUT, ouverture: 8 },
};
export const TRIPLE_EXTENSION: Pose = {
  bassin: [0, 1.0, 0.02],
  penche: 6,
  tete: -4,
  bras: BRAS_DEVANT,
  jambe: { ...DEBOUT, talon: 44 },
};
export const RECEPTION: Pose = {
  bassin: [0, 0.72, -0.12],
  penche: 26,
  tete: -12,
  bras: { bras: [0.25, -0.7, 0.7], avant: [0.02, -0.2, 1], paume: [0, -0.2, 1] },
  jambe: DEBOUT,
};

export function sauter(sommet: Pose, retombee: Pose = RECEPTION): Cle[] {
  return [
    {
      pose: EN_CROUPE,
      duree: 0.5,
      pause: 0.05,
      effort: 'excentrique',
    },
    {
      pose: sommet,
      par: [{ part: 0.52, pose: TRIPLE_EXTENSION }],
      duree: 0.52,
      effort: 'explosif',
    },
    {
      pose: retombee,
      par: [{ part: 0.55, pose: { ...TRIPLE_EXTENSION, bras: BRAS_DEVANT } }],
      duree: 0.55,
      effort: 'passage',
    },
    { pose: debout(), duree: 0.55, pause: 0.3, effort: 'passage' },
  ];
}

const FOULEES_SUR_PLACE = 16;
const monterLesGenoux = (): Cle[] =>
  Array.from({ length: FOULEES_SUR_PLACE }, (_, rang) => {
    const tour = (rang + 1) / FOULEES_SUR_PLACE;
    const jambe = (phase: number): Jambe => {
      const levee = Math.max(0, Math.sin(phase * 2 * Math.PI));
      const appui = Math.max(0, -Math.sin(phase * 2 * Math.PI));
      return {
        cuisse: [0.03, -1 + 1.08 * levee, 0.12 + 0.95 * levee],
        tibia: [0, -1, -0.1 - 0.55 * levee * (phase < 0.25 ? 1 : 0.2) - 0.05 * appui],
        pointe: [0, -0.4 + 0.3 * levee, 1],
        genou: [0, 0, 1],
      };
    };
    const bras = (phase: number): Bras => {
      const elan = Math.sin(phase * 2 * Math.PI);
      return {
        bras: [0.2, -0.85, 0.62 * elan],
        avant: [-0.08, 0.1 + 0.45 * elan, 0.95],
        prise: [0, 1, 0],
      };
    };
    const rebond = Math.abs(Math.sin(tour * 2 * Math.PI + 0.35));
    return {
      duree: 0.62 / FOULEES_SUR_PLACE,
      pose: {
        bassin: [0, 0.942 + 0.04 * rebond, 0] as Triplet,
        penche: 4,
        bras: bras(tour + 0.5),
        brasDroit: bras(tour),
        jambe: jambe(tour),
        jambeDroite: jambe(tour + 0.5),
      },
    };
  });

const enCosaque = (lieu: number): Pose => {
  const profondeur = Math.abs(lieu);
  const jambe = (flechie: number): Jambe => ({
    pied: [0.5, 0.106 * Math.max(0, -flechie), 0],
    ouverture: 20 + 8 * flechie,
    talon: -34 * Math.max(0, -flechie),
    genou: [0.5 + 0.3 * flechie, 0, 1],
  });
  return {
    bassin: [lieu * 0.32, 0.66 - 0.26 * profondeur, -0.08 - 0.08 * profondeur],
    penche: 20 + 14 * profondeur,
    dos: -4,
    tete: -14,
    bras: CONTRE_LA_POITRINE,
    jambe: jambe(lieu),
    jambeDroite: jambe(-lieu),
  };
};

const PLIE = { tibia: [2, 24], cuisse: [22, 90] } as const;
const PORTEE_VERS_LE_MILIEU = 0.555;
export const enPlie =
  (bras: (hauteur: number) => Partial<Pose>, aplomb: number, charge: Sagittal) =>
  (part: number): Pose => {
    const flexion = surLesPieds({
      tibia: selon(part, ...PLIE.tibia),
      cuisse: selon(part, ...PLIE.cuisse),
      ecart: 0.36,
      ouverture: 42,
    });
    const pose = equilibrer({ ...flexion, dos: -4, bras: LE_LONG }, charge, aplomb);
    return {
      ...pose,
      tete: -(pose.penche ?? 0) * 0.4,
      ...bras(sousLesBras(pose, aplomb, PORTEE_VERS_LE_MILIEU)),
    };
  };
const CHARGE_BASSE = (hauteur: number, z: number): Bras => ({
  main: [0.05, hauteur, z],
  coude: [1, 0, -0.3],
  prise: [0, 0.35, 1],
});
const DEVANT_LE_MENTON = surLeBuste([0.05, 1.43, 0.34], [0.7, -1, 0], [0, 1, 0]);
const DISQUE_SUR_LA_POITRINE = surLeBuste([0.16, 1.3, 0.2], [0.6, -1, -0.1], [0, 1, 0]);

export const CUISSES = differer({
  fenteAvant: () => ({ porte: 'mains', azimut: 64, cles: repeter(avancer(BRAS_PENDANTS), FENTE) }),
  fenteAvantBarre: () => ({
    porte: 'dos',
    azimut: 64,
    cles: repeter(avancer(BARRE_SUR_LE_DOS), FENTE),
  }),
  fenteAvantGobelet: () => ({
    porte: 'jointes',
    azimut: 64,
    cles: repeter(avancer(CONTRE_LA_POITRINE), FENTE),
  }),
  fenteArriere: () => ({
    porte: 'mains',
    azimut: 64,
    cles: repeter(reculer(BRAS_PENDANTS), FENTE),
  }),
  fenteArriereBarre: () => ({
    porte: 'dos',
    azimut: 64,
    cles: repeter(reculer(BARRE_SUR_LE_DOS), FENTE),
  }),
  fenteArriereGobelet: () => ({
    porte: 'jointes',
    azimut: 64,
    cles: repeter(reculer(CONTRE_LA_POITRINE), FENTE),
  }),
  fenteMarchee: () => ({ porte: 'mains', azimut: 64, cles: marcherEnFente(BRAS_PENDANTS) }),
  fenteMarcheeBarre: () => ({ porte: 'dos', azimut: 64, cles: marcherEnFente(BARRE_SUR_LE_DOS) }),
  fenteCroisee: () => ({
    porte: 'jointes',
    azimut: 30,
    cles: repeter(
      (part) => ({
        bassin: [
          selon(part, 0, 0.05),
          selon(part, 0.9, 0.88, 0.82, 0.68, 0.51),
          selon(part, 0, -0.05, -0.12, -0.17, -0.2),
        ],
        penche: selon(part, 2, 14),
        lacet: selon(part, 0, 8),
        tete: -4,
        bras: CONTRE_LA_POITRINE,
        jambe: { pied: [0.12, 0, 0], ouverture: 8, genou: [0.2, 0, 1] },
        jambeDroite: {
          pied: [
            selon(part, 0.11, 0.05, -0.18, -0.26, -0.26),
            selon(part, 0, 0.09, 0.03, 0, 0),
            selon(part, 0, -0.2, -0.44, -0.5, -0.5),
          ],
          talon: selon(part, 0, 34, 44, 48, 52),
          genou: [selon(part, 0.1, -0.2), selon(part, 0, -0.3), 1],
        },
      }),
      FENTE,
    ),
  }),
  fenteSautee: () => ({ azimut: 62, cles: sauterEnFente() }),
  fenteBulgareGobelet: () => ({
    porte: 'jointes',
    azimut: 64,
    decor: [BANC_ARRIERE],
    cles: repeter(enBulgare(CONTRE_LA_POITRINE), LENT_A_LA_DESCENTE),
  }),
  monteeDeGenou: () => ({
    porte: 'mains',
    azimut: 64,
    decor: [MARCHE],
    cles: repeter(monterSurLaMarche(BRAS_PENDANTS, leverLeGenou), MONTEE),
  }),
  monteeDeGenouBarre: () => ({
    porte: 'dos',
    azimut: 64,
    decor: [MARCHE],
    cles: repeter(monterSurLaMarche(BARRE_SUR_LE_DOS, leverLeGenou), MONTEE),
  }),
  squatSurCaisse: () => ({
    azimut: 55,
    decor: CAISSE_BASSE,
    cles: squat({ ...SANS_CHARGE, ...SUR_LA_CAISSE }, S_ASSEOIR),
  }),
  squatSurCaisseBarre: () => ({
    porte: 'dos',
    azimut: 58,
    decor: CAISSE_BASSE,
    cles: squat({ ...DOS_CHARGE, ...SUR_LA_CAISSE, ecart: 0.24 }, S_ASSEOIR),
  }),
  squatAvantSurCaisse: () => ({
    porte: 'clavicules',
    azimut: 58,
    decor: CAISSE_BASSE,
    cles: squat(
      {
        bras: BARRE_DEVANT,
        charge: BARRE_SUR_LES_CLAVICULES,
        ...SUR_LA_CAISSE,
        ecart: 0.24,
        regard: 0.7,
      },
      S_ASSEOIR,
    ),
  }),
  squatSurCaisseHalteres: () => ({
    porte: 'mains',
    azimut: 55,
    decor: CAISSE_BASSE,
    cles: squat({ ...LE_LONG_DU_CORPS, ...SUR_LA_CAISSE }, S_ASSEOIR),
  }),
  squatZercher: () => ({
    porte: 'coudes',
    azimut: 50,
    cles: squat({
      bras: surLeBuste([0.09, 1.36, 0.27], [0.5, -1, 0.35], [0, 1, 0]),
      charge: [-0.05, 0.2],
      aplomb: 0.11,
      tibia: [3, 36],
    }),
  }),
  squatChargesAuxEpaules: () => ({
    porte: 'mains',
    azimut: 48,
    cles: squat({
      bras: surLeBuste([0.2, 1.47, 0.14], [0.4, -0.7, 0.8], [0, 0, -1]),
      charge: [0.23, 0.1],
      tibia: [3, 39],
      cuisse: [4, 103],
      regard: 0.7,
    }),
  }),
  squatPlie: () => ({
    porte: 'jointes',
    azimut: 28,
    cles: repeter(
      enPlie((hauteur) => ({ bras: CHARGE_BASSE(hauteur, 0.12) }), 0.1, [0.1, 0.02]),
      LENT_A_LA_DESCENTE,
    ),
  }),
  squatJefferson: () => ({
    porte: 'mains',
    azimut: 35,
    cles: repeter(
      enPlie(
        (hauteur) => ({
          bras: { main: [0.02, hauteur + 0.06, 0.24], coude: [1, 0, 0.2], prise: [0, 0, 1] },
          brasDroit: { main: [0.02, hauteur + 0.06, -0.2], coude: [1, 0, -0.6], prise: [0, 0, 1] },
        }),
        0.02,
        [0.1, 0.02],
      ),
      LENT_A_LA_DESCENTE,
    ),
  }),
  pistoletCharge: () => ({
    porte: 'jointes',
    azimut: 62,
    cles: repeter(surUneJambe(DEVANT_LE_MENTON, [0.15, 0.1], 0.07), LENT_A_LA_DESCENTE),
  }),
  presseUneJambe: () => ({
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.3, 0.12], a: [0, 0.24, -0.16], largeur: 0.42, dossier: true },
      { type: 'banc', de: [0, 0.28, -0.16], a: [0, 0.88, -0.78], largeur: 0.4 },
      { type: 'plateau', incline: 0 },
    ],
    cles: ([0.86, 0.45] as const).map((course, rang) => ({
      duree: rang ? 1.7 : 1.1,
      pause: 0.25,
      pose: {
        ...presse(course),
        jambeDroite: { pied: [0.2, 0, 0.42], genou: [0.2, 1, 0.4] },
      },
    })),
  }),
  legCurlDebout: () => ({
    azimut: 66,
    decor: [
      { type: 'boudin', membre: 'chevilles', devant: -0.1 },
      { type: 'banc', de: [0, 0.72, 0.16], a: [0, 1.0, 0.36], largeur: 0.4 },
    ],
    cles: ([0, 1] as const).map((plie) => ({
      duree: plie ? 1.2 : 1.6,
      pause: 0.3,
      pose: debout({
        bassin: [0, 0.905, -0.1],
        penche: 36,
        tete: -16,
        bras: { main: [0.24, 1.0, 0.42], coude: [1, 0, -0.6], prise: [0, 1, 0.4] },
        jambe: { cuisse: [0.08, -1, 0.02], tibia: plie ? [0, 0.18, -1] : [0, -1, -0.62] },
        jambeDroite: { pied: [0.1, 0, -0.1], genou: [0.1, 0, 1] },
      }),
    })),
  }),
  hackSquat: () => ({
    azimut: 66,
    decor: [{ type: 'chariot' }, { type: 'plateau', incline: 0 }],
    cles: entre(surChariot(1.0, 0.14), surChariot(0.59, 0.38), LENT_A_LA_DESCENTE),
  }),
  hackSquatSerre: () => ({
    azimut: 44,
    decor: [{ type: 'chariot' }, { type: 'plateau', incline: 0 }],
    cles: entre(
      surChariot(1.0, 0.14, PIEDS_SERRES_AU_PLATEAU),
      surChariot(0.59, 0.38, PIEDS_SERRES_AU_PLATEAU),
      LENT_A_LA_DESCENTE,
    ),
  }),
  squatSissy: () => ({
    porte: 'jointes',
    azimut: 66,
    cles: entre(
      debout({
        bras: DISQUE_SUR_LA_POITRINE,
        jambe: { ...DEBOUT, talon: 14 },
        bassin: [0, 0.93, 0],
      }),
      {
        bassin: [0, 0.57, 0.1],
        penche: -46,
        tete: 20,
        bras: DISQUE_SUR_LA_POITRINE,
        jambe: { ...DEBOUT, talon: 56, genou: [0.15, -0.3, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  }),
  squatCosaque: () => ({
    porte: 'jointes',
    azimut: 15,
    cles: [1, -1].map((cote) => ({
      duree: 2,
      pause: 0.4,
      effort: 'passage',
      pose: enCosaque(cote),
      par: [-0.6, 0, 0.6].map((lieu, rang) => ({
        part: [0.25, 0.5, 0.75][rang],
        pose: enCosaque(lieu * cote),
      })),
    })),
  }),
  molletsMachine: () => ({
    azimut: 66,
    decor: [
      { type: 'epaulieres' },
      { type: 'caisson', lieu: [0, 0.05, 0.2], taille: [0.5, 0.1, 0.24] },
    ],
    cles: repeter(
      surLaCale(surLeBuste([0.25, 1.52, 0.12], [0.6, -1, 0.2], [0, 1, 0]), { penche: 0 }),
      MOLLETS,
    ),
  }),
  molletsPresse: () => ({
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.3, 0.12], a: [0, 0.24, -0.16], largeur: 0.42, dossier: true },
      { type: 'banc', de: [0, 0.28, -0.16], a: [0, 0.88, -0.78], largeur: 0.4 },
      { type: 'plateau', incline: -0.72, fixe: true },
    ],
    cles: ([-0.72, 0.1] as const).map((pointe) => ({
      duree: 1,
      pause: 0.35,
      pose: { ...presse(0.86), jambe: { ...presse(0.86).jambe, pointe: [0.15, 0.8, pointe] } },
    })),
  }),
  molletsAssisMachine: () => ({
    azimut: 62,
    decor: [TABOURET, CALE_ASSISE, { type: 'boudin', membre: 'cuisses', devant: 0.13 }],
    cles: repeter(
      (part) =>
        assis({
          penche: 4,
          bras: {
            main: [0.2, selon(part, 0.72, 0.8), 0.34],
            coude: [1, 0, -0.6],
            paume: [0, -0.3, 1],
          },
          jambe: talonsLibres(part),
        }),
      MOLLETS,
    ),
  }),
  molletsUneJambe: () => ({
    porte: 'mains',
    azimut: 62,
    decor: [{ type: 'caisson', lieu: [0, 0.05, 0.2], taille: [0.52, 0.1, 0.24] }],
    cles: repeter((part) => {
      const pose = surLaCale(BRAS_PENDANTS)(part);
      return {
        ...pose,
        bassin: [0.045, pose.bassin[1], pose.bassin[2]],
        brasDroit: MAIN_LIBRE,
        jambe: { ...pose.jambe, pied: [0.07, 0.11, -0.02] },
        jambeDroite: { cuisse: [0.03, -1, 0.1], tibia: [0, -0.4, -1], genou: [0, 0, 1] },
      };
    }, MOLLETS),
  }),
  extensionUneJambe: () => ({
    azimut: 62,
    decor: [...SIEGE_HAUT, { type: 'boudin', membre: 'chevilles', devant: 0.095 }],
    cles: entre(
      assisSurMachine({ cuisse: [0.12, 0, 1], tibia: [0.02, -1, -0.1] }),
      {
        ...assisSurMachine({ cuisse: [0.12, 0.02, 1], tibia: [0.02, -0.06, 1] }),
        jambeDroite: { cuisse: [0.12, 0, 1], tibia: [0.02, -1, -0.1] },
      },
      { enHaut: 0.4 },
    ),
  }),
  legCurlUneJambe: () => ({
    azimut: 70,
    decor: [
      { type: 'banc', de: [0, 0.5, -0.36], a: [0, 0.5, 0.76], largeur: 0.38 },
      { type: 'boudin', membre: 'chevilles', devant: -0.1 },
    ],
    cles: ([0, 1] as const).map((plie) => ({
      duree: plie ? 1.2 : 1.6,
      pause: 0.25,
      pose: {
        bassin: [0, 0.67, 0],
        penche: 90,
        tete: -20,
        bras: { main: [0.24, 0.44, 0.62], coude: [1, 0.2, -0.3], prise: [0, 0, 1] },
        jambe: {
          cuisse: [0.05, -0.03, -1],
          tibia: plie ? [0, 1, 0.12] : [0, 0.05, -1],
          genou: [0, -1, 0],
        },
        jambeDroite: { cuisse: [0.05, -0.03, -1], tibia: [0, 0.05, -1], genou: [0, -1, 0] },
      },
    })),
  }),
  abductionDebout: () => ({
    porte: 'cheville',
    azimut: 12,
    ancre: [0.85, 0.12, 0.02],
    cles: entre(jambeLibre([0.02, -1, 0.1]), jambeLibre([0.62, -1, 0]), { enHaut: 0.4 }),
  }),
  adductionDebout: () => ({
    porte: 'cheville',
    azimut: 12,
    ancre: [-1.15, 0.12, 0.1],
    cles: entre(jambeLibre([0.5, -1, 0.08]), jambeLibre([-0.28, -1, 0.24]), { enHaut: 0.4 }),
  }),
  kickbackDebout: () => ({
    porte: 'cheville',
    azimut: 70,
    ancre: [0, 0.12, 0.6],
    cles: repeter(
      (part) =>
        debout({
          bassin: [0.03, 0.89, 0],
          penche: selon(part, 22, 30),
          tete: -10,
          bras: { main: [0.02, 1.2, 0.62], coude: [1, -0.6, 0], prise: [0, 1, 0] },
          brasDroit: { main: [0.02, 1.08, 0.62], coude: [1, -0.6, 0], prise: [0, 1, 0] },
          jambe: { pied: [0.07, 0, 0.03], genou: [0.1, 0, 1] },
          jambeDroite: enPendule(selon(part, -20, 12, 42), selon(part, 46, 38, 12)),
        }),
      { aller: 1.1, retour: 1.6, enHaut: 0.45 },
    ),
  }),
  kickbackAuSol: () => ({
    azimut: 66,
    cles: entre(
      aQuatrePattes(...A_GENOUX),
      aQuatrePattes([0.02, 0.24, -1], [0, 1, -0.1], [0, -1, 0]),
      { enHaut: 0.4 },
    ),
  }),
  ouvertureDeHanche: () => ({
    azimut: -42,
    cles: entre(
      aQuatrePattes(...A_GENOUX),
      aQuatrePattes([1, -0.16, 0.05], [0.05, -0.05, -1], [1, 0, 0]),
      { enHaut: 0.4 },
    ),
  }),
  pontUneJambe: () => ({
    azimut: 70,
    cles: repeter(
      pont((part) => ({ jambeDroite: JAMBE_EN_L_AIR(part) })),
      TENIR_LE_PONT,
    ),
  }),
  pontFessierCharge: () => ({
    porte: 'hanches',
    azimut: 70,
    cles: repeter(
      pont(() => ({ bras: surLeBuste([0.36, 1.0, 0.16], [1, 0.2, -0.6]) })),
      TENIR_LE_PONT,
    ),
  }),
  hipThrustUneJambe: () => ({
    porte: 'hanches',
    azimut: 72,
    decor: [BANC_DES_OMOPLATES],
    cles: repeter(
      (part) => ({
        ...pousserLaCharge(part),
        jambeDroite: {
          cuisse: [0.05, selon(part, 0.95, 0.75), 0.7],
          tibia: [0, -0.5, 1],
          genou: [0, 1, 0],
        },
      }),
      TENIR_LE_PONT,
    ),
  }),
  monteesDeGenoux: () => ({ azimut: 62, continu: true, cles: monterLesGenoux() }),
  sautSurCaisse: () => ({
    azimut: 62,
    decor: [{ type: 'caisson', lieu: [0, 0.24, 0.78], taille: [0.66, 0.48, 0.56] }],
    cles: [
      {
        pose: debout(),
        duree: 0.7,
        pause: 0.35,
        effort: 'passage',
        par: [
          {
            part: 0.35,
            pose: {
              bassin: [0, 1.22, 0.36],
              penche: 26,
              tete: -8,
              bras: LE_LONG,
              jambe: { pied: [0.15, 0.5, 0.3], talon: 30, genou: [0.2, 0.2, 1] },
            },
          },
          {
            part: 0.72,
            pose: {
              bassin: [0, 0.86, 0.02],
              penche: 14,
              tete: -4,
              bras: LE_LONG,
              jambe: { ...DEBOUT, talon: 24 },
            },
          },
        ],
      },
      { pose: EN_CROUPE, duree: 0.5, pause: 0.05, effort: 'excentrique' },
      {
        duree: 0.6,
        effort: 'explosif',
        par: [
          { part: 0.42, pose: { ...TRIPLE_EXTENSION, bassin: [0, 1.0, 0.1], penche: 12 } },
          {
            part: 0.8,
            pose: {
              bassin: [0, 1.32, 0.44],
              penche: 28,
              tete: -10,
              bras: BRAS_EN_HAUT,
              jambe: { pied: [0.14, 0.7, 0.5], talon: 30, genou: [0.2, 0.5, 1] },
            },
          },
        ],
        pose: {
          bassin: [0, 1.12, 0.6],
          penche: 34,
          tete: -14,
          bras: BRAS_DEVANT,
          jambe: { pied: [0.16, 0.48, 0.72], ouverture: 10, genou: [0.2, 0.3, 1] },
        },
      },
      {
        duree: 0.7,
        pause: 0.45,
        effort: 'concentrique',
        pose: debout({
          bassin: [0, 1.394, 0.74],
          jambe: { pied: [0.16, 0.48, 0.74], ouverture: 10, genou: [0.2, 0, 1] },
        }),
      },
    ],
  }),
  sautGroupe: () => ({
    azimut: 60,
    cles: sauter({
      bassin: [0, 1.27, 0.02],
      penche: 14,
      tete: -6,
      bras: { bras: [0.25, -0.6, 0.8], avant: [-0.05, -0.2, 1], paume: [0, -0.2, 1] },
      jambe: { pied: [0.13, 0.76, 0.12], talon: 30, genou: [0.15, 0.5, 1] },
    }),
  }),
  sautEtoile: () => ({
    azimut: 15,
    cles: sauter({
      bassin: [0, 1.24, 0.02],
      bras: { bras: [0.85, 0.7, 0.05], avant: [0.75, 0.75, 0.05], paume: [0.7, 0.75, 0] },
      jambe: { pied: [0.48, 0.36, 0], talon: 34, ouverture: 20, genou: [0.4, 0, 1] },
    }),
  }),
  sautsDeCheville: () => ({
    azimut: 60,
    continu: true,
    cles: [
      { duree: 0.14, pose: debout({ bassin: [0, 0.888, 0], jambe: { ...DEBOUT, talon: 14 } }) },
      { duree: 0.1, pose: debout({ bassin: [0, 1.0, 0.03], jambe: { ...DEBOUT, talon: 44 } }) },
      {
        duree: 0.14,
        pose: debout({
          bassin: [0, 1.12, 0.03],
          jambe: { pied: [0.13, 0.11, -0.02], talon: 50, genou: [0.2, 0, 1] },
        }),
      },
      { duree: 0.12, pose: debout({ bassin: [0, 1.0, 0.03], jambe: { ...DEBOUT, talon: 44 } }) },
    ],
  }),
});
