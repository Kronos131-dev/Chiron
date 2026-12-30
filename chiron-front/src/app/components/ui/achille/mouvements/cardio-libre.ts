import { TRAVAIL_DE_CINDY } from '../../../../shared/statue';
import { differer } from '../differe';
import { Cle, Decor, MouvementCompte } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { jalonner, surLesPieds } from './appuis';
import { Instant, TOUR, auFilDuTour, surUnCycle } from './cardio';
import {
  MAINS_SUR_LES_MONTANTS_DU_TRAINEAU,
  POTEAUX_DU_TRAINEAU,
  TRAINEAU_A_POUSSER,
} from './charges-lourdes';
import { brasQuiCourent } from './course';
import { enMarchant } from './elans';
import { BRAS_AU_CIEL, BRAS_LANCES, BRAS_PRETS, BRAS_RELACHES, flechiSurDeuxPieds } from './envol';
import { SANS_CHARGE, accroupir } from './jambes';
import { BARRE_FIXE, POUCES_EN_HAUT, SUPINATION } from './membres';
import { debout, surLeBuste } from './postures';
import { EN_APPUI_BRAS_TENDUS, POITRINE_AU_SOL, enPompe } from './poussee';
import { seHisser } from './tirage';
import { ACCROUPI_MAINS_AU_SOL, PIEDS_QUI_VOLENT } from './tronc';

const HAUTEUR_DES_VAGUES = 0.21;
const ANCRE_DES_CORDES: Triplet = [0.07, 0.03, 3.1];

// WHY: la vague naît des hanches et des épaules, pas des poignets. Le bassin rebondit à peine, les
// genoux absorbent, et chaque bras claque quand l'autre se lève.
const battreLesCordes = (): Cle[] =>
  surUnCycle((phase) => {
    const angle = TOUR * phase;
    const appui = surLesPieds({ ecart: 0.24, ouverture: 16, tibia: 24, cuisse: 50 });
    const [x, y, z] = appui.bassin;
    const main = (haut: number): Bras => ({
      main: [0.17, 0.83 + HAUTEUR_DES_VAGUES * haut, 0.43 + 0.05 * haut],
      coude: [0.7, -0.8, -0.8],
      prise: [-0.25, 0.8, 0.55],
    });
    return {
      ...appui,
      bassin: [x, y + 0.012 * Math.cos(2 * angle), z],
      penche: 30 + 2 * Math.cos(2 * angle),
      dos: -4,
      tete: -14,
      torsion: 5 * Math.cos(angle),
      bras: main(Math.cos(angle)),
      brasDroit: main(-Math.cos(angle)),
      objet: [0, 1, 0],
      vol: 1,
      bascule: 360 * phase,
    };
  }, 0.62);

const REBOND = auFilDuTour([
  [0, 0.885, 12],
  [0.16, 0.905, 16],
  [0.3, 0.955, 32],
  [0.5, 1.008, 40],
  [0.7, 0.955, 30],
  [0.86, 0.9, 14],
]);
const ENVOL_DU_SAUT = { depart: 0.3, retour: 0.7, hauteur: 0.055 };
const RAYON_DE_LA_CORDE = 1.0;

// WHY: la corde passe sous les pieds au sommet du saut, une demi-boucle après être passée au-dessus de
// la tête. Coudes au corps, seuls les poignets dessinent un petit cercle.
const sauterALaCorde = (): Cle[] =>
  surUnCycle((phase) => {
    const [haut, talon] = REBOND(phase);
    const { depart, retour, hauteur } = ENVOL_DU_SAUT;
    const part = (phase - depart) / (retour - depart);
    const envol = part > 0 && part < 1 ? 4 * hauteur * part * (1 - part) : 0;
    const angle = TOUR * phase;
    return {
      bassin: [0, haut, 0],
      penche: 3,
      tete: -2,
      bras: {
        main: [0.36, 1.03 + 0.022 * Math.cos(angle), 0.13 + 0.022 * Math.sin(angle)],
        coude: [0.25, -0.7, -1],
        prise: SUPINATION,
      },
      jambe: { pied: [0.075, envol, 0], talon, genou: [0.08, 0, 1] },
      objet: [0, 1, 0],
      vol: 1,
      bascule: 360 * phase,
    };
  }, 0.56);

const FOULEE_DU_SPRINT = auFilDuTour([
  [0, 0, -0.34, 30],
  [0.2, 0, -0.62, 32],
  [0.4, 0, -0.92, 46],
  [0.54, 0.0, -1.06, 62],
  [0.66, 0.19, -0.98, 82],
  [0.8, 0.31, -0.6, 62],
  [0.92, 0.17, -0.33, 34],
]);

const pousserEnSprint = (): Cle[] =>
  surUnCycle(
    (phase) => {
      const jambe = (instant: number): Jambe => {
        const [y, z, talon] = FOULEE_DU_SPRINT(instant);
        return { pied: [0.1, Math.max(0, y), z], talon, genou: [0.1, 0.1, 1] };
      };
      return {
        bassin: [0, 0.755 + 0.012 * Math.cos(2 * TOUR * (phase - 0.05)), -0.33],
        penche: 48,
        dos: -3,
        tete: -26,
        omoplates: -6,
        torsion: 3 * Math.sin(TOUR * phase),
        bras: {
          main: [
            POTEAUX_DU_TRAINEAU.x,
            MAINS_SUR_LES_MONTANTS_DU_TRAINEAU + 0.06,
            POTEAUX_DU_TRAINEAU.z,
          ],
          coude: [0.8, -0.6, 0],
          prise: POUCES_EN_HAUT,
        },
        jambe: jambe(phase),
        jambeDroite: jambe(phase + 0.5),
      };
    },
    0.54,
    14,
  );

const SEMELLE_DES_PATINS = 0.085;
const POUSSEE_DU_PATIN: Instant[] = [
  [0, 0.07, 0.005, 0.02, 2, 2],
  [0.2, 0.11, 0, 0.01, 0, 4],
  [0.38, 0.17, 0, -0.02, 0, 10],
  [0.54, 0.36, 0, -0.07, 2, 18],
  [0.66, 0.56, 0.005, -0.14, 6, 20],
  [0.75, 0.52, 0.06, -0.3, 22, 14],
  [0.85, 0.24, 0.13, -0.42, 46, 6],
  [0.94, 0.09, 0.07, -0.18, 22, 2],
];
const patin = auFilDuTour(POUSSEE_DU_PATIN);
const BRAS_DU_PATINEUR: [Bras, Bras] = [
  { bras: [0.42, -0.55, -0.9], avant: [0.3, -0.6, -0.6], pronation: 90 },
  { bras: [0.1, -0.55, 0.85], avant: [-0.5, 0.35, 0.8], pronation: 90 },
];

// WHY: un patin ne pousse pas vers l'arrière, il glisserait. La jambe s'ouvre sur le côté pendant que
// tout le poids passe sur l'autre pied, qui se pose sous le corps.
const patiner = (): Cle[] =>
  surUnCycle(
    (phase) => {
      const jambe = (instant: number): Jambe => {
        const [x, y, z, talon, ouverture] = patin(instant);
        return {
          pied: [x, SEMELLE_DES_PATINS + Math.max(0, y), z],
          talon,
          ouverture,
          genou: [0.12, 0, 1],
        };
      };
      const balance = Math.cos(TOUR * (phase - 0.17));
      return {
        bassin: [0.1 * balance, 0.785 + 0.012 * Math.cos(2 * TOUR * (phase - 0.6)), -0.1],
        penche: 40,
        dos: 6,
        tete: -26,
        roulis: 3 * balance,
        torsion: -6 * Math.sin(TOUR * (phase - 0.4)),
        ...brasQuiCourent(phase - 0.4, 1, BRAS_DU_PATINEUR),
        jambe: jambe(phase),
        jambeDroite: jambe(phase + 0.5),
      };
    },
    1.5,
    16,
  );

const PATINS: Decor[] = (['piedG', 'piedD'] as const).flatMap((os): Decor[] => [
  {
    type: 'caisson',
    lieu: { os, ecart: [0, -0.098, 0.055], tourne: true },
    taille: [0.07, 0.016, 0.27],
    matiere: 'cuir',
  },
  {
    type: 'caisson',
    lieu: { os, ecart: [0, -0.12, 0.055], tourne: true },
    taille: [0.026, 0.034, 0.25],
    matiere: 'acier',
  },
  ...[-0.05, 0.02, 0.09, 0.16].map(
    (z): Decor => ({
      type: 'tige',
      de: { os, ecart: [-0.013, -0.137, z], tourne: true },
      a: { os, ecart: [0.013, -0.137, z], tourne: true },
      rayon: 0.034,
      matiere: 'cuir',
    }),
  ),
]);

const auBaton = (y: number, z: number, penche: number): Bras => ({
  main: [0.27, y, z],
  coude: [0.35, -0.6, -1],
  prise: [0, 1, penche],
});
const BATON_PLANTE = auBaton(1.08, 0.38, 0.2);
const BATON_QUI_POUSSE = auBaton(1.03, 0.24, 0.4);
const BATON_QUI_FINIT = auBaton(1.0, 0.07, 0.6);
const BATON_QUI_REVIENT = auBaton(1.05, 0.22, 0.4);

const SAC_A_DOS: Decor[] = [
  {
    type: 'caisson',
    lieu: { os: 'thorax', ecart: [0, 0.06, -0.228], tourne: true },
    taille: [0.31, 0.46, 0.17],
    matiere: 'toile',
  },
  {
    type: 'caisson',
    lieu: { os: 'thorax', ecart: [0, 0.0, -0.338], tourne: true },
    taille: [0.24, 0.24, 0.07],
    matiere: 'cuir',
  },
  {
    type: 'tige',
    de: { os: 'thorax', ecart: [-0.17, 0.33, -0.24], tourne: true },
    a: { os: 'thorax', ecart: [0.17, 0.33, -0.24], tourne: true },
    rayon: 0.062,
    matiere: 'cuir',
  },
  ...[-1, 1].flatMap((cote): Decor[] =>
    (
      [
        [
          [0.11, 0.25, -0.17],
          [0.125, 0.285, -0.04],
        ],
        [
          [0.125, 0.285, -0.04],
          [0.13, 0.25, 0.12],
        ],
        [
          [0.13, 0.25, 0.12],
          [0.145, 0.12, 0.205],
        ],
        [
          [0.145, 0.12, 0.205],
          [0.205, -0.03, 0.13],
        ],
      ] as [Triplet, Triplet][]
    ).map(
      ([de, a]): Decor => ({
        type: 'tige',
        de: { os: 'thorax', ecart: [cote * de[0], de[1], de[2]], tourne: true },
        a: { os: 'thorax', ecart: [cote * a[0], a[1], a[2]], tourne: true },
        rayon: 0.014,
        matiere: 'cuir',
      }),
    ),
  ),
];

// WHY: le bâton se plante avec le pied opposé et reste au sol aussi longtemps que lui. Sa pointe est donc
// accrochée à ce pied : les deux reculent ensemble pendant que le corps avance.
const BATONS: Decor[] = ([1, -1] as const).flatMap((cote): Decor[] => {
  const [main, pied] = cote > 0 ? ['mainG', 'piedD'] : ['mainD', 'piedG'];
  const pointe = (haut: number) => ({
    os: pied,
    ecart: [cote * 0.38, haut - 0.083, haut * 0.4 - 0.1] as Triplet,
  });
  return [
    { type: 'tige', de: pointe(0), a: { os: main }, rayon: 0.0075, matiere: 'acier' },
    { type: 'tige', de: pointe(0.05), a: pointe(0.056), rayon: 0.034, matiere: 'cuir' },
    {
      type: 'tige',
      de: { os: main, ecart: [cote * -0.06, 0, 0], tourne: true },
      a: { os: main, ecart: [cote * 0.075, 0, 0], tourne: true },
      rayon: 0.015,
      matiere: 'cuir',
    },
  ];
});

const randonner = (): Cle[] =>
  enMarchant({
    duree: 0.62,
    reste: (cote, enDouble) => {
      const [suivant, oppose] = enDouble
        ? [BATON_QUI_FINIT, BATON_PLANTE]
        : [BATON_QUI_REVIENT, BATON_QUI_POUSSE];
      return {
        penche: 9,
        tete: -6,
        ...(cote > 0 ? { bras: suivant, brasDroit: oppose } : { bras: oppose, brasDroit: suivant }),
      };
    },
  });

const CIBLE = { y: 1.5, z: 0.72 };
const enGarde = (main: Triplet): Bras => ({
  ...surLeBuste(main, [0.5, -1, 0.12]),
  pronation: 80,
});
const POING_AVANT_EN_GARDE = enGarde([0.09, 1.56, 0.31]);
const POING_ARRIERE_EN_GARDE = enGarde([0.09, 1.55, 0.27]);
const PIED_AVANT: Jambe = { pied: [0.1, 0, 0.23], ouverture: -18, genou: [0, 0, 1] };
const PIED_ARRIERE: Jambe = {
  pied: [0.17, 0, -0.33],
  ouverture: 42,
  talon: 16,
  genou: [0.7, 0, 1],
};

const EN_GARDE: Pose = {
  bassin: [0, 0.815, -0.04],
  lacet: -36,
  penche: 5,
  dos: 6,
  torsion: -6,
  tete: 8,
  regard: 34,
  bras: POING_AVANT_EN_GARDE,
  brasDroit: POING_ARRIERE_EN_GARDE,
  jambe: PIED_AVANT,
  jambeDroite: PIED_ARRIERE,
};
const DIRECT_AVANT: Pose = {
  ...EN_GARDE,
  bassin: [0, 0.8, 0.04],
  torsion: -24,
  regard: 50,
  bras: { main: [0.03, CIBLE.y, CIBLE.z + 0.03], coude: [0.8, -1, 0], pronation: 160 },
};
const DIRECT_ARRIERE: Pose = {
  ...EN_GARDE,
  bassin: [0.02, 0.795, 0.06],
  lacet: 6,
  torsion: 26,
  regard: -28,
  brasDroit: {
    main: [-0.02, CIBLE.y - 0.02, CIBLE.z + 0.07],
    coude: [0.8, -1, 0],
    pronation: 160,
  },
  jambeDroite: { pied: [0.17, 0, -0.33], ouverture: 6, talon: 36, genou: [0.2, 0, 1] },
};
const CROCHET_AVANT: Pose = {
  ...EN_GARDE,
  bassin: [-0.01, 0.8, 0.01],
  lacet: -58,
  torsion: -20,
  regard: 66,
  bras: { ...surLeBuste([0.02, 1.47, 0.36], [1, 0.12, 0.35]), pronation: 100 },
  jambe: { pied: [0.1, 0, 0.23], ouverture: -52, talon: 24, genou: [-0.4, 0, 1] },
};
const ESQUIVE: Pose = {
  ...EN_GARDE,
  bassin: [-0.05, 0.72, -0.02],
  penche: 16,
  dos: 14,
  torsion: 10,
  regard: 22,
  tete: -4,
};

const boxerDansLeVide = (): Cle[] => [
  { duree: 0.32, pose: EN_GARDE },
  { duree: 0.15, pose: DIRECT_AVANT },
  { duree: 0.18, pose: EN_GARDE },
  { duree: 0.15, pose: DIRECT_AVANT },
  { duree: 0.2, pose: DIRECT_ARRIERE },
  { duree: 0.24, pose: CROCHET_AVANT },
  { duree: 0.24, pose: EN_GARDE },
  { duree: 0.26, pose: ESQUIVE },
  { duree: 0.24, pose: { ...EN_GARDE, bassin: [0.02, 0.835, -0.04] } },
];

const GROUPER: Omit<Cle, 'pose'> = {
  duree: 0.4,
  effort: 'explosif',
  par: [{ part: 0.5, pose: PIEDS_QUI_VOLENT }],
};

const sAccroupirEtTendre = (): Cle[] => [
  { duree: 0.6, pause: 0.25, effort: 'concentrique', pose: debout({ bras: BRAS_RELACHES }) },
  { duree: 0.55, effort: 'excentrique', pose: ACCROUPI_MAINS_AU_SOL },
  { ...GROUPER, pause: 0.15, pose: EN_APPUI_BRAS_TENDUS },
  { ...GROUPER, pose: ACCROUPI_MAINS_AU_SOL },
];

const ACCROUPI_ENTRE_LES_GENOUX: Pose = {
  ...ACCROUPI_MAINS_AU_SOL,
  jambe: { ...ACCROUPI_MAINS_AU_SOL.jambe, genou: [1.2, 0, 1] },
};
const MAINS_QUI_QUITTENT_LE_SOL: Pose = {
  ...ACCROUPI_ENTRE_LES_GENOUX,
  bassin: [0, 0.43, -0.07],
  penche: 66,
  bras: { ...ACCROUPI_MAINS_AU_SOL.bras, main: [0.27, 0.2, 0.42] },
};
const unePompe = enPompe();
const uneTraction = seHisser({ ecart: 0.42 });
const sousLaParallele = accroupir(SANS_CHARGE);

// WHY: au squat sans charge les bras sont le contrepoids : ils montent devant à mesure que les hanches
// reculent, et redescendent le long du corps debout.
const unSquat = (part: number): Pose => {
  const lever = ((8 + 80 * part) * Math.PI) / 180;
  const sens: Triplet = [0.1, -Math.cos(lever), Math.sin(lever)];
  return { ...sousLaParallele(part), bras: { bras: sens, avant: sens, paume: sens } };
};

type Transition = Omit<Cle, 'compte' | 'travail'>;

const RONDE: Record<MouvementCompte, { total: number; repetition: Transition[] }> = {
  traction: {
    total: 5,
    repetition: [
      {
        duree: 0.75,
        pause: 0.12,
        effort: 'concentrique',
        par: jalonner(uneTraction),
        pose: uneTraction(1),
      },
      {
        duree: 0.8,
        pause: 0.08,
        effort: 'excentrique',
        par: jalonner((part) => uneTraction(1 - part)),
        pose: uneTraction(0),
      },
    ],
  },
  pompe: {
    total: 10,
    repetition: [
      {
        duree: 0.6,
        effort: 'excentrique',
        par: jalonner((part) => unePompe(1 - part)),
        pose: POITRINE_AU_SOL,
      },
      {
        duree: 0.5,
        pause: 0.06,
        effort: 'concentrique',
        par: jalonner(unePompe),
        pose: EN_APPUI_BRAS_TENDUS,
      },
    ],
  },
  squat: {
    total: 15,
    repetition: [
      { duree: 0.65, effort: 'excentrique', par: jalonner(unSquat), pose: unSquat(1) },
      {
        duree: 0.55,
        pause: 0.08,
        effort: 'concentrique',
        par: jalonner((part) => unSquat(1 - part)),
        pose: unSquat(0),
      },
    ],
  },
};

const compter = (mouvement: MouvementCompte): Cle[] => {
  const { total, repetition } = RONDE[mouvement];
  return Array.from({ length: total }, (_, rang) => ({
    mouvement,
    repetition: rang + 1,
    total,
  })).flatMap((compte) =>
    repetition.map((cle) => ({ ...cle, compte, travail: TRAVAIL_DE_CINDY[mouvement] })),
  );
};

const annoncer = (mouvement: MouvementCompte, transition: Transition[]): Cle[] => {
  const compte = { mouvement, repetition: 0, total: RONDE[mouvement].total };
  return transition.map((cle) => ({ ...cle, compte, travail: TRAVAIL_DE_CINDY[mouvement] }));
};

const DE_LA_BARRE_AU_SOL: Transition[] = [
  { duree: 0.34, effort: 'passage', balistique: true, pose: flechiSurDeuxPieds(0.3, BRAS_LANCES) },
  {
    duree: 0.55,
    effort: 'passage',
    suite: true,
    par: [
      { part: 0.25, pose: flechiSurDeuxPieds(0.55, BRAS_PRETS) },
      { part: 0.48, pose: flechiSurDeuxPieds(0.8, BRAS_PRETS) },
      { part: 0.7, pose: flechiSurDeuxPieds(1, BRAS_PRETS) },
      { part: 0.86, pose: MAINS_QUI_QUITTENT_LE_SOL },
    ],
    pose: ACCROUPI_ENTRE_LES_GENOUX,
  },
  { ...GROUPER, effort: 'passage', suite: true, pause: 0.1, pose: EN_APPUI_BRAS_TENDUS },
];

const DU_SOL_A_LA_STATION_DEBOUT: Transition[] = [
  { ...GROUPER, effort: 'passage', pose: ACCROUPI_ENTRE_LES_GENOUX },
  {
    duree: 0.6,
    pause: 0.1,
    effort: 'passage',
    suite: true,
    par: [
      { part: 0.16, pose: MAINS_QUI_QUITTENT_LE_SOL },
      { part: 0.32, pose: flechiSurDeuxPieds(1, BRAS_PRETS) },
      { part: 0.48, pose: flechiSurDeuxPieds(0.72, BRAS_PRETS) },
      { part: 0.64, pose: flechiSurDeuxPieds(0.45, BRAS_PRETS) },
      { part: 0.82, pose: flechiSurDeuxPieds(0.18, BRAS_PRETS) },
    ],
    pose: unSquat(0),
  },
];

const SAUTER_A_LA_BARRE: Transition[] = [
  {
    duree: 0.75,
    pause: 0.35,
    effort: 'passage',
    par: [
      { part: 0.45, pose: flechiSurDeuxPieds(0.35, BRAS_PRETS) },
      {
        part: 0.72,
        pose: debout({
          bassin: [0, 0.98, -0.01],
          bras: BRAS_AU_CIEL,
          jambe: { pied: [0.12, 0, -0.02], talon: 40, genou: [0.2, 0, 1] },
        }),
      },
    ],
    pose: uneTraction(0),
  },
];

const RONDE_DE_CINDY: Cle[] = [
  ...compter('traction'),
  ...annoncer('pompe', DE_LA_BARRE_AU_SOL),
  ...compter('pompe'),
  ...annoncer('squat', DU_SOL_A_LA_STATION_DEBOUT),
  ...compter('squat'),
  ...annoncer('traction', SAUTER_A_LA_BARRE),
];

export const CARDIO_LIBRE = differer({
  cordesOndulatoires: () => ({
    azimut: 58,
    continu: true,
    decor: [
      { type: 'vagues', ancre: ANCRE_DES_CORDES, hauteur: HAUTEUR_DES_VAGUES },
      { type: 'caisson', lieu: [0, 0.05, 3.12], taille: [0.34, 0.1, 0.1] },
    ],
    cles: battreLesCordes(),
  }),
  cordeASauter: () => ({
    azimut: 32,
    continu: true,
    decor: [{ type: 'cordeASauter', rayon: RAYON_DE_LA_CORDE }],
    cles: sauterALaCorde(),
  }),
  sprintAuTraineau: () => ({
    azimut: 72,
    continu: true,
    decor: TRAINEAU_A_POUSSER,
    cles: pousserEnSprint(),
  }),
  patinage: () => ({ azimut: 28, continu: true, decor: PATINS, cles: patiner() }),
  randonnee: () => ({
    azimut: 58,
    continu: true,
    decor: [...SAC_A_DOS, ...BATONS],
    cles: randonner(),
  }),
  boxeDansLeVide: () => ({ azimut: 42, continu: true, cles: boxerDansLeVide() }),
  squatThrust: () => ({ azimut: 62, cles: sAccroupirEtTendre() }),
  tractionPompeSquat: () => ({ azimut: 58, decor: [BARRE_FIXE], cles: RONDE_DE_CINDY }),
});
