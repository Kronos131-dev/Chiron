import { Decor, Geste } from '../geste';
import { Bras, Jambe, Pose } from '../pose';
import { DEBOUT, LE_LONG, TABOURET, allonge, assis, debout, entre, surLeBuste } from './postures';

const LENT_A_LA_DESCENTE = { aller: 1.7, retour: 1.1, enBas: 0.35, enHaut: 0.15 };
export const PIEDS_OUVERTS: Jambe = { pied: [0.19, 0, 0], ouverture: 20, genou: [0.5, 0, 1] };
export const BARRE_SUR_LE_DOS = surLeBuste([0.44, 1.475, -0.15], [0.3, -1, -0.45]);
const BARRE_DEVANT = surLeBuste([0.25, 1.46, 0.13], [0.35, -0.2, 1], [1, 0.4, 0]);
export const CONTRE_LA_POITRINE = surLeBuste([0.05, 1.28, 0.2], [0.6, -1, -0.1], [0, 1, 0]);
const BARRE_AU_DESSUS = surLeBuste([0.5, 1.93, -0.03], [1, 0, -0.4]);
export const BRAS_TENDUS: Bras = { bras: [0.1, 0, 1], avant: [-0.05, 0, 1], paume: [0, 0, 1] };

export function squat(bras: Bras, buste: number, enBas: Partial<Pose> = {}): Geste['cles'] {
  return entre(
    { bassin: [0, 0.89, -0.02], penche: 4, tete: -4, bras, jambe: PIEDS_OUVERTS },
    {
      bassin: [0, 0.45, -0.24],
      penche: buste,
      dos: -6,
      tete: -buste / 2,
      bras,
      jambe: PIEDS_OUVERTS,
      ...enBas,
    },
    LENT_A_LA_DESCENTE,
  );
}

const DEVANT: Jambe = { pied: [0.11, 0, 0.36], genou: [0.1, 0, 1] };
const DERRIERE: Jambe = { pied: [0.11, 0, -0.56], talon: 48, genou: [0.05, -0.2, 1] };
const SUR_LE_BANC: Jambe = { pied: [0.12, 0.44, -0.86], talon: 72, genou: [0.05, -0.6, 1] };

function fente(bras: Bras): Geste['cles'] {
  return entre(
    { bassin: [0, 0.82, -0.06], penche: 4, bras, jambe: DEVANT, jambeDroite: DERRIERE },
    { bassin: [0, 0.5, -0.06], penche: 8, bras, jambe: DEVANT, jambeDroite: DERRIERE },
    LENT_A_LA_DESCENTE,
  );
}

function bulgare(bras: Bras): Geste['cles'] {
  const jambe: Jambe = { pied: [0.12, 0, 0.26], genou: [0.1, 0, 1] };
  return entre(
    { bassin: [0, 0.82, -0.02], penche: 8, bras, jambe, jambeDroite: SUR_LE_BANC },
    { bassin: [0, 0.52, -0.12], penche: 20, tete: -8, bras, jambe, jambeDroite: SUR_LE_BANC },
    LENT_A_LA_DESCENTE,
  );
}

function monter(bras: Bras): Geste['cles'] {
  const surLaCaisse: Jambe = { pied: [0.11, 0.4, 0.4], genou: [0.1, 0.2, 1] };
  return entre(
    {
      bassin: [0, 0.88, 0],
      penche: 10,
      bras,
      jambe: surLaCaisse,
      jambeDroite: { pied: [0.11, 0, 0], talon: 6, genou: [0.1, 0, 1] },
    },
    {
      bassin: [0, 1.295, 0.38],
      bras,
      jambe: surLaCaisse,
      jambeDroite: { pied: [0.11, 0.4, 0.34], genou: [0.1, 0, 1] },
    },
    { aller: 1.3, retour: 1.5 },
  );
}

export const assisSurMachine = (jambe: Jambe): Pose =>
  assis({
    bassin: [0, 0.6, 0],
    penche: -14,
    bras: surLeBuste([0.33, 0.86, 0.02], [0.6, 0, -1], [0, 0, 1]),
    jambe,
  });

export const SIEGE_HAUT: Decor[] = [
  { type: 'banc', de: [0, 0.45, 0.34], a: [0, 0.45, -0.14], largeur: 0.42 },
  { type: 'banc', de: [0, 0.5, -0.17], a: [0, 1.22, -0.35], largeur: 0.36, dossier: true },
];

export const presse = (bassinAuxPieds: number): Pose => ({
  bassin: [0, 0.42, 0],
  penche: -48,
  tete: 10,
  bras: surLeBuste([0.32, 0.88, 0.02], [0.6, 0, -1], [0, 0, 1]),
  jambe: {
    pied: [0.17, 0.3 + bassinAuxPieds * 0.66, 0.02 + bassinAuxPieds * 0.75],
    genou: [0.35, 1, -0.4],
    pointe: [0.2, 0.75, -0.66],
  },
});

export const pousserLaCharge = (hauteur: number, extension: number): Pose => ({
  bassin: [0, hauteur, 0.12],
  penche: extension,
  tete: 24,
  bras: { main: [0.34, hauteur + 0.12, 0.17], coude: [1, 0.2, -0.6] },
  jambe: { pied: [0.17, 0, 0.42], ouverture: 12, genou: [0.3, 1, 0.3] },
});

export const JAMBES = {
  squat: { porte: 'dos', azimut: 42, cles: squat(BARRE_SUR_LE_DOS, 40) },
  squatAvant: { porte: 'clavicules', azimut: 38, cles: squat(BARRE_DEVANT, 24) },
  squatGobelet: { porte: 'jointes', azimut: 38, cles: squat(CONTRE_LA_POITRINE, 24) },
  squatHalteres: { porte: 'mains', azimut: 45, cles: squat(LE_LONG, 32) },
  squatAuDessus: { porte: 'mains', azimut: 40, cles: squat(BARRE_AU_DESSUS, 24, { tete: -8 }) },
  squatLibre: { azimut: 45, cles: squat(BRAS_TENDUS, 34) },
  squatSaute: {
    azimut: 45,
    cles: [
      {
        duree: 0.35,
        pause: 0.1,
        pose: {
          bassin: [0, 0.58, -0.2],
          penche: 36,
          tete: -14,
          bras: { bras: [0.2, -1, -0.7], avant: [0.1, -1, -0.3], paume: [0, -1, -0.3] },
          jambe: PIEDS_OUVERTS,
        },
      },
      {
        duree: 0.35,
        pose: {
          bassin: [0, 1.2, 0],
          tete: -6,
          bras: { bras: [0.25, 1, 0.3], avant: [0.05, 1, 0.1], paume: [0, 1, 0] },
          jambe: { pied: [0.15, 0.27, -0.06], talon: 62, genou: [0.2, 0, 1] },
        },
      },
      { duree: 0.4, pause: 0.5, pose: debout({ jambe: PIEDS_OUVERTS, bassin: [0, 0.86, 0] }) },
    ],
  },
  pistolet: {
    azimut: 55,
    cles: entre(
      debout({
        bras: BRAS_TENDUS,
        jambe: { pied: [0.06, 0, 0], genou: [0.15, 0, 1] },
        jambeDroite: { cuisse: [0.05, -0.85, 0.55], tibia: [0, -0.7, 0.7] },
      }),
      {
        bassin: [0, 0.42, -0.2],
        penche: 38,
        tete: -16,
        bras: BRAS_TENDUS,
        jambe: { pied: [0.06, 0, 0], genou: [0.2, 0, 1] },
        jambeDroite: { cuisse: [0.05, 0.04, 1], tibia: [0, -0.02, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  chaise: {
    azimut: 60,
    decor: [{ type: 'caisson', lieu: [0, 0.9, -0.21], taille: [1.1, 1.8, 0.08] }],
    cles: [
      {
        duree: 1,
        pose: {
          bassin: [0, 0.5, 0],
          bras: { bras: [0.1, -1, 0.25], avant: [0, -0.5, 1], paume: [0, -0.2, 1] },
          jambe: { pied: [0.15, 0, 0.4], genou: [0.15, 0.3, 1] },
        },
      },
    ],
  },
  fente: { porte: 'mains', azimut: 55, cles: fente(LE_LONG) },
  fenteBarre: { porte: 'dos', azimut: 55, cles: fente(BARRE_SUR_LE_DOS) },
  fenteGobelet: { porte: 'jointes', azimut: 55, cles: fente(CONTRE_LA_POITRINE) },
  fenteBulgare: {
    porte: 'mains',
    azimut: 60,
    decor: [{ type: 'banc', de: [-0.42, 0.4, -0.82], a: [0.42, 0.4, -0.82] }],
    cles: bulgare(LE_LONG),
  },
  fenteBulgareBarre: {
    porte: 'dos',
    azimut: 60,
    decor: [{ type: 'banc', de: [-0.42, 0.4, -0.82], a: [0.42, 0.4, -0.82] }],
    cles: bulgare(BARRE_SUR_LE_DOS),
  },
  fenteLaterale: {
    azimut: 15,
    porte: 'jointes',
    cles: entre(
      debout({
        bras: CONTRE_LA_POITRINE,
        bassin: [0, 0.78, 0],
        jambe: { pied: [0.46, 0, 0], ouverture: 14 },
      }),
      {
        bassin: [0.26, 0.5, -0.18],
        penche: 32,
        tete: -14,
        bras: CONTRE_LA_POITRINE,
        jambe: { pied: [0.46, 0, 0], ouverture: 20, genou: [0.5, 0, 1] },
        jambeDroite: { pied: [0.46, 0, 0], ouverture: 14, genou: [0.2, 0, 1] },
      },
      LENT_A_LA_DESCENTE,
    ),
  },
  monteeSurCaisse: {
    porte: 'mains',
    azimut: 60,
    decor: [{ type: 'caisson', lieu: [0, 0.188, 0.5], taille: [0.62, 0.376, 0.42] }],
    cles: monter(LE_LONG),
  },
  monteeSurCaisseBarre: {
    porte: 'dos',
    azimut: 60,
    decor: [{ type: 'caisson', lieu: [0, 0.188, 0.5], taille: [0.62, 0.376, 0.42] }],
    cles: monter(BARRE_SUR_LE_DOS),
  },
  presseACuisses: {
    azimut: 72,
    decor: [
      { type: 'banc', de: [0, 0.3, 0.12], a: [0, 0.24, -0.16], largeur: 0.42, dossier: true },
      { type: 'banc', de: [0, 0.28, -0.16], a: [0, 0.88, -0.78], largeur: 0.4 },
      { type: 'plateau', incline: 0 },
    ],
    cles: entre(presse(0.86), presse(0.42), LENT_A_LA_DESCENTE),
  },
  extensionJambes: {
    azimut: 62,
    decor: [...SIEGE_HAUT, { type: 'boudin', membre: 'chevilles', devant: 0.095 }],
    cles: entre(
      assisSurMachine({ cuisse: [0.12, 0, 1], tibia: [0.02, -1, -0.1] }),
      assisSurMachine({ cuisse: [0.12, 0.02, 1], tibia: [0.02, -0.06, 1] }),
    ),
  },
  legCurlAssis: {
    azimut: 62,
    decor: [...SIEGE_HAUT, { type: 'boudin', membre: 'chevilles', devant: -0.1 }],
    cles: entre(
      assisSurMachine({ cuisse: [0.12, 0.02, 1], tibia: [0.02, -0.1, 1] }),
      assisSurMachine({ cuisse: [0.12, 0, 1], tibia: [0.02, -1, -0.35] }),
    ),
  },
  legCurlAllonge: {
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
      },
    })),
  },
  abducteurs: {
    azimut: 25,
    decor: [...SIEGE_HAUT],
    cles: entre(
      assisSurMachine({ cuisse: [0, 0, 1], tibia: [0, -1, 0.05] }),
      assisSurMachine({ cuisse: [0.75, 0, 1], tibia: [0.05, -1, 0.05] }),
    ),
  },
  adducteurs: {
    azimut: 25,
    decor: [...SIEGE_HAUT],
    cles: entre(
      assisSurMachine({ cuisse: [0.75, 0, 1], tibia: [0.05, -1, 0.05] }),
      assisSurMachine({ cuisse: [0, 0, 1], tibia: [0, -1, 0.05] }),
    ),
  },
  molletsDebout: {
    porte: 'mains',
    azimut: 65,
    cles: entre(debout(), debout({ bassin: [0, 1.02, 0.05], jambe: { ...DEBOUT, talon: 42 } }), {
      aller: 0.8,
      retour: 1.2,
      enHaut: 0.45,
    }),
  },
  molletsBarre: {
    porte: 'dos',
    azimut: 65,
    cles: entre(
      debout({ bras: BARRE_SUR_LE_DOS }),
      debout({ bras: BARRE_SUR_LE_DOS, bassin: [0, 1.02, 0.05], jambe: { ...DEBOUT, talon: 42 } }),
      { aller: 0.8, retour: 1.2, enHaut: 0.45 },
    ),
  },
  molletsAssis: {
    azimut: 62,
    porte: 'mains',
    decor: [TABOURET],
    cles: ([0, 38] as const).map((talon) => ({
      duree: 1,
      pause: 0.35,
      pose: assis({
        penche: 6,
        bras: { main: [0.16, talon ? 0.69 : 0.62, 0.36], coude: [1, 0, -0.6] },
        jambe: { pied: [0.13, 0, 0.4], talon, genou: [0.1, 1, 0.5] },
      }),
    })),
  },
  hipThrust: {
    porte: 'hanches',
    azimut: 66,
    decor: [{ type: 'banc', de: [-0.5, 0.36, -0.42], a: [0.5, 0.36, -0.42], largeur: 0.34 }],
    cles: entre(pousserLaCharge(0.23, -52), pousserLaCharge(0.485, -88), { enHaut: 0.5 }),
  },
  pontFessier: {
    azimut: 66,
    cles: entre(
      allonge({ jambe: { pied: [0.15, 0, 0.4], genou: [0.15, 1, 0.3] } }),
      allonge({
        bassin: [0, 0.33, 0.04],
        penche: -114,
        tete: 24,
        jambe: { pied: [0.15, 0, 0.4], genou: [0.15, 1, 0.3] },
      }),
      { enHaut: 0.5 },
    ),
  },
  curlNordique: {
    azimut: 70,
    cles: ([6, 58] as const).map((angle) => {
      const radians = (angle * Math.PI) / 180;
      return {
        duree: angle > 6 ? 2.2 : 1.4,
        pause: 0.2,
        pose: {
          bassin: [0, 0.07 + 0.414 * Math.cos(radians), 0.414 * Math.sin(radians)],
          penche: angle,
          bras: surLeBuste([0.16, 1.3, 0.2], [0.8, -1, -0.2], [0, 1, 0]),
          jambe: {
            cuisse: [0, -Math.cos(radians), -Math.sin(radians)],
            tibia: [0, 0.01, -1],
            genou: [0, 0, 1],
          },
        },
      };
    }),
  },
} satisfies Record<string, Geste>;
