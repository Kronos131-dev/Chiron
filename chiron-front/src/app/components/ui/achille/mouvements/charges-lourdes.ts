import { differer } from '../differe';
import { Cle, Decor, Lieu, Matiere } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  EN_DEGRES,
  jalonner,
  leGenou,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { SUMO, soulever } from './charnieres';
import { leverLeGenou } from './cuisses';
import { CHARGES_LE_LONG_DU_CORPS, ELANS, balancerLesBras, enMarchant } from './elans';
import { MARCHE, SOUS_LA_CHARGE, enFoulees, porter } from './foulees';
import { TRAINEAU } from './epaules-variantes';
import { CADRE_CHARGE } from './jambes-variantes';
import {
  PAUMES_FACE_A_FACE,
  POUCES_EN_HAUT,
  PRONATION,
  brasVersLAncre,
  melangerLesAxes,
  tirerVers,
  versLaPoulie,
} from './membres';
import { MAIN_SUR_LA_HANCHE, surLeBuste } from './postures';
import { AUX_PIEDS, SANGLES, genouxRamenes } from './sangles';
import { TIRER } from './tirage';
import { deplacer } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const RAYON_DE_LA_PIERRE = 0.2;
const HAUTEUR_DU_QUAI = 1.02;
const AVANCEE_VERS_LE_QUAI = 0.5;
const POSE_SUR_LE_QUAI = 0.93;
const QUAI: Decor = {
  type: 'caisson',
  lieu: [0, HAUTEUR_DU_QUAI / 2, POSE_SUR_LE_QUAI + 0.06],
  taille: [0.74, HAUTEUR_DU_QUAI, 0.5],
  matiere: 'bois',
};

interface Fardeau {
  rayon: number;
  large: number;
  quai?: boolean;
}

const EPAISSEUR_DE_LA_CUISSE = 0.085;
const POITRINE_DEVANT = 0.165;
const PRES_DU_GENOU = 0.94;

const surLesCuisses = (pose: Pick<Pose, 'bassin' | 'jambe'>, rayon: number): Triplet => {
  const [, y, z] = pose.bassin;
  const [, genouY, genouZ] = leGenou(pose);
  return [
    0,
    melanger(y, genouY, PRES_DU_GENOU) + rayon + EPAISSEUR_DE_LA_CUISSE,
    melanger(z, genouZ, PRES_DU_GENOU),
  ];
};
const contreLaPoitrine = (pose: Appui, rayon: number, haut = -0.04): Triplet => [
  0,
  ...surLeThorax(pose, [haut, POITRINE_DEVANT + rayon]),
];

// WHY: une charge sans poignée se tient par-dessous tant qu'on la décolle, puis par-dessus une fois
// posée sur les cuisses. C'est ce changement de prise qui permet de se relever avec.
const parDessous = ([, y, z]: Triplet, { rayon, large }: Fardeau): Bras => ({
  main: [large, y - rayon * 0.62, z + rayon * 0.3],
  coude: [1, 0.1, -0.3],
  paume: [-0.75, -0.45, 0.35],
});
const parDessus = ([, y, z]: Triplet, { rayon, large }: Fardeau): Bras => ({
  main: [large * 0.8, y + rayon * 0.3, z + rayon * 0.6],
  coude: [1, 0.1, -0.2],
  paume: [-0.9, -0.3, 0.1],
});
const enLePortant = (
  pose: Appui,
  objet: Triplet,
  fardeau: Fardeau,
  tenir: (centre: Triplet, fardeau: Fardeau) => Bras,
): Pose => ({ ...pose, objet, vol: 1, bras: tenir(objet, fardeau) });

const LARGES = { ecart: 0.3, ouverture: 16 };

const chargerUnFardeau = (fardeau: Fardeau): Cle[] => {
  const { rayon, quai = true } = fardeau;
  const auDepart = enLePortant(
    {
      ...surLesPieds({ ...LARGES, tibia: 7, cuisse: 84 }),
      penche: 76,
      dos: 14,
      tete: -16,
      omoplates: -10,
    },
    [0, rayon, 0.14],
    fardeau,
    parDessous,
  );
  const decollee: Appui = {
    ...surLesPieds({ ...LARGES, tibia: 5, cuisse: 52 }),
    penche: 62,
    dos: 12,
    tete: -14,
    omoplates: -8,
  };
  const aLaHauteurDesGenoux = enLePortant(decollee, [0, 0.5, 0.21], fardeau, parDessous);
  const assisDessous: Appui = {
    ...surLesPieds({ ...LARGES, tibia: 24, cuisse: 92 }),
    penche: 12,
    dos: 14,
    tete: 4,
  };
  const surLesGenoux = enLePortant(
    assisDessous,
    surLesCuisses(assisDessous, rayon),
    fardeau,
    parDessous,
  );
  const redresse: Appui = { ...assisDessous, penche: 10, dos: 6, tete: -2 };
  const reprise = enLePortant(
    redresse,
    contreLaPoitrine(redresse, rayon, -0.12),
    fardeau,
    parDessus,
  );
  const enPied: Appui = {
    ...surLesPieds({ ...LARGES, tibia: 3, cuisse: 4 }),
    penche: -8,
    dos: -6,
    tete: 4,
  };
  const debout = enLePortant(enPied, contreLaPoitrine(enPied, rayon), fardeau, parDessus);
  const aBoutDeBras: Appui = { ...enPied, penche: -13, dos: -10, tete: 0, haussement: 8 };
  const auPlusHaut = enLePortant(
    aBoutDeBras,
    contreLaPoitrine(aBoutDeBras, rayon, 0.06),
    fardeau,
    parDessus,
  );
  const enAvancant = (part: number, reste: Partial<Pose>): Pose => ({
    ...deplacer(debout, 0, AVANCEE_VERS_LE_QUAI * part),
    ...reste,
  });
  const pied = (z: number, haut = 0, talon = 0): Jambe => ({
    pied: [LARGES.ecart * 0.7, haut, z],
    talon,
    ouverture: 10,
    genou: [0.1, 0, 1],
  });
  const unPas = enAvancant(0.45, {
    jambe: pied(AVANCEE_VERS_LE_QUAI),
    jambeDroite: pied(0, 0, 26),
  });
  const deuxPas = enAvancant(0.8, {
    jambe: pied(AVANCEE_VERS_LE_QUAI),
    jambeDroite: pied(0.3, 0.07, 20),
  });
  const devantLeQuai = deplacer(
    { ...debout, penche: 13, dos: -2, tete: -6 },
    0,
    AVANCEE_VERS_LE_QUAI,
  );
  const pose = {
    ...devantLeQuai,
    objet: [0, HAUTEUR_DU_QUAI + rayon, POSE_SUR_LE_QUAI] as Triplet,
  };
  const charge: Pose = { ...pose, bras: parDessus(pose.objet, fardeau) };
  if (!quai) {
    return [
      {
        duree: 1.8,
        pose: auDepart,
        effort: 'excentrique',
        pause: 0.3,
        par: [
          { part: 0.35, pose: reprise },
          { part: 0.52, pose: surLesGenoux },
          { part: 0.75, pose: aLaHauteurDesGenoux },
        ],
      },
      {
        duree: 1.3,
        pose: surLesGenoux,
        effort: 'concentrique',
        pause: 0.2,
        par: [{ part: 0.5, pose: aLaHauteurDesGenoux }],
      },
      { duree: 0.6, pose: reprise, effort: 'passage', pause: 0.15 },
      { duree: 0.9, pose: auPlusHaut, effort: 'explosif', pause: 0.35 },
    ];
  }
  return [
    {
      duree: 2.6,
      pose: auDepart,
      effort: 'excentrique',
      pause: 0.3,
      par: [
        { part: 0.28, pose: debout },
        { part: 0.5, pose: reprise },
        { part: 0.64, pose: surLesGenoux },
        { part: 0.82, pose: aLaHauteurDesGenoux },
      ],
    },
    {
      duree: 1.3,
      pose: surLesGenoux,
      effort: 'concentrique',
      pause: 0.2,
      par: [{ part: 0.5, pose: aLaHauteurDesGenoux }],
    },
    { duree: 0.6, pose: reprise, effort: 'passage', pause: 0.15 },
    { duree: 0.8, pose: debout, effort: 'explosif' },
    {
      duree: 0.8,
      pose: deplacer(debout, 0, AVANCEE_VERS_LE_QUAI),
      effort: 'passage',
      suite: true,
      par: [
        { part: 0.4, pose: unPas },
        { part: 0.75, pose: deuxPas },
      ],
    },
    {
      duree: 0.9,
      pose: charge,
      effort: 'explosif',
      pause: 0.4,
      par: [{ part: 0.5, pose: deplacer(auPlusHaut, 0.03, AVANCEE_VERS_LE_QUAI) }],
    },
  ];
};

const PIERRE: Decor = {
  type: 'boule',
  lieu: { os: 'objet' },
  rayon: RAYON_DE_LA_PIERRE,
  matiere: 'pierre',
};
const enTravers = (demi: number, rayon: number, matiere: Matiere, centre = 0): Decor => ({
  type: 'tige',
  de: { os: 'objet', ecart: [centre - demi, 0, 0] },
  a: { os: 'objet', ecart: [centre + demi, 0, 0] },
  rayon,
  matiere,
});
const TONNEAU: Decor[] = [
  enTravers(0.27, 0.185, 'acier'),
  ...[-0.26, -0.09, 0.09, 0.26].map((x) => enTravers(0.012, 0.196, 'fonte', x)),
];
const SAC_DE_SABLE: Decor[] = [
  enTravers(0.2, 0.17, 'toile'),
  ...[-0.2, 0.2].map(
    (x): Decor => ({
      type: 'boule',
      lieu: { os: 'objet', ecart: [x, 0, 0] },
      rayon: 0.17,
      matiere: 'toile',
    }),
  ),
];
const SIMULATEUR_DE_PIERRE: Decor[] = [
  enTravers(0.2, 0.09, 'acier'),
  ...[-0.05, 0, 0.05].map((x) => enTravers(0.02, 0.19, 'fonte', x)),
];

const MARCHE_DE_FORCE = { hauteur: 0.42, z: 0.77 };
const POIDS_A_POIGNEE: Decor[] = [
  {
    type: 'tige',
    de: { os: 'mains', ecart: [-0.13, 0, 0] },
    a: { os: 'mains', ecart: [0.13, 0, 0] },
    rayon: 0.017,
  },
  ...[-0.13, 0.13].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'mains', ecart: [x, 0, 0] },
      a: { os: 'mains', ecart: [x, -0.14, 0] },
      rayon: 0.014,
    }),
  ),
  {
    type: 'caisson',
    lieu: { os: 'mains', ecart: [0, -0.27, 0] },
    taille: [0.32, 0.28, 0.26],
  },
];
const POIGNEE_AU_REPOS = 0.41;

const hisserSurLaMarche = (): Cle[] => {
  const larges = { ecart: 0.36, ouverture: 26 };
  const tenir = (y: number, z: number): Bras => ({
    main: [0.08, y, z],
    coude: [0.8, 0, -0.6],
    prise: PRONATION,
  });
  const auSol: Pose = {
    ...surLesPieds({ ...larges, tibia: 9, cuisse: 76 }),
    penche: 46,
    dos: -4,
    tete: -18,
    bras: tenir(POIGNEE_AU_REPOS, 0.08),
  };
  const extension: Appui = {
    ...surLesPieds({ ...larges, tibia: 1, cuisse: -4 }),
    penche: -13,
    dos: -6,
    tete: 6,
    haussement: 10,
  };
  const auDessus: Pose = { ...extension, penche: 4, dos: -4, bras: tenir(0.95, 0.4) };
  const surLaMarche: Pose = {
    ...surLesPieds({ ...larges, tibia: 12, cuisse: 26 }),
    penche: 34,
    dos: -3,
    tete: -8,
    bras: tenir(MARCHE_DE_FORCE.hauteur + POIGNEE_AU_REPOS, 0.57),
  };
  const pendant = (part: number): Pose => ({
    ...surLesPieds({ ...larges, tibia: melanger(9, 2, part), cuisse: melanger(76, 20, part) }),
    penche: melanger(46, 14, part),
    dos: -4,
    tete: -8,
    bras: tenir(melanger(POIGNEE_AU_REPOS, 0.8, part), melanger(0.08, 0.12, part)),
  });
  return [
    {
      duree: 1.9,
      pose: auSol,
      effort: 'excentrique',
      pause: 0.3,
      par: [{ part: 0.45, pose: { ...pendant(0.9), bras: tenir(0.84, 0.36) } }],
    },
    {
      duree: 1,
      pose: { ...extension, bras: tenir(0.885, 0.145) },
      effort: 'explosif',
      par: [
        { part: 0.35, pose: pendant(0.4) },
        { part: 0.7, pose: pendant(1) },
      ],
    },
    {
      duree: 0.8,
      pose: surLaMarche,
      effort: 'explosif',
      pause: 0.4,
      par: [{ part: 0.5, pose: auDessus }],
    },
  ];
};

const PNEU = { rayon: 0.5, demi: 0.17 };
const BORD_DU_PNEU = 0.3;
const PIVOT_DU_PNEU = BORD_DU_PNEU + 2 * PNEU.rayon;
const COURSE_DU_PNEU = 2 * PNEU.rayon + 2 * PNEU.demi;

// WHY: un pneu ne se soulève pas, il bascule. Il tourne d'abord autour de son bord le plus loin,
// jusqu'à tenir debout, puis autour de l'arête opposée quand on le pousse.
const pneuBascule = (degres: number): Pick<Pose, 'objet' | 'vol' | 'bascule'> => {
  const tour = Math.min(degres, 90) / EN_DEGRES;
  const chute = Math.max(degres - 90, 0) / EN_DEGRES;
  const { rayon, demi } = PNEU;
  const objet: Triplet =
    degres <= 90
      ? [
          0,
          demi * Math.cos(tour) + rayon * Math.sin(tour),
          PIVOT_DU_PNEU + demi * Math.sin(tour) - rayon * Math.cos(tour),
        ]
      : [
          0,
          rayon * Math.cos(chute) + demi * Math.sin(chute),
          PIVOT_DU_PNEU + 2 * demi + rayon * Math.sin(chute) - demi * Math.cos(chute),
        ];
  return { objet, vol: 1, bascule: degres };
};
const surLePneu = (degres: number, hauteur: number, dessus: number): [number, number] => {
  const { objet } = pneuBascule(degres);
  const tour = degres / EN_DEGRES;
  const [y, z] = [dessus, hauteur];
  return [
    objet![1] + y * Math.cos(tour) - z * Math.sin(tour),
    objet![2] + y * Math.sin(tour) + z * Math.cos(tour),
  ];
};
const LEVRE = { hauteur: -PNEU.rayon - 0.03, dessus: -PNEU.demi + 0.06 };
const soulevePar = (degres: number): Bras => ({
  main: [0.24, ...surLePneu(degres, LEVRE.hauteur, LEVRE.dessus)],
  coude: [0.8, -0.3, -0.5],
  paume: [0, degres > 30 ? 0.9 : -0.1, 1],
});
const poussePar = (degres: number, hauteur: number): Bras => ({
  main: [0.22, ...surLePneu(degres, hauteur, -PNEU.demi - 0.03)],
  coude: [0.8, -0.8, -0.3],
  paume: [0, 1, 0.15],
});
const appuiAuSol = (z: number, talon: number, ecart = 0.17): Jambe => ({
  pied: [ecart, 0, z],
  talon,
  genou: [0.2, 0.1, 1],
});

const retournerLePneu = (): Cle[] => {
  const auSol: Pose = {
    ...pneuBascule(0),
    bassin: [0, 0.45, -0.45],
    penche: 74,
    dos: -2,
    tete: -22,
    jambe: appuiAuSol(-0.52, 34, 0.2),
    bras: soulevePar(0),
  };
  const enPoussee: Pose = {
    ...pneuBascule(26),
    bassin: [0, 0.66, -0.06],
    penche: 50,
    dos: -4,
    tete: -18,
    jambe: appuiAuSol(-0.52, 46, 0.2),
    bras: soulevePar(26),
  };
  const enExtension: Pose = {
    ...pneuBascule(46),
    bassin: [0, 0.8, 0.12],
    penche: 44,
    dos: -4,
    tete: -10,
    jambe: appuiAuSol(-0.36, 48, 0.18),
    bras: soulevePar(46),
  };
  const genouDansLePneu: Pose = {
    ...pneuBascule(60),
    bassin: [0, 0.8, 0.3],
    penche: 34,
    dos: 0,
    tete: -8,
    jambe: appuiAuSol(-0.02, 40, 0.15),
    jambeDroite: { pied: [0.11, 0.36, 0.64], talon: 28, genou: [0.05, 0.6, 1] },
    bras: poussePar(60, -0.4),
  };
  const debout: Pose = {
    ...pneuBascule(90),
    bassin: [0, 0.86, 0.86],
    penche: 20,
    tete: -8,
    jambe: appuiAuSol(0.36, 44, 0.14),
    jambeDroite: { pied: [0.14, 0, 0.96], genou: [0.1, 0, 1] },
    bras: poussePar(90, -0.4),
  };
  const lache: Pose = {
    ...pneuBascule(180),
    bassin: [0, 0.88, 1.1],
    penche: 14,
    tete: 6,
    jambe: { pied: [0.14, 0, 1.24], genou: [0.1, 0, 1] },
    jambeDroite: appuiAuSol(0.94, 18, 0.14),
    bras: { main: [0.23, 1.16, 1.62], coude: [0.8, -0.6, -0.2], paume: [0, 0.5, 1] },
  };
  const auPneuSuivant: Pose = {
    ...deplacer(auSol, 0, COURSE_DU_PNEU),
    bascule: 180,
  };
  return [
    { duree: 0.001, pose: auSol, effort: 'passage', pause: 0.3 },
    {
      duree: 1.1,
      pose: enExtension,
      effort: 'explosif',
      par: [{ part: 0.5, pose: enPoussee }],
    },
    { duree: 0.55, pose: genouDansLePneu, effort: 'passage' },
    { duree: 0.7, pose: debout, effort: 'explosif' },
    {
      duree: 0.7,
      pose: lache,
      effort: 'explosif',
      suite: true,
      par: [
        {
          part: 0.4,
          pose: {
            ...lache,
            ...pneuBascule(122),
            bassin: [0, 0.88, 1.0],
            penche: 20,
            bras: { main: [0.23, 1.1, 1.5], coude: [0.8, -0.6, -0.2], paume: [0, 0.8, 0.7] },
          },
        },
      ],
      pause: 0.3,
    },
    { duree: 1.3, pose: auPneuSuivant, effort: 'excentrique', pause: 0.2 },
  ];
};

const TRAINEAU_DERRIERE_EN_Z = -2.1;
const TRAINEAU_DERRIERE: Decor[] = [
  { type: 'caisson', lieu: [0, 0.05, TRAINEAU_DERRIERE_EN_Z], taille: [0.55, 0.05, 0.8] },
  {
    type: 'tige',
    de: [0, 0.05, TRAINEAU_DERRIERE_EN_Z],
    a: [0, 0.2, TRAINEAU_DERRIERE_EN_Z],
    rayon: 0.2,
    matiere: 'fonte',
  },
  {
    type: 'tige',
    de: [0, 0.05, TRAINEAU_DERRIERE_EN_Z],
    a: [0, 0.5, TRAINEAU_DERRIERE_EN_Z],
    rayon: 0.024,
  },
];
const CROCHET_DU_TRAINEAU: Triplet = [0, 0.12, TRAINEAU_DERRIERE_EN_Z + 0.4];
const sangleDepuis = (os: string, ecart: Triplet): Decor[] =>
  [-1, 1].map((cote) => ({
    type: 'tige',
    de: { os, ecart: [cote * ecart[0], ecart[1], ecart[2]], tourne: true },
    a: CROCHET_DU_TRAINEAU,
    rayon: 0.011,
    matiere: 'toile',
  }));

const CORDES_DU_TRAINEAU: Triplet = [0.12, 0.16, 1.85];

const aReculons = (reste: (cote: 1 | -1) => Appui | Partial<Pose>, duree = 0.6): Cle[] =>
  enMarchant({ duree, reste }).reverse();

const PENCHE_EN_ARRIERE = { bassin: [0, 0.83, -0.12] as Triplet, penche: -13, dos: 2, tete: 8 };
const BRAS_AU_CIEL: Bras = {
  bras: [0.14, 1, 0.12],
  avant: [-0.02, 1, 0.06],
  prise: PAUMES_FACE_A_FACE,
};

export const POTEAUX_DU_TRAINEAU = { x: 0.24, z: 0.66 };
export const MAINS_SUR_LES_MONTANTS_DU_TRAINEAU = 0.86;
const depuisLesMontants = (x: number, y: number, z: number): Lieu => ({
  os: 'mains',
  ecart: [x, y - MAINS_SUR_LES_MONTANTS_DU_TRAINEAU, z],
});
export const TRAINEAU_A_POUSSER: Decor[] = [
  { type: 'caisson', lieu: depuisLesMontants(0, 0.07, 0.36), taille: [0.6, 0.07, 0.95] },
  {
    type: 'tige',
    de: depuisLesMontants(0, 0.1, 0.42),
    a: depuisLesMontants(0, 0.3, 0.42),
    rayon: 0.2,
    matiere: 'fonte',
  },
  ...[-1, 1].map(
    (cote): Decor => ({
      type: 'tige',
      de: depuisLesMontants(cote * POTEAUX_DU_TRAINEAU.x, 0.08, 0),
      a: depuisLesMontants(cote * POTEAUX_DU_TRAINEAU.x, 1.1, 0),
      rayon: 0.022,
    }),
  ),
];

// WHY: contre un traîneau lourd, le corps pousse d'un bloc, incliné, bras tendus. Seules les jambes
// travaillent : le pied se pose sous la hanche et repousse le sol loin derrière.
const pousserLeTraineau = (): Cle[] => {
  const corps = {
    bassin: [0, 0.7, -0.322] as Triplet,
    penche: 53,
    dos: -3,
    tete: -28,
    omoplates: -6,
    bras: {
      main: [POTEAUX_DU_TRAINEAU.x, MAINS_SUR_LES_MONTANTS_DU_TRAINEAU, POTEAUX_DU_TRAINEAU.z],
      coude: [0.8, -0.6, 0],
      prise: POUCES_EN_HAUT,
    } as Bras,
  };
  const pied = (z: number, haut: number, talon: number): Jambe => ({
    pied: [0.11, haut, z],
    talon,
    genou: [0.15, 0.2, 1],
  });
  const [pose, milieu, pousse, passe] = [
    pied(-0.34, 0, 24),
    pied(-0.7, 0, 34),
    pied(-1.04, 0, 56),
    pied(-0.62, 0.2, 52),
  ];
  return [
    { duree: 0.28, pose: { ...corps, jambe: pose, jambeDroite: pousse } },
    { duree: 0.28, pose: { ...corps, jambe: milieu, jambeDroite: passe } },
    { duree: 0.28, pose: { ...corps, jambe: pousse, jambeDroite: pose } },
    { duree: 0.28, pose: { ...corps, jambe: passe, jambeDroite: milieu } },
  ];
};

const CROCHETS_DES_POIGNEES: Triplet = [0.14, 0.16, TRAINEAU_DERRIERE_EN_Z + 0.4];

const avancerPuisPousser = (): Cle[] => {
  const penches = { bassin: [0, 0.82, 0.02] as Triplet, penche: 24, dos: -3, tete: -10 };
  const pas = (devant: 1 | -1): Pick<Pose, 'jambe' | 'jambeDroite'> => {
    const avant: Jambe = { pied: [0.12, 0, 0.26], talon: 4, genou: [0.08, 0, 1] };
    const arriere: Jambe = { pied: [0.12, 0, -0.52], talon: 44, genou: [0.08, 0, 1] };
    return devant > 0
      ? { jambe: avant, jambeDroite: arriere }
      : { jambe: arriere, jambeDroite: avant };
  };
  const mains = (part: number): Pick<Pose, 'bras' | 'omoplates'> => ({
    omoplates: melanger(8, -8, part),
    bras: {
      main: [
        melanger(0.3, 0.22, part),
        ...surLeThorax(penches, [melanger(0.16, 0.26, part), melanger(0.21, 0.62, part)]),
      ],
      coude: [0.7, -0.8, -0.6],
      prise: melangerLesAxes(POUCES_EN_HAUT, PRONATION, part),
    },
  });
  return ([1, -1] as const).flatMap<Cle>((cote) => [
    { duree: 0.6, pose: { ...penches, ...pas(cote), ...mains(0) }, effort: 'passage' },
    {
      duree: 0.7,
      pose: { ...penches, ...pas(cote), ...mains(1) },
      effort: 'concentrique',
      pause: 0.15,
    },
  ]);
};

const tirerMainSurMain = (): Cle[] => {
  const corps: Appui = {
    ...surLesPieds({ tibia: 14, cuisse: 58, ecart: 0.24, ouverture: 16 }),
    penche: 30,
    dos: -4,
    tete: -14,
  };
  const loin: Bras = {
    main: [0.03, 0.84, 0.62],
    coude: [0.8, -0.7, 0],
    prise: POUCES_EN_HAUT,
    omoplates: -8,
  };
  const pres: Bras = {
    main: [0.17, 1.0, 0.13],
    coude: [0.7, -0.2, -1],
    prise: POUCES_EN_HAUT,
    omoplates: 10,
  };
  const tire: Bras = {
    main: [0.07, 0.92, 0.38],
    coude: [0.8, -0.5, -0.5],
    prise: POUCES_EN_HAUT,
    omoplates: 2,
  };
  const revient: Bras = {
    main: [0.19, 1.06, 0.42],
    coude: [0.9, -0.4, -0.4],
    paume: [-0.2, 0, 1],
    omoplates: 0,
  };
  const pose = (bras: Bras, brasDroit: Bras, torsion: number): Pose => ({
    ...corps,
    torsion,
    bras,
    brasDroit,
  });
  return [
    { duree: 0.4, pose: pose(loin, pres, -9) },
    { duree: 0.4, pose: pose(tire, revient, 0) },
    { duree: 0.4, pose: pose(pres, loin, 9) },
    { duree: 0.4, pose: pose(revient, tire, 0) },
  ];
};
const CORDE_DU_TRAINEAU: Decor[] = [
  ...TRAINEAU,
  { type: 'tige', de: [0, 0.16, 1.86], a: { os: 'mainG' }, rayon: 0.014, matiere: 'toile' },
  { type: 'tige', de: [0, 0.16, 1.86], a: { os: 'mainD' }, rayon: 0.014, matiere: 'toile' },
];

const JOUG = { x: 0.62, haut: 0.243, recul: -0.143 };
const ossature: Decor[] = [
  {
    type: 'tige',
    de: { os: 'thorax', ecart: [-JOUG.x - 0.05, JOUG.haut, JOUG.recul] },
    a: { os: 'thorax', ecart: [JOUG.x + 0.05, JOUG.haut, JOUG.recul] },
    rayon: 0.034,
    matiere: 'fonte',
  },
  ...[-1, 1].flatMap((cote): Decor[] => {
    const lieu = (y: number, z = 0): Lieu => ({
      os: 'thorax',
      ecart: [cote * JOUG.x, y, JOUG.recul + z],
    });
    return [
      { type: 'tige', de: lieu(0.42), a: lieu(-1.06), rayon: 0.03, matiere: 'fonte' },
      { type: 'tige', de: lieu(-1.06, -0.42), a: lieu(-1.06, 0.42), rayon: 0.03, matiere: 'fonte' },
      ...[-0.3, 0.3].map(
        (z): Decor => ({
          type: 'tige',
          de: { os: 'thorax', ecart: [cote * (JOUG.x + 0.02), -0.92, JOUG.recul + z] },
          a: { os: 'thorax', ecart: [cote * (JOUG.x + 0.12), -0.92, JOUG.recul + z] },
          rayon: 0.19,
          matiere: 'fonte',
        }),
      ),
    ];
  }),
];
const MAINS_SUR_LES_MONTANTS: Bras = {
  main: [JOUG.x, 1.16, JOUG.recul + 0.035],
  coude: [0.4, -1, -0.2],
  prise: POUCES_EN_HAUT,
};

const BRAS_DE_ROUE: Decor[] = [
  {
    type: 'tige',
    de: { os: 'avantHautG', ecart: [0.32, 0.07, 0.045] },
    a: { os: 'avantHautD', ecart: [-2.4, 0.07, 0.045] },
    rayon: 0.034,
    matiere: 'fonte',
  },
  ...[0.12, 0.17, 0.22].map(
    (x): Decor => ({
      type: 'tige',
      de: { os: 'avantHautG', ecart: [x, 0.07, 0.045] },
      a: { os: 'avantHautG', ecart: [x + 0.036, 0.07, 0.045] },
      rayon: 0.19,
      matiere: 'fonte',
    }),
  ),
];
const AU_CREUX_DES_COUDES = surLeBuste([0.06, 1.38, 0.27], [0.5, -1, 0.35], [0, 1, 0]);

const SUMO_KETTLEBELL = soulever({
  tibia: [7, 5, 3, 1, 0],
  cuisse: [86, 66, 45, 23, 3],
  barre: [0.27, 0.41, 0.55, 0.67],
  devant: [0.05, 0.05, 0.065, 0.1, 0.17],
  ecart: 0.05,
  pieds: { ...SUMO, ecart: 0.36, resserre: [0, 18] },
});
const tirerSousLeMenton = (part: number): Pose => {
  const pose = SUMO_KETTLEBELL(1);
  const [, bas, devant] = pose.bras.main!;
  return {
    ...pose,
    haussement: melanger(0, 10, part),
    bras: {
      main: [0.05, melanger(bas, 1.3, part), selon(part, devant, 0.21, 0.19)],
      coude: melangerLesAxes([1, -0.1, -0.2], [1, 0.85, 0], part),
      prise: PRONATION,
    },
  };
};

export const CHARGES_LOURDES = differer({
  chargerUnePierre: () => ({
    azimut: 62,
    decor: [PIERRE, QUAI],
    cles: chargerUnFardeau({ rayon: RAYON_DE_LA_PIERRE, large: 0.2 }),
  }),
  chargerUnTonneau: () => ({
    azimut: 58,
    decor: [...TONNEAU, QUAI],
    cles: chargerUnFardeau({ rayon: 0.19, large: 0.24 }),
  }),
  chargerUnSacDeSable: () => ({
    azimut: 58,
    decor: [...SAC_DE_SABLE, QUAI],
    cles: chargerUnFardeau({ rayon: 0.17, large: 0.22 }),
  }),
  hisserLeSimulateurDePierre: () => ({
    azimut: 62,
    decor: SIMULATEUR_DE_PIERRE,
    cles: chargerUnFardeau({ rayon: 0.19, large: 0.16, quai: false }),
  }),
  escalierDeForce: () => ({
    azimut: 62,
    decor: [
      ...POIDS_A_POIGNEE,
      {
        type: 'caisson',
        lieu: [0, MARCHE_DE_FORCE.hauteur / 2, MARCHE_DE_FORCE.z],
        taille: [0.9, MARCHE_DE_FORCE.hauteur, 0.66],
        matiere: 'bois',
      },
    ],
    cles: hisserSurLaMarche(),
  }),
  retournementDePneu: () => ({
    azimut: 66,
    decor: [
      {
        type: 'tige',
        de: { os: 'objet', ecart: [0, -PNEU.demi, 0], tourne: true },
        a: { os: 'objet', ecart: [0, PNEU.demi, 0], tourne: true },
        rayon: PNEU.rayon,
        matiere: 'fonte',
      },
    ],
    cles: retournerLePneu(),
  }),
  pousseeDeTraineau: () => ({
    azimut: 76,
    continu: true,
    decor: TRAINEAU_A_POUSSER,
    cles: pousserLeTraineau(),
  }),
  traineauDeveloppe: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: CROCHETS_DES_POIGNEES,
    sansColonne: true,
    decor: TRAINEAU_DERRIERE,
    cles: avancerPuisPousser(),
  }),
  traineauAuHarnais: () => ({
    azimut: 62,
    continu: true,
    decor: [...TRAINEAU_DERRIERE, ...sangleDepuis('thorax', [0.12, 0.05, -0.14])],
    cles: enMarchant({
      duree: 0.7,
      reste: (cote, enDouble) => ({
        ...balancerLesBras(cote, enDouble),
        bassin: [0, enDouble ? 0.84 : 0.865, 0.04],
        penche: 20,
        tete: -9,
      }),
    }),
  }),
  traineauAReculons: () => ({
    porte: 'jointes',
    azimut: 62,
    continu: true,
    ancre: CORDES_DU_TRAINEAU,
    sansColonne: true,
    decor: TRAINEAU,
    cles: aReculons(() => ({
      ...PENCHE_EN_ARRIERE,
      bras: {
        main: brasVersLAncre(PENCHE_EN_ARRIERE, 0.16, CORDES_DU_TRAINEAU),
        coude: [0.6, -0.8, 0],
        prise: POUCES_EN_HAUT,
      },
    })),
  }),
  traineauBrasLeves: () => ({
    porte: 'jointes',
    azimut: 62,
    continu: true,
    ancre: CORDES_DU_TRAINEAU,
    sansColonne: true,
    decor: TRAINEAU,
    cles: aReculons(() => ({ penche: -5, dos: -3, tete: 4, haussement: 8, bras: BRAS_AU_CIEL })),
  }),
  traineauMainSurMain: () => ({
    azimut: 62,
    continu: true,
    decor: CORDE_DU_TRAINEAU,
    cles: tirerMainSurMain(),
  }),
  rowingTraineau: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: CORDES_DU_TRAINEAU,
    sansColonne: true,
    decor: TRAINEAU,
    cles: repeter(
      tirerVers({
        tronc: (part) => ({
          ...surLesPieds({ tibia: 14, cuisse: 36, ecart: 0.17, ouverture: 12 }),
          penche: melanger(20, 12, part),
          dos: -5,
          tete: -8,
        }),
        depart: (pose) => brasVersLAncre(pose, 0.16, CORDES_DU_TRAINEAU),
        arrivee: [-0.12, 0.15],
        ecart: [0.16, 0.25],
        charge: versLaPoulie(CORDES_DU_TRAINEAU),
        prise: POUCES_EN_HAUT,
        coudes: [0.8, -0.6, 0],
        omoplates: [-10, 14],
      }),
      TIRER,
    ),
  }),
  marcheDeLOursTraineau: () => ({
    azimut: 66,
    continu: true,
    decor: [
      ...TRAINEAU_DERRIERE,
      {
        type: 'tige',
        de: { os: 'bassin', ecart: [0, 0.03, -0.12], tourne: true },
        a: CROCHET_DU_TRAINEAU,
        rayon: 0.012,
        matiere: 'toile',
      },
    ],
    cles: ELANS.marcheDeLOurs.cles,
  }),
  marcheAuCadre: () => ({
    azimut: 50,
    continu: true,
    decor: CADRE_CHARGE,
    cles: enFoulees(MARCHE, { allant: SOUS_LA_CHARGE, reste: porter(CHARGES_LE_LONG_DU_CORPS) }),
  }),
  marcheAuJoug: () => ({
    azimut: 40,
    continu: true,
    decor: ossature,
    cles: enMarchant({
      duree: 0.5,
      reste: () => ({ bras: MAINS_SUR_LES_MONTANTS, penche: 5, dos: -5, tete: -2 }),
    }),
  }),
  roueDeConan: () => ({
    azimut: 40,
    continu: true,
    decor: BRAS_DE_ROUE,
    cles: enMarchant({
      duree: 0.45,
      reste: () => ({ bras: AU_CREUX_DES_COUDES, penche: -5, dos: -4, tete: -2 }),
    }),
  }),
  tirageSumoKettlebell: () => ({
    porte: 'jointes',
    azimut: 34,
    cles: [
      {
        duree: 1.6,
        pose: SUMO_KETTLEBELL(0),
        effort: 'excentrique',
        pause: 0.15,
        par: [
          { part: 0.3, pose: tirerSousLeMenton(0) },
          { part: 0.65, pose: SUMO_KETTLEBELL(0.5) },
        ],
      },
      {
        duree: 0.8,
        pose: tirerSousLeMenton(0),
        effort: 'explosif',
        par: jalonner(SUMO_KETTLEBELL, 4),
      },
      {
        duree: 0.5,
        pose: tirerSousLeMenton(1),
        effort: 'explosif',
        pause: 0.2,
        par: jalonner(tirerSousLeMenton, 3),
      },
    ],
  }),
  flexionDeHancheElastique: () => ({
    porte: 'cheville',
    azimut: -62,
    ancre: [-0.1, 0.1, -1.1],
    cles: repeter(
      (part) => ({
        bassin: [0.045 * Math.min(1, part * 2.5), 0.9, 0],
        penche: 0,
        dos: -2,
        jambe: { pied: [0.09, 0, -0.02], genou: [0.06, 0, 1] },
        jambeDroite: leverLeGenou(part),
        bras: MAIN_SUR_LA_HANCHE,
      }),
      {
        aller: 1.1,
        retour: 1.8,
        enHaut: 0.6,
        enBas: 0.25,
        paliers: 7,
        effortAller: 'concentrique',
        effortRetour: 'excentrique',
      },
    ),
  }),
  pompeAtomique: () => ({
    ...AUX_PIEDS,
    cles: [
      {
        duree: 1,
        pose: genouxRamenes(0),
        effort: 'excentrique',
        pause: 0.2,
        par: jalonner((part) => genouxRamenes(1 - part), 3),
      },
      {
        duree: 1.5,
        pose: SANGLES.pompePiedsSuspendus.cles[1].pose,
        effort: 'excentrique',
        pause: 0.15,
      },
      { duree: 1, pose: SANGLES.pompePiedsSuspendus.cles[0].pose, effort: 'concentrique' },
      {
        duree: 1,
        pose: genouxRamenes(1),
        effort: 'concentrique',
        pause: 0.3,
        par: jalonner(genouxRamenes, 3),
      },
    ],
  }),
});
