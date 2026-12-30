import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Pose, Triplet } from '../pose';
import { jalonner, melanger, selon, surLeThorax, surLesPieds } from './appuis';
import { POING_DERRIERE, POING_DEVANT } from './course';
import {
  Temps,
  CUISSE_HAUTE,
  JAMBE_QUI_TRAINE,
  auLieu,
  decollerDUnPied,
  decollerDesDeuxPieds,
  enUnSeulElan,
  flechiSurDeuxPieds,
  flechiSurUnPied,
  pousserLeBassin,
  reprendre,
  voler,
} from './envol';
import {
  PAUMES_FACE_A_FACE,
  POUCES_EN_HAUT,
  balancier,
  melangerLesAxes,
  pouceEnPriseNeutre,
} from './membres';
import { GENOUX_PLIES, aGenoux, auSol, enroule } from './tronc';
import { enMiroir } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const ECART_SUR_LE_BALLON = 0.13;
const RAYON_DU_BALLON = 0.13;
const PORTEE = 0.555;
const CHEZ_LE_PARTENAIRE: Triplet = [0, 1.35, 3.4];
const enRadians = (degres: number) => (degres * Math.PI) / 180;

const contreLaPoitrine = (appui: Appui, devant = 0.27, haut = 0.09): Bras => ({
  main: [ECART_SUR_LE_BALLON, ...surLeThorax(appui, [haut, devant])],
  coude: [1, -0.55, -0.25],
  prise: POUCES_EN_HAUT,
});
const boutDesBras = (
  appui: Appui,
  angle: number,
  portee = PORTEE,
  prise: Triplet = POUCES_EN_HAUT,
): Bras => ({
  main: balancier(appui, ECART_SUR_LE_BALLON, angle, portee),
  coude: [1, -0.15, 0.1],
  prise,
});

const enMain = (pose: Pose, objet = CHEZ_LE_PARTENAIRE): Pose => ({ ...pose, objet, vol: 0 });
const partie = (pose: Pose, objet = CHEZ_LE_PARTENAIRE, cloche = 0.25): Pose => ({
  ...pose,
  objet,
  vol: 1,
  cloche,
});

const pasEnAvant = (part: number, profondeur: number, penche: number): Appui => {
  const { bassin } = surLesPieds({
    ecart: 0.14,
    tibia: selon(profondeur, 1, 18, 30),
    cuisse: selon(profondeur, 2, 48, 92),
  });
  return {
    bassin: [0, bassin[1] - 0.02 * part, bassin[2] + 0.17 * part],
    penche,
    dos: -3,
    tete: -penche * 0.3,
    jambe: { pied: [0.14, 0, 0.36 * part], ouverture: 6, genou: [0.1, 0, 1] },
    jambeDroite: { pied: [0.14, 0, 0], talon: 34 * part, ouverture: 6, genou: [0.1, 0, 1] },
  };
};

// WHY: une passe part des jambes. Le pas en avant transmet le poids du corps, les hanches s'ouvrent, et
// les bras ne font que finir ; pousser des bras seuls envoie la balle deux fois moins loin.
const passer = (): Cle[] => {
  const charge = pasEnAvant(0, 0.22, 2);
  const lance = pasEnAvant(1, 0.24, 12);
  const attente = pasEnAvant(0, 0.12, 6);
  return [
    {
      duree: 0.45,
      pause: 0.25,
      effort: 'excentrique',
      pose: enMain({ ...charge, omoplates: 10, bras: contreLaPoitrine(charge, 0.23) }),
    },
    {
      duree: 0.32,
      effort: 'explosif',
      pose: enMain({ ...lance, omoplates: -12, bras: boutDesBras(lance, 96) }),
    },
    {
      duree: 0.55,
      pause: 0.1,
      effort: 'passage',
      pose: partie({ ...lance, omoplates: -8, bras: boutDesBras(lance, 92, 0.52) }),
    },
    {
      duree: 0.6,
      effort: 'passage',
      suite: true,
      pose: enMain({ ...attente, omoplates: -8, bras: boutDesBras(attente, 90, 0.5) }),
    },
  ];
};

const renvoyer = (): Cle[] => {
  const garde = pasEnAvant(0, 0.72, 40);
  const recoit = pasEnAvant(0, 0.3, 14);
  const amortit = pasEnAvant(0, 0.4, 12);
  const pousse = pasEnAvant(1, 0.22, 14);
  return [
    {
      duree: 0.75,
      pause: 0.7,
      effort: 'passage',
      pose: partie({ ...garde, bras: boutDesBras(garde, 62, 0.42) }),
    },
    {
      duree: 0.5,
      effort: 'concentrique',
      pose: enMain({ ...recoit, omoplates: -8, bras: boutDesBras(recoit, 90, 0.5) }),
    },
    {
      duree: 0.22,
      effort: 'excentrique',
      pose: enMain({ ...amortit, omoplates: 10, bras: contreLaPoitrine(amortit, 0.24) }),
    },
    {
      duree: 0.3,
      effort: 'explosif',
      pose: enMain({ ...pousse, omoplates: -12, bras: boutDesBras(pousse, 96) }),
    },
    {
      duree: 0.45,
      effort: 'explosif',
      suite: true,
      pose: partie({ ...pousse, omoplates: -8, bras: boutDesBras(pousse, 92, 0.52) }),
    },
  ];
};

const agenouille = (cuisse: number, penche: number, dos = 0): Appui => ({
  ...aGenoux(cuisse),
  penche,
  dos,
  tete: -penche * 0.3,
});
const MAINS_QUI_RATTRAPENT = 0.98;
const auSolSurLesMains = (haut: number): Pose => ({
  ...agenouille(62, 76 + 4 * haut, -2),
  tete: -16,
  bras: {
    main: [0.24, 0.045, MAINS_QUI_RATTRAPENT],
    coude: [0.9, 0.2, -0.8],
    paume: [0, 0, 1],
  },
});

// WHY: ce sont les hanches qui lancent. À genoux, les jambes ne peuvent plus tricher : le bassin claque
// vers l'avant, le corps suit la balle et tombe, les mains le rattrapent coudes souples.
const pousserAGenoux = (): Cle[] => {
  const droit = agenouille(-2, 0);
  const assis = agenouille(-38, 24, 4);
  const ouvert = agenouille(18, 14, -8);
  const chute = agenouille(44, 48, -4);
  return [
    {
      duree: 1,
      pause: 0.35,
      effort: 'concentrique',
      par: [
        {
          part: 0.4,
          pose: partie({ ...chute, bras: boutDesBras(chute, 66, 0.5) }),
        },
        {
          part: 0.75,
          pose: { ...partie({ ...droit, bras: boutDesBras(droit, 90, 0.5) }), vol: 0.3 },
        },
      ],
      pose: enMain({ ...droit, bras: contreLaPoitrine(droit) }),
    },
    {
      duree: 0.5,
      pause: 0.04,
      effort: 'excentrique',
      pose: enMain({ ...assis, omoplates: 8, bras: contreLaPoitrine(assis, 0.24) }),
    },
    {
      duree: 0.34,
      effort: 'explosif',
      pose: enMain({ ...ouvert, omoplates: -12, bras: boutDesBras(ouvert, 102) }),
    },
    {
      duree: 0.5,
      pause: 0.15,
      effort: 'explosif',
      suite: true,
      par: [
        {
          part: 0.45,
          pose: { ...partie({ ...chute, bras: boutDesBras(chute, 72, 0.52) }), vol: 0.7 },
        },
        { part: 0.75, pose: partie(auSolSurLesMains(1)) },
      ],
      pose: partie({ ...auSolSurLesMains(0), bassin: agenouille(68, 0).bassin, penche: 82 }),
    },
  ];
};

interface Elan {
  depart: Pose;
  saisie?: Temps[];
  course: boolean;
}

const COURSE_APRES_LE_LANCER = 1.35;
const pousserEnPartant = ({ depart, saisie = [], course }: Elan): Cle[] => {
  const appui = (z: number, pente: number): Appui =>
    enMiroir(
      decollerDUnPied([POING_DEVANT, POING_DERRIERE], [0, 0, z], {
        pente,
        talon: 46,
        libre: CUISSE_HAUTE,
        reste: { penche: pente + 6, tete: -8 },
      }),
    );
  const premierPas: Appui = pousserLeBassin(
    flechiSurUnPied(0.5, [POING_DEVANT, POING_DERRIERE], [0, 0, -0.42], {
      libre: JAMBE_QUI_TRAINE,
      penche: 34,
      tete: -10,
    }),
    [0, 0, 0.05],
  );
  const deuxiemePas: Appui = {
    bassin: [0, 0.8, 0.2],
    penche: 22,
    dos: -4,
    tete: -6,
    jambe: { pied: [0.12, 0, -0.42], talon: 52, genou: [0.05, 0, 1] },
    jambeDroite: { pied: [0.12, 0, 0.4], genou: [0.05, 0, 1] },
  };
  const lancee = partie(
    { ...deuxiemePas, omoplates: -10, bras: boutDesBras(deuxiemePas, 88, 0.52) },
    CHEZ_LE_PARTENAIRE,
    0.3,
  );
  const cles: Cle[] = [
    reprendre(enMain(depart), 'explosif'),
    enUnSeulElan(
      [
        ...saisie,
        {
          duree: 0.42,
          pose: enMain({ ...premierPas, bras: contreLaPoitrine(premierPas, 0.25) }),
        },
      ],
      { effort: 'concentrique' },
    ),
    {
      duree: 0.32,
      effort: 'explosif',
      pose: enMain({ ...deuxiemePas, omoplates: -12, bras: boutDesBras(deuxiemePas, 98) }),
    },
  ];
  if (!course) {
    return [...cles, { duree: 0.7, pause: 0.35, effort: 'explosif', suite: true, pose: lancee }];
  }
  const pousse = {
    ...partie({ ...appui(0.4, 34), bras: POING_DERRIERE, brasDroit: POING_DEVANT }),
    vol: 0.6,
  };
  const contact = partie(
    flechiSurUnPied(0.4, [POING_DERRIERE, POING_DEVANT], [0, 0, COURSE_APRES_LE_LANCER], {
      libre: JAMBE_QUI_TRAINE,
      penche: 34,
      tete: -8,
    }),
  );
  const fin = partie(
    decollerDUnPied([POING_DEVANT, POING_DERRIERE], [0, 0, COURSE_APRES_LE_LANCER], {
      pente: 26,
      talon: 56,
      reste: { penche: 30, tete: -8 },
    }),
  );
  const envoye = { objet: CHEZ_LE_PARTENAIRE, vol: 1, cloche: 0.3 };
  return [
    ...cles,
    enUnSeulElan(
      [
        { duree: 0.26, pose: pousse },
        ...voler(pousse, contact, { hauteur: 0.02 }).map(({ duree, pose }) => ({
          duree,
          pose: { ...pose, ...envoye },
        })),
        { duree: 0.2, pose: fin },
      ],
      { suite: true },
    ),
  ];
};

const BALLON_AU_SOL: Triplet = [-0.06, RAYON_DU_BALLON, -0.12];
const enTroisAppuis = (): Elan => {
  const garde: Pose = {
    bassin: [0, 0.61, -0.92],
    penche: 82,
    dos: -4,
    tete: -20,
    bras: { main: [0.2, 0.1, -0.36], coude: [0.7, 0, -1], prise: [-1, 0, 0] },
    brasDroit: { main: [0.2, 0.3, -0.24], coude: [1, 0.2, -0.4], pronation: 90 },
    jambe: { pied: [0.16, 0, -0.86], talon: 14, genou: [0.15, 0, 1] },
    jambeDroite: { pied: [0.16, 0, -1.1], talon: 44, genou: [0.15, 0, 1] },
  };
  const saisi: Pose = {
    ...garde,
    bassin: [0, 0.62, -0.82],
    penche: 86,
    bras: {
      main: [ECART_SUR_LE_BALLON - 0.06, RAYON_DU_BALLON, BALLON_AU_SOL[2]],
      coude: [1, 0.2, -0.5],
      pronation: 90,
    },
    brasDroit: {
      main: [ECART_SUR_LE_BALLON + 0.06, RAYON_DU_BALLON, BALLON_AU_SOL[2]],
      coude: [1, 0.2, -0.5],
      pronation: 90,
    },
  };
  return {
    depart: { ...garde, objet: BALLON_AU_SOL, vol: 1 },
    saisie: [{ duree: 0.4, pose: { ...saisi, objet: BALLON_AU_SOL, vol: 1 } }],
    course: false,
  };
};
const enGarde = (): Elan => {
  const appui = auLieu(flechiSurDeuxPieds(0.62, {}), [0, 0, -0.85]);
  return {
    depart: { ...appui, bras: boutDesBras(appui, 12, 0.5), brasDroit: undefined },
    course: true,
  };
};

const lancerAuDessus = (): Cle[] => {
  const pose = (part: number): Pose => {
    const appui: Appui = {
      ...pasEnAvant(1, selon(part, 0.26, 0.16, 0.22), selon(part, -14, 4, 34)),
      dos: selon(part, -12, 0, 12),
      tete: selon(part, 6, 0, -14),
    };
    return {
      ...appui,
      bras: {
        ...boutDesBras(
          appui,
          selon(part, 214, 168, 96),
          selon(part, 0.34, 0.5, 0.55),
          melangerLesAxes(PAUMES_FACE_A_FACE, POUCES_EN_HAUT, part),
        ),
        coude: melangerLesAxes([0.5, 1, 0.6], [1, -0.1, 0.2], part),
      },
    };
  };
  const recevoir = enMain(pose(0.52));
  return [
    {
      duree: 0.8,
      pause: 0.2,
      effort: 'excentrique',
      par: jalonner((part) => enMain(pose(0.52 * (1 - part))), 3),
      pose: enMain(pose(0)),
    },
    {
      duree: 0.36,
      effort: 'explosif',
      par: jalonner((part) => enMain(pose(part * 0.78)), 3),
      pose: enMain(pose(0.78)),
    },
    { duree: 0.6, effort: 'explosif', suite: true, pose: partie(pose(1)) },
    { duree: 0.75, pause: 0.05, effort: 'passage', pose: recevoir },
  ];
};

const LOIN_DERRIERE: Triplet = [0, 1.1, -3.4];

// WHY: la balle remonte le long du corps pendant que les hanches s'ouvrent, bras longs jusqu'au bout. Elle
// part au-dessus de la tête, une fois le corps entièrement déplié, jamais avant.
const lancerDerriereSoi = (): Cle[] => {
  const pose = (part: number): Pose => {
    const appui: Appui = {
      ...surLesPieds({
        ecart: 0.19,
        ouverture: 14,
        tibia: selon(part, 20, 10, 2, 0, 0),
        cuisse: selon(part, 88, 52, 16, 1, 1),
        talon: selon(part, 0, 0, 14, 40, 52),
      }),
      penche: selon(part, 50, 34, 8, -10, -18),
      dos: selon(part, -2, -3, -6, -12, -16),
      tete: selon(part, -14, -10, -2, 8, 14),
      haussement: selon(part, 0, 0, 6, 10, 12),
    };
    const angle = selon(part, 2, 30, 86, 150, 198);
    return {
      ...appui,
      bras: {
        ...boutDesBras(
          appui,
          angle,
          selon(part, PORTEE, PORTEE, PORTEE, 0.52, 0.5),
          pouceEnPriseNeutre(angle),
        ),
        coude: [1, 0.2, -0.3],
      },
    };
  };
  const debout = enMain(
    (() => {
      const appui = flechiSurDeuxPieds(0.05, {});
      return { ...appui, brasDroit: undefined, bras: boutDesBras(appui, 14, 0.53) };
    })(),
    LOIN_DERRIERE,
  );
  const fin = decollerDesDeuxPieds({}, [0, 0, 0], { reste: { penche: -16, dos: -14, tete: 12 } });
  const lancee = {
    ...fin,
    brasDroit: undefined,
    bras: {
      ...boutDesBras(fin, 200, 0.55, pouceEnPriseNeutre(200)),
      coude: [1, 0.2, -0.3] as Triplet,
    },
  };
  return [
    reprendre(debout, 'explosif'),
    { duree: 0.8, pause: 0.05, effort: 'excentrique', pose: enMain(pose(0), LOIN_DERRIERE) },
    {
      duree: 0.55,
      effort: 'explosif',
      par: jalonner((part) => enMain(pose(part * 0.95), LOIN_DERRIERE), 5),
      pose: enMain(pose(0.95), LOIN_DERRIERE),
    },
    {
      duree: 0.75,
      pause: 0.3,
      effort: 'explosif',
      suite: true,
      pose: partie(lancee, LOIN_DERRIERE, 1.1),
    },
  ];
};

const DANS_LE_DOS: Triplet = [0, 1.12, -0.66];
const passerDansLeDos = (): Cle[] => {
  const pose = (cote: number, vol: number): Pose => {
    const tourne = Math.abs(cote);
    const [bassin, epaules] = [cote * 48, cote * 44];
    const angle = enRadians(bassin + epaules);
    const appui: Appui = {
      bassin: [cote * 0.05, 0.885 - 0.02 * tourne, 0],
      lacet: bassin,
      torsion: epaules,
      tete: 0,
      regard: cote * 34,
      jambe: {
        pied: [0.19, 0, 0],
        ouverture: 10 + 20 * cote,
        talon: cote < 0 ? 34 * tourne : 0,
        genou: [0.2 + 0.5 * cote, 0, 1],
      },
      jambeDroite: {
        pied: [0.19, 0, 0],
        ouverture: 10 - 20 * cote,
        talon: cote > 0 ? 34 * tourne : 0,
        genou: [0.2 - 0.5 * cote, 0, 1],
      },
    };
    const portee = melanger(0.42, 0.47, tourne);
    const demi = ECART_SUR_LE_BALLON;
    const [milieuX, milieuZ] = [
      cote * 0.05 + portee * Math.sin(angle),
      portee * Math.cos(angle) + 0.02,
    ];
    const main = (signe: 1 | -1): Triplet => [
      signe * milieuX + demi * Math.cos(angle),
      1.14,
      milieuZ - signe * demi * Math.sin(angle),
    ];
    const prise: Triplet = [0, 1, 0];
    return {
      ...appui,
      bras: { main: main(1), coude: [0.5, -1, -0.2], prise },
      brasDroit: { main: main(-1), coude: [0.5, -1, -0.2], prise },
      objet: DANS_LE_DOS,
      vol,
    };
  };
  return [
    {
      duree: 0.75,
      pause: 0.15,
      effort: 'passage',
      par: [
        { part: 0.25, pose: pose(0.55, 1) },
        { part: 0.5, pose: pose(0, 1) },
        { part: 0.75, pose: pose(-0.6, 1) },
      ],
      pose: pose(-1, 0),
    },
    {
      duree: 0.85,
      pause: 0.12,
      effort: 'explosif',
      par: [
        { part: 0.3, pose: pose(-0.5, 0) },
        { part: 0.55, pose: pose(0, 0) },
        { part: 0.8, pose: pose(0.6, 0) },
      ],
      pose: pose(1, 0),
    },
  ];
};

const lancerAuPlafond = (): Cle[] => {
  const appui = auSol();
  const [, z] = surLeThorax(appui, [0.12, 0.2]);
  const [y0, z0] = surLeThorax(appui, [0.09, 0.27]);
  const enBas: Bras = {
    main: [ECART_SUR_LE_BALLON, y0, z0],
    coude: [1, -0.3, 0.5],
    prise: PAUMES_FACE_A_FACE,
  };
  const enHaut: Bras = {
    main: balancier(appui, ECART_SUR_LE_BALLON, 178, PORTEE),
    coude: [1, 0, 0.4],
    prise: PAUMES_FACE_A_FACE,
  };
  const zenith: Triplet = [0, 1.75, z];
  const pose = (bras: Bras, vol = 0): Pose => ({ ...appui, bras, objet: zenith, vol });
  return [
    { duree: 0.55, pause: 0.3, effort: 'excentrique', pose: pose(enBas) },
    { duree: 0.32, effort: 'explosif', pose: { ...pose(enHaut), omoplates: -14 } },
    {
      duree: 0.42,
      effort: 'explosif',
      suite: true,
      pose: { ...pose(enHaut, 1), omoplates: -10 },
    },
    { duree: 0.42, effort: 'passage', pose: pose(enHaut) },
  ];
};

const BALLE_D_UNE_MAIN = 0.1;
const lancerEnSeRelevant = (unBras: boolean): Cle[] => {
  const pose = (part: number): Pose => {
    const buste = Math.max(0, (part - 0.2) / 0.8);
    const appui: Appui = auSol({
      ...enroule(buste, -9, selon(buste, -4, 22, 15)),
      bassin: [0, melanger(auSol().bassin[1], 0.092, buste), 0],
      jambe: { ...GENOUX_PLIES, pied: [0.15, 0, 0.5] },
    });
    const angle = selon(part, 268, 232, 176, 112);
    const portee = selon(part, 0.54, 0.46, 0.5, 0.54);
    if (!unBras) {
      return {
        ...appui,
        bras: {
          ...boutDesBras(appui, angle, portee, PAUMES_FACE_A_FACE),
          coude: melangerLesAxes([0.5, 1, 0.6], [1, 0, 0.2], part),
        },
      };
    }
    const main = balancier(appui, 0.24, angle, portee - 0.05);
    const sens: Triplet = [0, -Math.cos(enRadians(angle)), Math.sin(enRadians(angle))];
    const balle = main.map((axe, rang) => axe + (0.09 + BALLE_D_UNE_MAIN) * sens[rang]) as Triplet;
    return {
      ...appui,
      bras: { main, coude: melangerLesAxes([0.5, 1, 0.6], [1, 0, 0.2], part), paume: sens },
      brasDroit: { bras: [0.5, 0.2, 0.9], avant: [0.1, 0.1, 1], paume: [0, 0, 1] },
      objet: [balle[0], Math.max(BALLE_D_UNE_MAIN, balle[1]), balle[2]],
      vol: 1,
    };
  };
  const tenue = (part: number): Pose => (unBras ? pose(part) : enMain(pose(part)));
  const loin: Triplet = unBras ? [0.24, 1.2, 3.4] : CHEZ_LE_PARTENAIRE;
  const revient = tenue(1);
  return [
    {
      duree: 1.6,
      pause: 0.35,
      effort: 'excentrique',
      par: jalonner((part) => tenue(1 - part), 5),
      pose: tenue(0),
    },
    {
      duree: 0.62,
      effort: 'explosif',
      par: jalonner((part) => tenue(part * 0.92), 5),
      pose: tenue(0.92),
    },
    {
      duree: 0.5,
      pause: 0.1,
      effort: 'explosif',
      suite: true,
      pose: { ...partie(pose(1), loin, 0.2) },
    },
    { duree: 0.65, pause: 0.05, effort: 'passage', pose: revient },
  ];
};

const [PNEU_EN_Z, RAYON_DU_PNEU, EPAISSEUR_DU_PNEU] = [0.86, 0.36, 0.22];
const LONGUEUR_DE_LA_MASSE = 0.82;
interface Frappe {
  bout: Triplet;
  angle: number;
  cote?: number;
  glisse: number;
  appui: Appui;
}

// WHY: une main tient le bout du manche, l'autre glisse. Elle monte près de la masse pour la soulever, puis
// redescend rejoindre la première pendant la frappe : c'est ce glissement qui donne la vitesse.
const tenirLaMasse = ({ bout, angle, cote = 0, glisse, appui }: Frappe): Pose => {
  const lateral = Math.sin(enRadians(cote));
  const sagittal = Math.cos(enRadians(cote));
  const sens: Triplet = [
    -lateral,
    -Math.cos(enRadians(angle)) * sagittal,
    Math.sin(enRadians(angle)) * sagittal,
  ];
  const le = (distance: number) => bout.map((axe, rang) => axe + distance * sens[rang]) as Triplet;
  const droite = le(glisse);
  return {
    ...appui,
    bras: { main: bout, coude: [1, -0.4, 0], prise: sens },
    brasDroit: {
      main: [-droite[0], droite[1], droite[2]],
      coude: [1, -0.4, -0.2],
      prise: [-sens[0], sens[1], sens[2]],
    },
    objet: le(LONGUEUR_DE_LA_MASSE),
    vol: 1,
    bascule: 180 - angle,
  };
};
const auPneu = (profondeur: number, penche: number, reste: Partial<Appui> = {}): Appui => ({
  bassin: [0, melanger(0.9, 0.66, profondeur), melanger(0, -0.16, profondeur)],
  penche,
  dos: melanger(-6, 8, profondeur),
  tete: -penche * 0.3,
  jambe: { pied: [0.19, 0, 0.1], ouverture: 8, genou: [0.2, 0, 1] },
  jambeDroite: {
    pied: [0.19, 0, -0.16],
    ouverture: 10,
    talon: melanger(4, 26, profondeur),
    genou: [0.2, 0, 1],
  },
  ...reste,
});
const frapperLePneu = (): Cle[] => {
  const impact = tenirLaMasse({
    bout: [0.02, 0.62, 0.2],
    angle: 66,
    glisse: 0.13,
    appui: auPneu(1, 50),
  });
  const souleve = tenirLaMasse({
    bout: [0.04, 0.8, 0.24],
    angle: 104,
    cote: 14,
    glisse: 0.32,
    appui: auPneu(0.45, 30, { torsion: 10 }),
  });
  const surLEpaule = tenirLaMasse({
    bout: [0.0, 1.2, 0.36],
    angle: 176,
    cote: 26,
    glisse: 0.42,
    appui: auPneu(0.12, 4, { torsion: -18 }),
  });
  const zenith = tenirLaMasse({
    bout: [-0.02, 1.74, 0.2],
    angle: 214,
    cote: 6,
    glisse: 0.2,
    appui: {
      ...auPneu(0, -6),
      jambeDroite: { pied: [0.19, 0, -0.16], ouverture: 10, talon: 26, genou: [0.2, 0, 1] },
      haussement: 8,
    },
  });
  const descend = tenirLaMasse({
    bout: [0, 1.52, 0.5],
    angle: 138,
    glisse: 0.15,
    appui: auPneu(0.35, 18),
  });
  const bas = tenirLaMasse({
    bout: [0.01, 1.02, 0.44],
    angle: 88,
    glisse: 0.13,
    appui: auPneu(0.75, 40),
  });
  return [
    {
      duree: 1.15,
      pause: 0.06,
      effort: 'concentrique',
      par: [
        { part: 0.35, pose: souleve },
        { part: 0.68, pose: surLEpaule },
      ],
      pose: zenith,
    },
    {
      duree: 0.42,
      pause: 0.3,
      effort: 'explosif',
      par: [
        { part: 0.42, pose: descend },
        { part: 0.74, pose: bas },
      ],
      pose: impact,
    },
  ];
};
const PNEU: Decor[] = [
  {
    type: 'tige',
    de: [0, 0, PNEU_EN_Z],
    a: [0, EPAISSEUR_DU_PNEU, PNEU_EN_Z],
    rayon: RAYON_DU_PNEU,
    matiere: 'caoutchouc',
  },
  {
    type: 'tige',
    de: [0, EPAISSEUR_DU_PNEU - 0.01, PNEU_EN_Z],
    a: [0, EPAISSEUR_DU_PNEU + 0.002, PNEU_EN_Z],
    rayon: RAYON_DU_PNEU * 0.5,
    matiere: 'fonte',
  },
];
const MASSE: Decor[] = [
  { type: 'tige', de: { os: 'mainG' }, a: { os: 'objet' }, rayon: 0.014, matiere: 'bois' },
  {
    type: 'caisson',
    lieu: { os: 'objet', tourne: true },
    taille: [0.07, 0.07, 0.17],
    matiere: 'acier',
  },
];

export const LANCERS = differer({
  passeDePoitrine: () => ({ porte: 'jointes', azimut: 62, cles: passer() }),
  renvoiDeBalle: () => ({ porte: 'jointes', azimut: 62, cles: renvoyer() }),
  pousseeAGenoux: () => ({ porte: 'jointes', azimut: 66, cles: pousserAGenoux() }),
  pousseeTroisAppuis: () => ({
    porte: 'jointes',
    azimut: 66,
    cles: pousserEnPartant(enTroisAppuis()),
  }),
  pousseePuisCourse: () => ({ porte: 'jointes', azimut: 70, cles: pousserEnPartant(enGarde()) }),
  lancerAuDessus: () => ({ porte: 'jointes', azimut: 64, cles: lancerAuDessus() }),
  lancerDerriereSoi: () => ({ porte: 'jointes', azimut: 66, cles: lancerDerriereSoi() }),
  passeDansLeDos: () => ({ porte: 'jointes', azimut: 24, cles: passerDansLeDos() }),
  lancerAuPlafond: () => ({ porte: 'jointes', azimut: 58, cles: lancerAuPlafond() }),
  lancerEnSeRelevant: () => ({ porte: 'jointes', azimut: 66, cles: lancerEnSeRelevant(false) }),
  lancerEnSeRelevantUnBras: () => ({
    azimut: 60,
    decor: [{ type: 'boule', lieu: { os: 'objet' }, rayon: BALLE_D_UNE_MAIN, matiere: 'cuir' }],
    cles: lancerEnSeRelevant(true),
  }),
  masseSurPneu: () => ({ azimut: 58, decor: [...PNEU, ...MASSE], cles: frapperLePneu() }),
});
