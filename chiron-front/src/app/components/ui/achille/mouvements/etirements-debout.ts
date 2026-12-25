import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, equilibrer, melanger, repeter, resoudre, selon, surLesPieds } from './appuis';
import { TOUR, surUnCycle } from './cardio';
import {
  Tronc,
  aDeuxMains,
  ajouter,
  dUnCoteALAutre,
  epauleDe,
  etirer,
  hancheDe,
  jambeJusqua,
  longueur,
  plante,
  poserLaMain,
  sangleAuPied,
  surLaSangle,
} from './etirements-communs';
import { BARRE_FIXE, HAUTEUR_DE_LA_BARRE, POUCES_EN_HAUT, PRONATION, lEpaule } from './membres';
import { LE_LONG, MAIN_SUR_LA_HANCHE, debout, mainsDerriereLaTete, mur } from './postures';
import { DE_FACE, seTenirAuxSangles } from './sangles';
import { enMiroir } from './variantes';

const MAIN_A_LA_HANCHE_FIXE: Bras = { ...MAIN_SUR_LA_HANCHE, avecLeBuste: false };
const JAMBE_TENDUE = 0.822;
const CHEVILLE = 0.0889;

const TALON_DEVANT: Triplet = [0.1, 0.1, 0.36];
const surLeTalon = (bassin: Triplet, orteils: number, cheville = TALON_DEVANT): Jambe =>
  jambeJusqua(hancheDe({ bassin }), cheville, [0.05, 0.4, 1], [0.04, orteils, 1]);
const reculerLesHanches = (part: number): Tronc => {
  const bassin: Triplet = [0, melanger(0.84, 0.77, part), melanger(-0.05, -0.17, part)];
  return {
    bassin,
    penche: melanger(14, 52, part),
    dos: -4,
    tete: melanger(-4, -16, part),
    jambe: surLeTalon(bassin, melanger(0.35, 0.72, part)),
    jambeDroite: { pied: [0.12, 0, -0.1], ouverture: 6, genou: [0.1, 0, 1] },
  };
};
const tirerSurLaSangle = (part: number): Pose => {
  const pose = reculerLesHanches(part);
  const [, haut, devant] = epauleDe(pose);
  const main = surLaSangle(plante(hancheDe(pose), pose.jambe), [0.06, haut, devant], 0.5);
  return {
    ...pose,
    ...aDeuxMains(pose, main, 0.05, { coude: [0.9, -0.3, -0.8], prise: POUCES_EN_HAUT }),
  };
};

const RELACHE: Bras = { bras: [0.04, -1, 0.03], avant: [-0.05, -1, 0.1], prise: [-0.4, 0, 1] };
const JAMBES_SOUPLES = { ecart: 0.12, ouverture: 6 };
const laisserPendreLeBuste = (part: number): Pose => ({
  ...surLesPieds({ ...JAMBES_SOUPLES, tibia: selon(part, 2, 9, 8), cuisse: melanger(2, 17, part) }),
  penche: melanger(2, 104, part),
  dos: melanger(0, 30, part),
  tete: melanger(0, 16, part),
  bras: RELACHE,
});

// WHY: une vertèbre après l'autre : la tête part la première, le dos s'enroule ensuite, le bassin ne
// bascule qu'à la fin. Au retour, le même chemin à l'envers remet la tête en dernier.
const enroulerLeDos =
  (bras: (pose: Tronc, part: number) => Bras, marche = 0) =>
  (part: number): Pose => {
    const bascule = selon(part, 0, 3, 14, 40, 76);
    const pose: Tronc = {
      ...surLesPieds({
        ...JAMBES_SOUPLES,
        hauteur: marche,
        tibia: selon(part, 1, 1, 1, 0, -1),
        cuisse: 2 + bascule * 0.14,
      }),
      penche: bascule,
      dos: selon(part, -2, 14, 34, 48, 54),
      tete: selon(part, 0, 26, 30, 28, 26),
    };
    return { ...pose, bras: bras(pose, part) };
  };
const pendus = (): Bras => ({
  bras: [0.05, -1, 0.02],
  avant: [0, -1, 0.05],
  paume: [0, -1, 0.05],
  pouce: [-0.7, 0, 0.7],
});
const LONGUEUR_DU_BRAS = 0.583;

// WHY: la charge descend au ras des jambes sans jamais les traverser. Tant que les épaules restent
// au-dessus des hanches, c'est la cuisse qui la tient devant ; ensuite elle pend sous l'épaule.
const chargePendue =
  (ecart: number, prise: Triplet, devantLaJambe: number) =>
  (pose: Tronc): Bras => {
    const [x, y, z] = lEpaule(pose);
    const [, hanche, recul] = pose.bassin;
    const auRasDeLaJambe = (haut: number) => {
      const part = Math.min(1, Math.max(0, (haut - CHEVILLE) / (hanche - CHEVILLE)));
      return recul * part + devantLaJambe;
    };
    const aBoutDeBras = (devant: number) =>
      y - Math.sqrt(LONGUEUR_DU_BRAS ** 2 - (ecart - x) ** 2 - (devant - z) ** 2);
    const devant = Math.max(z + 0.03, auRasDeLaJambe(aBoutDeBras(z + 0.08)));
    return { main: [ecart, aBoutDeBras(devant), devant], coude: [0.4, 0, -1], prise };
  };
const MARCHE = 0.2;
const MARCHE_STABLE: Decor = {
  type: 'caisson',
  lieu: [0, MARCHE / 2, 0.03],
  taille: [0.62, MARCHE, 0.36],
  matiere: 'bois',
};
const ENROULER = {
  aller: 3.6,
  retour: 3.6,
  enHaut: 1.6,
  enBas: 0.6,
  paliers: 9,
  effortAller: 'etirement',
  effortRetour: 'relachement',
} as const;

const BANC_DERRIERE: Decor = { type: 'banc', de: [-0.42, 0.4, -0.52], a: [0.5, 0.4, -0.52] };
const piedSurLeBanc = (part: number): Pose => {
  const bassin: Triplet = [0, melanger(0.875, 0.77, part), melanger(0.02, 0.05, part)];
  return {
    bassin,
    penche: melanger(6, -5, part),
    dos: melanger(-6, 3, part),
    tete: 0,
    bras: MAIN_SUR_LA_HANCHE,
    jambe: jambeJusqua(hancheDe({ bassin }), [0.1, 0.49, -0.44], [0, -1, 0.4], [0, -0.12, -1]),
    jambeDroite: { pied: [0.1, 0, 0.06], ouverture: 6, genou: [0.1, 0, 1] },
  };
};

const avancerLeBassin = (part: number): Pose => ({
  bassin: [0, melanger(0.85, 0.795, part), melanger(-0.06, 0.06, part)],
  penche: melanger(5, -7, part),
  dos: melanger(-5, 5, part),
  tete: 0,
  bras: MAIN_SUR_LA_HANCHE,
  jambe: { pied: [0.1, 0, -0.42], talon: melanger(26, 40, part), genou: [0.05, 0, 1] },
  jambeDroite: { pied: [0.1, 0, 0.22], ouverture: 6, genou: [0.1, 0, 1] },
});

const flechirAPeine = (profondeur: number): Pose => {
  const appui = surLesPieds({
    ecart: 0.17,
    ouverture: 14,
    tibia: 26 * profondeur,
    cuisse: 72 * profondeur,
  });
  const vers: Triplet = [0.05, melanger(-0.5, 0.02, Math.min(1, profondeur * 2)), 1];
  const pose = equilibrer(
    {
      ...appui,
      dos: -5,
      tete: 0,
      bras: { bras: vers, avant: vers, tendue: true, prise: [-1, 0.2, 0] },
    },
    [0.1, 0.12],
  );
  return { ...pose, tete: -(pose.penche ?? 0) * 0.4 };
};
const DEMI_SQUATS: Cle[] = [0.42, 0.56, 0.7].flatMap((profondeur): Cle[] => [
  {
    pose: flechirAPeine(profondeur),
    duree: 0.75,
    effort: 'passage',
    par: [{ part: 0.5, pose: flechirAPeine(profondeur * 0.55) }],
  },
  {
    pose: flechirAPeine(0.04),
    duree: 0.7,
    pause: 0.1,
    effort: 'passage',
    par: [{ part: 0.5, pose: flechirAPeine(profondeur * 0.55) }],
  },
]);

const RAYON_DU_BALLON = 0.29;
const BALLON_ENTRE_LES_JAMBES: Triplet = [0, RAYON_DU_BALLON, 0.4];
const serrerLeBallon = (part: number): Pose => {
  const pose: Tronc = {
    bassin: [0, melanger(0.56, 0.33, part), melanger(-0.16, -0.1, part)],
    penche: melanger(34, 26, part),
    dos: melanger(10, 44, part),
    tete: melanger(-8, 18, part),
    omoplates: melanger(-10, -20, part),
    jambe: { pied: [0.34, 0, 0.1], ouverture: 26, genou: [1, 0.3, 0.6] },
  };
  return {
    ...pose,
    bras: poserLaMain(pose, [0.1, 0.36, BALLON_ENTRE_LES_JAMBES[2] + 0.27], {
      coude: [1, 0, 0.1],
      paume: [-1, -0.1, 0.05],
      pouce: [0, 1, 0],
    }),
  };
};

const basculerLeBassin = (bascule: number): Pose => ({
  ...surLesPieds({ ...JAMBES_SOUPLES, tibia: 8, cuisse: 9 }),
  penche: bascule,
  dos: -bascule * 1.1,
  tete: 0,
  bras: { ...MAIN_A_LA_HANCHE_FIXE, main: [0.2, 0.955, 0.03] },
});
const BASCULES: Cle[] = [
  ...[1, 2].flatMap((): Cle[] => [
    { pose: basculerLeBassin(15), duree: 1.1, effort: 'passage' },
    { pose: basculerLeBassin(-13), duree: 1.1, pause: 0.2, effort: 'passage' },
  ]),
  { pose: basculerLeBassin(15), duree: 1.1, effort: 'passage' },
  {
    pose: basculerLeBassin(-15),
    duree: 1.3,
    pause: 3,
    effort: 'etirement',
    renfort: { FESSIERS: 0.8, ABDOMINAUX: 0.7 },
  },
];

const MAINS_DEVANT_LA_POITRINE: Bras = {
  main: [0.035, 1.3, 0.22],
  coude: [1, -0.5, 0],
  avecLeBuste: true,
  prise: [0, 1, 0.2],
};
const enFenteArriere = (torsion: number): Pose => ({
  bassin: [0, 0.515, -0.3],
  penche: 7,
  dos: -4,
  tete: 0,
  torsion,
  regard: torsion * 0.35,
  bras: MAINS_DEVANT_LA_POITRINE,
  jambe: { pied: [0.12, 0, 0], ouverture: 5, genou: [0.05, 0.2, 1] },
  jambeDroite: { pied: [0.12, 0, -0.74], talon: 52, genou: [0.05, -0.6, 1] },
});
const PIEDS_JOINTS: Pose = debout({
  bras: MAINS_DEVANT_LA_POITRINE,
  jambe: { pied: [0.12, 0, 0], ouverture: 5, genou: [0.1, 0, 1] },
});
const PIED_QUI_RECULE: Pose = {
  ...PIEDS_JOINTS,
  bassin: [0, 0.79, -0.1],
  penche: 5,
  jambeDroite: { pied: [0.12, 0.07, -0.42], talon: 34, genou: [0.05, 0, 1] },
};
const reculerPuisTourner: Cle[] = [
  {
    pose: enFenteArriere(0),
    duree: 1.2,
    pause: 0.1,
    effort: 'excentrique',
    par: [{ part: 0.45, pose: PIED_QUI_RECULE }],
  },
  { pose: enFenteArriere(42), duree: 0.9, pause: 0.9, effort: 'etirement' },
  { pose: enFenteArriere(0), duree: 0.8, effort: 'relachement' },
  {
    pose: PIEDS_JOINTS,
    duree: 1.1,
    pause: 0.3,
    effort: 'concentrique',
    par: [{ part: 0.55, pose: PIED_QUI_RECULE }],
  },
];

// WHY: talon collé et genou tendu, tout le corps pivote autour de la cheville. L'inclinaison donne
// la place des hanches et des épaules : c'est la droite du talon à la tête que demande la fiche.
const penchesSurLaCheville = (degres: number, talon: Triplet): Pick<Tronc, 'bassin' | 'penche'> => {
  const angle = degres / EN_DEGRES;
  return {
    bassin: [
      0,
      CHEVILLE + JAMBE_TENDUE * Math.cos(angle) + 0.0044,
      talon[2] + JAMBE_TENDUE * Math.sin(angle),
    ],
    penche: degres,
  };
};
const LE_MUR = 0.54;
const contreLeMur = (pose: Tronc, x: number, y: number): Bras =>
  poserLaMain(pose, [x, y, LE_MUR - 0.06], {
    coude: [0.7, -1, -0.2],
    paume: [0, 1, 0.04],
    pouce: [-1, 0, 0],
  });
const PIED_ARRIERE: Triplet = [0.1, 0, -0.6];
const pousserLeMurDesMains = (part: number): Pose => {
  const pose: Tronc = {
    ...penchesSurLaCheville(melanger(17, 30, part), PIED_ARRIERE),
    penche: melanger(42, 30, part),
    dos: -2,
    tete: 0,
    jambe: { pied: PIED_ARRIERE, ouverture: 0, genou: [0, 0, 1] },
    jambeDroite: { pied: [0.1, 0, 0.06], ouverture: 0, genou: [0.05, 0, 1] },
  };
  return { ...pose, bras: contreLeMur(pose, 0.23, 1.28) };
};

const PIEDS_LOIN: Triplet = [0.11, 0, -0.62];
const INCLINAISON_FINALE = 28;
const CORPS_ALIGNE = penchesSurLaCheville(INCLINAISON_FINALE, PIEDS_LOIN);
const EPAULES_AU_MUR = lEpaule(CORPS_ALIGNE);
const BUSTE = longueur(ajouter(EPAULES_AU_MUR, CORPS_ALIGNE.bassin, -1));
const SOUS_L_EPAULE = 0.04;
const COUDE_SUR_LE_MUR = ajouter(EPAULES_AU_MUR, [
  -0.03,
  -SOUS_L_EPAULE,
  Math.sqrt(0.254 ** 2 - SOUS_L_EPAULE ** 2 - 0.03 ** 2),
]);
const MUR_DES_COUDES = COUDE_SUR_LE_MUR[2] + 0.1;

// WHY: les avant-bras ne quittent pas le mur, donc l'épaule non plus. Seuls les talons descendent et
// les hanches s'avancent, jusqu'à ce que jambes et dos ne fassent plus qu'une ligne.
const poserLesTalons = (part: number): Pose => {
  const talon = melanger(15, 0, part);
  const angle = talon / EN_DEGRES;
  const [haut, devant] = [
    CHEVILLE * Math.cos(angle) + 0.14 * Math.sin(angle),
    PIEDS_LOIN[2] + 0.14 - 0.14 * Math.cos(angle) + CHEVILLE * Math.sin(angle),
  ];
  const hanches = (degres: number): Triplet => [
    0,
    haut + JAMBE_TENDUE * Math.cos(degres / EN_DEGRES) + 0.0044,
    devant + JAMBE_TENDUE * Math.sin(degres / EN_DEGRES),
  ];
  const jambes = resoudre(
    (degres) => longueur(ajouter(EPAULES_AU_MUR, hanches(degres), -1)) - BUSTE,
    0,
    INCLINAISON_FINALE,
  );
  const appui: Tronc = {
    bassin: hanches(jambes),
    tete: -22,
    jambe: { pied: PIEDS_LOIN, talon, ouverture: 0, genou: [0, 0, 1] },
  };
  const penche = resoudre(
    (degres) => EPAULES_AU_MUR[2] - lEpaule({ ...appui, penche: degres })[2],
    0,
    80,
  );
  return {
    ...appui,
    penche,
    bras: {
      bras: ajouter(COUDE_SUR_LE_MUR, lEpaule({ ...appui, penche }), -1),
      avant: [-0.12, 1, 0],
      coude: [0, -1, 0],
      paume: [-0.1, 1, 0],
      pouce: [-1, 0, 0],
    },
  };
};

const flechirLesDeuxGenoux = (part: number): Pose => {
  const pose: Tronc = {
    bassin: [0, melanger(0.885, 0.74, part), melanger(-0.08, -0.04, part)],
    penche: melanger(4, 7, part),
    dos: -3,
    tete: 0,
    jambe: { pied: [0.1, 0, -0.24], ouverture: 0, genou: [0, 0, 1] },
    jambeDroite: { pied: [0.1, 0, 0.1], ouverture: 0, genou: [0, 0, 1] },
  };
  return { ...pose, bras: MAIN_SUR_LA_HANCHE, brasDroit: contreLeMur(pose, 0.24, 1.28) };
};

const MARCHE_DEVANT: Decor = {
  type: 'caisson',
  lieu: [0.1, 0.09, 0.44],
  taille: [0.4, 0.18, 0.3],
  matiere: 'bois',
};
const talonSurLaMarche = (part: number): Pose => {
  const bassin: Triplet = [0, melanger(0.86, 0.82, part), melanger(-0.08, -0.17, part)];
  const pose: Tronc = {
    bassin,
    penche: melanger(8, 42, part),
    dos: -4,
    tete: melanger(0, -14, part),
    jambe: surLeTalon(bassin, melanger(0.15, 0.95, part), [0.1, 0.285, 0.36]),
    jambeDroite: { pied: [0.1, 0, -0.08], ouverture: 6, genou: [0.1, 0, 1] },
  };
  return {
    ...pose,
    bras: MAIN_SUR_LA_HANCHE,
    brasDroit: poserLaMain(
      pose,
      [-0.13, melanger(0.72, 0.64, part), melanger(0.1, 0.1, part)],
      { coude: [1, 0.1, -0.5], paume: [-0.3, -0.7, 0.8] },
      -1,
    ),
  };
};

const cerclerLesGenoux = (phase: number): Pose => {
  const [x, z] = [Math.sin(phase * TOUR), Math.cos(phase * TOUR)];
  const bassin: Triplet = [0.035 * x, 0.79 - 0.018 * z, -0.15 - 0.012 * z];
  const jambe = (sens: 1 | -1): Jambe => ({
    pied: [0.055, 0, -0.02],
    ouverture: 2,
    genou: [0.42 * x * sens, 0, 1],
  });
  const pose: Tronc = {
    bassin,
    penche: 47,
    dos: 4,
    tete: -14,
    jambe: jambe(1),
    jambeDroite: jambe(-1),
  };
  return {
    ...pose,
    ...aDeuxMains(pose, [0.06 * x, 0.61 - 0.01 * z, 0.13 + 0.035 * z], 0.085, {
      coude: [1, 0.1, -0.5],
      paume: [-0.15, -0.75, 0.75],
    }),
  };
};
const DANS_LES_DEUX_SENS: Cle[] = [
  ...surUnCycle(cerclerLesGenoux, 2.6),
  ...surUnCycle(cerclerLesGenoux, 2.6),
  ...surUnCycle((phase) => cerclerLesGenoux(1 - phase), 2.6),
  ...surUnCycle((phase) => cerclerLesGenoux(1 - phase), 2.6),
];

const PIEDS_LARGES: Jambe = { pied: [0.17, 0, -0.02], ouverture: 10, genou: [0.15, 0, 1] };
const DEBOUT_LARGE = { bassin: [0, 0.902, 0] as Triplet, jambe: PIEDS_LARGES };
const tournerLeBuste = (part: number): Pose =>
  debout({
    ...DEBOUT_LARGE,
    torsion: 46 * part,
    regard: 16 * part,
    dos: -3,
    bras: MAIN_A_LA_HANCHE_FIXE,
  });

const BALLON_TENU = { rayon: 0.27, devant: 0.6, haut: 1.32 };
const tournerAvecLeBallon = (part: number): Pose => {
  const angle = (48 * part) / EN_DEGRES;
  const avecLeBuste = ([x, y, z]: Triplet): Triplet => [
    x * Math.cos(angle) + z * Math.sin(angle),
    y,
    z * Math.cos(angle) - x * Math.sin(angle),
  ];
  const pose: Tronc = debout({
    ...DEBOUT_LARGE,
    torsion: 48 * part,
    regard: 14 * part,
    dos: -3,
    omoplates: -6,
  });
  const main = (sens: 1 | -1): Bras => {
    const paume = avecLeBuste([-0.36 * sens, 0, 1]);
    const pouce: Triplet = [0, 1, 0];
    return poserLaMain(
      pose,
      avecLeBuste([0.285 * sens, BALLON_TENU.haut, BALLON_TENU.devant - 0.13]),
      { coude: [1, -0.8, 0], paume: [paume[0] * sens, paume[1], paume[2]], pouce },
      sens,
    );
  };
  return { ...pose, bras: main(1), brasDroit: main(-1) };
};

const inclinerDebout = (part: number): Pose =>
  debout({
    ...DEBOUT_LARGE,
    bassin: [melanger(0, 0.035, part), 0.902, 0],
    flanc: 32 * part,
    oreille: 6 * part,
    bras: mainsDerriereLaTete([0.7, melanger(0.7, 1, part), 0]),
    brasDroit: MAIN_A_LA_HANCHE_FIXE,
  });

const CAISSON_SOUS_LA_BARRE = 0.34;
const EN_DESSOUS: Decor = {
  type: 'caisson',
  lieu: [0, CAISSON_SOUS_LA_BARRE / 2, 0.02],
  taille: [0.62, CAISSON_SOUS_LA_BARRE, 0.5],
  matiere: 'bois',
};
const seLaisserPendre = (part: number): Pose => {
  const tronc = {
    penche: melanger(1, 5, part),
    dos: melanger(-2, 4, part),
    flanc: melanger(-1, -7, part),
    torsion: melanger(0, -18, part),
    haussement: melanger(2, 17, part),
    tete: 0,
  };
  const epaule = lEpaule({ ...tronc, bassin: [0, 0, 0] }, 1);
  const main: Triplet = [0.14, HAUTEUR_DE_LA_BARRE, 0];
  const chute = Math.sqrt(0.585 ** 2 - (main[0] - epaule[0]) ** 2 - 0.02 ** 2);
  return {
    ...tronc,
    bassin: [melanger(0, -0.03, part), main[1] - chute - epaule[1], -0.02 - epaule[2]],
    bras: { main, coude: [1, 0, 0.2], prise: PRONATION },
    brasDroit: LE_LONG,
    jambe: { pied: [0.12, CAISSON_SOUS_LA_BARRE, 0], ouverture: 8, genou: [0.1, 0, 1] },
  };
};

const COUDE_HAUT: Triplet = [0.25, 1.66, 0.36];
const MONTANT_DE_PORTE: Decor = {
  type: 'caisson',
  lieu: [0.26, 1.08, COUDE_HAUT[2] + 0.095],
  taille: [0.16, 2.16, 0.1],
  matiere: 'bois',
};
const descendreLAisselle = (part: number): Pose => {
  const tronc = {
    penche: melanger(6, 27, part),
    dos: melanger(-2, -7, part),
    tete: melanger(-2, -10, part),
    haussement: melanger(2, 8, part),
  };
  const epaule = lEpaule({ ...tronc, bassin: [0, 0, 0] }, 0.8);
  const angle = melanger(38, 14, part) / EN_DEGRES;
  const [haut, devant] = [
    COUDE_HAUT[1] - 0.254 * Math.cos(angle),
    COUDE_HAUT[2] - 0.254 * Math.sin(angle),
  ];
  return {
    ...tronc,
    bassin: [0, haut - epaule[1], devant - epaule[2]],
    bras: {
      bras: [0, Math.cos(angle), Math.sin(angle)],
      avant: [-0.14, 1, 0],
      coude: [0, 0.3, 1],
      paume: [-0.1, 1, 0],
      pouce: [-1, 0, 0],
    },
    brasDroit: MAIN_SUR_LA_HANCHE,
    jambe: { pied: [0.12, 0, -0.42], talon: 16, genou: [0.05, 0, 1] },
    jambeDroite: { pied: [0.12, 0, 0.02], ouverture: 6, genou: [0.1, 0, 1] },
  };
};

const enDemiGenou = (part: number): Tronc => {
  const angle = melanger(2, 27, part) / EN_DEGRES;
  return {
    bassin: [0, 0.062 + 0.418 * Math.cos(angle), -0.12 + 0.418 * Math.sin(angle)],
    penche: melanger(2, -7, part),
    dos: melanger(-2, 5, part),
    jambe: { pied: [0.12, 0, 0.36], ouverture: 4, genou: [0.1, 0.4, 1] },
    jambeDroite: {
      cuisse: [0, -Math.cos(angle), -Math.sin(angle)],
      tibia: [0, 0.03, -1],
      genou: [0, 0, 1],
      pointe: [0, -0.28, -1],
    },
  };
};

export const ETIREMENTS_DEBOUT = differer({
  ischiosMolletALaSangle: () => ({
    azimut: 72,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(tirerSurLaSangle),
  }),
  ischiosAuxSangles: () => ({ ...DE_FACE, cles: etirer(seTenirAuxSangles(reculerLesHanches)) }),
  busteSuspendu: () => ({
    azimut: 72,
    cles: etirer(laisserPendreLeBuste, { aller: 2.6, retour: 2.6 }),
  }),
  enroulementVertebral: () => ({ azimut: 76, cles: repeter(enroulerLeDos(pendus), ENROULER) }),
  enroulementVertebralBarre: () => ({
    porte: 'mains',
    disques: 0.16,
    azimut: 70,
    decor: [MARCHE_STABLE],
    cles: repeter(enroulerLeDos(chargePendue(0.25, PRONATION, 0.17), MARCHE), ENROULER),
  }),
  enroulementVertebralHalteres: () => ({
    porte: 'mains',
    azimut: 70,
    cles: repeter(enroulerLeDos(chargePendue(0.26, [-0.35, 0, 1], 0.04)), ENROULER),
  }),
  enroulementVertebralKettlebell: () => ({
    porte: 'jointes',
    azimut: 70,
    decor: [MARCHE_STABLE],
    cles: repeter(enroulerLeDos(chargePendue(0.05, PRONATION, 0.2), MARCHE), ENROULER),
  }),
  quadricepsPiedSurBanc: () => ({
    azimut: 72,
    decor: [BANC_DERRIERE],
    cles: etirer(piedSurLeBanc),
  }),
  flechisseursDebout: () => ({ azimut: 72, cles: etirer(avancerLeBassin) }),
  flechisseursAuxSangles: () => ({ ...DE_FACE, cles: etirer(seTenirAuxSangles(enDemiGenou)) }),
  demiSquatsEnRythme: () => ({ azimut: 62, cles: DEMI_SQUATS }),
  accroupiAutourDuBallon: () => ({
    azimut: 66,
    decor: [
      {
        type: 'boule',
        lieu: BALLON_ENTRE_LES_JAMBES,
        rayon: RAYON_DU_BALLON,
        matiere: 'caoutchouc',
      },
    ],
    cles: etirer(serrerLeBallon),
  }),
  basculeDuBassinDebout: () => ({ azimut: 80, cles: BASCULES }),
  fenteArriereTorsion: () => ({
    azimut: 48,
    cles: [
      ...reculerPuisTourner,
      ...reculerPuisTourner.map(
        ({ pose, par, ...cle }): Cle => ({
          ...cle,
          pose: enMiroir(pose),
          par: par?.map((passage) => ({ ...passage, pose: enMiroir(passage.pose) })),
        }),
      ),
    ],
  }),
  molletMainsAuMur: () => ({
    azimut: 92,
    decor: [mur(LE_MUR)],
    cles: etirer(pousserLeMurDesMains),
  }),
  molletAvantBrasAuMur: () => ({
    azimut: 100,
    decor: [mur(MUR_DES_COUDES)],
    cles: etirer(poserLesTalons),
  }),
  soleaireAuMur: () => ({ azimut: 88, decor: [mur(LE_MUR)], cles: etirer(flechirLesDeuxGenoux) }),
  molletTalonSurMarche: () => ({
    azimut: 74,
    decor: [MARCHE_DEVANT],
    cles: etirer(talonSurLaMarche),
  }),
  cerclesDesGenouxJoints: () => ({ azimut: 34, cles: DANS_LES_DEUX_SENS }),
  torsionMainsAuxHanches: () => ({ azimut: 16, cles: dUnCoteALAutre(tournerLeBuste) }),
  torsionAvecBallon: () => ({
    azimut: 24,
    decor: [
      {
        type: 'boule',
        lieu: { os: 'mains' },
        rayon: BALLON_TENU.rayon,
        matiere: 'caoutchouc',
      },
    ],
    cles: dUnCoteALAutre(tournerAvecLeBallon),
  }),
  flancDebout: () => ({ azimut: 14, cles: etirer(inclinerDebout) }),
  suspensionAUneMain: () => ({
    azimut: 34,
    decor: [BARRE_FIXE, EN_DESSOUS],
    cles: etirer(seLaisserPendre),
  }),
  aisselleAuMur: () => ({
    azimut: 118,
    decor: [MONTANT_DE_PORTE],
    cles: etirer(descendreLAisselle),
  }),
});
