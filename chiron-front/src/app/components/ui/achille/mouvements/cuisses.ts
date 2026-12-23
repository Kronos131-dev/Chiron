import { Cle, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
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
  BARRE_SUR_LE_DOS,
  BRAS_TENDUS,
  CONTRE_LA_POITRINE,
  SIEGE_HAUT,
  assisSurMachine,
  pousserLaCharge,
  presse,
  squat,
} from './jambes';

const LENT_A_LA_DESCENTE = { aller: 1.7, retour: 1.1, enBas: 0.35, enHaut: 0.15 };
const MOLLETS = { aller: 0.8, retour: 1.2, enHaut: 0.45 };
const MAINS_AUX_HANCHES: Bras = {
  main: [0.2, 0.99, 0.06],
  coude: [1, 0, -0.4],
  avecLeBuste: true,
  paume: [-0.6, -0.6, 0.5],
};

const SOUS_LE_CORPS: Jambe = { pied: [0.11, 0, 0], genou: [0.1, 0, 1] };
const EN_L_AIR = (z: number): Jambe => ({ pied: [0.11, 0.13, z], talon: 24, genou: [0.1, 0, 1] });
const EN_ARRIERE = (z: number): Jambe => ({
  pied: [0.11, 0, z],
  talon: 48,
  genou: [0.05, -0.2, 1],
});

const enPas = (gauche: Jambe, droite: Jambe, hauteur: number, z: number, bras: Bras): Pose => ({
  bassin: [0, hauteur, z],
  penche: hauteur < 0.6 ? 8 : 3,
  bras,
  jambe: gauche,
  jambeDroite: droite,
});

function reculer(bras: Bras): Cle[] {
  const rassemble = enPas(SOUS_LE_CORPS, SOUS_LE_CORPS, 0.9, 0, bras);
  const passage = enPas(SOUS_LE_CORPS, EN_L_AIR(-0.4), 0.8, -0.12, bras);
  const fendu = enPas(SOUS_LE_CORPS, EN_ARRIERE(-0.92), 0.5, -0.42, bras);
  return [
    { pose: rassemble, duree: 0.6, pause: 0.25 },
    { pose: passage, duree: 0.6 },
    { pose: fendu, duree: 0.9, pause: 0.25 },
    { pose: passage, duree: 0.7 },
  ];
}

function avancer(bras: Bras): Cle[] {
  const arriere: Jambe = { pied: [0.11, 0, -0.56], genou: [0.1, 0, 1] };
  const rassemble = enPas(arriere, arriere, 0.9, -0.54, bras);
  const passage = enPas(EN_L_AIR(-0.05), { ...arriere, talon: 14 }, 0.84, -0.36, bras);
  const fendu = enPas(
    { pied: [0.11, 0, 0.36], genou: [0.1, 0, 1] },
    EN_ARRIERE(-0.56),
    0.5,
    -0.06,
    bras,
  );
  return [
    { pose: rassemble, duree: 0.6, pause: 0.25 },
    { pose: passage, duree: 0.5 },
    { pose: fendu, duree: 0.9, pause: 0.25 },
    { pose: passage, duree: 0.7 },
  ];
}

function marcherEnFente(bras: Bras): Cle[] {
  const devant: Jambe = { pied: [0.11, 0, 0.36], genou: [0.1, 0, 1] };
  const derriere = EN_ARRIERE(-0.56);
  const leve = EN_L_AIR(0.02);
  return [
    { pose: enPas(devant, derriere, 0.5, -0.06, bras), duree: 0.8, pause: 0.2 },
    { pose: enPas(SOUS_LE_CORPS, leve, 0.87, 0, bras), duree: 0.8 },
    { pose: enPas(derriere, devant, 0.5, -0.06, bras), duree: 0.8, pause: 0.2 },
    { pose: enPas(leve, SOUS_LE_CORPS, 0.87, 0, bras), duree: 0.8 },
  ];
}

function sauterEnFente(): Cle[] {
  const devant: Jambe = { pied: [0.11, 0, 0.32], genou: [0.1, 0, 1] };
  const derriere = EN_ARRIERE(-0.5);
  const elan: Bras = { bras: [0.18, -0.85, 0.4], avant: [-0.1, 0.4, 0.9], prise: [0, 1, 0] };
  const enVol = (gauche: Jambe, droite: Jambe) => enPas(gauche, droite, 1.12, -0.05, elan);
  const vole = (z: number): Jambe => ({ pied: [0.11, 0.26, z], talon: 45, genou: [0.1, 0, 1] });
  return [
    { pose: enPas(devant, derriere, 0.55, -0.06, elan), duree: 0.3, pause: 0.08 },
    { pose: enVol(vole(0.06), vole(-0.12)), duree: 0.32 },
    { pose: enPas(derriere, devant, 0.55, -0.06, elan), duree: 0.3, pause: 0.08 },
    { pose: enVol(vole(-0.12), vole(0.06)), duree: 0.32 },
  ];
}

const MARCHE: Decor[] = [{ type: 'caisson', lieu: [0, 0.188, 0.5], taille: [0.62, 0.376, 0.42] }];
function monterLeGenou(bras: Bras): Cle[] {
  const surLaMarche: Jambe = { pied: [0.11, 0.4, 0.4], genou: [0.1, 0.2, 1] };
  return [
    {
      duree: 1.5,
      pause: 0.2,
      pose: {
        bassin: [0, 0.88, 0],
        penche: 10,
        bras,
        jambe: surLaMarche,
        jambeDroite: { pied: [0.11, 0, 0], talon: 6, genou: [0.1, 0, 1] },
      },
    },
    {
      duree: 1.3,
      pause: 0.4,
      pose: {
        bassin: [0, 1.295, 0.38],
        bras,
        jambe: surLaMarche,
        jambeDroite: { cuisse: [0.05, 0.08, 1], tibia: [0, -1, 0.05], pointe: [0, 0, 1] },
      },
    },
  ];
}

const CAISSE_BASSE: Decor[] = [
  { type: 'caisson', lieu: [0, 0.18, -0.38], taille: [0.52, 0.36, 0.42] },
];
const ASSIS_SUR_LA_CAISSE: Partial<Pose> = { bassin: [0, 0.5, -0.3] };

const PIEDS_AU_PLATEAU: Jambe = {
  pied: [0.17, 0.22, 0.62],
  genou: [0.35, 0.6, 1],
  pointe: [0.16, 0.5, 0.86],
};
const surChariot = (hauteur: number, z: number): Pose => ({
  bassin: [0, hauteur, z],
  penche: -30,
  tete: 16,
  bras: surLeBuste([0.27, 1.5, 0.1], [0.6, -1, 0.2], [0, 1, 0]),
  jambe: PIEDS_AU_PLATEAU,
});

const surLaCale = (talon: number, hauteur: number): Pose =>
  debout({
    bassin: [0, hauteur, 0.02],
    bras: surLeBuste([0.25, 1.52, 0.12], [0.6, -1, 0.2], [0, 1, 0]),
    jambe: { ...DEBOUT, pied: [0.13, 0.08, -0.02], talon },
  });

const jambeLibre = (cuisse: Triplet, tibia: Triplet = cuisse): Pose =>
  debout({
    bras: MAINS_AUX_HANCHES,
    jambe: { pied: [0.05, 0, 0], genou: [0.1, 0, 1] },
    jambeDroite: { cuisse, tibia, genou: [0, 0, 1] },
  });

const aQuatrePattes = (cuisse: Triplet, tibia: Triplet, genou: Triplet): Pose => ({
  bassin: [0, 0.475, 0],
  penche: 82,
  tete: -14,
  bras: { main: [0.2, 0.045, 0.48], coude: [0.6, 0, -1], paume: [0, 0, 1] },
  jambe: { cuisse: [0.02, -1, 0], tibia: [0, -0.02, -1], genou: [0, 0, 1] },
  jambeDroite: { cuisse, tibia, genou },
});
const A_GENOUX: [Triplet, Triplet, Triplet] = [
  [0.02, -1, 0],
  [0, -0.02, -1],
  [0, 0, 1],
];

const PONT: Jambe = { pied: [0.13, 0, 0.4], genou: [0.15, 1, 0.3] };
const pont = (haut: boolean, reste: Partial<Pose> = {}): Pose =>
  allonge({
    ...(haut && { bassin: [0, 0.33, 0.04] as Triplet, penche: -114, tete: 24 }),
    jambe: PONT,
    ...reste,
  });
const JAMBE_EN_L_AIR = (haut: boolean): Jambe => ({
  cuisse: haut ? [0.05, 0.36, 1] : [0.05, 0.55, 0.9],
  tibia: haut ? [0, 0.36, 1] : [0, 0.55, 0.9],
  genou: [0, 1, 0],
});

const EN_CROUPE = { bassin: [0, 0.6, -0.2] as Triplet, penche: 36, tete: -14 };
const ELAN: Bras = { bras: [0.2, -1, -0.7], avant: [0.1, -1, -0.3], paume: [0, -1, -0.3] };
const BRAS_DEVANT: Bras = { bras: [0.15, -0.1, 1], avant: [0, 0.4, 1], paume: [0, 0.3, 1] };

const genouHaut: Jambe = { cuisse: [0.04, 0.06, 1], tibia: [0, -1, 0.02], pointe: [0, -0.1, 1] };
const appui: Jambe = { cuisse: [0.03, -1, 0.02], tibia: [0, -1, -0.04], pointe: [0, -0.6, 0.8] };
const COUDES: [Bras, Bras] = [
  { bras: [0.18, -0.85, 0.5], avant: [-0.2, 0.5, 0.85], prise: [0, 1, 0] },
  { bras: [0.25, -0.7, -0.7], avant: [0, -0.35, 0.95], prise: [0, 1, 0] },
];
const surPlace = (monte: Jambe, penche: number): Cle[] =>
  ([0, 1] as const).map((rang) => ({
    duree: 0.32,
    pose: {
      bassin: [0, 0.95, 0],
      penche,
      bras: COUDES[1 - rang],
      brasDroit: COUDES[rang],
      jambe: rang ? monte : appui,
      jambeDroite: rang ? appui : monte,
    },
  }));
const JAMBES_LARGES: Jambe = { pied: [0.36, 0, 0], ouverture: 36, genou: [0.9, 0, 0.8] };
const CHARGE_BASSE = (hauteur: number, z: number): Bras => ({
  main: [0.05, hauteur, z],
  coude: [1, 0, -0.3],
  prise: [0, 0.35, 1],
});
const DEVANT_LE_MENTON = surLeBuste([0.05, 1.43, 0.34], [0.7, -1, 0], [0, 1, 0]);
const DISQUE_SUR_LA_POITRINE = surLeBuste([0.16, 1.3, 0.2], [0.6, -1, -0.1], [0, 1, 0]);

export const CUISSES = {
  fenteAvant: { porte: 'mains', azimut: 60, cles: avancer(LE_LONG) },
  fenteAvantBarre: { porte: 'dos', azimut: 60, cles: avancer(BARRE_SUR_LE_DOS) },
  fenteAvantGobelet: { porte: 'jointes', azimut: 60, cles: avancer(CONTRE_LA_POITRINE) },
  fenteArriere: { porte: 'mains', azimut: 60, cles: reculer(LE_LONG) },
  fenteArriereBarre: { porte: 'dos', azimut: 60, cles: reculer(BARRE_SUR_LE_DOS) },
  fenteArriereGobelet: { porte: 'jointes', azimut: 60, cles: reculer(CONTRE_LA_POITRINE) },
  fenteMarchee: { porte: 'mains', azimut: 60, cles: marcherEnFente(LE_LONG) },
  fenteMarcheeBarre: { porte: 'dos', azimut: 60, cles: marcherEnFente(BARRE_SUR_LE_DOS) },
  fenteCroisee: {
    porte: 'jointes',
    azimut: 30,
    cles: entre(
      enPas(SOUS_LE_CORPS, SOUS_LE_CORPS, 0.9, 0, CONTRE_LA_POITRINE),
      {
        bassin: [0.04, 0.5, -0.2],
        penche: 14,
        lacet: 10,
        bras: CONTRE_LA_POITRINE,
        jambe: { pied: [0.12, 0, 0], ouverture: 8, genou: [0.2, 0, 1] },
        jambeDroite: { pied: [-0.26, 0, -0.5], talon: 50, genou: [-0.2, -0.3, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  fenteSautee: { azimut: 60, cles: sauterEnFente() },
  fenteBulgareGobelet: {
    porte: 'jointes',
    azimut: 60,
    decor: [{ type: 'banc', de: [-0.42, 0.4, -0.82], a: [0.42, 0.4, -0.82] }],
    cles: ([0.82, 0.52] as const).map((hauteur) => ({
      duree: hauteur < 0.6 ? 1.7 : 1.1,
      pause: 0.25,
      pose: {
        bassin: [0, hauteur, hauteur < 0.6 ? -0.12 : -0.02],
        penche: hauteur < 0.6 ? 18 : 8,
        bras: CONTRE_LA_POITRINE,
        jambe: { pied: [0.12, 0, 0.26], genou: [0.1, 0, 1] },
        jambeDroite: { pied: [0.12, 0.44, -0.86], talon: 72, genou: [0.05, -0.6, 1] },
      },
    })),
  },
  monteeDeGenou: { porte: 'mains', azimut: 60, decor: MARCHE, cles: monterLeGenou(LE_LONG) },
  monteeDeGenouBarre: {
    porte: 'dos',
    azimut: 60,
    decor: MARCHE,
    cles: monterLeGenou(BARRE_SUR_LE_DOS),
  },
  squatSurCaisse: {
    azimut: 45,
    decor: CAISSE_BASSE,
    cles: squat(BRAS_TENDUS, 34, ASSIS_SUR_LA_CAISSE),
  },
  squatSurCaisseBarre: {
    porte: 'dos',
    azimut: 42,
    decor: CAISSE_BASSE,
    cles: squat(BARRE_SUR_LE_DOS, 38, ASSIS_SUR_LA_CAISSE),
  },
  squatSurCaisseHalteres: {
    porte: 'mains',
    azimut: 45,
    decor: CAISSE_BASSE,
    cles: squat(LE_LONG, 32, ASSIS_SUR_LA_CAISSE),
  },
  squatZercher: {
    porte: 'coudes',
    azimut: 42,
    cles: squat(surLeBuste([0.09, 1.36, 0.27], [0.5, -1, 0.35], [0, 1, 0]), 26),
  },
  squatChargesAuxEpaules: {
    porte: 'mains',
    azimut: 40,
    cles: squat(surLeBuste([0.2, 1.47, 0.14], [0.4, -0.7, 0.8], [0, 0, -1]), 22),
  },
  squatPlie: {
    porte: 'jointes',
    azimut: 28,
    cles: entre(
      debout({ bassin: [0, 0.83, 0], bras: CHARGE_BASSE(0.77, 0.24), jambe: JAMBES_LARGES }),
      {
        bassin: [0, 0.5, -0.06],
        penche: 14,
        tete: -6,
        bras: CHARGE_BASSE(0.42, 0.2),
        jambe: JAMBES_LARGES,
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  squatJefferson: {
    porte: 'mains',
    azimut: 35,
    cles: ([0.83, 0.5] as const).map((bassin, rang) => ({
      duree: rang ? 1.7 : 1.2,
      pause: 0.3,
      pose: {
        bassin: [0, bassin, rang ? -0.04 : 0] as Triplet,
        penche: rang ? 16 : 2,
        tete: rang ? -8 : 0,
        bras: { main: [0.02, rang ? 0.4 : 0.72, 0.3], coude: [1, 0, 0.2], prise: [0, 0, 1] },
        brasDroit: {
          main: [0.02, rang ? 0.4 : 0.72, -0.27],
          coude: [1, 0, -0.6],
          prise: [0, 0, 1],
        },
        jambe: JAMBES_LARGES,
      },
    })),
  },
  pistoletCharge: {
    porte: 'jointes',
    azimut: 55,
    cles: entre(
      debout({
        bras: DEVANT_LE_MENTON,
        jambe: { pied: [0.06, 0, 0], genou: [0.15, 0, 1] },
        jambeDroite: { cuisse: [0.05, -0.85, 0.55], tibia: [0, -0.7, 0.7] },
      }),
      {
        bassin: [0, 0.42, -0.16],
        penche: 28,
        tete: -14,
        bras: DEVANT_LE_MENTON,
        jambe: { pied: [0.06, 0, 0], genou: [0.2, 0, 1] },
        jambeDroite: { cuisse: [0.05, 0.04, 1], tibia: [0, -0.02, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  presseUneJambe: {
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.3, 0.12], a: [0, 0.24, -0.16], largeur: 0.42, dossier: true },
      { type: 'banc', de: [0, 0.28, -0.16], a: [0, 0.88, -0.78], largeur: 0.4 },
      { type: 'plateau', incline: 0 },
    ],
    cles: ([0.86, 0.42] as const).map((course, rang) => ({
      duree: rang ? 1.7 : 1.1,
      pause: 0.25,
      pose: {
        ...presse(course),
        jambeDroite: { pied: [0.2, 0, 0.42], genou: [0.2, 1, 0.4] },
      },
    })),
  },
  legCurlDebout: {
    azimut: 66,
    decor: [
      { type: 'boudin', membre: 'chevilles', devant: -0.1 },
      { type: 'banc', de: [0, 0.72, 0.16], a: [0, 1.0, 0.36], largeur: 0.4 },
    ],
    cles: ([0, 1] as const).map((plie) => ({
      duree: plie ? 1.2 : 1.6,
      pause: 0.3,
      pose: debout({
        bassin: [0, 0.88, -0.1],
        penche: 36,
        tete: -16,
        bras: { main: [0.24, 1.0, 0.42], coude: [1, 0, -0.6], prise: [0, 1, 0.4] },
        jambe: { cuisse: [0.08, -1, 0.02], tibia: plie ? [0, 0.1, -1] : [0, -1, -0.14] },
        jambeDroite: { pied: [0.1, 0, -0.1], genou: [0.1, 0, 1] },
      }),
    })),
  },
  hackSquat: {
    azimut: 66,
    decor: [{ type: 'chariot' }, { type: 'plateau', incline: 0 }],
    cles: entre(surChariot(1.0, 0.14), surChariot(0.63, 0.36), LENT_A_LA_DESCENTE),
  },
  squatSissy: {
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
  },
  squatCosaque: {
    porte: 'jointes',
    azimut: 15,
    cles: [1, -1].map((cote) => {
      const pliee: Jambe = { pied: [0.5, 0, 0], ouverture: 28, genou: [0.8, 0, 1] };
      const tendue: Jambe = { pied: [0.5, 0.02, 0], ouverture: 18, genou: [0.2, 0, 1] };
      return {
        duree: 1.6,
        pause: 0.3,
        pose: {
          bassin: [cote * 0.32, 0.4, -0.16],
          penche: 34,
          tete: -14,
          bras: CONTRE_LA_POITRINE,
          jambe: cote > 0 ? pliee : tendue,
          jambeDroite: cote > 0 ? tendue : pliee,
        },
      };
    }),
  },
  molletsMachine: {
    azimut: 66,
    decor: [
      { type: 'epaulieres' },
      { type: 'caisson', lieu: [0, 0.04, 0.16], taille: [0.5, 0.08, 0.2] },
    ],
    cles: entre(surLaCale(-10, 0.975), surLaCale(38, 1.1), MOLLETS),
  },
  molletsPresse: {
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
  },
  molletsAssisMachine: {
    azimut: 62,
    decor: [TABOURET, { type: 'boudin', membre: 'cuisses', devant: 0.13 }],
    cles: ([0, 38] as const).map((talon) => ({
      duree: 1,
      pause: 0.35,
      pose: assis({
        penche: 4,
        bras: { main: [0.2, talon ? 0.74 : 0.67, 0.34], coude: [1, 0, -0.6], paume: [0, -0.3, 1] },
        jambe: { pied: [0.13, 0, 0.4], talon, genou: [0.1, 1, 0.5] },
      }),
    })),
  },
  molletsUneJambe: {
    porte: 'mains',
    azimut: 62,
    cles: ([0, 42] as const).map((talon) => ({
      duree: talon ? 0.8 : 1.2,
      pause: 0.35,
      pose: debout({
        bassin: [0, talon ? 1.02 : 0.914, talon ? 0.05 : 0],
        brasDroit: MAIN_LIBRE,
        jambe: { pied: [0.05, 0, -0.02], talon, genou: [0.1, 0, 1] },
        jambeDroite: { cuisse: [0.03, -1, 0.1], tibia: [0, -0.4, -1], genou: [0, 0, 1] },
      }),
    })),
  },
  extensionUneJambe: {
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
  },
  legCurlUneJambe: {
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
  },
  abductionDebout: {
    porte: 'cheville',
    azimut: 12,
    ancre: [0.85, 0.12, 0.02],
    cles: entre(jambeLibre([0.02, -1, 0.1]), jambeLibre([0.62, -1, 0]), { enHaut: 0.4 }),
  },
  adductionDebout: {
    porte: 'cheville',
    azimut: 12,
    ancre: [-1.15, 0.12, 0.1],
    cles: entre(jambeLibre([0.5, -1, 0.08]), jambeLibre([-0.28, -1, 0.24]), { enHaut: 0.4 }),
  },
  kickbackDebout: {
    porte: 'cheville',
    azimut: 66,
    ancre: [0, 0.12, 0.6],
    cles: ([0, 1] as const).map((arriere) => ({
      duree: arriere ? 1 : 1.5,
      pause: 0.3,
      pose: debout({
        bassin: [0, 0.89, -0.05],
        penche: arriere ? 30 : 20,
        bras: { main: [0.02, 1.2, 0.66], coude: [1, -0.6, 0], prise: [0, 1, 0] },
        brasDroit: { main: [0.02, 1.08, 0.66], coude: [1, -0.6, 0], prise: [0, 1, 0] },
        jambe: { pied: [0.05, 0, 0], genou: [0.1, 0, 1] },
        jambeDroite: {
          cuisse: arriere ? [0.04, -0.62, -0.8] : [0.04, -1, 0.3],
          tibia: arriere ? [0, -0.6, -0.82] : [0, -1, 0.14],
          genou: [0, 0, 1],
        },
      }),
    })),
  },
  kickbackAuSol: {
    azimut: 66,
    cles: entre(
      aQuatrePattes(...A_GENOUX),
      aQuatrePattes([0.02, 0.24, -1], [0, 1, -0.1], [0, -1, 0]),
      { enHaut: 0.4 },
    ),
  },
  ouvertureDeHanche: {
    azimut: -42,
    cles: entre(
      aQuatrePattes(...A_GENOUX),
      aQuatrePattes([1, -0.16, 0.05], [0.05, -0.05, -1], [1, 0, 0]),
      { enHaut: 0.4 },
    ),
  },
  pontUneJambe: {
    azimut: 66,
    cles: entre(
      pont(false, { jambeDroite: JAMBE_EN_L_AIR(false) }),
      pont(true, { jambeDroite: JAMBE_EN_L_AIR(true) }),
      { enHaut: 0.5 },
    ),
  },
  pontFessierCharge: {
    porte: 'hanches',
    azimut: 66,
    cles: entre(
      pont(false, { bras: surLeBuste([0.34, 1.0, 0.16], [1, 0.2, -0.6]) }),
      pont(true, { bras: surLeBuste([0.34, 1.0, 0.16], [1, 0.2, -0.6]) }),
      { enHaut: 0.5 },
    ),
  },
  hipThrustUneJambe: {
    porte: 'hanches',
    azimut: 66,
    decor: [{ type: 'banc', de: [-0.5, 0.36, -0.42], a: [0.5, 0.36, -0.42], largeur: 0.34 }],
    cles: entre(
      {
        ...pousserLaCharge(0.23, -52),
        jambeDroite: { cuisse: [0.05, 0.75, 0.8], tibia: [0, -0.4, 1], genou: [0, 1, 0] },
      },
      {
        ...pousserLaCharge(0.485, -88),
        jambeDroite: { cuisse: [0.05, 0.75, 0.8], tibia: [0, -0.4, 1], genou: [0, 1, 0] },
      },
      { enHaut: 0.5 },
    ),
  },
  monteesDeGenoux: { azimut: 60, cles: surPlace(genouHaut, 2) },
  sautSurCaisse: {
    azimut: 62,
    decor: [{ type: 'caisson', lieu: [0, 0.24, 0.78], taille: [0.66, 0.48, 0.56] }],
    cles: [
      { duree: 0.6, pause: 0.35, pose: debout() },
      { duree: 0.45, pause: 0.08, pose: { ...EN_CROUPE, bras: ELAN, jambe: DEBOUT } },
      {
        duree: 0.35,
        pose: {
          bassin: [0, 1.32, 0.42],
          penche: 30,
          tete: -10,
          bras: BRAS_DEVANT,
          jambe: { pied: [0.14, 0.72, 0.52], talon: 30, genou: [0.2, 0.5, 1] },
        },
      },
      {
        duree: 0.28,
        pause: 0.15,
        pose: {
          bassin: [0, 1.0, 0.56],
          penche: 40,
          tete: -14,
          bras: BRAS_DEVANT,
          jambe: { pied: [0.16, 0.48, 0.74], ouverture: 10, genou: [0.2, 0.3, 1] },
        },
      },
      {
        duree: 0.6,
        pause: 0.4,
        pose: debout({
          bassin: [0, 1.394, 0.74],
          jambe: { pied: [0.16, 0.48, 0.74], ouverture: 10, genou: [0.2, 0, 1] },
        }),
      },
      {
        duree: 0.4,
        pose: {
          bassin: [0, 1.2, 0.3],
          penche: 18,
          bras: LE_LONG,
          jambe: { pied: [0.15, 0.46, 0.2], talon: 34, genou: [0.2, 0.2, 1] },
        },
      },
    ],
  },
  sautGroupe: {
    azimut: 60,
    cles: [
      { duree: 0.4, pause: 0.25, pose: debout() },
      { duree: 0.35, pause: 0.06, pose: { ...EN_CROUPE, bras: ELAN, jambe: DEBOUT } },
      {
        duree: 0.35,
        pause: 0.05,
        pose: {
          bassin: [0, 1.28, 0],
          penche: 12,
          bras: { bras: [0.25, -0.75, 0.7], avant: [-0.05, -0.1, 1], paume: [0, -0.2, 1] },
          jambe: { pied: [0.13, 0.78, 0.12], talon: 30, genou: [0.15, 0.5, 1] },
        },
      },
      { duree: 0.35, pose: { ...EN_CROUPE, bras: BRAS_DEVANT, jambe: DEBOUT } },
    ],
  },
  sautEtoile: {
    azimut: 15,
    cles: [
      { duree: 0.4, pause: 0.08, pose: { ...EN_CROUPE, bras: LE_LONG, jambe: DEBOUT } },
      {
        duree: 0.35,
        pause: 0.05,
        pose: {
          bassin: [0, 1.22, 0],
          bras: { bras: [0.85, 0.7, 0.05], avant: [0.75, 0.75, 0.05], paume: [0.7, 0.75, 0] },
          jambe: { pied: [0.46, 0.34, 0], talon: 30, ouverture: 20, genou: [0.4, 0, 1] },
        },
      },
    ],
  },
  sautsDeCheville: {
    azimut: 60,
    cles: [
      { duree: 0.2, pose: debout({ bassin: [0, 0.89, 0], jambe: { ...DEBOUT, talon: 10 } }) },
      {
        duree: 0.2,
        pose: debout({
          bassin: [0, 1.11, 0.03],
          jambe: { pied: [0.13, 0.1, -0.02], talon: 55, genou: [0.2, 0, 1] },
        }),
      },
    ],
  },
} satisfies Record<string, Geste>;
