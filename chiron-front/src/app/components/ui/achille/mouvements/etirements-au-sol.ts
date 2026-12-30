import { differer } from '../differe';
import { Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, melanger, repeter, resoudre, selon } from './appuis';
import { auFilDuTour, surUnCycle } from './cardio';
import {
  Tronc,
  ajouter,
  contracterPuisCeder,
  dUnCoteALAutre,
  enVis,
  epauleDe,
  etirer,
  genouDe,
  hancheDe,
  jambeJusqua,
  longueur,
  normer,
  plante,
  poserLaMain,
  sangleAuPied,
  surLaSangle,
} from './etirements-communs';
import { lEpaule, melangerLesAxes, paumeAuSol } from './membres';
import { aGenoux } from './tronc';

const PAUME_AU_SOL = 0.045;
const BRAS_POSE = 0.509;

const JAMBE_DU_DESSOUS: Jambe = {
  cuisse: [-0.1, -0.06, 1],
  tibia: [-1, -0.03, 0.04],
  genou: [0, 0.1, 1],
};
const SUR_LE_FLANC: Tronc = {
  bassin: [0, 0.165, 0],
  roulis: 88,
  flanc: -15,
  oreille: -20,
  jambe: {},
  jambeDroite: JAMBE_DU_DESSOUS,
};
const TETE_SUR_LE_BRAS: Bras = {
  omoplates: 20,
  bras: [1, 0.03, 0.28],
  avant: [0.72, 0.18, -0.5],
  coude: [0.2, 0, 1],
  tendue: true,
  prise: [0, 1, 0],
};

const ramenerVersLEpaule = (part: number): Pose => {
  const pose: Tronc = {
    ...SUR_LE_FLANC,
    jambe: {
      cuisse: melangerLesAxes([0.5, 0.85, 0.42], [-0.6, 0.72, 0.5], part),
      tibia: melangerLesAxes([0.62, 0.75, 0.05], [0.42, 0.9, 0.05], part),
      genou: [-0.6, 0.3, 0.5],
      pointe: melangerLesAxes([-0.4, 0.6, 0.7], [-0.6, 0.35, 0.7], part),
    },
  };
  const genou = genouDe(hancheDe(pose), pose.jambe.cuisse!);
  return {
    ...pose,
    bras: poserLaMain(
      pose,
      ajouter(genou, [
        melanger(0.03, 0.06, part),
        selon(part, -0.02, 0.06, 0.035, 0),
        melanger(-0.06, -0.05, part),
      ]),
      {
        coude: [0, 0.4, -1],
        paume: [0.55, 0.2, 0.8],
        pouce: [0, 1, 0],
      },
    ),
    brasDroit: TETE_SUR_LE_BRAS,
  };
};

const VERS_L_ARRIERE = { genou: [0.3, 0.1, 1] as Triplet, pointe: [-1, 0.05, -0.3] as Triplet };
const quadricepsSurLeCote =
  (cuisses: [Triplet, Triplet], tibias: [Triplet, Triplet], sangle?: number) =>
  (part: number): Pose => {
    const pose: Tronc = {
      ...SUR_LE_FLANC,
      jambe: {
        cuisse: melangerLesAxes(cuisses[0], cuisses[1], part),
        tibia: melangerLesAxes(tibias[0], tibias[1], part),
        ...VERS_L_ARRIERE,
      },
    };
    const pied = plante(hancheDe(pose), pose.jambe);
    const main = sangle
      ? surLaSangle(pied, epauleDe(pose), sangle)
      : ajouter(pied, [0, 0.02, 0.05]);
    return {
      ...pose,
      bras: poserLaMain(pose, main, { coude: [0.2, 0.6, -1], prise: [0, 1, 0.2] }),
      brasDroit: TETE_SUR_LE_BRAS,
    };
  };

const allongerLeFlanc = (part: number): Pose => {
  const angle = melanger(62, -4, part) / EN_DEGRES;
  const vers: Triplet = [-Math.cos(angle), Math.sin(angle), 0.1];
  const pose: Tronc = {
    ...SUR_LE_FLANC,
    flanc: melanger(-13, 6, part),
    oreille: melanger(-20, -26, part),
    haussement: melanger(0, 10, part),
    jambe: {
      cuisse: melangerLesAxes([1, 0.02, 0.05], [1, -0.16, -0.3], part),
      tibia: melangerLesAxes([1, -0.02, 0.0], [1, -0.17, -0.32], part),
      genou: [0, 0.1, 1],
      pointe: [0.25, -0.1, 1],
    },
  };
  const epaule = epauleDe(pose);
  const main = ajouter(epaule, normer(vers), 0.5);
  return {
    ...pose,
    bras: { ...poserLaMain(pose, main, { tendue: true, coude: [0, 1, -0.2], prise: [0, 0.2, 1] }) },
    brasDroit: {
      omoplates: 26,
      ...poserLaMain(
        pose,
        ajouter(
          melangerLesAxes([-0.4, 0.16, 0.36], ajouter(main, [0.03, -0.05, 0.05]), part ** 2),
          [0, 0, 0.16 * Math.sin(Math.PI * part)],
        ),
        { omoplates: 26, coude: [0.5, -0.4, 1], prise: [0, 0.3, -1] },
        -1,
      ),
    },
  };
};

const COTE_DU_BANC: Decor = { type: 'banc', de: [-0.16, 0.4, 0.5], a: [-0.16, 0.4, -1.02] };
const pendreAuBordDuBanc = (part: number): Pose => {
  const pose: Tronc = {
    bassin: [0, 0.535, 0],
    penche: -90,
    dos: 2,
    tete: 8,
    jambe: {
      cuisse: melangerLesAxes([0.3, -0.1, 1], [0.3, -0.42, 0.9], part ** 3),
      tibia: melangerLesAxes([0.02, -1, -0.05], [0.0, -0.34, -0.95], part),
      genou: [0.1, 1, 0.3],
      pointe: melangerLesAxes([0.05, 0.1, 1], [0, -0.75, -0.7], part),
    },
    jambeDroite: { pied: [0.2, 0.44, 0.38], genou: [0.05, 1, 0.3] },
  };
  const pied = plante(hancheDe(pose), pose.jambe);
  return {
    ...pose,
    bras: poserLaMain(
      pose,
      melangerLesAxes([0.36, 0.16, -0.36], ajouter(pied, [0.02, -0.05, 0]), part),
      { coude: [1, 0, -0.4], prise: melangerLesAxes([0, 0, 1], [-0.4, 0.5, 0.6], part) },
    ),
    brasDroit: { main: [0.1, 0.71, -0.16], coude: [1, 0.1, 0.2], paume: [-1, 0.1, 0.4] },
  };
};

const LE_LONG_DU_SOL: Jambe = {
  cuisse: [0.05, -0.06, -1],
  tibia: [0.02, -0.03, -1],
  genou: [0, -1, 0],
  pointe: [0, -0.16, -1],
};
const FRONT_SUR_LES_MAINS: Bras = {
  main: [0.07, PAUME_AU_SOL, 0.69],
  coude: [1, 0.25, -0.1],
  paume: [-1, 0, 0.2],
};
const aPlatVentre = (reste: Partial<Pose>): Pose => ({
  bassin: [0, 0.12, 0],
  penche: 90,
  dos: -5,
  tete: -8,
  bras: FRONT_SUR_LES_MAINS,
  jambe: LE_LONG_DU_SOL,
  jambeDroite: LE_LONG_DU_SOL,
  ...reste,
});

const plierALaLimite = (part: number): Pose => {
  const angle = melanger(96, 134, part) / EN_DEGRES;
  const tibia: Triplet = [0, Math.sin(angle), -Math.cos(angle)];
  return aPlatVentre({
    jambe: {
      cuisse: [0.05, -0.06, -1],
      tibia,
      genou: [0, -1, 0],
      pointe: [0, 0.75, -0.55],
    },
  });
};

const releverLaCuisse = (part: number): Pose => {
  const pose = aPlatVentre({
    tete: -14,
    jambe: {
      cuisse: melangerLesAxes([0.05, -0.06, -1], [0.07, 0.24, -1], part),
      tibia: melangerLesAxes([0, 0.94, -0.35], [0, 0.72, 0.7], part),
      genou: [0, -1, -0.3],
      pointe: melangerLesAxes([0, 0.3, 1], [0, -0.6, 1], part),
    },
  });
  const main = surLaSangle(plante(hancheDe(pose), pose.jambe), [0.16, 0.34, 0.62], 0.86);
  const tenir = { coude: [0.8, 0.2, 1] as Triplet, pronation: 90 };
  return {
    ...pose,
    bras: poserLaMain(pose, main, tenir),
    brasDroit: poserLaMain(pose, ajouter(main, [-0.09, 0.0, 0.03]), tenir, -1),
  };
};

const demiArc = (part: number): Pose => {
  const pose = aPlatVentre({
    penche: melanger(90, 83, part),
    dos: melanger(-5, -40, part),
    tete: melanger(-8, -16, part),
    jambe: {
      cuisse: melangerLesAxes([0.06, -0.06, -1], [0.1, 0.3, -0.95], part),
      tibia: melangerLesAxes([0.04, 0.6, 0.8], [0.06, 0.72, 0.6], part),
      genou: [0, -1, -0.3],
      pointe: [0, 0.6, 0.75],
    },
    brasDroit: {
      main: [0.13, 0.05, 0.02],
      coude: [1, 0.3, 0.2],
      paume: [-0.2, 0, -1],
      pouce: [1, 0, 0],
    },
  });
  const pied = plante(hancheDe(pose), pose.jambe);
  return {
    ...pose,
    bras: poserLaMain(pose, ajouter(pied, [0.02, 0.03, -0.03]), {
      omoplates: melanger(4, 16, part),
      coude: [0.6, 1, 0.3],
      prise: [-1, 0, 0],
    }),
  };
};

const BRAS_EN_CROIX: Bras = {
  bras: [1, -0.1, 0.1],
  avant: [1, -0.04, 0.1],
  coude: [0, 1, 0],
  tendue: true,
  prise: [0, 0, 1],
};
const passerLeScorpion = (part: number): Pose => {
  const bascule = 62 * part;
  const pose: Tronc = aPlatVentre({
    bassin: [melanger(0, -0.02, part), melanger(0.12, 0.15, part), 0],
    roule: bascule,
    torsion: -bascule * 0.78,
    regard: -30 * part,
    dos: melanger(-5, -10, part),
  });
  const hanche = hancheDe(pose);
  const etendue = ajouter(hanche, [0.02, -0.03, -0.82]);
  const lance = 0.42 * Math.sin(Math.PI * part ** 0.85);
  const cheville = melangerLesAxes(etendue, [-0.5, 0.17, -0.36], part);
  return {
    ...pose,
    bras: BRAS_EN_CROIX,
    jambe: jambeJusqua(
      hanche,
      ajouter(cheville, [0, lance, 0]),
      melangerLesAxes([0, -1, -0.2], [0.35, 0.8, -0.8], part),
      melangerLesAxes([0, -0.16, -1], [-0.8, -0.35, 0.2], part),
    ),
  };
};

const decollerLaPoitrine = (part: number): Pose => {
  const vers: Triplet = [0.24, melanger(-0.06, 0.1, part), -1];
  return aPlatVentre({
    penche: melanger(90, 88, part),
    dos: melanger(-4, -30, part),
    tete: melanger(-4, 4, part),
    omoplates: melanger(0, 14, part),
    bras: { bras: vers, avant: vers, coude: [0.3, 1, 0], tendue: true, prise: [-1, 0, 0] },
  });
};

const A_QUATRE_PATTES = aGenoux(0);
const mainAPlat = (ecart = 0.24, z = 0.52): Bras => ({
  main: [ecart, PAUME_AU_SOL, z],
  coude: [0.7, 0, -1],
  paume: [0, 0, 1],
});

// WHY: mains et genoux sont plantés. L'inclinaison du buste n'est pas choisie : c'est la seule qui
// laisse l'épaule à une longueur de bras tendu de la main.
const appuyeSur = (appui: Tronc, main: Triplet, portee = BRAS_POSE): Tronc => {
  const penche = resoudre(
    (degres) => longueur(ajouter(lEpaule({ ...appui, penche: degres }), main, -1)) - portee,
    30,
    main[2] > 0.3 ? 100 : 84,
  );
  return { ...appui, penche };
};

const MAIN_SOUS_L_EPAULE: Triplet = [0.2, PAUME_AU_SOL, 0.4];
const quadricepsAQuatrePattes = (part: number): Pose => {
  const { jambe, ...genoux } = aGenoux(melanger(0, 20, part));
  const appui: Tronc = {
    ...genoux,
    dos: melanger(-4, -16, part),
    tete: -16,
    torsion: 26,
    regard: -16,
    jambeDroite: jambe,
    jambe: {
      cuisse: jambe.cuisse,
      tibia: melangerLesAxes([0, 0.8, -0.6], [0, 0.99, -0.05], part),
      genou: jambe.genou,
      pointe: [0, 0.75, -0.6],
    },
  };
  const penche = resoudre(
    (degres) =>
      longueur(ajouter(epauleDe({ ...appui, penche: degres }, -1), enVis(MAIN_SOUS_L_EPAULE), -1)) -
      BRAS_POSE,
    30,
    100,
  );
  const pose: Tronc = { ...appui, penche };
  const hanche = hancheDe(pose);
  const cheville = ajouter(genouDe(hanche, pose.jambe.cuisse!), normer(pose.jambe.tibia!), 0.4);
  return {
    ...pose,
    bras: poserLaMain(pose, ajouter(cheville, [0.01, 0.05, 0.02]), {
      omoplates: 16,
      coude: [0.6, 1, 0.2],
      prise: [-1, 0, 0],
    }),
    brasDroit: { main: MAIN_SOUS_L_EPAULE, coude: [0.7, 0, -1], paume: [0, 0, 1] },
  };
};

const MAINS_LOIN_DEVANT = 0.6;
const poseDeLEnfant = (part: number): Pose => {
  const appui = {
    ...aGenoux(melanger(0, -66, part)),
    dos: melanger(0, 34, part),
    tete: melanger(-10, 12, part),
  };
  const hauteur = selon(part, 0.53, 0.4, 0.27, 0.165);
  const penche = resoudre((degres) => lEpaule({ ...appui, penche: degres })[1] - hauteur, 40, 125);
  const pose: Tronc = { ...appui, penche, haussement: melanger(0, 10, part) };
  return {
    ...pose,
    bras: poserLaMain(pose, [0.2, PAUME_AU_SOL, MAINS_LOIN_DEVANT], {
      coude: [0.9, 0.4, -0.3],
      paume: [0, 0, 1],
    }),
  };
};

const tendreDerriere = (part: number): Pose => ({
  ...appuyeSur({ ...A_QUATRE_PATTES, dos: -6, tete: -14 }, [0.24, PAUME_AU_SOL, 0.52]),
  bras: mainAPlat(),
  jambeDroite: A_QUATRE_PATTES.jambe,
  jambe: {
    cuisse: melangerLesAxes([0.03, -1, 0.02], [0.03, 0.06, -1], part),
    tibia: melangerLesAxes([0, 0.03, -1], [0.02, 0.05, -1], part),
    genou: melangerLesAxes([0, 0, 1], [0, -1, 0], part),
    pointe: melangerLesAxes([0, -0.28, -1], [0, -1, -0.35], part),
  },
});

const LE_GENOU_FAIT_LE_TOUR = auFilDuTour([
  [0, 0.05, -1, 0.12, 0, 0.06, -1],
  [0.2, 0.72, -0.62, 0.3, 0.02, 0.0, -1],
  [0.4, 1, -0.08, -0.05, 0.05, 0.1, -1],
  [0.6, 0.72, 0.1, -0.72, 0.1, 0.62, -0.75],
  [0.78, 0.12, 0.04, -1, 0, 0.98, -0.25],
  [0.92, 0.05, -0.72, -0.55, 0, 0.45, -0.9],
]);
const cerclerLeGenou = (phase: number): Pose => {
  const [x, y, z, tx, ty, tz] = LE_GENOU_FAIT_LE_TOUR(phase);
  return {
    ...appuyeSur({ ...A_QUATRE_PATTES, dos: -4, tete: -14 }, [0.24, PAUME_AU_SOL, 0.52]),
    bras: mainAPlat(),
    jambeDroite: A_QUATRE_PATTES.jambe,
    jambe: {
      cuisse: [x, y, z],
      tibia: [tx, ty, tz],
      genou: [x, y - 0.3 * ty, z + 0.8],
      pointe: [0.1, ty - 0.4, tz - 0.3],
    },
  };
};

const RETOURNEES: Triplet = [0.21, PAUME_AU_SOL, 0.46];
const reculerSurLesPoignets = (part: number): Pose => {
  const appui = {
    ...aGenoux(melanger(2, -27, part)),
    dos: melanger(-4, 4, part),
    tete: -12,
  };
  return {
    ...appuyeSur(appui, RETOURNEES),
    bras: { main: RETOURNEES, coude: [0.4, 0, 1], ...paumeAuSol([0.05, -1]) },
  };
};

const RAYON_DU_BALLON = 0.27;
const BALLON_A_COTE: Triplet = [0.56, RAYON_DU_BALLON, 0.62];
const COUDE_SUR_LE_BALLON: Triplet = [0.52, 2 * RAYON_DU_BALLON + 0.045, 0.58];
const ouvrirSurLeBallon = (part: number): Pose => {
  const hauteur = melanger(0.6, 0.45, part);
  const appui = { ...A_QUATRE_PATTES, dos: -2, tete: -12, omoplates: melanger(0, 16, part) };
  const penche = resoudre((degres) => lEpaule({ ...appui, penche: degres })[1] - hauteur, 40, 125);
  const pose: Tronc = { ...appui, penche };
  const epaule = lEpaule(pose);
  const bras = normer(ajouter(COUDE_SUR_LE_BALLON, epaule, -1));
  return {
    ...pose,
    bras: { bras, avant: [0.25, -0.12, 1], coude: [1, 0.2, -0.4], paume: [0.1, -0.25, 1] },
    brasDroit: poserLaMain(
      pose,
      [-0.26, PAUME_AU_SOL, 0.55],
      { coude: [1, 0.5, -0.8], paume: [0, 0, 1] },
      -1,
    ),
  };
};

const TALON: Triplet = [0.12, 0.17, -0.42];
const ouvrirVersLeCiel = (part: number): Pose => {
  const appui = {
    ...aGenoux(melanger(-34, 6, part)),
    dos: melanger(-12, -58, part),
    tete: melanger(0, -14, part),
    omoplates: melanger(8, 22, part),
  };
  const penche = resoudre(
    (degres) => 0.578 - longueur(ajouter(lEpaule({ ...appui, penche: degres }), TALON, -1)),
    -75,
    20,
  );
  return {
    ...appui,
    penche,
    bras: { main: TALON, coude: [0.4, 0, -1], prise: [-1, 0, 0] },
  };
};

const BALLON_SOUS_LE_VENTRE: Decor = {
  type: 'boule',
  lieu: [0, 0.28, -0.03],
  rayon: 0.28,
  matiere: 'caoutchouc',
};
const pendreSurLeBallon = (part: number): Pose => {
  const pose: Tronc = {
    bassin: [0, 0.665, -0.02],
    penche: melanger(104, 112, part),
    dos: melanger(14, 40, part),
    tete: melanger(-10, 14, part),
    jambe: {
      pied: [0.17, 0, -0.52],
      talon: 24,
      genou: [0.15, -0.2, 1],
    },
  };
  return {
    ...pose,
    bras: poserLaMain(pose, [0.27, PAUME_AU_SOL, melanger(0.66, 0.6, part)], {
      coude: [1, 0.2, 0.1],
      paume: [0.1, 0, 1],
    }),
  };
};

const GENOU_AU_SOL: Triplet = [-0.0937, 0.062, -0.12];
const avancerLesHanches =
  (bras: (pose: Tronc) => Bras) =>
  (part: number): Pose => {
    const angle = melanger(2, 27, part) / EN_DEGRES;
    const bassin: Triplet = [
      0,
      GENOU_AU_SOL[1] + 0.418 * Math.cos(angle),
      GENOU_AU_SOL[2] + 0.418 * Math.sin(angle),
    ];
    const pose: Tronc = {
      bassin,
      penche: melanger(2, -7, part),
      dos: melanger(-2, 5, part),
      tete: 0,
      jambe: { pied: [0.12, 0, 0.36], ouverture: 4, genou: [0.1, 0.4, 1] },
      jambeDroite: {
        cuisse: [0, -Math.cos(angle), -Math.sin(angle)],
        tibia: [0, 0.03, -1],
        genou: [0, 0, 1],
        pointe: [0, -0.28, -1],
      },
    };
    return { ...pose, bras: bras(pose) };
  };
const surLaCuisseAvant = (pose: Tronc): Bras =>
  poserLaMain(pose, ajouter(genouDe(hancheDe(pose), jambeAvant(pose)), [0.0, 0.1, -0.12]), {
    coude: [1, 0.1, -0.5],
    paume: [-0.5, -0.3, 1],
  });
const jambeAvant = ({ bassin }: Tronc): Triplet => {
  const hanche = hancheDe({ bassin });
  return jambeJusqua(hanche, [0.12, 0.0889, 0.36], [0.1, 0.6, 1], [0, 0, 1]).cuisse!;
};

export const ETIREMENTS_AU_SOL = differer({
  adducteursSurLeCote: () => ({ azimut: 20, cles: etirer(ramenerVersLEpaule) }),
  quadricepsALaSangleSurLeCote: () => ({
    azimut: 158,
    decor: sangleAuPied('mainG'),
    cles: etirer(
      quadricepsSurLeCote(
        [
          [1, 0.02, 0.2],
          [0.97, 0.03, -0.24],
        ],
        [
          [0.05, 0, -1],
          [-0.86, 0.02, -0.5],
        ],
        0.4,
      ),
    ),
  }),
  quadricepsSurLeCote: () => ({
    azimut: 158,
    cles: etirer(
      quadricepsSurLeCote(
        [
          [0.96, 0.02, 0.36],
          [0.98, 0.02, -0.14],
        ],
        [
          [-0.72, 0, -0.7],
          [-0.92, 0.02, -0.38],
        ],
      ),
    ),
  }),
  allongementDuFlanc: () => ({ azimut: 14, cles: etirer(allongerLeFlanc) }),
  quadricepsAuBordDuBanc: () => ({
    azimut: 66,
    decor: [COTE_DU_BANC],
    cles: etirer(pendreAuBordDuBanc),
  }),
  quadricepsSurLeVentreContracteRelache: () => ({
    azimut: 74,
    cles: contracterPuisCeder(plierALaLimite, { QUADRICEPS: 1 }),
  }),
  quadricepsSurLeVentreALaSangle: () => ({
    azimut: 74,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(releverLaCuisse),
  }),
  demiArc: () => ({ azimut: 74, cles: etirer(demiArc) }),
  scorpion: () => ({ azimut: 150, cles: dUnCoteALAutre(passerLeScorpion) }),
  extensionLombaireAuSol: () => ({
    azimut: 74,
    cles: repeter(decollerLaPoitrine, {
      aller: 1.2,
      retour: 1.8,
      enHaut: 1,
      enBas: 0.3,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    }),
  }),
  quadricepsAQuatrePattes: () => ({ azimut: 74, cles: etirer(quadricepsAQuatrePattes) }),
  poseDeLEnfant: () => ({ azimut: 74, cles: etirer(poseDeLEnfant) }),
  extensionDeJambeAQuatrePattes: () => ({
    azimut: 74,
    cles: repeter(tendreDerriere, {
      aller: 1.4,
      retour: 1.6,
      enHaut: 1,
      enBas: 0.2,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    }),
  }),
  cerclesDuGenouAQuatrePattes: () => ({ azimut: 128, cles: surUnCycle(cerclerLeGenou, 3.6, 18) }),
  avantBrasAQuatrePattes: () => ({ azimut: 60, cles: etirer(reculerSurLesPoignets) }),
  pectorauxSurBallon: () => ({
    azimut: 34,
    decor: [{ type: 'boule', lieu: BALLON_A_COTE, rayon: RAYON_DU_BALLON, matiere: 'caoutchouc' }],
    cles: etirer(ouvrirSurLeBallon),
  }),
  regardAuPlafond: () => ({ azimut: 74, cles: etirer(ouvrirVersLeCiel) }),
  pyramideSurBallon: () => ({
    azimut: 74,
    decor: [BALLON_SOUS_LE_VENTRE],
    cles: etirer(pendreSurLeBallon),
  }),
  flechisseursAGenoux: () => ({ azimut: 70, cles: etirer(avancerLesHanches(surLaCuisseAvant)) }),
});
