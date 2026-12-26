import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { melanger, selon } from './appuis';
import {
  Temps,
  BRAS_PRETS,
  CUISSE_HAUTE,
  JAMBE_QUI_TRAINE,
  auLieu,
  decollerDUnPied,
  decollerDesDeuxPieds,
  enUnSeulElan,
  flechiSurDeuxPieds,
  flechiSurUnPied,
  fondreLesBras,
  pousserLeBassin,
  reprendre,
  suspendre,
  voler,
} from './envol';
import { mur } from './postures';
import { enMiroir } from './variantes';

const enRadians = (degres: number) => (degres * Math.PI) / 180;
const FEMUR = 0.4137;
const TIBIA = 0.4118;
const CHEVILLE = { haut: 0.0889, derriereLesOrteils: 0.1419 };

export const POING_DEVANT: Bras = {
  bras: [0.16, -0.72, 0.7],
  avant: [-0.14, 0.62, 0.78],
  prise: [0, 1, 0],
};
export const POING_DERRIERE: Bras = {
  bras: [0.24, -0.62, -0.8],
  avant: [0, -0.5, 0.86],
  prise: [0, 1, 0],
};

export interface Allure {
  cuisse: number[];
  genou: number[];
  talon: number[];
  appui: number;
  envol: number;
}

const surLaBoucle = (valeurs: number[], phase: number): number => {
  const lieu = (((phase % 1) + 1) % 1) * valeurs.length;
  const rang = Math.floor(lieu);
  return melanger(valeurs[rang], valeurs[(rang + 1) % valeurs.length], lieu - rang);
};

// WHY: une jambe qui court se décrit par trois angles au fil du cycle : la cuisse, le genou, le talon.
// La cheville tire la pointe vers le bas dès que le pied quitte le sol, et la relève avant qu'il griffe.
const jambeEnCourse = ({ cuisse, genou, talon, appui }: Allure, phase: number): Jambe => {
  const versLAvant = surLaBoucle(cuisse, phase);
  const tibia = versLAvant - surLaBoucle(genou, phase);
  const aTerre = ((phase % 1) + 1) % 1 <= appui;
  const pied = aTerre ? -surLaBoucle(talon, phase) : tibia - surLaBoucle(talon, phase);
  const [angleDeCuisse, angleDeTibia, angleDuPied] = [versLAvant, tibia, pied].map(enRadians);
  return {
    cuisse: [0, -Math.cos(angleDeCuisse), Math.sin(angleDeCuisse)],
    tibia: [0, -Math.cos(angleDeTibia), Math.sin(angleDeTibia)],
    genou: [0, Math.sin(angleDeCuisse), Math.cos(angleDeCuisse)],
    pointe: [0, Math.sin(angleDuPied), Math.cos(angleDuPied)],
  };
};

const hauteurSurLAppui = ({ cuisse, genou, talon }: Allure, phase: number): number => {
  const versLAvant = surLaBoucle(cuisse, phase);
  const tibia = versLAvant - surLaBoucle(genou, phase);
  const pied = enRadians(surLaBoucle(talon, phase));
  return (
    CHEVILLE.haut * Math.cos(pied) +
    CHEVILLE.derriereLesOrteils * Math.sin(Math.max(0, pied)) +
    TIBIA * Math.cos(enRadians(tibia)) +
    FEMUR * Math.cos(enRadians(versLAvant)) +
    0.0044
  );
};

const IMAGES_PAR_CYCLE = 10;

const hauteurDuBassin = (allure: Allure, phase: number): number => {
  const demi = ((phase % 0.5) + 0.5) % 0.5;
  if (demi <= allure.appui) return hauteurSurLAppui(allure, demi);
  const part = (demi - allure.appui) / (0.5 - allure.appui);
  return (
    melanger(hauteurSurLAppui(allure, allure.appui), hauteurSurLAppui(allure, 0), part) +
    4 * allure.envol * part * (1 - part)
  );
};

export interface Course {
  duree?: number;
  images?: number;
  reste?: (phase: number) => Partial<Pose>;
  amplitude?: number;
  bras?: [Bras, Bras];
}

export const brasQuiCourent = (
  phase: number,
  amplitude = 1,
  [derriere, devant]: [Bras, Bras] = [POING_DERRIERE, POING_DEVANT],
): Pick<Pose, 'bras' | 'brasDroit'> => {
  const elan = amplitude * Math.sin(2 * Math.PI * (phase - 0.02));
  return {
    bras: fondreLesBras(derriere, devant, (1 + elan) / 2),
    brasDroit: fondreLesBras(derriere, devant, (1 - elan) / 2),
  };
};

export const courirSurPlace = (
  allure: Allure,
  { duree = 0.72, images = IMAGES_PAR_CYCLE, amplitude, bras, reste = () => ({}) }: Course = {},
): Cle[] =>
  Array.from({ length: images }, (_, rang) => {
    const phase = (rang + 1) / images;
    return {
      duree: duree / images,
      pose: {
        bassin: [0, hauteurDuBassin(allure, phase), 0] as Triplet,
        penche: 8,
        tete: -4,
        torsion: 5 * Math.sin(2 * Math.PI * phase),
        ...brasQuiCourent(phase, amplitude, bras),
        jambe: jambeEnCourse(allure, phase),
        jambeDroite: jambeEnCourse(allure, phase + 0.5),
        ...reste(phase),
      },
    };
  });

const COURIR: Allure = {
  cuisse: [27, 20, 3, -14, -18, 4, 27, 42, 44, 36],
  genou: [20, 34, 30, 26, 45, 82, 98, 84, 50, 20],
  talon: [-2, 0, 12, 40, 50, 30, 14, 2, -6, -6],
  appui: 0.34,
  envol: 0.035,
};

const GRIFFER: Allure = {
  cuisse: [28, 6, -12, -22, -12, 20, 56, 74, 68, 48],
  genou: [22, 32, 22, 14, 86, 130, 118, 86, 50, 26],
  talon: [2, 6, 30, 55, 24, 14, 4, -4, -8, -6],
  appui: 0.3,
  envol: 0.03,
};

const SAUTILLER: Allure = {
  cuisse: [10, -3, 8, -8, 8, 40, 66, 70, 62, 34],
  genou: [22, 10, 24, 12, 42, 82, 90, 86, 72, 40],
  talon: [6, 46, 8, 40, 14, 4, -4, -4, -4, 0],
  appui: 0.3,
  envol: 0.01,
};
const REBOND_DU_PAS_SAUTE = 0.035;

const bondirAChaquePas = (): Cle[] =>
  courirSurPlace(SAUTILLER, {
    duree: 0.86,
    reste: (phase) => {
      const demi = phase % 0.5;
      const saut = demi > 0.02 && demi < 0.18 ? Math.sin((Math.PI * (demi - 0.02)) / 0.16) : 0;
      return {
        penche: 4,
        bassin: [0, hauteurDuBassin(SAUTILLER, phase) + REBOND_DU_PAS_SAUTE * saut, 0],
      };
    },
  });

const BRAS_QUI_EQUILIBRENT: Bras = {
  bras: [0.85, -0.52, 0.1],
  avant: [0.35, -0.1, 0.9],
  paume: [-0.2, -0.8, 0.6],
};
interface PasCroise {
  duree: number;
  hauteur: number;
  bassin: number;
  gauche: Jambe;
  droite: Jambe;
}
const LEVE_DEVANT = {
  lieu: [-0.02, -0.5, 0.26] as Triplet,
  talon: 14,
  genou: [0, 0.4, 1] as Triplet,
};
const LEVE_DERRIERE = {
  lieu: [-0.02, -0.68, -0.26] as Triplet,
  talon: 40,
  genou: [0, 0, 1] as Triplet,
};
const DEROULE = { lieu: [0.12, -0.76, 0] as Triplet, talon: 26 };
const aTerre = (x: number, z: number, talon = 8): Jambe => ({
  pied: [x, 0, z],
  talon,
  genou: [0.05, 0, 1],
});

// WHY: le bassin tourne, les épaules non. La jambe qui croise passe devant genou haut, puis derrière au
// tour suivant ; c'est cette dissociation des hanches que l'exercice travaille.
const PAS_CROISES: PasCroise[] = [
  { duree: 0.11, hauteur: 0.86, bassin: 6, gauche: aTerre(0.3, 0.02), droite: aTerre(0.06, 0, 38) },
  {
    duree: 0.12,
    hauteur: 0.878,
    bassin: 22,
    gauche: aTerre(0.16, 0.01, 4),
    droite: suspendre([0, 0.878, 0], LEVE_DEVANT, -1),
  },
  {
    duree: 0.11,
    hauteur: 0.86,
    bassin: 34,
    gauche: aTerre(0.0, -0.06, 38),
    droite: aTerre(-0.26, 0.15),
  },
  {
    duree: 0.12,
    hauteur: 0.878,
    bassin: 8,
    gauche: suspendre([0, 0.878, 0], DEROULE, 1),
    droite: aTerre(-0.12, 0.07, 4),
  },
  {
    duree: 0.11,
    hauteur: 0.86,
    bassin: -8,
    gauche: aTerre(0.3, 0.02),
    droite: aTerre(0.06, -0.02, 38),
  },
  {
    duree: 0.12,
    hauteur: 0.878,
    bassin: -20,
    gauche: aTerre(0.16, 0.03, 4),
    droite: suspendre([0, 0.878, 0], LEVE_DERRIERE, -1),
  },
  {
    duree: 0.11,
    hauteur: 0.86,
    bassin: -28,
    gauche: aTerre(0.0, 0.06, 20),
    droite: aTerre(-0.26, -0.17, 24),
  },
  {
    duree: 0.12,
    hauteur: 0.878,
    bassin: -4,
    gauche: suspendre([0, 0.878, 0], DEROULE, 1),
    droite: aTerre(-0.12, -0.08, 14),
  },
];
const croiserLesPas = (): Cle[] =>
  PAS_CROISES.map(({ duree, hauteur, bassin, gauche, droite }) => ({
    duree,
    pose: {
      bassin: [0, hauteur, 0],
      lacet: bassin,
      torsion: -bassin,
      penche: 6,
      tete: -3,
      bras: BRAS_QUI_EQUILIBRENT,
      jambe: gauche,
      jambeDroite: droite,
    },
  }));

const PIETINER: Allure = {
  cuisse: [14, 2, 30, 58, 62, 40],
  genou: [24, 16, 62, 84, 78, 46],
  talon: [14, 26, 8, 0, 0, 4],
  appui: 0.17,
  envol: 0.02,
};
const RAYON_DU_TOUR = 0.62;
const PAS_PAR_TOUR = 9;
const TEMPS_PAR_PAS = 6;

const auTourDe = (pose: Pose, degres: number): Pose => {
  const angle = enRadians(degres);
  const tourner = (vecteur: Triplet | undefined, cote: 1 | -1): Triplet | undefined => {
    if (!vecteur) return vecteur;
    const [x, y, z] = [cote * vecteur[0], vecteur[1], vecteur[2]];
    return [
      cote * (x * Math.cos(angle) + z * Math.sin(angle)),
      y,
      -x * Math.sin(angle) + z * Math.cos(angle),
    ];
  };
  const membre = <Membre extends Bras | Jambe>(
    objet: Membre,
    axes: (keyof Membre)[],
    cote: 1 | -1,
  ): Membre => ({
    ...objet,
    ...Object.fromEntries(axes.map((axe) => [axe, tourner(objet[axe] as Triplet, cote)])),
  });
  const bras: (keyof Bras)[] = ['bras', 'avant', 'prise'];
  const jambe: (keyof Jambe)[] = ['cuisse', 'tibia', 'genou', 'pointe'];
  return {
    ...pose,
    bassin: [-RAYON_DU_TOUR * Math.cos(angle), pose.bassin[1], RAYON_DU_TOUR * Math.sin(angle)],
    lacet: degres,
    bras: membre(pose.bras, bras, 1),
    brasDroit: membre(pose.brasDroit!, bras, -1),
    jambe: membre(pose.jambe, jambe, 1),
    jambeDroite: membre(pose.jambeDroite!, jambe, -1),
  };
};

const tournerAutourDuCone = (): Cle[] => {
  const total = PAS_PAR_TOUR * TEMPS_PAR_PAS;
  const pas = courirSurPlace(PIETINER, { duree: 0.4, images: TEMPS_PAR_PAS, amplitude: 0.7 });
  const enChemin = Array.from({ length: total + 1 }, (_, rang) => ({
    duree: pas[0].duree,
    pose: auTourDe(
      pas[(rang + TEMPS_PAR_PAS - 1) % TEMPS_PAR_PAS].pose,
      -180 + (360 * rang) / total,
    ),
  }));
  return [{ ...enChemin[0], duree: 0.01, coupe: true }, ...enChemin.slice(1)];
};

interface Foulee {
  z: number;
  pente: number;
  profondeur: number;
}

// WHY: les premières foulées d'un sprint poussent, elles ne courent pas : corps d'un bloc, incliné,
// jambe arrière tendue jusqu'à la pointe. Le buste ne se redresse que foulée après foulée.
const partirEnSprint = (
  depart: Pose,
  foulees: Foulee[],
  premier: 1 | -1,
): { temps: Temps[]; fin: Pose } => {
  let avant = depart;
  const temps = foulees.flatMap(({ z, pente, profondeur }, rang): Temps[] => {
    const cote = premier * (rang % 2 ? -1 : 1);
    const duCote = (pose: Pose) => (cote > 0 ? pose : enMiroir(pose));
    const contact = duCote(
      flechiSurUnPied(profondeur, [POING_DERRIERE, POING_DEVANT], [0, 0, z], {
        libre: JAMBE_QUI_TRAINE,
        penche: pente + 6,
        tete: -10,
      }),
    );
    const pousse = duCote(
      decollerDUnPied([POING_DEVANT, POING_DERRIERE], [0, 0, z], {
        pente,
        talon: 58,
        libre: CUISSE_HAUTE,
        reste: { penche: pente + 4, tete: -10 },
      }),
    );
    const vol = voler(avant, contact, { hauteur: 0.02 });
    avant = pousse;
    return [...vol, { duree: 0.2, pose: pousse }];
  });
  return { temps, fin: avant };
};

const MAIN_SUR_LA_LIGNE: Bras = {
  main: [0.16, 0.05, -0.42],
  coude: [0.7, 0, -1],
  paume: [0, 0, 1],
};
const EN_TROIS_APPUIS: Pose = {
  bassin: [0, 0.66, -0.86],
  penche: 78,
  dos: 8,
  tete: 4,
  bras: POING_DERRIERE,
  brasDroit: MAIN_SUR_LA_LIGNE,
  jambe: { pied: [0.09, 0, -0.78], talon: 16, genou: [0.05, 0, 1] },
  jambeDroite: { pied: [0.09, 0, -1.04], talon: 52, genou: [0.05, 0, 1] },
};
const deboutSurLaLigne: Pose = {
  ...auLieu(flechiSurDeuxPieds(0.05, BRAS_PRETS), [0, 0, -0.84]),
  jambe: { pied: [0.09, 0, -0.78], genou: [0.05, 0, 1] },
  jambeDroite: { pied: [0.09, 0, -1.0], talon: 14, genou: [0.05, 0, 1] },
};
const departEnTroisTemps = (): Cle[] => {
  const pousse: Pose = {
    ...decollerDUnPied([POING_DEVANT, POING_DERRIERE], [0, 0, -0.78], {
      pente: 46,
      talon: 60,
      libre: CUISSE_HAUTE,
      reste: { penche: 52, tete: -12 },
    }),
  };
  const { temps, fin } = partirEnSprint(
    pousse,
    [
      { z: 0.05, pente: 38, profondeur: 0.5 },
      { z: 0.92, pente: 30, profondeur: 0.42 },
    ],
    -1,
  );
  return [
    reprendre(deboutSurLaLigne, 'explosif'),
    {
      duree: 1.1,
      pause: 0.7,
      effort: 'passage',
      par: [{ part: 0.5, pose: { ...EN_TROIS_APPUIS, bassin: [0, 0.76, -0.94], penche: 58 } }],
      pose: EN_TROIS_APPUIS,
    },
    enUnSeulElan([{ duree: 0.3, pose: pousse }, ...temps]),
    { duree: 0.12, effort: 'explosif', suite: true, balistique: true, pose: fin },
  ];
};

const [COTE_DU_CONE, FIN_DU_SPRINT] = [0.28, 1.15];
const sauterPuisSprinter = (): Cle[] => {
  const au = (cote: 1 | -1): Triplet => [cote * COTE_DU_CONE, 0, -0.55];
  const saut = (cote: 1 | -1): Temps[] => {
    const pousse = pousserLeBassin(
      decollerDesDeuxPieds(BRAS_PRETS, au(cote), { talon: 46, reste: { roulis: cote * 8 } }),
      [-cote * 0.12, -0.03, 0],
    );
    const contact = pousserLeBassin(flechiSurDeuxPieds(0.16, BRAS_PRETS, au(cote > 0 ? -1 : 1)), [
      cote * 0.08,
      0,
      0,
    ]);
    return [
      { duree: 0.17, pose: pousse },
      ...voler(pousse, contact, { hauteur: 0.15, replie: [0, 0.18, 0] }),
      { duree: 0.13, pose: flechiSurDeuxPieds(0.36, BRAS_PRETS, au(cote > 0 ? -1 : 1)) },
    ];
  };
  const enPlace = (pose: Pose): Pose => auLieu(pose, [-COTE_DU_CONE, 0, 0]);
  const pousse = decollerDUnPied([POING_DEVANT, POING_DERRIERE], [0, 0, -0.55], {
    pente: 40,
    talon: 58,
    libre: CUISSE_HAUTE,
    reste: { penche: 44, tete: -10 },
  });
  const { temps } = partirEnSprint(
    pousse,
    [
      { z: 0.28, pente: 34, profondeur: 0.48 },
      { z: FIN_DU_SPRINT, pente: 26, profondeur: 0.4 },
    ],
    -1,
  );
  return [
    reprendre(flechiSurDeuxPieds(0.1, BRAS_PRETS, au(1)), 'explosif'),
    { duree: 0.35, effort: 'excentrique', pose: flechiSurDeuxPieds(0.4, BRAS_PRETS, au(1)) },
    enUnSeulElan([...saut(1), ...saut(-1), ...saut(1)]),
    enUnSeulElan(
      [{ duree: 0.3, pose: pousse }, ...temps].map(({ duree, pose }) => ({
        duree,
        pose: enPlace(pose),
      })),
    ),
  ];
};

const PENTE_DU_CORPS = 42;
const JAMBE_ENTIERE = 0.822;
const PIED_CONTRE_LE_MUR = -0.95;
const TALON_AU_MUR = 24;
const contreLeMur = (gaucheLevee: number, droiteLevee: number): Pose => {
  const angle = enRadians(PENTE_DU_CORPS);
  const talon = enRadians(TALON_AU_MUR);
  const { haut, derriereLesOrteils } = CHEVILLE;
  const cheville = {
    y: haut * Math.cos(talon) + derriereLesOrteils * Math.sin(talon),
    z: PIED_CONTRE_LE_MUR + derriereLesOrteils * (1 - Math.cos(talon)) + haut * Math.sin(talon),
  };
  const bassin: Triplet = [
    0,
    cheville.y + JAMBE_ENTIERE * Math.cos(angle),
    cheville.z + JAMBE_ENTIERE * Math.sin(angle),
  ];
  const jambe = (levee: number): Jambe => ({
    pied: [
      0.09,
      selon(levee, 0, 0.16, 0.36),
      melanger(PIED_CONTRE_LE_MUR, bassin[2] + 0.02, levee) - 0.08 * Math.sin(Math.PI * levee),
    ],
    talon: selon(levee, TALON_AU_MUR, 40, 24),
    genou: [0, selon(levee, 0, 0.4), 1],
  });
  return {
    bassin,
    penche: PENTE_DU_CORPS - 4,
    dos: -2,
    tete: -20,
    bras: { main: [0.2, 1.36, MUR_A_BOUT_DE_BRAS], coude: [0.8, -1, 0], paume: [0, 1, 0] },
    jambe: jambe(gaucheLevee),
    jambeDroite: jambe(droiteLevee),
  };
};
const MUR_A_BOUT_DE_BRAS = 0.5;
const pousserLeMur = (): Cle[] => {
  const [gauche, droite] = [contreLeMur(1, 0), contreLeMur(0, 1)];
  const ciseau: Cle['par'] = [{ part: 0.5, pose: contreLeMur(0.5, 0.5) }];
  const frapper = (pose: Pose, duree: number, pause = 0): Cle => ({
    duree,
    pause,
    effort: 'explosif',
    par: ciseau,
    pose,
  });
  return [
    { ...frapper(droite, 0.34, 0.6), effort: 'passage' },
    frapper(gauche, 0.26, 0.6),
    frapper(droite, 0.26, 0.45),
    ...[gauche, droite, gauche].map((pose) => ({ ...frapper(pose, 0.2), suite: true })),
  ];
};

const FENTE_AU_SOL: Omit<Pose, 'bras'> = {
  bassin: [0, 0.49, -0.02],
  penche: 5,
  dos: -3,
  tete: -2,
  jambe: { pied: [0.11, 0, 0.36], genou: [0.05, 0.4, 1] },
  jambeDroite: { pied: [0.1, 0, -0.6], talon: 74, genou: [0.1, -0.6, 1] },
};
const bloquerLesBras = (): Cle[] => {
  const temps = Array.from({ length: 8 }, (_, rang) => (rang + 1) / 8);
  return temps.map((phase) => ({
    duree: 0.62 / 8,
    pose: {
      ...FENTE_AU_SOL,
      torsion: 5 * Math.sin(2 * Math.PI * phase),
      ...brasQuiCourent(phase),
    },
  }));
};

const CONE_CENTRAL: Decor = { type: 'cone', lieu: [0, 0, 0], hauteur: 0.3 };

export const COURSES = differer({
  course: () => ({
    azimut: 66,
    continu: true,
    cles: courirSurPlace(COURIR, { duree: 0.7, images: 20 }),
  }),
  griffe: () => ({ azimut: 72, continu: true, cles: courirSurPlace(GRIFFER) }),
  pasSautes: () => ({ azimut: 64, continu: true, cles: bondirAChaquePas() }),
  pasCroises: () => ({ azimut: 14, continu: true, cles: croiserLesPas() }),
  pietinement: () => ({
    azimut: 30,
    continu: true,
    decor: [CONE_CENTRAL],
    cles: tournerAutourDuCone(),
  }),
  departEnTroisTemps: () => ({ azimut: 74, cles: departEnTroisTemps() }),
  sautsPuisSprint: () => ({
    azimut: 48,
    decor: [{ type: 'cone', lieu: [0, 0, -0.52], hauteur: 0.24 }],
    cles: sauterPuisSprinter(),
  }),
  sprintAuMur: () => ({ azimut: 76, decor: [mur(0.57)], cles: pousserLeMur() }),
  brasDuSprinteur: () => ({ azimut: 64, continu: true, cles: bloquerLesBras() }),
});
