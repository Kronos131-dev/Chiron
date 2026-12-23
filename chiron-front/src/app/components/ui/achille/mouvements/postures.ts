import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';

const HANCHE_EPAULE = 0.53;
const HANCHE_CHEVILLE = 0.82;
const CHEVILLE_SUR_LA_POINTE = 0.156;
const RECUL_DE_L_APPUI = 0.176;
const HAUTEUR_DE_LA_PAUME = 0.045;
const EN_DEGRES = 180 / Math.PI;

export const DEBOUT: Jambe = { pied: [0.13, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] };
export const LE_LONG: Bras = { bras: [0.2, -1, 0.02], avant: [0.08, -1, 0.14], prise: [0, 0, 1] };
export const ASSIS_SUR_BANC: Jambe = {
  pied: [0.2, 0, 0.4],
  ouverture: 14,
  genou: [0.3, 1, 0.5],
};

export const surLeBuste = (main: Triplet, coude: Triplet, prise?: Triplet): Bras => ({
  main,
  coude,
  avecLeBuste: true,
  ...(prise && { prise }),
});

export const debout = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.914, 0],
  bras: LE_LONG,
  jambe: DEBOUT,
  ...surcharge,
});

export const assis = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.55, 0],
  bras: LE_LONG,
  jambe: ASSIS_SUR_BANC,
  ...surcharge,
});

export const penche = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.8, -0.2],
  penche: 68,
  dos: -6,
  tete: -24,
  bras: LE_LONG,
  jambe: DEBOUT,
  ...surcharge,
});

export const couche = (inclinaison: number, bras: Bras): Pose => ({
  bassin: [0, 0.56, 0],
  penche: -inclinaison,
  dos: inclinaison > 80 ? -10 : 0,
  tete: 6,
  bras,
  jambe: { pied: [0.3, 0, 0.3], ouverture: 18, genou: [0.4, 1, 0.6] },
});

export const allonge = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.125, 0],
  penche: -88,
  bras: { main: [0.3, 0.05, -0.05], coude: [1, 0, 0], paume: [0, 0, 1] },
  jambe: { pied: [0.13, 0, 0.45], genou: [0.1, 1, 0.3] },
  ...surcharge,
});

export const suspendu = (surcharge: Partial<Pose> = {}): Pose => ({
  bassin: [0, 1.12, -0.03],
  penche: 4,
  tete: -8,
  bras: { main: [0.42, 2.32, 0.02], coude: [1, -0.3, 0.2] },
  jambe: { cuisse: [0.08, -1, 0.12], tibia: [0.02, -0.75, -0.6] },
  ...surcharge,
});

interface Appuis {
  mains?: number;
  pieds?: number;
  ecart?: number;
  avance?: number;
}

export function enPlanche(
  epaule: number,
  { mains = 0, pieds = 0, ecart = 0.32, avance = 0 }: Appuis = {},
): Pose {
  const cheville = pieds + CHEVILLE_SUR_LA_POINTE;
  const pente = Math.asin((epaule - cheville) / (HANCHE_CHEVILLE + HANCHE_EPAULE));
  const chevilleZ = -0.78;
  return {
    bassin: [
      0,
      cheville + HANCHE_CHEVILLE * Math.sin(pente),
      chevilleZ + HANCHE_CHEVILLE * Math.cos(pente) + avance,
    ],
    penche: 90 - pente * EN_DEGRES,
    tete: -18,
    bras: {
      main: [ecart, mains + HAUTEUR_DE_LA_PAUME, 0.48],
      coude: [0.75, 0.3, -1],
      paume: [0, 0, 1],
    },
    jambe: {
      pied: [0.09, pieds, chevilleZ - RECUL_DE_L_APPUI + avance],
      talon: 75,
      genou: [0, -1, 0.2],
    },
  };
}

// WHY: la main libre d'un exercice à un bras est ouverte. L'agrès ne se dessine que dans une main
// fermée, c'est donc elle qui dit de quel côté se trouve la charge.
export const MAIN_LIBRE: Bras = {
  bras: [0.72, -0.8, -0.22],
  avant: [-0.72, -0.42, 0.34],
  paume: [-0.6, -0.6, 0.5],
};
export const MAIN_SUR_LA_HANCHE: Bras = {
  main: [0.2, 0.99, 0.06],
  coude: [1, 0, -0.4],
  avecLeBuste: true,
  paume: [-0.6, -0.6, 0.5],
};
export const FENDU: Pick<Pose, 'jambe' | 'jambeDroite'> = {
  jambe: { pied: [0.12, 0, 0.18], genou: [0.1, 0, 1] },
  jambeDroite: { pied: [0.12, 0, -0.28], talon: 16, genou: [0.1, 0, 1] },
};

export function bancVentral([x, y, z]: Triplet, buste: number, de = -0.02, a = 0.56): Decor {
  const angle = buste / EN_DEGRES;
  const lieu = (haut: number): Triplet => [
    x,
    y + haut * Math.cos(angle) - 0.18 * Math.sin(angle),
    z + haut * Math.sin(angle) + 0.18 * Math.cos(angle),
  ];
  return { type: 'banc', de: lieu(de), a: lieu(a) };
}

export const BANC_PLAT: Decor = { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.98] };
export const TABOURET: Decor = { type: 'banc', de: [0, 0.4, 0.22], a: [0, 0.4, -0.24] };

export function bancIncline(degres: number): Decor[] {
  const angle = degres / EN_DEGRES;
  const longueur = 0.86;
  const pied: Triplet = [0, 0.43, -0.13];
  return [
    { type: 'banc', de: [0, 0.4, 0.24], a: [0, 0.4, -0.14] },
    {
      type: 'banc',
      de: pied,
      a: [0, pied[1] + longueur * Math.cos(angle), pied[2] - longueur * Math.sin(angle)],
      dossier: true,
    },
  ];
}

interface Tempo {
  aller?: number;
  retour?: number;
  enHaut?: number;
  enBas?: number;
}

export function entre(depart: Pose, arrivee: Pose, tempo: Tempo = {}): Cle[] {
  const { aller = 1.2, retour = 1.6, enHaut = 0.25, enBas = 0.25 } = tempo;
  return [
    { pose: depart, duree: retour, pause: enBas },
    { pose: arrivee, duree: aller, pause: enHaut },
  ];
}
