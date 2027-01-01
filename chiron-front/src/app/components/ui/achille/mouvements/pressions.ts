import { differer } from '../differe';
import { Cle, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, Repetition, jalonner, melanger, repeter, selon, resoudre } from './appuis';
import {
  AU_SOL,
  BANCS,
  DECLINE,
  Developpe,
  Dossier,
  INCLINE,
  PETITS_DISQUES,
  PLAT,
  dessiner,
  enPoussant,
  installer,
  presser,
  selonLaBarre,
  selonLeDeveloppe,
} from './bancs';
import {
  BRAS_JUSQU_A_LA_PAUME,
  PAUMES_FACE_A_FACE,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  coudeSous,
  enArc,
  lEpaule,
  melangerLesAxes,
  plierLeCoude,
  brasTendu,
} from './membres';
import { MAIN_LIBRE, enPlanche, surLesOrteils } from './postures';
import {
  ASSISE_DROITE,
  ASSIS_ADOSSE,
  DEBOUT_GAINE,
  EN_APPUI_BRAS_TENDUS,
  OUVRIR,
  POUSSER,
  POUSSEE,
  croiser,
  ecarte,
  fendu,
  pomper,
  pousserDevant,
} from './poussee';
import {
  ACCROCHE_AU_DESSUS,
  DESCENDRE,
  ecarteAuxSangles,
  incline,
  pompeAuxSangles,
  tenirLaSangle,
} from './sangles';
import { COUCHE_EN_SUPINATION, MACHINE_COUCHEE, MACHINE_INCLINEE } from './releves';
import { PLANCHE_SUR_LES_COUDES } from './tronc';
import {
  CHAINES,
  avecDecor,
  bandesDepuis,
  dUnSeulBras,
  enAlternance,
  parLaDescente,
  surChaquePose,
  unCotePuisLAutre,
} from './variantes';
import { ADOSSE_DROIT, selonLeDipALaMachine } from './appuis-du-corps';
import { DIPS_A_LA_MACHINE } from './releves-des-bras';

type Appui = Omit<Pose, 'bras'>;

const MAIN_SUR_LE_VENTRE: Bras = {
  main: [0.1, 1.14, 0.2],
  coude: [1, 0.2, -0.2],
  avecLeBuste: true,
  paume: [-1, -0.2, 0.1],
};
const BRAS_EN_CROIX_AU_SOL: Bras = {
  bras: [1, -0.02, -0.12],
  avant: [1, -0.05, 0],
  paume: [1, 0, 0],
};
const MAIN_DANS_LE_DOS: Bras = {
  main: [0.02, 1.12, -0.17],
  coude: [1, -0.2, -0.5],
  avecLeBuste: true,
  paume: [-1, 0.1, 0],
};

const surLeBanc = (developpe: Developpe, reste: Partial<Geste> = {}, tempo?: Repetition): Geste =>
  parLaDescente({
    porte: 'mains',
    azimut: 68,
    disques: PETITS_DISQUES,
    decor: dessiner(developpe.dossier ?? PLAT),
    cles: enPoussant(presser(developpe), tempo),
    ...reste,
  });

const COUCHE: Developpe = { pont: 26 };
const AXE_DE_LA_MACHINE_A_DIPS: Triplet = [0.36, 0.45, -0.68];
const EPAISSEUR_DES_PLANCHES = 0.115;

// WHY: les planches sur la poitrine et les butées du rack n'accourcissent pas la barre, elles
// raccourcissent la course. Le chemin reste celui du couché, arrêté plus haut.
const arreterPlusHaut = (part: number, montee?: boolean) =>
  presser({ ...COUCHE, descendu: -EPAISSEUR_DES_PLANCHES })(part, montee);

const PLANCHES: Decor = {
  type: 'caisson',
  lieu: { os: 'thorax', ecart: [0, -0.02, 0.235], tourne: true },
  taille: [0.14, 0.32, 0.1],
  matiere: 'bois',
};

const butees = (hauteur: number, z: number): Decor[] =>
  [0.6, -0.6].flatMap<Decor>((x) => [
    { type: 'tige', de: [x, hauteur, z - 0.4], a: [x, hauteur, z + 0.4], rayon: 0.018 },
    { type: 'tige', de: [x, 0, z - 0.38], a: [x, 1.5, z - 0.38], rayon: 0.028, matiere: 'fonte' },
    { type: 'tige', de: [x, 0, z + 0.38], a: [x, 1.5, z + 0.38], rayon: 0.028, matiere: 'fonte' },
  ]);

const depuisLesButees = presser({ ...COUCHE, descendu: -0.09 });
const [, BUTEE_Y, BUTEE_Z] = depuisLesButees(0).bras.main!;

// WHY: le JM press tient des deux : la barre descend vers la gorge, coudes devant, et l'avant-bras
// bascule vers le visage. Ni développé serré ni barre au front, la charge reste sur le triceps.
const jmPress = (part: number): Pose => {
  const pose = installer(PLAT, { pont: 14, omoplates: 6 });
  const angle = melanger(38, 92, part) / EN_DEGRES;
  return {
    ...pose,
    bras: plierLeCoude(pose, {
      bras: [0.12, Math.sin(angle), Math.cos(angle)],
      flexion: selon(part, 122, 92, 48, 5),
      vers: [0, 0.4, -1],
      ecart: 0.21,
      prise: PRONATION,
    }),
  };
};

const SERRE_DECLINE: Developpe = {
  dossier: DECLINE,
  pont: 10,
  ecart: 0.19,
  touche: [0.0, 0.206],
  coudes: [0.5, -0.5, 0.8],
};

function serrePuisAuFront(): Cle[] {
  const pousse = presser(SERRE_DECLINE);
  const pose = installer(DECLINE, { pont: 10, omoplates: 6 });
  const plie = (part: number): Pose => ({
    ...pose,
    bras: plierLeCoude(pose, {
      bras: [-0.04, 1, -0.24],
      flexion: melanger(4, 104, part),
      vers: [0, -0.24, -1],
      ecart: 0.19,
      prise: PRONATION,
    }),
  });
  return [
    {
      duree: 1.1,
      pause: 0.25,
      effort: 'concentrique',
      par: jalonner((p) => plie(1 - p)),
      pose: plie(0),
    },
    {
      duree: 1.6,
      pause: 0.2,
      effort: 'excentrique',
      par: jalonner((p) => pousse(1 - p, false)),
      pose: pousse(0, false),
    },
    {
      duree: 1.2,
      pause: 0.2,
      effort: 'concentrique',
      par: jalonner((p) => pousse(p)),
      pose: pousse(1),
    },
    { duree: 1.8, pause: 0.15, effort: 'excentrique', par: jalonner(plie), pose: plie(1) },
  ];
}

const autourDuMonde = (part: number): Pose => {
  const pose = installer(PLAT, { pont: 14, omoplates: 4 });
  return {
    ...pose,
    bras: {
      ...enArc({
        elevation: melanger(14, 168, part),
        plan: 90,
        flexion: 14,
        pli: [0, 0, 1],
        prise: [0, selon(part, 1, 0, -1), 0],
      }),
      avecLeBuste: true,
    },
  };
};

const ECART_PLYO = 0.33;
const PLANCHE_HAUTE = EN_APPUI_BRAS_TENDUS;
const MAIN_AU_SOL = 0.045;

const enLAir = (montee: number, ecart = ECART_PLYO): Pose => {
  const { bassin, penche = 0 } = PLANCHE_HAUTE;
  return {
    ...PLANCHE_HAUTE,
    bassin: [0, bassin[1] + montee * 0.55, bassin[2]],
    penche: penche - montee * 32,
    bras: {
      main: [ecart, MAIN_AU_SOL + montee, 0.48],
      coude: [0.7, 0, -1],
      paume: [0, -0.35 * Math.min(1, montee * 20), 1],
    },
  };
};

const POMPE_PLYO = pomper({ ecart: ECART_PLYO });
const [{ pose: EN_BAS }, { pose: BRAS_TENDUS_AU_SOL }] = POMPE_PLYO.cles;
const DESCENTE = POMPE_PLYO.cles[0].par;
const REMONTEE = POMPE_PLYO.cles[1].par!;

const MAIN_AU_DESSUS_DES_CAISSES = 0.2;
const surDesCaisses = pomper({ ecart: 0.5, mains: MAIN_AU_DESSUS_DES_CAISSES, bas: 0.24 });
const caisses = (ecart: number, hauteur: number): Decor[] =>
  [ecart, -ecart].map((x) => ({
    type: 'caisson',
    lieu: [x, hauteur / 2, 0.5],
    taille: [0.3, hauteur, 0.4],
  }));

const PORTEE_DU_BRAS_TENDU = BRAS_JUSQU_A_LA_PAUME - 0.004;

// WHY: les deux mains restent clouées, le corps glisse vers l'une d'elles. L'autre bras se tend et
// fixe de combien on peut glisser : au-delà, la main lointaine décollerait.
function versUneMain(ecart: number, hauteurEnBas: number, prise: Triplet = [0.4, 0, 1]) {
  return (part: number, sens: 1 | -1 = 1): Pose => {
    const epauleEnHaut = MAIN_AU_SOL + Math.sqrt(PORTEE_DU_BRAS_TENDU ** 2 - (ecart - 0.262) ** 2);
    const epaule = melanger(epauleEnHaut, hauteurEnBas, part);
    const chute = epaule - MAIN_AU_SOL;
    const versLaMain = Math.sqrt(PORTEE_DU_BRAS_TENDU ** 2 - chute ** 2);
    const decalage = sens * Math.max(0, versLaMain + 0.262 - ecart) * 0.98 * part;
    const corps = enPlanche(epaule, { ecart, avance: 0.06 * part });
    const pied = corps.jambe.pied!;
    return {
      ...corps,
      bassin: [decalage * 0.75, corps.bassin[1], corps.bassin[2]],
      lacet: decalage * 24,
      omoplates: melanger(-8, 6, part),
      tete: -16,
      jambe: { ...corps.jambe, pied: [0.2, 0, pied[2]] },
      bras: { main: [ecart, MAIN_AU_SOL, 0.48], coude: [0.8, 0.5, -0.7], paume: prise },
    };
  };
}
const ARCHER = versUneMain(0.58, 0.25, [0.8, 0, 0.7]);
const D_UNE_MAIN_A_L_AUTRE = versUneMain(0.44, 0.26);

const PIEDS_ECARTES = 0.32;
const dUneSeuleMain = (): Geste => {
  const geste = pomper({
    ecart: 0.2,
    bas: 0.25,
    corps: (epaule) => {
      const corps = enPlanche(epaule, { ecart: 0.2, avance: 0.045 });
      return {
        ...corps,
        torsion: -6,
        jambe: { ...corps.jambe, pied: [PIEDS_ECARTES, 0, corps.jambe.pied![2]] },
      };
    },
  });
  return parLaDescente(dUnSeulBras(geste, MAIN_DANS_LE_DOS, { azimut: 48 }));
};

const POMPE = pomper();
// WHY: la main d'appui et les pieds ne bougent pas : c'est le corps, d'une pièce, qui roule autour de
// son axe jusqu'à empiler les épaules au-dessus de la main. Le bassin se déporte donc vers elle.
const MAIN_D_APPUI: Triplet = [0.35, MAIN_AU_SOL, 0.47];
const versLeFlanc = (): Geste => {
  const [bas, haut] = POMPE.cles;
  const cheville = -0.74;
  const tourne = (part: number): Pose => {
    if (part === 0) return haut.pose;
    const roule = 90 * part;
    const pied = melanger(0.175, 0.17, part);
    const pente = melanger(90 - haut.pose.penche!, 29.5, part) / EN_DEGRES;
    const deport = -0.33 * part;
    const long = JAMBE + HANCHE_EPAULE;
    const lacet = Math.asin(deport / (long * Math.cos(pente)));
    const surLAxe = (distance: number): Triplet => [
      distance * Math.cos(pente) * Math.sin(lacet),
      pied + distance * Math.sin(pente),
      cheville + distance * Math.cos(pente) * Math.cos(lacet),
    ];
    const buste = surLAxe(long);
    const [cos, sin] = [Math.cos(roule / EN_DEGRES), Math.sin(roule / EN_DEGRES)];
    const epaule: Triplet = [
      buste[0] + 0.26 * cos,
      buste[1] + 0.26 * sin * Math.cos(pente),
      buste[2] - 0.26 * sin * Math.sin(pente),
    ];
    const leve = 175 * part;
    const axe: Triplet = [Math.sin(leve / EN_DEGRES), -Math.cos(leve / EN_DEGRES), 0.05];
    const jambe: Jambe = {
      cuisse: [0, -1, 0],
      tibia: [0, -1, 0],
      genou: [0, 0, 1],
      pointe: [0, melanger(-0.25, 0.15, part), 1],
      avecLeBassin: true,
    };
    return {
      bassin: surLAxe(JAMBE),
      penche: 90 - pente * EN_DEGRES,
      lacet: lacet * EN_DEGRES,
      roule,
      tete: melanger(-18, 0, part),
      bras: {
        main: brasTendu(epaule, axe, PORTEE_DU_BRAS_TENDU),
        coude: [0.7, 0.4, -0.6],
        tendue: true,
        pronation: melanger(170, 90, part),
      },
      brasDroit: { main: MAIN_D_APPUI, coude: [0.5, 0.2, -1], paume: [0.2, 0, 1] },
      jambe,
    };
  };
  return {
    azimut: 40,
    cles: [
      {
        duree: 0.8,
        pause: 0.1,
        effort: 'passage',
        par: jalonner((part) => tourne(1 - part), 5),
        pose: tourne(0),
      },
      { ...bas, duree: 1.5, pause: 0.15, effort: 'excentrique' },
      { ...haut, duree: 0.9, pause: 0.05, effort: 'concentrique' },
      { duree: 0.9, pause: 0.7, effort: 'tenue', par: jalonner(tourne, 5), pose: tourne(1) },
    ],
  };
};

const BALLON_SOUS_LES_PIEDS = 0.52;
const surLeBallon = pomper({
  pieds: BALLON_SOUS_LES_PIEDS,
  ecart: 0.4,
  decor: [
    {
      type: 'boule',
      lieu: [0, BALLON_SOUS_LES_PIEDS / 2, -0.7],
      rayon: 0.26,
      matiere: 'caoutchouc',
    },
  ],
});

const pousserLeSol = (): Geste => {
  const [bas, haut] = POMPE.cles;
  const { bassin, penche = 0 } = haut.pose;
  const arrondi: Pose = {
    ...haut.pose,
    bassin: [0, bassin[1] + 0.012, bassin[2]],
    penche: penche - 5,
    dos: 13,
    omoplates: -24,
    tete: -8,
  };
  return {
    azimut: 62,
    cles: [
      haut,
      { ...bas, effort: 'excentrique' },
      { ...haut, pause: 0.1, effort: 'concentrique' },
      { duree: 0.7, pause: 0.9, effort: 'tenue', pose: arrondi },
    ],
  };
};

const surUneBarre = (ecart: number, prise: Triplet): Geste =>
  parLaDescente(
    surChaquePose(
      pomper({ mains: 0.75, ecart, bas: 0.26 }),
      (pose) => ({
        ...pose,
        bras: { main: [ecart, 0.77, 0.62], coude: [2 * ecart, 0.35, -1], prise },
      }),
      {
        porte: undefined,
        decor: [{ type: 'barreFixe', hauteur: 0.77, z: 0.62, largeur: 1.5 }],
      },
    ),
  );

const pousserUnBras = (geste: Geste, autre: Bras, reste: Partial<Geste> = {}): Geste =>
  dUnSeulBras(geste, autre, reste);

const POIGNEE_AU_REPOS: Bras = {
  main: [0.36, 1.22, 0.2],
  coude: [1, -0.5, -0.4],
  avecLeBuste: true,
  prise: PRONATION,
};

const serrerLesDisques = (part: number): Pose => ({
  ...DEBOUT_GAINE,
  omoplates: melanger(4, -10, part),
  bras: {
    main: [0.022, 1.32, melanger(0.235, 0.53, part)],
    coude: [1, melanger(-0.5, -0.9, part), -0.2],
    avecLeBuste: true,
    paume: [0, 0.02, 1],
  },
});
const DISQUES_ENTRE_LES_PAUMES: Decor[] = [0.012, -0.012].map((x) => ({
  type: 'tige',
  de: { os: 'mains', ecart: [x - 0.009, 0, 0.11] },
  a: { os: 'mains', ecart: [x + 0.009, 0, 0.11] },
  rayon: 0.1,
  matiere: 'fonte',
}));

const HANCHE_EPAULE = 0.53;
const JAMBE = 0.829;

// WHY: les coudes se décollent ensemble et la main reste clouée. L'épaule monte sur l'arc du bras,
// les hanches suivent la droite épaule-cheville : pas de fesses en l'air.
const seHisser = (part: number): Pose => {
  const main: Triplet = [0.24, MAIN_AU_SOL, PLANCHE_SUR_LES_COUDES.bras.main![2] - 0.05];
  const appui = surLesOrteils(-1.058, melanger(75, 92, part));
  const corps = (hauteur: number): Omit<Pose, 'bras'> => {
    const pente = Math.asin((hauteur - appui.cheville.y) / (JAMBE + HANCHE_EPAULE));
    return {
      bassin: [
        0,
        appui.cheville.y + JAMBE * Math.sin(pente),
        appui.cheville.z + JAMBE * Math.cos(pente),
      ],
      penche: 90 - pente * EN_DEGRES,
      omoplates: melanger(0, -8, part),
      tete: -14,
      jambe: appui.jambe,
    };
  };
  const bas = lEpaule(PLANCHE_SUR_LES_COUDES)[1];
  const haut = resoudre(
    (hauteur) => {
      const epaule = lEpaule(corps(hauteur));
      return PORTEE_DU_BRAS_TENDU - Math.hypot(...epaule.map((axe, rang) => axe - main[rang]));
    },
    bas,
    0.7,
  );
  return {
    ...corps(melanger(bas, haut, part)),
    bras: { main, coude: [0.35, -0.2, -1], paume: [0, 0, 1] },
  };
};

// WHY: les coudes s'ouvrent vers l'extérieur et ne bougent presque plus. Les haltères basculent vers
// le sternum, pouces vers le bas : l'avant-bras finit à plat, la charge posée sur la poitrine.
const leveeAuTate = (part: number): Pose => {
  const coudes = melanger(42, 14, part) / EN_DEGRES;
  return {
    ...installer(PLAT, { pont: 12, omoplates: 6 }),
    bras: {
      bras: [Math.sin(coudes), Math.cos(coudes), 0.12],
      avant: [selon(part, -1, -0.95, -0.5, 0.02), selon(part, 0.02, 0.5, 0.9, 1), 0.04],
      coude: [1, 0, 0.2],
      prise: [selon(part, -0.1, -0.6, -1, -1), selon(part, -1, -0.7, -0.2, 0), 0],
    },
  };
};

const PRISE_SERREE_SUR_L_HALTERE = 0.045;

const auxSangles = (tenue: Parameters<typeof tenirLaSangle>[3], de: number, reste = {}): Geste => ({
  porte: 'jointes',
  azimut: 66,
  ancre: ACCROCHE_AU_DESSUS,
  cles: repeter(tenirLaSangle(ACCROCHE_AU_DESSUS, incline, de, tenue), DESCENDRE),
  ...reste,
});

const JAMBE_EN_L_AIR = (pose: Pose): Pose => ({
  ...pose,
  jambeDroite: {
    cuisse: [
      0.02,
      -Math.cos((pose.penche! + 14) / EN_DEGRES),
      -Math.sin((pose.penche! + 14) / EN_DEGRES),
    ],
    tibia: [
      0,
      -Math.cos((pose.penche! + 24) / EN_DEGRES),
      -Math.sin((pose.penche! + 24) / EN_DEGRES),
    ],
    genou: [0, 0, 1],
  },
});

const pompeEtEcarte = (): Geste => {
  const pompe = tenirLaSangle(ACCROCHE_AU_DESSUS, incline, 44, pompeAuxSangles);
  const ouvre = tenirLaSangle(ACCROCHE_AU_DESSUS, incline, 44, ecarteAuxSangles);
  const horloge = (part: number): Pose => {
    const pose = pompe(part * 0.92);
    return { ...pose, brasDroit: ouvre(part * 0.92).bras };
  };
  return unCotePuisLAutre({
    porte: 'jointes',
    azimut: 40,
    ancre: ACCROCHE_AU_DESSUS,
    cles: repeter(horloge, DESCENDRE),
  });
};

const CADRE_DES_JAMBES: Partial<Record<'croisee' | 'pliee', Jambe>> = {
  croisee: { cuisse: [-0.42, 0.06, 1], tibia: [-0.3, 0.02, 1], pointe: [-0.3, 0.9, 0.4] },
  pliee: { pied: [0.02, 0, 0.42], genou: [-0.5, 1, 0.3] },
};
const JAMBE_AU_SOL: Jambe = { cuisse: [0.1, 0.02, 1], tibia: [0.05, 0, 1], pointe: [0.1, 1, 0.3] };

const auSolUnBras = (jambe?: Jambe, jambeDroite?: Jambe, torsion = 0, reste = {}): Geste => {
  const geste = POUSSEE.developpeAuSolHalteres;
  return parLaDescente(
    dUnSeulBras(
      surChaquePose(geste, (pose) => ({
        ...pose,
        torsion,
        ...(jambe && { jambe, jambeDroite: jambeDroite ?? jambe }),
      })),
      BRAS_EN_CROIX_AU_SOL,
      reste,
    ),
  );
};

const DEPART_INCLINE: Triplet = [0.4, 1.37, 0.2];
const machineInclinee = (): Geste => ({
  porte: 'mains',
  pivot: [0.57, 1.95, -0.3],
  leviers: { forme: 'sagittal', colonne: -0.7 },
  azimut: 56,
  decor: dessiner(ASSISE_DROITE),
  cles: pousserDevant({
    pose: ASSIS_ADOSSE,
    depart: DEPART_INCLINE,
    arrivee: [0.27, 1.64, 0.54],
  }),
});
const LEVIER_COUCHE: Dossier = { ...PLAT, penche: 85 };

export const PRESSIONS = differer({
  developpeCoucheChaines: () => avecDecor(parLaDescente(BANCS.developpeCouche), ...CHAINES),
  developpeCoucheBandesInversees: () =>
    avecDecor(parLaDescente(BANCS.developpeCouche), ...bandesDepuis(2.2, BUTEE_Z)),
  developpeSurPlanches: () => ({
    ...surLeBanc(COUCHE, { decor: [...dessiner(PLAT), PLANCHES] }),
    cles: parLaDescente({ cles: enPoussant(arreterPlusHaut, { enBas: 0.6 }) }).cles,
  }),
  developpeDepuisLesButees: () => ({
    ...surLeBanc(COUCHE, {
      decor: [...dessiner(PLAT), ...butees(BUTEE_Y - 0.034, BUTEE_Z)],
      disques: PETITS_DISQUES,
    }),
    cles: enPoussant(depuisLesButees, { enBas: 0.9, effortAller: 'explosif' }),
  }),
  developpeInverse: () =>
    surLeBanc(
      {
        pont: 20,
        ecart: 0.27,
        touche: [-0.05, 0.2],
        coudes: [0.4, -0.5, 0.9],
        prise: SUPINATION,
        priseEnBas: SUPINATION,
      },
      { pourLaStatue: selonLaBarre(COUCHE_EN_SUPINATION, PLAT) },
    ),
  developpeJm: () =>
    parLaDescente({
      porte: 'mains',
      azimut: 68,
      disques: 0.13,
      decor: dessiner(PLAT),
      cles: repeter(jmPress, { ...POUSSER, retour: 1.9 }),
    }),
  serrePuisBarreAuFront: () => ({
    porte: 'mains',
    azimut: 68,
    disques: 0.13,
    decor: dessiner(DECLINE),
    cles: serrePuisAuFront(),
  }),
  developpePoigneesBandes: () =>
    surLeBanc(
      {
        pont: 18,
        ecart: [0.43, 0.26],
        touche: [0.02, 0.2],
        crochet: 0.6,
      },
      { ancre: [0.17, 0.1, -0.42] },
    ),
  developpeCoucheUnBras: () =>
    parLaDescente(dUnSeulBras(BANCS.developpeCoucheHalteres, MAIN_SUR_LE_VENTRE)),
  developpeAuSolUnBras: () => auSolUnBras(),
  developpeAuSolJambeCroisee: () =>
    auSolUnBras(CADRE_DES_JAMBES.croisee, JAMBE_AU_SOL, 0, {
      azimut: 48,
    }),
  developpeAuSolGenouRentre: () =>
    auSolUnBras(CADRE_DES_JAMBES.pliee, JAMBE_AU_SOL, -6, { azimut: 48 }),
  developpeAuSolAlterne: () => enAlternance(parLaDescente(POUSSEE.developpeAuSolHalteres)),
  developpeAuSolBarreUnBras: () =>
    parLaDescente(
      dUnSeulBras(
        {
          porte: 'mains',
          azimut: 38,
          disques: PETITS_DISQUES,
          cles: enPoussant(
            presser({
              dossier: AU_SOL,
              pont: 6,
              ecart: [0.36, 0.27],
              touche: [0.0, 0.2],
              descendu: -0.075,
              coudes: [0.5, -0.4, 0.8],
              prise: PAUMES_FACE_A_FACE,
            }),
            { enBas: 0.5 },
          ),
        },
        BRAS_EN_CROIX_AU_SOL,
      ),
    ),
  developpePoulieUnBras: () =>
    pousserUnBras(POUSSEE.developpePoulie, MAIN_LIBRE, {
      porte: 'mains',
      ancre: [0.4, 1.28, -0.95],
      ancreUnique: true,
    }),
  developpePoulieVersLeBas: () => ({
    porte: 'jointes',
    azimut: 46,
    ancre: [0.8, 1.9, -0.6],
    decor: dessiner(ASSISE_DROITE),
    cles: pousserDevant({
      pose: ASSIS_ADOSSE,
      depart: [0.42, 1.28, 0.19],
      arrivee: [0.12, 1.08, 0.53],
    }),
  }),
  developpeMachineInclineUnBras: () =>
    pousserUnBras(machineInclinee(), { ...POIGNEE_AU_REPOS, main: DEPART_INCLINE }),
  developpeMachineIncline: () => ({
    ...machineInclinee(),
    pourLaStatue: selonLeDeveloppe(MACHINE_INCLINEE, ASSISE_DROITE, POUSSER),
  }),
  developpeMachineDecline: () => ({
    porte: 'mains',
    pivot: [0.56, 2.02, 0.1],
    azimut: 56,
    decor: dessiner(ASSISE_DROITE),
    cles: pousserDevant({
      pose: ASSIS_ADOSSE,
      depart: [0.42, 1.18, 0.2],
      arrivee: [0.3, 0.98, 0.5],
    }),
  }),
  developpeMachineCouche: () => ({
    porte: 'mains',
    pivot: [0.58, 0.62, -1.3],
    leviers: { forme: 'sagittal' },
    azimut: 62,
    decor: dessiner(LEVIER_COUCHE),
    ...parLaDescente({
      cles: enPoussant(presser({ pont: 18, ecart: [0.44, 0.36], touche: [0.05, 0.215] })),
      pourLaStatue: selonLeDeveloppe(MACHINE_COUCHEE, LEVIER_COUCHE),
    }),
  }),
  ecarteUnBras: () => parLaDescente(dUnSeulBras(ecarte({}), MAIN_SUR_LE_VENTRE)),
  ecarteInclineTourne: () =>
    parLaDescente(
      surChaquePose(ecarte({ dossier: INCLINE }), (pose) => {
        const ferme = Math.max(0, 1 - Math.abs(pose.bras.bras![0]));
        return {
          ...pose,
          bras: { ...pose.bras, pronation: melanger(95, 10, ferme) },
        };
      }),
    ),
  ecarteBandes: () => ({
    porte: 'jointes',
    azimut: 24,
    ancre: [0.12, 1.4, -1],
    cles: croiser({
      penche: 6,
      ouvert: [1, 0.02, -0.02],
      ferme: [0.03, -0.06, 1],
      prise: POUCES_EN_HAUT,
    }),
  }),
  ecartePoulieUnBras: () =>
    pousserUnBras(POUSSEE.ecartePoulie, MAIN_LIBRE, {
      porte: 'mains',
      ancre: [1.05, 1.95, -0.2],
      ancreUnique: true,
    }),
  croixDeFerPoulie: () => ({
    porte: 'jointes',
    azimut: 14,
    ancre: [1.1, 2.0, 0],
    cles: repeter(
      (part) => ({
        ...DEBOUT_GAINE,
        haussement: melanger(2, -8, part),
        bras: enArc({ elevation: melanger(92, 12, part), plan: 78, flexion: 8, prise: PRONATION }),
      }),
      OUVRIR,
    ),
  }),
  autourDuMonde: () => ({
    porte: 'mains',
    azimut: 28,
    decor: dessiner(PLAT),
    cles: repeter(autourDuMonde, { aller: 1.8, retour: 1.8, paliers: 7 }),
  }),
  serrageDeDisques: () => ({
    azimut: 50,
    decor: DISQUES_ENTRE_LES_PAUMES,
    cles: repeter(serrerLesDisques, { ...POUSSER, enHaut: 0.6 }),
  }),
  serrageIsometrique: () => ({
    azimut: 38,
    cles: [
      {
        duree: 1,
        pose: {
          ...DEBOUT_GAINE,
          bras: {
            main: [0.018, 1.34, 0.36],
            coude: [1, -0.25, -0.1],
            avecLeBuste: true,
            paume: [0, 0.35, 1],
          },
        },
      },
    ],
  }),

  pompeUnBras: () => dUneSeuleMain(),
  pompeArcher: () =>
    unCotePuisLAutre({
      azimut: 24,
      cles: parLaDescente({
        cles: repeter((part) => ARCHER(1 - part), { ...POUSSER, retour: 1.7 }),
      }).cles,
    }),
  pompeGlissee: () => ({
    azimut: 24,
    cles: ([1, -1] as const).map((cote) => ({
      duree: 1.6,
      pause: 0.25,
      effort: 'tenue',
      par: jalonner((part) => {
        const glisse = melanger(-cote, cote, part);
        const de = D_UNE_MAIN_A_L_AUTRE(1, 1);
        const vers = Math.sign(glisse) * Math.abs(glisse);
        return {
          ...de,
          bassin: [de.bassin[0] * vers, de.bassin[1] + 0.01 * (1 - Math.abs(vers)), de.bassin[2]],
          lacet: de.lacet! * vers,
        };
      }),
      pose: D_UNE_MAIN_A_L_AUTRE(1, cote),
    })),
  }),
  pompeExplosive: () => ({
    azimut: 62,
    cles: [
      { duree: 0.3, pause: 0.1, effort: 'passage', pose: BRAS_TENDUS_AU_SOL },
      { duree: 1.1, pause: 0.05, effort: 'excentrique', par: DESCENTE, pose: EN_BAS },
      {
        duree: 0.5,
        effort: 'explosif',
        par: REMONTEE.map(({ part, pose }) => ({ part: part * 0.75, pose })),
        pose: enLAir(0.09),
      },
    ],
  }),
  pompeHorloge: () =>
    unCotePuisLAutre({
      azimut: 30,
      cles: [
        { duree: 0.3, pause: 0.15, effort: 'passage', pose: BRAS_TENDUS_AU_SOL },
        { duree: 1, effort: 'excentrique', par: DESCENTE, pose: EN_BAS },
        {
          duree: 0.5,
          effort: 'explosif',
          par: REMONTEE.map(({ part, pose }) => ({ part: part * 0.7, pose })),
          pose: (() => {
            const vol = enLAir(0.09);
            return {
              ...vol,
              bassin: [0.14, vol.bassin[1], vol.bassin[2]],
              lacet: 14,
              bras: { ...vol.bras, main: [0.54, 0.13, 0.44] },
              brasDroit: { ...vol.bras, main: [0.1, 0.13, 0.5] },
            } as Pose;
          })(),
        },
      ],
    }),
  pompeChute: () => ({
    azimut: 50,
    decor: caisses(0.5, MAIN_AU_DESSUS_DES_CAISSES),
    cles: [
      {
        duree: 0.6,
        pause: 0.4,
        effort: 'passage',
        par: [{ part: 0.5, pose: enLAir(0.3, 0.42) }],
        pose: surDesCaisses.cles[1].pose,
      },
      {
        duree: 0.45,
        effort: 'passage',
        par: [{ part: 0.45, pose: enLAir(0.2, 0.36) }],
        pose: enLAir(0.02, 0.28),
      },
      {
        duree: 0.5,
        pause: 0.25,
        effort: 'excentrique',
        pose: surChaquePose(pomper({ ecart: 0.28 }), (pose) => pose).cles[0].pose,
      },
      {
        duree: 0.55,
        effort: 'explosif',
        par: jalonner((part) => pomper({ ecart: 0.28 }).cles[1].par![Math.round(part * 4)].pose, 2),
        pose: enLAir(0.12, 0.3),
      },
    ],
  }),
  pompeSautInclinee: () => ({
    azimut: 55,
    decor: [
      { type: 'caisson', lieu: [0, 0.15, -0.72], taille: [0.6, 0.3, 0.4] },
      ...caisses(0.46, 0.1),
    ],
    cles: (() => {
      const { cles } = pomper({ pieds: 0.3, ecart: 0.24 });
      const surLesMarches = pomper({ pieds: 0.3, mains: 0.1, ecart: 0.44 }).cles;
      const vol = (pose: Pose, ecart: number): Pose => ({
        ...pose,
        bassin: [0, pose.bassin[1] + 0.05, pose.bassin[2]],
        penche: pose.penche! - 5,
        bras: { ...pose.bras, main: [ecart, 0.2, 0.47] },
      });
      return [
        {
          duree: 0.4,
          pause: 0.2,
          effort: 'passage',
          par: [{ part: 0.5, pose: vol(cles[1].pose, 0.36) }],
          pose: cles[1].pose,
        },
        { duree: 0.9, effort: 'excentrique', par: cles[0].par, pose: cles[0].pose },
        {
          duree: 0.5,
          effort: 'explosif',
          par: [{ part: 0.5, pose: cles[1].pose }],
          pose: vol(cles[1].pose, 0.38),
        },
        {
          duree: 0.5,
          pause: 0.25,
          effort: 'excentrique',
          par: [{ part: 0.35, pose: surLesMarches[1].pose }],
          pose: surLesMarches[0].pose,
        },
        {
          duree: 0.55,
          effort: 'explosif',
          par: [{ part: 0.55, pose: surLesMarches[1].pose }],
          pose: vol(surLesMarches[1].pose, 0.36),
        },
      ];
    })(),
  }),
  pompeKettlebell: () =>
    unCotePuisLAutre({
      azimut: 30,
      decor: [
        { type: 'boule', lieu: [0, 0.1, 0.54], rayon: 0.1, matiere: 'fonte' },
        {
          type: 'tige',
          de: [-0.05, 0.21, 0.54],
          a: [0.05, 0.21, 0.54],
          rayon: 0.016,
          matiere: 'fonte',
        },
      ],
      cles: (() => {
        const surLaCloche = (epaule: number, decalage: number, leve = 0): Pose => {
          const corps = enPlanche(epaule, { avance: 0.08 });
          return {
            ...corps,
            bassin: [decalage * 0.7, corps.bassin[1], corps.bassin[2]],
            lacet: decalage * 22,
            roulis: decalage * 14,
            tete: -16,
            jambe: { ...corps.jambe, pied: [0.22, 0, corps.jambe.pied![2]] },
            bras: {
              main: [0.42 + decalage, MAIN_AU_SOL + leve, 0.54],
              coude: [0.8, 0.4, -0.8],
              paume: [0.2, 0, 1],
            },
            brasDroit: { main: [-0.0, 0.25, 0.54], coude: [0.8, 0.4, -0.8], paume: [0, -0.1, 1] },
          };
        };
        const haut: Pose = {
          ...surLaCloche(0.66, 0, 0.18),
          bras: { main: [0.06, 0.27, 0.54], coude: [0.7, 0.2, -1], paume: [0, -0.1, 1] },
          brasDroit: { main: [0.06, 0.27, 0.54], coude: [0.7, 0.2, -1], paume: [0, -0.1, 1] },
        };
        return [
          {
            duree: 0.5,
            effort: 'explosif',
            par: [{ part: 0.55, pose: surLaCloche(0.56, 0.12) }],
            pose: haut,
          },
          {
            duree: 1,
            pause: 0.05,
            effort: 'excentrique',
            par: [{ part: 0.4, pose: surLaCloche(0.56, 0.12) }],
            pose: surLaCloche(0.38, 0.19),
          },
        ];
      })(),
    }),
  pompeVersPlancheLaterale: () => unCotePuisLAutre(versLeFlanc()),
  pompeSurBallon: () => parLaDescente(surLeBallon),
  pompeSerratus: () => pousserLeSol(),
  pompeInclineeLarge: () => surUneBarre(0.5, PRONATION),
  pompeInclineeSerree: () => surUneBarre(0.14, PRONATION),
  pompeInclineeSupination: () => surUneBarre(0.29, SUPINATION),
  pompeSurHaltere: () =>
    parLaDescente(
      surChaquePose(
        pomper({ mains: 0.2, ecart: 0.1, bas: 0.13 }),
        (pose) => ({
          ...pose,
          bras: {
            main: [PRISE_SERREE_SUR_L_HALTERE, 0.245, 0.5],
            coude: [0.45, 0.3, -1],
            paume: [-0.3, -0.2, 1],
          },
        }),
        {
          decor: [
            { type: 'tige', de: [0, 0, 0.5], a: [0, 0.085, 0.5], rayon: 0.085, matiere: 'fonte' },
            { type: 'tige', de: [0, 0.08, 0.5], a: [0, 0.15, 0.5], rayon: 0.017 },
            {
              type: 'tige',
              de: [0, 0.145, 0.5],
              a: [0, 0.225, 0.5],
              rayon: 0.085,
              matiere: 'fonte',
            },
          ],
        },
      ),
    ),
  pompeSuspendueUnBras: () =>
    auxSangles((appui, part) => {
      const tenue = pompeAuxSangles(appui, part);
      return { ...tenue, brasDroit: MAIN_LIBRE };
    }, 50),
  pompeSuspendueUneJambe: () => surChaquePose(auxSangles(pompeAuxSangles, 48), JAMBE_EN_L_AIR),
  pompeSuspendueHorloge: () => pompeEtEcarte(),

  dipsMachine: () => ({
    porte: 'mains',
    pivot: AXE_DE_LA_MACHINE_A_DIPS,
    azimut: 60,
    decor: dessiner(ADOSSE_DROIT),
    cles: repeter((part) => {
      const pose = { ...ASSIS_ADOSSE, haussement: melanger(4, -10, part) };
      const [, y, z] = lEpaule(pose);
      const main: Triplet = [
        0.31,
        melanger(y - 0.3, y - 0.575, part),
        z + melanger(0.1, 0.12, part),
      ];
      return { ...pose, bras: { main, coude: [0.25, 0.3, -1], prise: [0, 0, 1] } };
    }, POUSSER),
    pourLaStatue: selonLeDipALaMachine(DIPS_A_LA_MACHINE, AXE_DE_LA_MACHINE_A_DIPS, POUSSER),
  }),
  dipsDeuxBancs: () => ({
    azimut: 66,
    decor: [
      { type: 'banc', de: [-0.5, 0.4, -0.06], a: [0.5, 0.4, -0.06] },
      { type: 'banc', de: [-0.5, 0.4, 1.02], a: [0.5, 0.4, 1.02] },
      {
        type: 'tige',
        de: { os: 'bassin', ecart: [0, 0.02, 0.25] },
        a: { os: 'bassin', ecart: [0, 0.055, 0.25] },
        rayon: 0.19,
        matiere: 'fonte',
      },
    ],
    cles: parLaDescente(
      surChaquePose(POUSSEE.dipsBanc, (pose) => ({
        ...pose,
        penche: pose.penche! + 3,
        jambe: { pied: [0.1, 0.54, 0.93], talon: -45, genou: [0.05, 1, 0] },
      })),
    ).cles,
  }),
  montesDeCoudes: () => ({
    azimut: 62,
    cles: repeter(seHisser, POUSSER),
  }),
  developpeTate: () =>
    parLaDescente({
      porte: 'mains',
      azimut: 24,
      decor: dessiner(PLAT),
      cles: repeter(leveeAuTate, POUSSER),
    }),
  frappeAuSac: () => ({
    azimut: 60,
    decor: [
      {
        type: 'tige',
        de: { os: 'objet', ecart: [0, -0.55, 0] },
        a: { os: 'objet', ecart: [0, 0.55, 0] },
        rayon: 0.17,
        matiere: 'cuir',
      },
      { type: 'tige', de: { os: 'objet', ecart: [0, 0.55, 0] }, a: [0, 2.7, 0.72], rayon: 0.012 },
    ],
    cles: (() => {
      const pousse = (part: number, sac: number): Pose => {
        const pose = fendu(melanger(4, 14, part), {
          torsion: melanger(28, -26, part),
          bassin: [0, 0.862, melanger(-0.06, 0.03, part)],
          jambe: { pied: [0.14, 0, -0.34], talon: melanger(18, 38, part), genou: [0.1, 0, 1] },
          jambeDroite: { pied: [0.14, 0, 0.22], genou: [0.1, 0, 1] },
        });
        const [x, y, z] = lEpaule(pose);
        return {
          ...pose,
          objet: [0.12, 1.32 + 0.06 * sac, 0.72 + 0.42 * sac],
          vol: 1,
          bras: {
            main: [melanger(0.2, 0.14, part), 1.32, Math.min(0.52, z + 0.5)],
            coude: [0.8, -1, -0.4],
            paume: [0, 1, 0.25],
          },
          brasDroit: {
            main: [0.24, 1.3, 0.14],
            coude: [1, -0.6, -0.4],
            avecLeBuste: true,
            paume: [-0.4, 0.8, 0.4],
          },
        };
      };
      return [
        {
          duree: 1.1,
          pause: 0.25,
          effort: 'excentrique',
          par: [{ part: 0.5, pose: pousse(1, 0.35) }],
          pose: pousse(0, 0),
        },
        {
          duree: 0.4,
          effort: 'explosif',
          par: [{ part: 0.6, pose: pousse(0.75, 0.05) }],
          pose: pousse(1, 0.35),
        },
        { duree: 0.5, effort: 'passage', pose: pousse(1, 1) },
      ];
    })(),
  }),
});
