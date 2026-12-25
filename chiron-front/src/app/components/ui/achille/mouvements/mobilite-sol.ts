import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { Repetition, EN_DEGRES, jalonner, melanger, repeter, resoudre } from './appuis';
import { BRAS_JUSQU_A_LA_PAUME, lEpaule, melangerLesAxes, paumeAuSol } from './membres';
import { surLeBuste } from './postures';
import { aGenoux, auSol } from './tronc';

const FEMUR = 0.4137;
const TIBIA = 0.4118;
const DEMI_BASSIN = 0.0937;
const PAUME_AU_SOL = 0.045;

const DOUCEMENT: Repetition = {
  aller: 2,
  retour: 2,
  enHaut: 1,
  enBas: 0.5,
  effortAller: 'passage',
  effortRetour: 'passage',
};

const GENOUX = aGenoux(0);
const HAUTEUR_DES_EPAULES = PAUME_AU_SOL + BRAS_JUSQU_A_LA_PAUME;
const EPAULES_EN_QUADRUPEDIE = 0.52;
const mainPlantee = (ecart = 0.24, z = EPAULES_EN_QUADRUPEDIE): Bras => ({
  main: [ecart, PAUME_AU_SOL, z],
  coude: [0.7, 0, -1],
  paume: [0, 0, 1],
});

// WHY: mains et genoux ne quittent pas le sol. Quand le dos s'arrondit ou que le buste tourne, c'est
// l'inclinaison du bassin qui garde l'épaule d'appui à une longueur de bras de sa main.
const enAppuiSurLaDroite = (
  forme: Pick<Pose, 'dos' | 'torsion' | 'omoplates'>,
  hauteur = HAUTEUR_DES_EPAULES,
): Omit<Pose, 'bras'> => {
  const vueEnMiroir = { ...GENOUX, ...forme, torsion: -(forme.torsion ?? 0) };
  const penche = resoudre(
    (degres) => lEpaule({ ...vueEnMiroir, penche: degres })[1] - hauteur,
    20,
    130,
  );
  return { ...GENOUX, ...forme, penche };
};

const arrondirLeDos = (part: number): Pose => ({
  ...enAppuiSurLaDroite({
    dos: melanger(-4, 52, part),
    omoplates: melanger(-6, 16, part),
  }),
  tete: melanger(-14, 40, part),
  bras: mainPlantee(0.22),
});

const EPAULE_QUI_CEDE = 0.47;
const COUDE_OUVERT: Bras = surLeBuste([0.1, 1.61, -0.06], [1, 0.1, 0.15], [-1, 0.3, 0]);
const ouvrirVersLePlafond = (part: number): Pose => ({
  ...enAppuiSurLaDroite(
    { dos: 2, torsion: melanger(-34, 46, part), omoplates: melanger(-4, -18, part) },
    melanger(HAUTEUR_DES_EPAULES, EPAULE_QUI_CEDE, part),
  ),
  tete: -6,
  regard: melanger(-8, 30, part),
  bras: COUDE_OUVERT,
  brasDroit: mainPlantee(),
});

const HAUT_DU_BRAS_AU_SOL = 0.085;
const BRAS_ET_MAIN = 0.68;
const auBout = (degres: number): Triplet => [
  Math.cos(degres / EN_DEGRES),
  Math.sin(degres / EN_DEGRES),
  0.1,
];

const enfilerLeBras = (part: number): Pose => {
  const versLeSol = Math.max(0, part);
  const versLeCiel = Math.max(0, -part);
  const torsion = melanger(0, 48, versLeCiel) - melanger(0, 58, versLeSol);
  const pose = enAppuiSurLaDroite(
    { dos: melanger(2, 14, versLeSol), torsion, omoplates: melanger(-4, -18, versLeCiel) },
    melanger(HAUTEUR_DES_EPAULES, EPAULE_QUI_CEDE, versLeCiel),
  );
  const penche =
    part <= 0
      ? pose.penche
      : resoudre(
          (degres) =>
            lEpaule({ ...pose, penche: degres })[1] -
            melanger(HAUTEUR_DES_EPAULES, HAUT_DU_BRAS_AU_SOL, part),
          60,
          140,
        );
  const hauteur = melanger(HAUTEUR_DES_EPAULES, HAUT_DU_BRAS_AU_SOL, versLeSol);
  const sousLeCorps = 180 + Math.asin((hauteur - 0.07) / BRAS_ET_MAIN) * EN_DEGRES;
  const angle = part < 0 ? melanger(sousLeCorps - 360, 84, versLeCiel) : sousLeCorps - 360;
  const pli = 60 * Math.max(0, 1 - Math.abs(part + 0.2) * 2.4);
  return {
    ...pose,
    penche,
    tete: melanger(-8, 14, versLeSol),
    regard: part < 0 ? 34 * -part : 12 * -part,
    bras: {
      bras: auBout(angle),
      avant: auBout(angle - pli),
      coude: [0, 0, -1],
      tendue: true,
      prise: part < 0 ? [-0.2, 0, 1] : melangerLesAxes([0, 0, 1], [0, 0.1, -1], part),
    },
    brasDroit: mainPlantee(0.26, melanger(EPAULES_EN_QUADRUPEDIE, 0.62, versLeSol)),
  };
};
const passerParLeMilieu = (part: number) => enfilerLeBras(melanger(-1, 1, part));

const GENOUX_ECARTES = 0.37;
const reculerEnGrenouille = (part: number): Pose => {
  const recul = melanger(0.02, -0.245, part);
  const lateral = GENOUX_ECARTES - DEMI_BASSIN;
  const haut = Math.sqrt(FEMUR ** 2 - lateral ** 2 - recul ** 2);
  const appui: Omit<Pose, 'bras'> = {
    bassin: [0, 0.066 + haut, recul],
    dos: melanger(-6, 2, part),
    tete: melanger(-18, -12, part),
    jambe: {
      cuisse: [lateral, -haut, -recul],
      tibia: [0.04, 0.02, -1],
      genou: [0.4, 0, 1],
      pointe: [1, -0.1, -0.35],
    },
  };
  const penche = resoudre(
    (degres) => lEpaule({ ...appui, penche: degres })[1] - melanger(0.53, 0.36, part),
    40,
    110,
  );
  return { ...appui, penche, bras: mainPlantee(0.24, 0.5) };
};

const ALLONGE_SUR_LE_VENTRE = 0.12;
const MAINS_SOUS_LES_EPAULES = 0.47;
const releverLaPoitrine = (part: number): Pose => ({
  bassin: [0, ALLONGE_SUR_LE_VENTRE, 0],
  penche: melanger(90, 82, part),
  dos: melanger(-4, -62, part),
  tete: melanger(-6, -16, part),
  haussement: -4,
  bras: {
    main: [0.29, PAUME_AU_SOL, MAINS_SOUS_LES_EPAULES],
    coude: [0.5, 0.8, -1],
    paume: [0, 0, 1],
  },
  jambe: {
    cuisse: [0.06, -0.06, -1],
    tibia: [0.02, -0.03, -1],
    genou: [0, -1, 0],
    pointe: [0, -0.16, -1],
  },
});

const JAMBES_A_ANGLE_DROIT: Pick<Pose, 'jambe' | 'jambeDroite'> = {
  jambe: { cuisse: [0.04, -0.1, 1], tibia: [1, -0.1, 0.06], genou: [0, 0.1, 1] },
  jambeDroite: { cuisse: [0, -0.06, 1], tibia: [-1, -0.03, 0.04], genou: [0, 0.1, 1] },
};
const ouvrirLeLivre = (part: number): Pose => {
  const angle = melanger(-12, 158, part) / EN_DEGRES;
  const vers: Triplet = [melanger(-0.02, -0.25, part), Math.sin(angle), Math.cos(angle)];
  return {
    bassin: [0, 0.165, 0],
    roulis: 88,
    flanc: -15,
    torsion: melanger(-6, 66, part),
    oreille: -14,
    regard: melanger(0, 34, part),
    bras: { bras: vers, avant: vers, coude: [1, 0, 0], tendue: true, prise: [-1, 0, 0] },
    brasDroit: {
      omoplates: 26,
      bras: [0, 0.02, 1],
      avant: [0, 0, 1],
      coude: [-1, 0, 0],
      tendue: true,
      prise: [1, 0, 0],
    },
    ...JAMBES_A_ANGLE_DROIT,
  };
};

const normer = (v: number[]) => v.map((axe) => axe / Math.hypot(...v)) as Triplet;
const APPUI_DES_PIEDS = { ecart: 0.37, devant: 0.38 };

// WHY: les pieds restent plantés, seuls les genoux tombent d'un côté puis de l'autre. La hanche et la
// cheville sont donc connues à chaque image ; le genou est le seul point qui garde leurs longueurs.
const genouTombe = (
  sens: 1 | -1,
  chute: number,
  hanche: Triplet,
  { ecart, devant }: typeof APPUI_DES_PIEDS,
): Jambe => {
  const cote = Math.abs(chute);
  const cheville: Triplet = [sens * ecart, melanger(0.089, 0.062, cote), devant];
  const axe = cheville.map((valeur, rang) => valeur - hanche[rang]);
  const corde = Math.hypot(...axe);
  const sensDeLaChute = chute * 0.5 * Math.PI;
  const vers = [Math.sin(sensDeLaChute), Math.max(0.02, Math.cos(sensDeLaChute)), 0.12];
  const long = axe.reduce((somme, valeur, rang) => somme + valeur * vers[rang], 0) / corde ** 2;
  const travers = normer(vers.map((valeur, rang) => valeur - long * axe[rang]));
  const avance = (FEMUR ** 2 - TIBIA ** 2 + corde ** 2) / (2 * corde);
  const ecartDuGenou = Math.sqrt(Math.max(0, FEMUR ** 2 - avance ** 2));
  const genou = axe.map((valeur, rang) => (valeur / corde) * avance + travers[rang] * ecartDuGenou);
  const tibia = axe.map((valeur, rang) => valeur - genou[rang]);
  const vu = ([x, y, z]: number[]): Triplet => [x * sens, y, z];
  const aPlat: Triplet = [sens * 0.45, 0, 1];
  const devantDuTibia = normer(travers.map((valeur, rang) => valeur + (0.5 * tibia[rang]) / TIBIA));
  return {
    cuisse: vu(genou),
    tibia: vu(tibia),
    genou: vu(travers),
    pointe: vu(melangerLesAxes(aPlat, devantDuTibia, cote)),
    versant: 0,
  };
};

const jambesTombees = (
  chute: number,
  pose: { bassin: Triplet; lacet: number },
  pieds = APPUI_DES_PIEDS,
): Pick<Pose, 'jambe' | 'jambeDroite'> => {
  const angle = pose.lacet / EN_DEGRES;
  const hanche = (sens: 1 | -1): Triplet => [
    pose.bassin[0] + sens * DEMI_BASSIN * Math.cos(angle),
    pose.bassin[1],
    pose.bassin[2] - sens * DEMI_BASSIN * Math.sin(angle),
  ];
  return {
    jambe: genouTombe(1, chute, hanche(1), pieds),
    jambeDroite: genouTombe(-1, chute, hanche(-1), pieds),
  };
};

const basculerLesGenoux = (chute: number): Pose => {
  const assise = { bassin: [0, 0.118, 0] as Triplet, lacet: 26 * chute };
  const main = (sens: 1 | -1): Bras => ({
    main: [0.28 - sens * 0.05 * chute, PAUME_AU_SOL, -0.19 - sens * 0.05 * chute],
    coude: [0.5, 0.1, -1],
    ...paumeAuSol([0.6, -1]),
  });
  return {
    ...assise,
    penche: -9,
    dos: 2,
    tete: 6,
    torsion: -8 * chute,
    bras: main(1),
    brasDroit: main(-1),
    ...jambesTombees(chute, assise),
  };
};

const essuyer = (amplitude: number, chemin: (chute: number) => Pose, pause: number): Cle[] =>
  ([1, -1] as const).map((cote) => ({
    duree: 2.4,
    pause,
    effort: 'passage',
    pose: chemin(cote * amplitude),
    par: jalonner((part) => chemin(melanger(-cote, cote, part) * amplitude), 7),
  }));

const PIEDS_LARGES = { ecart: 0.33, devant: 0.46 };
const tournerLesHanches = (chute: number): Pose => {
  const assise = { bassin: [0, 0.118, 0] as Triplet, lacet: 4 * chute };
  return {
    ...assise,
    penche: -24,
    dos: 4,
    tete: 16,
    bras: { main: [0.27, PAUME_AU_SOL, -0.38], coude: [0.5, 0.1, -1], ...paumeAuSol([0.5, -1]) },
    ...jambesTombees(chute, assise, PIEDS_LARGES),
  };
};

const ASSISE_EN_SIRENE = { bassin: [0, 0.118, 0] as Triplet, lacet: -16 };
const sInclinerEnSirene = (part: number): Pose => ({
  ...ASSISE_EN_SIRENE,
  ...jambesTombees(-1, ASSISE_EN_SIRENE, { ecart: 0.36, devant: 0.3 }),
  penche: 0,
  roulis: melanger(-2, 5, part),
  flanc: melanger(-2, 38, part),
  oreille: melanger(0, 12, part),
  torsion: 12,
  bras: {
    bras: [melanger(0.75, -0.32, part), melanger(0.75, 1, part), 0.06],
    avant: [melanger(0.6, -0.85, part), melanger(0.95, 0.9, part), 0.08],
    coude: [1, 0, -0.3],
    tendue: true,
    prise: [0, 0, -1],
  },
  brasDroit: {
    main: [melanger(0.33, 0.62, part), PAUME_AU_SOL, melanger(-0.02, 0.02, part)],
    coude: [0.6, 0.3, -1],
    paume: [1, 0, 0.3],
  },
});

const abaisserLesBras = (part: number): Pose => {
  const angle = melanger(0, 87, part) / EN_DEGRES;
  const vers: Triplet = [0.06, Math.cos(angle), -Math.sin(angle)];
  return auSol({
    bras: {
      bras: vers,
      avant: vers,
      coude: [0.6, 0, 1],
      tendue: true,
      prise: [0, -Math.sin(angle), -Math.cos(angle)],
    },
  });
};

const BORD_DU_BANC: Decor = { type: 'banc', de: [0, 0.4, 0.1], a: [0, 0.4, -1.08] };
const GENOU_TENU: Jambe = { cuisse: [0.04, 1, -0.5], tibia: [0, -0.6, 0.9], genou: [0, 1, 0.3] };
const laisserPendre = (part: number): Pose => ({
  bassin: [0, 0.535, 0],
  penche: -90,
  dos: 4,
  tete: 8,
  bras: { main: [-0.05, 0.86, -0.19], coude: [1, 0, -0.3], paume: [-1, 0.2, 0.1] },
  brasDroit: { main: [0.14, 0.84, -0.19], coude: [1, 0, -0.3], paume: [-1, 0.2, 0.1] },
  jambe: {
    cuisse: melangerLesAxes(GENOU_TENU.cuisse!, [0.06, -0.06, 1], part),
    tibia: melangerLesAxes(GENOU_TENU.tibia!, [0, -1, 0.22], part),
    genou: [0.05, 1, 0.4],
    pointe: [0.05, melanger(0.4, -0.25, part), 1],
  },
  jambeDroite: GENOU_TENU,
});

export const MOBILITE_SOL = differer({
  dosRondAQuatrePattes: () => ({
    azimut: 78,
    cles: repeter(arrondirLeDos, { ...DOUCEMENT, enHaut: 3.5, effortAller: 'concentrique' }),
  }),
  rotationThoraciqueAQuatrePattes: () => ({
    azimut: 38,
    cles: repeter(ouvrirVersLePlafond, DOUCEMENT),
  }),
  enfilerLAiguille: () => ({
    azimut: 34,
    cles: repeter(passerParLeMilieu, { ...DOUCEMENT, aller: 3, retour: 3, paliers: 9 }),
  }),
  reculEnGrenouille: () => ({ azimut: 48, cles: repeter(reculerEnGrenouille, DOUCEMENT) }),
  extensionDuDosAuSol: () => ({
    azimut: 74,
    cles: repeter(releverLaPoitrine, { ...DOUCEMENT, enHaut: 1.5, effortRetour: 'excentrique' }),
  }),
  livreOuvert: () => ({
    azimut: 14,
    cles: repeter(ouvrirLeLivre, { ...DOUCEMENT, aller: 2.6, retour: 2.6, paliers: 9 }),
  }),
  genouxDUnCoteALAutre: () => ({ azimut: 26, cles: essuyer(1, basculerLesGenoux, 0.7) }),
  rotationDeHancheAssise: () => ({ azimut: 26, cles: essuyer(0.62, tournerLesHanches, 0.6) }),
  sirene: () => ({
    azimut: 10,
    cles: repeter(sInclinerEnSirene, { ...DOUCEMENT, enHaut: 1.6 }),
  }),
  flexionDEpauleAuSol: () => ({
    azimut: 74,
    cles: repeter(abaisserLesBras, { ...DOUCEMENT, enHaut: 1.2 }),
  }),
  testDeThomas: () => ({
    azimut: 72,
    decor: [BORD_DU_BANC],
    cles: repeter(laisserPendre, { ...DOUCEMENT, enHaut: 3 }),
  }),
});
