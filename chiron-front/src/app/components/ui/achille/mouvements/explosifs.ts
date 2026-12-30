import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { melanger, selon, surLesPieds } from './appuis';
import {
  Temps,
  Vol,
  BRAS_AU_CIEL,
  BRAS_DERRIERE,
  BRAS_LANCES,
  BRAS_PRETS,
  BRAS_QUI_FREINENT,
  BRAS_QUI_MONTENT,
  BRAS_RELACHES,
  CUISSE_HAUTE,
  JAMBE_LIBRE,
  JAMBE_QUI_TRAINE,
  SUR_PLACE,
  auLieu,
  decollerDUnPied,
  decollerDesDeuxPieds,
  desDeuxCotes,
  enBoucle,
  enUnSeulElan,
  flechiSurDeuxPieds,
  flechiSurUnPied,
  pousserLeBassin,
  reprendre,
  voler,
} from './envol';
import { MAINS_AUX_TEMPES } from './tronc';
import { enMiroir } from './variantes';

const POUSSEE = 0.24;
const AMORTI = 0.26;
const [QUART, DEMI, PROFOND] = [0.36, 0.6, 0.85];

const COUDE_AVANT: Bras = {
  bras: [0.16, -0.75, 0.66],
  avant: [-0.14, 0.55, 0.83],
  paume: [-0.6, 0.4, 0.6],
};
const COUDE_ARRIERE: Bras = {
  bras: [0.24, -0.7, -0.72],
  avant: [0, -0.4, 0.9],
  paume: [-0.6, -0.4, 0.8],
};
const EN_COURSE_G: [Bras, Bras] = [COUDE_AVANT, COUDE_ARRIERE];
const EN_COURSE_D: [Bras, Bras] = [COUDE_ARRIERE, COUDE_AVANT];
const DES_DEUX_BRAS = (bras: Bras): [Bras, Bras] => [bras, bras];

const debout = (lieu: Triplet = SUR_PLACE, bras = BRAS_RELACHES): Pose =>
  flechiSurDeuxPieds(0.04, bras, lieu);

const redresser = (lieu?: Triplet, pause = 0.5): Cle => ({
  duree: 0.6,
  pause,
  effort: 'passage',
  pose: debout(lieu),
});

const prendreSonElan = (profondeur: number, lieu?: Triplet, reste?: Partial<Pose>): Cle => ({
  duree: 0.55,
  pause: 0.04,
  effort: 'excentrique',
  pose: flechiSurDeuxPieds(profondeur, BRAS_DERRIERE, lieu, reste),
});

const caisse = (hauteur: number, z: number, x = 0, profondeur = 0.5, largeur = 0.66): Decor => ({
  type: 'caisson',
  lieu: [x, hauteur / 2, z],
  taille: [largeur, hauteur, profondeur],
  matiere: 'bois',
});
const cone = (x: number, z: number, hauteur = 0.24): Decor => ({
  type: 'cone',
  lieu: [x, 0, z],
  hauteur,
});
const haie = (z: number, hauteur: number): Decor[] => [
  { type: 'tige', de: [-0.42, hauteur, z], a: [0.42, hauteur, z], rayon: 0.016, matiere: 'bois' },
  ...[-0.42, 0.42].map(
    (x): Decor => ({ type: 'tige', de: [x, 0, z], a: [x, hauteur, z], rayon: 0.014 }),
  ),
];

interface SautVertical extends Omit<Vol, 'hauteur'> {
  hauteur?: number;
  profondeur?: number;
  bras?: Bras;
}

function sauterSurPlace({
  hauteur = 0.34,
  profondeur = DEMI,
  bras = BRAS_AU_CIEL,
  ...vol
}: SautVertical = {}): Cle[] {
  const pousse = decollerDesDeuxPieds(bras === BRAS_AU_CIEL ? BRAS_QUI_MONTENT : bras);
  const contact = flechiSurDeuxPieds(0.14, BRAS_LANCES, SUR_PLACE);
  return [
    redresser(),
    prendreSonElan(profondeur),
    enUnSeulElan([
      { duree: POUSSEE * 0.55, pose: flechiSurDeuxPieds(profondeur * 0.55, BRAS_RELACHES) },
      { duree: POUSSEE * 0.5, pose: pousse },
      ...voler(pousse, contact, { hauteur, bras, ...vol }),
      { duree: AMORTI, pose: flechiSurDeuxPieds(QUART + 0.08, BRAS_QUI_FREINENT) },
    ]),
  ];
}

interface Traversee {
  lieux: Triplet[];
  hauteur: number;
  pente?: number;
  replie?: Triplet;
  rebond?: number;
  arrivee?: number;
  bras?: { elan: Bras; pousse: Bras; vol: Bras; contact: Bras; amorti: Bras };
  posture?: Partial<Pose>;
}

const BRAS_DE_SAUTEUR = {
  elan: BRAS_DERRIERE,
  pousse: BRAS_LANCES,
  vol: BRAS_AU_CIEL,
  contact: BRAS_LANCES,
  amorti: BRAS_QUI_FREINENT,
};

// WHY: de bond en bond, le sol se quitte presque aussitôt touché. L'amorti d'un saut est l'élan du
// suivant : bras qui repassent derrière, genoux qui plient peu, et c'est reparti.
function bondir({
  lieux,
  hauteur,
  pente = 14,
  replie = [0, 0.2, 0.06],
  rebond = QUART,
  arrivee = DEMI,
  bras = BRAS_DE_SAUTEUR,
  posture = {},
}: Traversee): Temps[] {
  return lieux.slice(1).flatMap((la, rang): Temps[] => {
    const ici = lieux[rang];
    const dernier = rang === lieux.length - 2;
    const pousse = decollerDesDeuxPieds(bras.pousse, ici, { pente, reste: posture });
    const contact = pousserLeBassin(flechiSurDeuxPieds(0.18, bras.contact, la, posture), [
      0,
      0,
      dernier ? -0.05 : 0.02,
    ]);
    return [
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, contact, { hauteur, replie, bras: bras.vol, penche: 20 }),
      {
        duree: dernier ? AMORTI + 0.06 : 0.13,
        pose: flechiSurDeuxPieds(
          dernier ? arrivee : rebond,
          dernier ? bras.amorti : bras.elan,
          la,
          posture,
        ),
      },
    ];
  });
}

const enLigne = (de: number, a: number, bonds: number): Triplet[] =>
  Array.from({ length: bonds + 1 }, (_, rang) => [0, 0, melanger(de, a, rang / bonds)]);

const franchir = (hauteur: number, replie: Triplet): Cle[] => {
  const lieux = enLigne(-1, 1, 2);
  return [
    reprendre(debout(lieux[0])),
    prendreSonElan(DEMI, lieux[0]),
    enUnSeulElan(bondir({ lieux, hauteur, replie })),
    redresser(lieux.at(-1)),
  ];
};

const TALONS_DEVANT: Triplet = [0, 0, 0.95];
const sauterEnLongueur = (): Cle[] => {
  const depart: Triplet = [0, 0, -0.95];
  const pousse = decollerDesDeuxPieds(BRAS_LANCES, depart, { pente: 40, talon: 58 });
  const contact: Pose = auLieu(
    {
      bassin: [0, 0.66, -0.36],
      penche: 40,
      dos: 6,
      tete: -14,
      bras: BRAS_LANCES,
      jambe: { pied: [0.14, 0, 0], talon: -16, genou: [0.15, 0.5, 1] },
    },
    TALONS_DEVANT,
  );
  return [
    reprendre(debout(depart)),
    prendreSonElan(PROFOND, depart, { penche: 50 }),
    enUnSeulElan([
      {
        duree: POUSSEE,
        pose: pousserLeBassin(flechiSurDeuxPieds(0.55, BRAS_RELACHES, depart), [0, -0.02, 0.2]),
      },
      { duree: 0.12, pose: pousse },
      ...voler(pousse, contact, {
        hauteur: 0.3,
        replie: [0, 0.2, 0.05],
        bras: BRAS_AU_CIEL,
        penche: 26,
      }),
      {
        duree: 0.3,
        pose: flechiSurDeuxPieds(1.05, BRAS_LANCES, TALONS_DEVANT, { penche: 48 }),
      },
    ]),
    redresser(TALONS_DEVANT, 0.7),
  ];
};

const LARGE = 0.62;
const sauterDeCote = (): Cle[] =>
  ([1, -1] as const).map((cote) => {
    const [ici, la]: Triplet[] = [
      [cote * LARGE, 0, 0],
      [-cote * LARGE, 0, 0],
    ];
    const penche: Partial<Pose> = { roulis: cote * 14 };
    const elan = pousserLeBassin(flechiSurDeuxPieds(DEMI, BRAS_DERRIERE, ici), [-cote * 0.1, 0, 0]);
    const pousse: Pose = pousserLeBassin(
      decollerDesDeuxPieds(BRAS_LANCES, ici, { reste: penche }),
      [-cote * 0.26, -0.08, 0],
    );
    const contact = pousserLeBassin(
      flechiSurDeuxPieds(0.24, BRAS_LANCES, la, { roulis: cote * -6 }),
      [cote * 0.14, 0, 0],
    );
    return enUnSeulElan(
      [
        { duree: 0.5, pose: elan },
        { duree: POUSSEE + 0.04, pose: pousse },
        ...voler(pousse, contact, {
          hauteur: 0.2,
          replie: [0, 0.16, 0],
          bras: BRAS_AU_CIEL,
        }),
        { duree: AMORTI, pose: flechiSurDeuxPieds(DEMI, BRAS_QUI_FREINENT, la) },
        { duree: 0.5, pose: debout(la) },
      ],
      { pause: 0.5 },
    );
  });

const DE_PART_ET_D_AUTRE = 0.3;
const rebondirDeCote = (hauteur: number, replie: number): Cle[] =>
  enBoucle(
    ([1, -1] as const).flatMap((cote): Temps[] => {
      const [ici, la]: Triplet[] = [
        [cote * DE_PART_ET_D_AUTRE, 0, 0],
        [-cote * DE_PART_ET_D_AUTRE, 0, 0],
      ];
      const pousse = pousserLeBassin(
        decollerDesDeuxPieds(BRAS_PRETS, ici, { talon: 46, reste: { roulis: cote * 8 } }),
        [-cote * 0.12, -0.03, 0],
      );
      const contact = pousserLeBassin(
        flechiSurDeuxPieds(0.16, BRAS_PRETS, la, { roulis: -cote * 4 }),
        [cote * 0.08, 0, 0],
      );
      return [
        { duree: 0.13, pose: flechiSurDeuxPieds(QUART, BRAS_PRETS, ici) },
        { duree: 0.17, pose: pousse },
        ...voler(pousse, contact, { hauteur, replie: [0, replie, 0] }),
      ];
    }),
  );

const GRENOUILLE: Partial<Pose> = { penche: 28, dos: -6, tete: -6 };
const EN_GRENOUILLE = {
  elan: MAINS_AUX_TEMPES,
  pousse: MAINS_AUX_TEMPES,
  vol: MAINS_AUX_TEMPES,
  contact: MAINS_AUX_TEMPES,
  amorti: MAINS_AUX_TEMPES,
};
const accroupiEnGrenouille = (profondeur: number, lieu: Triplet): Pose =>
  auLieu(
    {
      ...surLesPieds({
        ecart: 0.21,
        ouverture: 24,
        tibia: selon(profondeur, 2, 20, 36),
        cuisse: selon(profondeur, 4, 55, 100),
      }),
      ...GRENOUILLE,
      penche: selon(profondeur, 2, 22, 30),
      bras: MAINS_AUX_TEMPES,
    },
    lieu,
  );
const sauterEnGrenouille = (): Cle[] => {
  const lieux = enLigne(-0.9, 0.9, 3);
  const bonds = lieux.slice(1).flatMap((la, rang): Temps[] => {
    const pousse = decollerDesDeuxPieds(EN_GRENOUILLE.pousse, lieux[rang], {
      pente: 26,
      talon: 48,
      reste: { penche: 18, tete: -4 },
    });
    const contact = accroupiEnGrenouille(0.4, la);
    const vol = voler(pousse, contact, { hauteur: 0.1, replie: [0, 0.12, 0.04] });
    return [
      { duree: 0.34, pose: pousse },
      ...vol.map(({ duree, pose }) => ({ duree, pose: { ...pose, ...DES_TEMPES } })),
      { duree: 0.34, pose: accroupiEnGrenouille(1, la) },
    ];
  });
  return [
    reprendre({ ...debout(lieux[0]), ...DES_TEMPES }),
    { duree: 1, pause: 0.15, effort: 'excentrique', pose: accroupiEnGrenouille(1, lieux[0]) },
    enUnSeulElan(bonds),
    { duree: 0.8, pause: 0.4, effort: 'concentrique', pose: accroupiEnGrenouille(0.02, lieux[3]) },
  ];
};
const DES_TEMPES = { bras: MAINS_AUX_TEMPES, brasDroit: MAINS_AUX_TEMPES };

const [CAISSE_BASSE, CAISSE_HAUTE] = [0.34, 0.5];
const sauterEnContrebas = (): Cle[] => {
  const perche: Triplet = [0, CAISSE_BASSE, -0.98];
  const sol: Triplet = [0, 0, -0.34];
  const cible: Triplet = [0, CAISSE_HAUTE, 0.62];
  const depart = debout(perche);
  const unPiedDansLeVide: Pose = {
    ...pousserLeBassin(depart, [0, -0.03, 0.24]),
    bras: BRAS_DERRIERE,
    brasDroit: BRAS_DERRIERE,
    jambe: { pied: [0.14, CAISSE_BASSE - 0.03, -0.6], talon: 14, genou: [0.1, 0, 1] },
    jambeDroite: { pied: [0.14, CAISSE_BASSE, -0.98], talon: 34, genou: [0.1, 0, 1] },
  };
  const contact = flechiSurDeuxPieds(0.2, BRAS_DERRIERE, sol);
  const pousse = decollerDesDeuxPieds(BRAS_LANCES, sol, { pente: 16 });
  const pose = pousserLeBassin(flechiSurDeuxPieds(0.5, BRAS_QUI_FREINENT, cible), [0, 0, -0.05]);
  return [
    reprendre(depart),
    enUnSeulElan(
      [
        { duree: 0.45, pose: unPiedDansLeVide },
        ...voler(unPiedDansLeVide, contact, { hauteur: 0.01 }),
        { duree: 0.15, pose: flechiSurDeuxPieds(QUART + 0.06, BRAS_DERRIERE, sol) },
      ],
      { effort: 'excentrique' },
    ),
    enUnSeulElan([
      { duree: 0.19, pose: pousse },
      ...voler(pousse, pose, {
        hauteur: 0.42,
        replie: [0, 0.24, 0.12],
        bras: BRAS_AU_CIEL,
        penche: 28,
      }),
      { duree: 0.2, pose: flechiSurDeuxPieds(0.66, BRAS_QUI_FREINENT, cible) },
    ]),
    redresser(cible),
  ];
};

const HAUTEUR_DU_REBOND = 0.4;
const rebondirSurLaCaisse = (): Cle[] => {
  const [depart, dessus, fin]: Triplet[] = [
    [0, 0, -0.85],
    [0, HAUTEUR_DU_REBOND, -0.06],
    [0, 0, 0.92],
  ];
  const pousse = decollerDesDeuxPieds(BRAS_LANCES, depart, { pente: 16 });
  const reception = pousserLeBassin(flechiSurDeuxPieds(0.5, BRAS_DERRIERE, dessus), [0, 0, -0.04]);
  const seconde = decollerDesDeuxPieds(BRAS_QUI_MONTENT, dessus, { pente: 14 });
  const contact = flechiSurDeuxPieds(0.16, BRAS_LANCES, fin);
  return [
    reprendre(debout(depart)),
    prendreSonElan(DEMI, depart),
    enUnSeulElan([
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, reception, {
        hauteur: 0.36,
        replie: [0, 0.22, 0.1],
        bras: BRAS_AU_CIEL,
        penche: 28,
      }),
      { duree: 0.14, pose: flechiSurDeuxPieds(0.62, BRAS_DERRIERE, dessus) },
    ]),
    enUnSeulElan([
      { duree: POUSSEE, pose: seconde },
      ...voler(seconde, contact, { hauteur: 0.18, bras: BRAS_AU_CIEL }),
      { duree: 0.3, pose: flechiSurDeuxPieds(0.7, BRAS_QUI_FREINENT, fin) },
    ]),
    redresser(fin),
  ];
};

const CONTRE_LE_STERNUM: Bras = {
  main: [0.05, 1.3, 0.2],
  coude: [0.55, -1, 0.1],
  prise: [0, 1, 0],
  avecLeBuste: true,
};
const sauterDepuisLeBanc = (): Cle[] => {
  const assise: Pose = auLieu(
    {
      bassin: [0, 0.518, 0],
      penche: 2,
      bras: CONTRE_LE_STERNUM,
      jambe: { pied: [0.15, 0, 0.36], ouverture: 8, genou: [0.2, 1, 0.5] },
    },
    [0, 0, -1],
  );
  const pieds: Triplet = [0, 0, -0.64];
  const dessus: Triplet = [0, HAUTEUR_DU_REBOND, 0.24];
  const enMain = { reste: { bras: CONTRE_LE_STERNUM } };
  const pousse = decollerDesDeuxPieds(CONTRE_LE_STERNUM, pieds, { pente: 20, talon: 50 });
  const pose = pousserLeBassin(flechiSurDeuxPieds(0.55, CONTRE_LE_STERNUM, dessus), [0, 0, -0.05]);
  const porte = ({ duree, pose: vol }: Temps): Temps => ({
    duree,
    pose: { ...vol, bras: CONTRE_LE_STERNUM, brasDroit: CONTRE_LE_STERNUM },
  });
  return [
    reprendre(assise),
    {
      duree: 0.6,
      pause: 0.05,
      effort: 'passage',
      pose: {
        ...assise,
        penche: 38,
        tete: -16,
        jambe: { ...assise.jambe, talon: 6 },
        jambeDroite: { ...assise.jambe, talon: 6 },
      },
    },
    enUnSeulElan([
      {
        duree: 0.26,
        pose: pousserLeBassin(flechiSurDeuxPieds(0.6, CONTRE_LE_STERNUM, pieds), [0, 0, 0.1]),
      },
      { duree: 0.16, pose: pousse },
      ...voler(pousse, pose, {
        hauteur: 0.34,
        replie: [0, 0.22, 0.1],
        penche: 26,
        ...enMain,
      }).map(porte),
      { duree: 0.22, pose: flechiSurDeuxPieds(0.68, CONTRE_LE_STERNUM, dessus) },
    ]),
    { duree: 0.7, pause: 0.5, effort: 'concentrique', pose: debout(dessus, CONTRE_LE_STERNUM) },
  ];
};

const COTE_DE_LA_CAISSE = 0.66;
const sauterSurLaCaisseDeCote = (): Cle[] => {
  const dessus: Triplet = [COTE_DE_LA_CAISSE, HAUTEUR_DU_REBOND, 0];
  const pousse = pousserLeBassin(
    decollerDesDeuxPieds(BRAS_LANCES, SUR_PLACE, { reste: { roulis: -6 } }),
    [0.14, -0.02, 0],
  );
  const pose = pousserLeBassin(flechiSurDeuxPieds(0.5, BRAS_QUI_FREINENT, dessus), [-0.05, 0, 0]);
  const redescente = pousserLeBassin(
    decollerDesDeuxPieds(BRAS_RELACHES, dessus, { talon: 34, reste: { roulis: 6 } }),
    [-0.16, -0.06, 0],
  );
  const contact = flechiSurDeuxPieds(0.18, BRAS_LANCES, SUR_PLACE);
  return [
    enUnSeulElan(
      [
        { duree: 0.4, pose: flechiSurDeuxPieds(0.2, BRAS_RELACHES, dessus) },
        { duree: 0.25, pose: redescente },
        ...voler(redescente, contact, { hauteur: 0.03, replie: [0, 0.12, 0] }),
        { duree: AMORTI, pose: flechiSurDeuxPieds(0.5, BRAS_QUI_FREINENT) },
        { duree: 0.5, pose: debout() },
      ],
      { effort: 'excentrique', pause: 0.4 },
    ),
    prendreSonElan(0.5),
    enUnSeulElan([
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, pose, {
        hauteur: 0.36,
        replie: [0, 0.24, 0.06],
        bras: BRAS_AU_CIEL,
        penche: 24,
      }),
      { duree: 0.2, pose: flechiSurDeuxPieds(0.64, BRAS_QUI_FREINENT, dessus) },
    ]),
    { ...redresser(dessus), effort: 'concentrique' },
  ];
};

const GRANDI = decollerDesDeuxPieds(BRAS_AU_CIEL, SUR_PLACE, { talon: 38 });
const tomberEnReception = (): Cle[] => [
  { duree: 1.1, pause: 0.4, effort: 'passage', pose: GRANDI },
  {
    duree: 0.3,
    pause: 1.6,
    effort: 'explosif',
    par: [
      { part: 0.45, pose: { ...flechiSurDeuxPieds(0.16, BRAS_LANCES), bassin: [0, 0.94, 0.03] } },
    ],
    pose: flechiSurDeuxPieds(0.5, BRAS_DERRIERE),
  },
];

const tomberSurUneJambe = (): Cle[] =>
  [false, true].flatMap((adroite): Cle[] => {
    const cote = (pose: Pose) => (adroite ? enMiroir(pose) : pose);
    const grandi: Pose = { ...GRANDI, brasDroit: BRAS_AU_CIEL, jambeDroite: GRANDI.jambe };
    const pied = flechiSurUnPied(0.62, DES_DEUX_BRAS(BRAS_QUI_FREINENT));
    return [
      { duree: 0.9, pause: 0.45, effort: 'passage', pose: cote(grandi) },
      {
        duree: 0.36,
        pause: 1.7,
        effort: 'explosif',
        par: [
          {
            part: 0.4,
            pose: cote({
              ...flechiSurUnPied(0.14, DES_DEUX_BRAS(BRAS_LANCES)),
              bassin: [0, 0.94, 0.03],
            }),
          },
        ],
        pose: cote(pied),
      },
    ];
  });

const SUR_UN_PIED = 0.42;
const [APPUI_G, APPUI_D]: [Bras, Bras][] = [EN_COURSE_D, EN_COURSE_G];
const sautillerSurUnPied = (): Cle[] => {
  const pousse = decollerDUnPied(APPUI_D, SUR_PLACE, { talon: 46, libre: CUISSE_HAUTE });
  const contact = flechiSurUnPied(0.16, APPUI_G);
  return [
    { duree: 0.7, pause: 0.5, effort: 'passage', pose: flechiSurUnPied(0.1, APPUI_G) },
    {
      duree: 0.42,
      pause: 0.03,
      effort: 'excentrique',
      pose: flechiSurUnPied(SUR_UN_PIED, APPUI_G),
    },
    enUnSeulElan([
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, contact, { hauteur: 0.13 }),
      { duree: AMORTI, pose: flechiSurUnPied(SUR_UN_PIED, APPUI_G) },
    ]),
  ];
};

const talonALaFesse = (): Cle[] => {
  const libre = { ...CUISSE_HAUTE, lieu: [0.11, -0.52, 0.14] as Triplet };
  const debutant = { libre };
  const pousse = decollerDUnPied(DES_DEUX_BRAS(BRAS_LANCES), SUR_PLACE, debutant);
  const contact = flechiSurUnPied(0.16, DES_DEUX_BRAS(BRAS_LANCES), SUR_PLACE, debutant);
  return [
    {
      duree: 0.7,
      pause: 0.5,
      effort: 'passage',
      pose: flechiSurUnPied(0.08, DES_DEUX_BRAS(BRAS_RELACHES), SUR_PLACE, debutant),
    },
    {
      duree: 0.45,
      pause: 0.03,
      effort: 'excentrique',
      pose: flechiSurUnPied(0.5, DES_DEUX_BRAS(BRAS_DERRIERE), SUR_PLACE, debutant),
    },
    enUnSeulElan([
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, contact, {
        hauteur: 0.27,
        replie: [0, 0.38, -0.4],
        replieDroite: [0, 0, 0],
        bras: BRAS_AU_CIEL,
      }),
      {
        duree: AMORTI,
        pose: flechiSurUnPied(SUR_UN_PIED, DES_DEUX_BRAS(BRAS_QUI_FREINENT), SUR_PLACE, debutant),
      },
    ]),
  ];
};

const bondirSurUnPied = (lieux: Triplet[], hauteur: number, replie: number): Cle[] => {
  const bonds = lieux.slice(1).flatMap((la, rang): Temps[] => {
    const dernier = rang === lieux.length - 2;
    const pousse = decollerDUnPied(APPUI_D, lieux[rang], { pente: 20, libre: CUISSE_HAUTE });
    const contact = flechiSurUnPied(0.2, APPUI_G, la);
    return [
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, contact, { hauteur, replie: [0, replie, 0], replieDroite: [0, 0, 0] }),
      {
        duree: dernier ? AMORTI + 0.08 : 0.16,
        pose: flechiSurUnPied(dernier ? 0.6 : SUR_UN_PIED, APPUI_G, la),
      },
    ];
  });
  const fin = lieux.at(-1)!;
  return [
    reprendre(flechiSurUnPied(0.08, APPUI_G, lieux[0])),
    {
      duree: 0.45,
      pause: 0.03,
      effort: 'excentrique',
      pose: flechiSurUnPied(0.55, APPUI_G, lieux[0]),
    },
    enUnSeulElan(bonds),
    { duree: 0.6, pause: 0.6, effort: 'passage', pose: flechiSurUnPied(0.08, APPUI_G, fin) },
  ];
};

const rebondirSurUnPied = (hauteur: number, replie: number): Cle[] => {
  const enEquilibre = DES_DEUX_BRAS(BRAS_PRETS);
  return enBoucle(
    ([1, -1] as const).flatMap((cote): Temps[] => {
      const [ici, la]: Triplet[] = [
        [cote * 0.26, 0, 0],
        [-cote * 0.26, 0, 0],
      ];
      const pousse = pousserLeBassin(
        decollerDUnPied(enEquilibre, ici, {
          talon: 44,
          libre: JAMBE_LIBRE,
          reste: { roulis: cote * 7 },
        }),
        [-cote * 0.1, -0.02, 0],
      );
      const contact = pousserLeBassin(
        flechiSurUnPied(0.18, enEquilibre, la, { roulis: -cote * 5 }),
        [cote * 0.07, 0, 0],
      );
      return [
        { duree: 0.15, pose: flechiSurUnPied(SUR_UN_PIED, enEquilibre, ici) },
        { duree: 0.19, pose: pousse },
        ...voler(pousse, contact, { hauteur, replie: [0, replie, 0], replieDroite: [0, 0, 0] }),
      ];
    }),
  );
};

const JAMBE_CROISEE = {
  lieu: [-0.2, -0.66, -0.34] as Triplet,
  talon: 46,
  genou: [0, 0, 1] as Triplet,
};
const PATINEUR: [Bras, Bras] = [
  { bras: [0.5, -0.8, -0.5], avant: [0.1, -0.7, 0.3], tendue: true, pronation: 95 },
  { bras: [-0.1, -0.7, 0.8], avant: [-0.6, -0.1, 0.7], tendue: true, pronation: 90 },
];
const patiner = (): Cle[] => {
  const poser = (profondeur: number, x: number, reste: Partial<Pose> = {}) =>
    flechiSurUnPied(profondeur, PATINEUR, [x, 0, 0], { libre: JAMBE_CROISEE, ...reste });
  const pousse = pousserLeBassin(
    decollerDUnPied(DES_DEUX_BRAS(BRAS_PRETS), [0.46, 0, 0], {
      libre: { lieu: [0.34, -0.62, 0.02], talon: 20 },
      reste: { roulis: 16, penche: 18, tete: -8 },
    }),
    [-0.3, -0.12, 0],
  );
  const contact = pousserLeBassin(enMiroir(poser(0.3, 0.46, { roulis: -8 })), [0.12, 0, 0]);
  return enBoucle(
    desDeuxCotes([
      { duree: 0.2, pose: poser(0.72, 0.46) },
      { duree: 0.26, pose: pousse },
      ...voler(pousse, contact, { hauteur: 0.12 }),
      { duree: 0.16, pose: pousserLeBassin(enMiroir(poser(0.55, 0.46)), [0.03, 0, 0]) },
    ]),
  );
};

const bondirEnDiagonale = (): Cle[] => {
  const lieux: Triplet[] = [-1.1, -0.37, 0.37, 1.1].map((z, rang) => [
    rang % 2 ? -0.34 : 0.34,
    0,
    z,
  ]);
  const enAppui = (rang: number, pose: (lieu: Triplet) => Pose): Pose => {
    const [x, y, z] = lieux[rang];
    return rang % 2 ? enMiroir(pose([-x, y, z])) : pose([x, y, z]);
  };
  const bonds = lieux.slice(1).flatMap((_, rang): Temps[] => {
    const dernier = rang === lieux.length - 2;
    const vers = rang % 2 ? 1 : -1;
    const pousse = pousserLeBassin(
      enAppui(rang, (lieu) =>
        decollerDUnPied(EN_COURSE_D, lieu, {
          pente: 26,
          talon: 56,
          libre: CUISSE_HAUTE,
          reste: { roulis: 8 },
        }),
      ),
      [vers * 0.14, -0.02, 0],
    );
    const contact = pousserLeBassin(
      enAppui(rang + 1, (lieu) =>
        flechiSurUnPied(0.24, EN_COURSE_G, lieu, { libre: JAMBE_QUI_TRAINE }),
      ),
      [-vers * 0.06, 0, -0.08],
    );
    return [
      { duree: 0.24, pose: pousse },
      ...voler(pousse, contact, { hauteur: 0.15 }),
      {
        duree: dernier ? 0.32 : 0.15,
        pose: enAppui(rang + 1, (lieu) => flechiSurUnPied(dernier ? 0.62 : 0.5, EN_COURSE_G, lieu)),
      },
    ];
  });
  return [
    reprendre(enAppui(0, (lieu) => flechiSurUnPied(0.08, EN_COURSE_G, lieu))),
    {
      duree: 0.45,
      pause: 0.03,
      effort: 'excentrique',
      pose: enAppui(0, (lieu) => flechiSurUnPied(0.6, EN_COURSE_G, lieu)),
    },
    enUnSeulElan(bonds),
    {
      duree: 0.6,
      pause: 0.5,
      effort: 'passage',
      pose: enAppui(3, (lieu) => flechiSurUnPied(0.08, EN_COURSE_G, lieu)),
    },
  ];
};

const CAISSE_D_APPUI = 0.38;
const BORD = 0.34;
const PIED_SUR_LA_CAISSE: Jambe = { pied: [0.1, CAISSE_D_APPUI, BORD], genou: [0.05, 0.3, 1] };
const PIED_EN_BAS: Jambe = { pied: [0.12, 0, -0.1], genou: [0.1, 0, 1] };

const unPiedSurLaCaisse = (part: number, bras: [Bras, Bras]): Pose => ({
  bassin: [0.01, melanger(0.8, 0.885, part), melanger(-0.06, 0.04, part)],
  penche: melanger(22, 10, part),
  dos: -3,
  tete: melanger(-8, -3, part),
  bras: bras[0],
  brasDroit: bras[1],
  jambe: PIED_SUR_LA_CAISSE,
  jambeDroite: { ...PIED_EN_BAS, talon: melanger(4, 20, part) },
});

// WHY: c'est la jambe posée sur la caisse qui monte le corps. L'autre quitte le sol la première et ne
// pousse pas ; si elle aide, l'exercice n'entraîne plus rien.
const pousserSurLaCaisse = (alterne: boolean): Cle[] => {
  const libre: Jambe = { pied: [0.11, 0.74, 0.34], talon: 10, genou: [0, 0.4, 1] };
  const pousse: Pose = {
    bassin: [0.02, CAISSE_D_APPUI + 0.99, BORD + 0.06],
    penche: 5,
    dos: -4,
    tete: 2,
    bras: BRAS_LANCES,
    brasDroit: BRAS_LANCES,
    jambe: { ...PIED_SUR_LA_CAISSE, talon: 50 },
    jambeDroite: libre,
  };
  const depart = unPiedSurLaCaisse(0, DES_DEUX_BRAS(BRAS_DERRIERE));
  const reception = unPiedSurLaCaisse(0.9, DES_DEUX_BRAS(BRAS_QUI_FREINENT));
  const retombee = alterne ? enMiroir(reception) : reception;
  const temps: Temps[] = [
    { duree: 0.3, pose: pousse },
    ...voler(pousse, retombee, {
      hauteur: 0.16,
      replie: [0, 0.1, 0],
      bras: BRAS_AU_CIEL,
    }),
    { duree: 0.22, pose: alterne ? enMiroir(depart) : depart },
  ];
  if (alterne) return enBoucle(desDeuxCotes(temps));
  return [
    {
      duree: 0.5,
      pause: 0.35,
      effort: 'passage',
      pose: unPiedSurLaCaisse(0.8, DES_DEUX_BRAS(BRAS_RELACHES)),
    },
    { duree: 0.45, pause: 0.03, effort: 'excentrique', pose: depart },
    enUnSeulElan(temps),
  ];
};

const DEMI_CAISSE = 0.02;
const HAUTEUR_D_ENJAMBEE = 0.32;
const aCheval = (part: number, bras: Bras): Pose => ({
  bassin: [0.2, melanger(0.8, 0.88, part), -0.02],
  roulis: 3,
  penche: melanger(20, 8, part),
  dos: -3,
  tete: melanger(-8, -2, part),
  bras,
  brasDroit: bras,
  jambe: { pied: [0.42, 0, 0], talon: melanger(2, 10, part), genou: [0.15, 0, 1] },
  jambeDroite: { pied: [DEMI_CAISSE, HAUTEUR_D_ENJAMBEE, 0], genou: [0.1, 0.3, 1] },
});
const enjamberLaCaisse = (traverse: boolean): Cle[] => {
  const pousse: Pose = {
    bassin: [traverse ? 0 : 0.06, HAUTEUR_D_ENJAMBEE + 0.98, 0.1],
    penche: 4,
    dos: -4,
    bras: BRAS_LANCES,
    brasDroit: BRAS_LANCES,
    jambe: { pied: [0.14, HAUTEUR_D_ENJAMBEE + 0.44, 0.26], talon: 8, genou: [0, 0.4, 1] },
    jambeDroite: { pied: [DEMI_CAISSE, HAUTEUR_D_ENJAMBEE, 0], talon: 50, genou: [0.05, 0, 1] },
  };
  const bas = aCheval(0, BRAS_DERRIERE);
  const reception = aCheval(0.9, BRAS_QUI_FREINENT);
  const temps: Temps[] = [
    { duree: 0.28, pose: pousse },
    ...voler(pousse, traverse ? enMiroir(reception) : reception, {
      hauteur: traverse ? 0.09 : 0.18,
      replie: [0, 0, 0],
      bras: BRAS_AU_CIEL,
    }),
    { duree: 0.22, pose: traverse ? enMiroir(bas) : bas },
  ];
  if (traverse) return enBoucle(desDeuxCotes(temps));
  return [
    { duree: 0.5, pause: 0.35, effort: 'passage', pose: aCheval(0.9, BRAS_RELACHES) },
    { duree: 0.45, pause: 0.03, effort: 'excentrique', pose: bas },
    enUnSeulElan(temps),
  ];
};

const bondirDeCaisseEnCaisse = (): Cle[] => {
  const [depart, dessus, fin]: Triplet[] = [
    [0, 0, -1],
    [0, HAUTEUR_DU_REBOND, -0.02],
    [0, 0, 1],
  ];
  const elan: Pose = enMiroir(flechiSurUnPied(0.5, EN_COURSE_G, depart, { libre: JAMBE_LIBRE }));
  const pousse = enMiroir(
    decollerDUnPied(EN_COURSE_D, depart, { pente: 24, talon: 56, libre: CUISSE_HAUTE }),
  );
  const surLaCaisse = pousserLeBassin(
    flechiSurUnPied(0.4, EN_COURSE_D, dessus, { libre: JAMBE_QUI_TRAINE }),
    [0, 0, -0.08],
  );
  const seconde = decollerDUnPied(EN_COURSE_G, dessus, { pente: 26, libre: CUISSE_HAUTE });
  const contact = pousserLeBassin(
    flechiSurUnPied(0.2, EN_COURSE_D, fin, { libre: CUISSE_HAUTE }),
    [0, 0, -0.06],
  );
  return [
    reprendre(debout(depart)),
    { duree: 0.5, pause: 0.03, effort: 'excentrique', pose: elan },
    enUnSeulElan([
      { duree: POUSSEE, pose: pousse },
      ...voler(pousse, surLaCaisse, { hauteur: 0.34, replie: [0, 0.18, 0.06] }),
      {
        duree: 0.15,
        pose: flechiSurUnPied(0.52, EN_COURSE_D, dessus, { libre: JAMBE_LIBRE }),
      },
    ]),
    enUnSeulElan([
      { duree: POUSSEE, pose: seconde },
      ...voler(seconde, contact, { hauteur: 0.16 }),
      { duree: 0.32, pose: flechiSurUnPied(0.64, EN_COURSE_D, fin) },
    ]),
    redresser(fin),
  ];
};

export const EXPLOSIFS = differer({
  sautFusee: () => ({ azimut: 56, cles: sauterSurPlace() }),
  sautTalonsFesses: () => ({
    azimut: 66,
    cles: sauterSurPlace({ replie: [0, 0.34, -0.42], profondeur: 0.5, bras: BRAS_LANCES }),
  }),
  sautEnLongueur: () => ({ azimut: 76, cles: sauterEnLongueur() }),
  sautEnLongueurLateral: () => ({ azimut: 14, cles: sauterDeCote() }),
  sautsDeCones: () => ({
    azimut: 70,
    decor: [cone(0, -0.5), cone(0, 0.5)],
    cles: franchir(0.22, [0, 0.2, 0.04]),
  }),
  sautsDeHaies: () => ({
    azimut: 70,
    decor: [...haie(-0.5, 0.4), ...haie(0.5, 0.4)],
    cles: franchir(0.3, [0, 0.32, 0.08]),
  }),
  sautsLateraux: () => ({
    azimut: 16,
    continu: true,
    decor: [cone(0, 0.03)],
    cles: rebondirDeCote(0.16, 0.18),
  }),
  sautsDeGrenouille: () => ({ azimut: 68, cles: sauterEnGrenouille() }),
  sautEnContrebas: () => ({
    azimut: 72,
    decor: [caisse(CAISSE_BASSE, -1), caisse(CAISSE_HAUTE, 0.7)],
    cles: sauterEnContrebas(),
  }),
  sautRebond: () => ({
    azimut: 72,
    decor: [caisse(HAUTEUR_DU_REBOND, 0)],
    cles: rebondirSurLaCaisse(),
  }),
  sautAssis: () => ({
    porte: 'jointes',
    azimut: 66,
    decor: [
      { type: 'banc', de: [-0.36, 0.4, -1.02], a: [0.36, 0.4, -1.02] },
      caisse(HAUTEUR_DU_REBOND, 0.3),
    ],
    cles: sauterDepuisLeBanc(),
  }),
  sautLateralSurCaisse: () => ({
    azimut: 18,
    decor: [caisse(HAUTEUR_DU_REBOND, 0.05, COTE_DE_LA_CAISSE, 0.6, 0.56)],
    cles: sauterSurLaCaisseDeCote(),
  }),
  receptionRapide: () => ({ azimut: 60, cles: tomberEnReception() }),
  receptionUneJambe: () => ({ azimut: 36, cles: tomberSurUneJambe() }),
  clochePied: () => ({ azimut: 58, cles: sautillerSurUnPied() }),
  talonFesseUneJambe: () => ({ azimut: 64, cles: talonALaFesse() }),
  bondUneJambe: () => ({ azimut: 70, cles: bondirSurUnPied(enLigne(-0.9, 0.9, 2), 0.14, 0) }),
  clochePiedCones: () => ({
    azimut: 68,
    decor: [cone(0.05, -0.45, 0.2), cone(0.05, 0.45, 0.2)],
    cles: bondirSurUnPied(enLigne(-0.9, 0.9, 2), 0.2, 0.18),
  }),
  clochePiedLateral: () => ({
    azimut: 14,
    continu: true,
    decor: [cone(0, 0.03, 0.2)],
    cles: rebondirSurUnPied(0.14, 0.18),
  }),
  testDeSautsLateraux: () => ({
    azimut: 14,
    continu: true,
    decor: [-0.17, 0.17].map(
      (x): Decor => ({
        type: 'caisson',
        lieu: [x, 0.003, 0.05],
        taille: [0.04, 0.006, 0.95],
        matiere: 'cuir',
      }),
    ),
    cles: rebondirSurUnPied(0.07, 0.06),
  }),
  patineur: () => ({ azimut: 14, continu: true, cles: patiner() }),
  bondDiagonal: () => ({ azimut: 52, cles: bondirEnDiagonale() }),
  pousseeSurCaisse: () => ({
    azimut: 66,
    decor: [caisse(CAISSE_D_APPUI, BORD + 0.12)],
    cles: pousserSurLaCaisse(false),
  }),
  sprintSurBanc: () => ({
    azimut: 66,
    continu: true,
    decor: [caisse(CAISSE_D_APPUI, BORD + 0.12)],
    cles: pousserSurLaCaisse(true),
  }),
  sautDEnjambee: () => ({
    azimut: 24,
    decor: [caisse(HAUTEUR_D_ENJAMBEE, 0.04, -0.06, 0.6, 0.44)],
    cles: enjamberLaCaisse(false),
  }),
  passageDeCaisse: () => ({
    azimut: 18,
    continu: true,
    decor: [caisse(HAUTEUR_D_ENJAMBEE, 0.04, 0, 0.6, 0.4)],
    cles: enjamberLaCaisse(true),
  }),
  bondSurCaisse: () => ({
    azimut: 72,
    decor: [caisse(HAUTEUR_DU_REBOND, 0.02, 0, 0.56)],
    cles: bondirDeCaisseEnCaisse(),
  }),
});
