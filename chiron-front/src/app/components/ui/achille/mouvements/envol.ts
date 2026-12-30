import { Cle, Effort } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { tournerLeBras } from '../tour-du-bras';
import { melanger, selon, surLesPieds } from './appuis';
import { melangerLesAxes } from './membres';
import { enMiroir } from './variantes';

export interface Temps {
  duree: number;
  pose: Pose;
}

const PESANTEUR = 9.81;
const PALIERS_DU_VOL = 5;
const LONGUEUR_DE_JAMBE = 0.826;
const CHEVILLE = { haut: 0.0889, derriereLesOrteils: 0.1419 };
const ECART_DES_PIEDS = 0.14;
const PIED_SOUS_LE_CORPS = 0.05;

export const SUR_PLACE: Triplet = [0, 0, 0];

export const BRAS_RELACHES: Bras = {
  bras: [0.16, -1, 0.02],
  avant: [0.02, -1, 0.3],
  tendue: true,
  pronation: 90,
};
export const BRAS_PRETS: Bras = {
  bras: [0.26, -1, -0.12],
  avant: [-0.14, -0.3, 1],
  tendue: true,
  pronation: 90,
};
export const BRAS_DERRIERE: Bras = {
  bras: [0.2, -0.6, -0.95],
  avant: [0.1, -0.85, -0.6],
  tendue: true,
  pronation: 100,
};
export const BRAS_LANCES: Bras = {
  bras: [0.16, 0, 1],
  avant: [0, 0.45, 1],
  tendue: true,
  pronation: 90,
};
// WHY: au moment où les pieds quittent le sol, les bras n'ont pas fini de monter : ils sont un peu au-dessus
// de l'horizontale et arrivent au ciel en plein vol. C'est leur élan qui tire le corps.
export const BRAS_QUI_MONTENT: Bras = {
  bras: [0.18, 0.4, 0.9],
  avant: [0.02, 0.85, 0.55],
  tendue: true,
  pronation: 90,
};
export const BRAS_AU_CIEL: Bras = {
  bras: [0.2, 1, 0.12],
  avant: [0.02, 1, 0.05],
  tendue: true,
  pronation: 90,
};
export const BRAS_QUI_FREINENT: Bras = {
  bras: [0.28, -0.55, 0.8],
  avant: [0.02, -0.1, 1],
  tendue: true,
  pronation: 125,
};

export const fondreLesBras = (a: Bras, b: Bras, part: number): Bras => {
  const axe = (nom: 'paume' | 'prise') =>
    a[nom] && b[nom] ? { [nom]: melangerLesAxes(a[nom], b[nom], part) } : {};
  const tournees = [a, b].map(({ pronation }) => pronation ?? b.pronation ?? a.pronation);
  const ici = part < 0.5 ? a : b;
  if (!a.bras || !b.bras) return ici;
  return {
    ...tournerLeBras(a, b, part),
    ...axe('paume'),
    ...axe('prise'),
    ...(ici.avecLeBuste && { avecLeBuste: true }),
    ...(ici.tendue && { tendue: true }),
    ...(tournees[0] !== undefined && { pronation: melanger(tournees[0], tournees[1]!, part) }),
  };
};

export const auLieu = (pose: Pose, [x, y, z]: Triplet): Pose => {
  const ailleurs = (point: Triplet, cote: 1 | -1 = 1): Triplet => [
    point[0] + cote * x,
    point[1] + y,
    point[2] + z,
  ];
  const pied = (jambe: Jambe, cote: 1 | -1): Jambe =>
    jambe.pied ? { ...jambe, pied: ailleurs(jambe.pied, cote) } : jambe;
  const main = (bras: Bras, cote: 1 | -1): Bras =>
    bras.main && !bras.avecLeBuste ? { ...bras, main: ailleurs(bras.main, cote) } : bras;
  return {
    ...pose,
    bassin: ailleurs(pose.bassin),
    bras: main(pose.bras, 1),
    brasDroit: main(pose.brasDroit ?? pose.bras, -1),
    jambe: pied(pose.jambe, 1),
    jambeDroite: pied(pose.jambeDroite ?? pose.jambe, -1),
    ...(pose.objet && { objet: ailleurs(pose.objet) }),
  };
};

export const pousserLeBassin = (pose: Pose, [x, y, z]: Triplet): Pose => ({
  ...pose,
  bassin: [pose.bassin[0] + x, pose.bassin[1] + y, pose.bassin[2] + z],
});

// WHY: un saut commence et finit par la même flexion : hanches en arrière, tibias inclinés, dos plat.
// La profondeur va de zéro, debout, à un, cuisses parallèles au sol.
export const flechiSurDeuxPieds = (
  profondeur: number,
  bras: Bras,
  lieu: Triplet = SUR_PLACE,
  reste: Partial<Pose> = {},
): Pose =>
  auLieu(
    {
      ...surLesPieds({
        ecart: ECART_DES_PIEDS,
        ouverture: 8,
        tibia: selon(profondeur, 1, 18, 30),
        cuisse: selon(profondeur, 2, 48, 92),
      }),
      penche: selon(profondeur, 1, 24, 42),
      dos: -3 * profondeur,
      tete: selon(profondeur, 0, -9, -16),
      bras,
      ...reste,
    },
    lieu,
  );

export interface JambeEnLAir {
  lieu: Triplet;
  talon?: number;
  genou?: Triplet;
}

export const CUISSE_HAUTE: JambeEnLAir = { lieu: [0.11, -0.5, 0.2], talon: 8, genou: [0, 0.4, 1] };
export const TALON_A_LA_FESSE: JambeEnLAir = {
  lieu: [0.1, -0.5, -0.36],
  talon: 78,
  genou: [0, -0.6, 1],
};
export const JAMBE_LIBRE: JambeEnLAir = { lieu: [0.11, -0.66, -0.3], talon: 42, genou: [0, 0, 1] };
export const JAMBE_QUI_TRAINE: JambeEnLAir = {
  lieu: [0.1, -0.68, -0.5],
  talon: 64,
  genou: [0, -0.5, 1],
};

export const suspendre = (
  [x, y, z]: Triplet,
  { lieu, talon = 30, genou = [0, 0, 1] }: JambeEnLAir,
  cote: 1 | -1,
): Jambe => ({ pied: [lieu[0] + cote * x, y + lieu[1], z + lieu[2]], talon, genou });

export const flechiSurUnPied = (
  profondeur: number,
  bras: [Bras, Bras],
  lieu: Triplet = SUR_PLACE,
  { libre = JAMBE_LIBRE, ...reste }: Partial<Pose> & { libre?: JambeEnLAir } = {},
): Pose => {
  const appui = surLesPieds({
    ecart: PIED_SOUS_LE_CORPS,
    ouverture: 4,
    tibia: selon(profondeur, 1, 17, 27),
    cuisse: selon(profondeur, 2, 40, 78),
  });
  return auLieu(
    {
      ...appui,
      jambeDroite: suspendre(appui.bassin, libre, -1),
      penche: selon(profondeur, 3, 20, 34),
      dos: -3 * profondeur,
      tete: selon(profondeur, 0, -8, -14),
      bras: bras[0],
      brasDroit: bras[1],
      ...reste,
    },
    lieu,
  );
};

// WHY: au décollage la cheville, le genou et la hanche finissent de s'ouvrir ensemble. La cheville
// tourne autour des orteils, la jambe est droite, et sa pente dit où part le saut.
const auBoutDuPied = (pente: number, talon: number): { haut: number; devant: number } => {
  const [angle, pied] = [pente, talon].map((degres) => (degres * Math.PI) / 180);
  const { haut, derriereLesOrteils } = CHEVILLE;
  return {
    haut:
      haut * Math.cos(pied) +
      derriereLesOrteils * Math.sin(pied) +
      LONGUEUR_DE_JAMBE * Math.cos(angle),
    devant:
      derriereLesOrteils * (1 - Math.cos(pied)) +
      haut * Math.sin(pied) +
      LONGUEUR_DE_JAMBE * Math.sin(angle),
  };
};

export interface Decollage {
  pente?: number;
  talon?: number;
  reste?: Partial<Pose>;
}

export const decollerDesDeuxPieds = (
  bras: Bras,
  lieu: Triplet = SUR_PLACE,
  { pente = -4, talon = 52, reste = {} }: Decollage = {},
): Pose => {
  const { haut, devant } = auBoutDuPied(pente, talon);
  return auLieu(
    {
      bassin: [0, haut, devant],
      penche: Math.max(0, pente * 0.7),
      dos: -4,
      tete: 4,
      bras,
      jambe: { pied: [ECART_DES_PIEDS, 0, 0], talon, ouverture: 8, genou: [0.1, 0, 1] },
      ...reste,
    },
    lieu,
  );
};

export const decollerDUnPied = (
  bras: [Bras, Bras],
  lieu: Triplet = SUR_PLACE,
  {
    pente = -4,
    talon = 52,
    libre = CUISSE_HAUTE,
    reste = {},
  }: Decollage & { libre?: JambeEnLAir } = {},
): Pose => {
  const { haut, devant } = auBoutDuPied(pente, talon);
  const bassin: Triplet = [0, haut, devant];
  return auLieu(
    {
      bassin,
      penche: Math.max(2, pente * 0.6),
      dos: -4,
      tete: 2,
      bras: bras[0],
      brasDroit: bras[1],
      jambe: { pied: [PIED_SOUS_LE_CORPS, 0, 0], talon, genou: [0.05, 0, 1] },
      jambeDroite: suspendre(bassin, libre, -1),
      ...reste,
    },
    lieu,
  );
};

const arrondir = (part: number) => Math.sin(Math.PI * part) ** 0.8;

const enTransit = (
  [de, a]: [Jambe, Jambe],
  [depart, arrivee]: [Triplet, Triplet],
  ici: Triplet,
  part: number,
  cote: 1 | -1,
  detour: Triplet,
): Jambe => {
  const vuDuBassin = ({ pied = [0, 0, 0] }: Jambe, [x, y, z]: Triplet): Triplet => [
    pied[0] - cote * x,
    pied[1] - y,
    pied[2] - z,
  ];
  const relatif = melangerLesAxes(vuDuBassin(de, depart), vuDuBassin(a, arrivee), part);
  const bosse = arrondir(part);
  return {
    pied: [
      relatif[0] + cote * ici[0] + detour[0] * bosse,
      relatif[1] + ici[1] + detour[1] * bosse,
      relatif[2] + ici[2] + detour[2] * bosse,
    ],
    talon: melanger(de.talon ?? 0, a.talon ?? 0, part) + 14 * bosse,
    genou: melangerLesAxes(de.genou ?? [0, 0, 1], a.genou ?? [0, 0, 1], part),
  };
};

export interface Vol {
  hauteur: number;
  replie?: Triplet;
  replieDroite?: Triplet;
  bras?: Bras;
  brasDroit?: Bras;
  penche?: number;
  reste?: Partial<Pose>;
}

// WHY: entre le décollage et le contact, le bassin suit une parabole et rien d'autre. La durée du vol
// se calcule donc depuis la hauteur ; les jambes et les bras bougent autour, sans changer la course.
export function voler(
  depart: Pose,
  arrivee: Pose,
  {
    hauteur,
    replie = [0, 0, 0],
    replieDroite = replie,
    bras,
    brasDroit = bras,
    penche,
    reste,
  }: Vol,
): Temps[] {
  const [y0, y1] = [depart.bassin[1], arrivee.bassin[1]];
  const montee = Math.sqrt((2 * hauteur) / PESANTEUR);
  const duree = montee + Math.sqrt((2 * Math.max(0.01, y0 + hauteur - y1)) / PESANTEUR);
  const bout = (pose: Pose) => [pose.jambe, pose.jambeDroite ?? pose.jambe] as const;
  const [gauches, droites] = [0, 1].map(
    (rang) => [bout(depart)[rang], bout(arrivee)[rang]] as [Jambe, Jambe],
  );
  const lancer = (de: Bras, milieu: Bras | undefined, a: Bras, part: number): Bras => {
    if (!milieu) return fondreLesBras(de, a, part);
    return part < 0.5
      ? fondreLesBras(de, milieu, part * 2)
      : fondreLesBras(milieu, a, part * 2 - 1);
  };
  const enLAir = Array.from({ length: PALIERS_DU_VOL }, (_, rang): Temps => {
    const part = (rang + 1) / (PALIERS_DU_VOL + 1);
    const instant = part * duree - montee;
    const bassin: Triplet = [
      melanger(depart.bassin[0], arrivee.bassin[0], part),
      y0 + hauteur - (PESANTEUR * instant ** 2) / 2,
      melanger(depart.bassin[2], arrivee.bassin[2], part),
    ];
    const lieux: [Triplet, Triplet] = [depart.bassin, arrivee.bassin];
    const angle = (nom: 'penche' | 'dos' | 'tete' | 'torsion' | 'lacet' | 'roulis') =>
      melanger(depart[nom] ?? 0, arrivee[nom] ?? 0, part);
    return {
      duree: duree / (PALIERS_DU_VOL + 1),
      pose: {
        bassin,
        penche:
          penche === undefined
            ? angle('penche')
            : melanger(angle('penche'), penche, arrondir(part)),
        dos: angle('dos'),
        tete: angle('tete'),
        torsion: angle('torsion'),
        lacet: angle('lacet'),
        roulis: angle('roulis'),
        bras: lancer(depart.bras, bras, arrivee.bras, part),
        brasDroit: lancer(
          depart.brasDroit ?? depart.bras,
          brasDroit,
          arrivee.brasDroit ?? arrivee.bras,
          part,
        ),
        jambe: enTransit(gauches, lieux, bassin, part, 1, replie),
        jambeDroite: enTransit(droites, lieux, bassin, part, -1, replieDroite),
        ...reste,
      },
    };
  });
  return [...enLAir, { duree: duree / (PALIERS_DU_VOL + 1), pose: arrivee }];
}

export function enUnSeulElan(temps: Temps[], reste: Omit<Cle, 'pose' | 'duree' | 'par'> = {}): Cle {
  const total = temps.reduce((somme, { duree }) => somme + duree, 0);
  let ecoule = 0;
  const lieux = temps.map(({ duree, pose }) => ({ part: (ecoule += duree) / total, pose }));
  const { pose } = lieux.pop()!;
  return { effort: 'explosif', balistique: true, ...reste, duree: total, par: lieux, pose };
}

export const enBoucle = (temps: Temps[]): Cle[] =>
  temps.map(({ duree, pose }) => ({ duree, pose }));

export const desDeuxCotes = (temps: Temps[]): Temps[] => [
  ...temps,
  ...temps.map(({ duree, pose }) => ({ duree, pose: enMiroir(pose) })),
];

// WHY: un bond en avant ne revient pas à son point de départ. Le faire marcher à reculons montrerait un
// mouvement qui n'existe pas : l'image s'éteint, le corps reprend sa place, et elle se rallume.
export const reprendre = (pose: Pose, effort: Effort = 'passage', duree = 0.7): Cle => ({
  duree,
  pose,
  effort,
  suite: true,
  coupe: true,
});
