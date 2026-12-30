import { differer } from '../differe';
import { Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  Repetition,
  Sagittal,
  melanger,
  repeter,
  resoudre,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import {
  PAUMES_FACE_A_FACE,
  POUCES_EN_HAUT,
  PRONATION,
  SUPINATION,
  brasVersLAncre,
  coudeSous,
  lEpaule,
  melangerLesAxes,
  pencherAvec,
  pliNaturel,
  plierLeCoude,
  versLaPoulie,
} from './membres';
import { JAMBE_VERROUILLEE, allonge, enPlanche, renverse, surLesOrteils } from './postures';

type Appui = Omit<Pose, 'bras'>;

export const TIRER: Repetition = {
  aller: 1.2,
  retour: 1.8,
  enHaut: 0.35,
  enBas: 0.2,
  effortAller: 'concentrique',
  effortRetour: 'excentrique',
};
export const DESCENDRE: Repetition = {
  aller: 1.8,
  retour: 1.2,
  enBas: 0.2,
  enHaut: 0.25,
  effortAller: 'excentrique',
  effortRetour: 'concentrique',
};
export const ACCROCHE_DEVANT: Triplet = [0.06, 2.35, 0.8];
export const ACCROCHE_AU_DESSUS: Triplet = [0.1, 2.45, 1.05];
const FLEXION_DE_LA_CHEVILLE = 18;

export const incline = (degres: number): Appui => {
  const angle = (degres * Math.PI) / 180;
  const talon = Math.max(0, degres - FLEXION_DE_LA_CHEVILLE);
  const { cheville, jambe } = surLesOrteils(0.12, talon, { ecart: 0.1 });
  return {
    bassin: [
      0,
      cheville.y + JAMBE_VERROUILLEE * Math.cos(angle),
      cheville.z + JAMBE_VERROUILLEE * Math.sin(angle),
    ],
    penche: degres,
    tete: -12,
    jambe,
  };
};

const eloignement = (a: Triplet, b: Triplet) => Math.hypot(...a.map((axe, rang) => axe - b[rang]));

export type Tenue = (pose: Appui, part: number) => { bras: Bras } & Partial<Appui>;

// WHY: une sangle ne s'étire pas. Quand les mains se rapprochent du corps, c'est donc le corps tout
// entier qui pivote autour des pieds ; son angle est le seul qui garde la longueur de la sangle.
export function tenirLaSangle(
  ancre: Triplet,
  corps: (degres: number) => Appui,
  de: number,
  tenue: Tenue,
): (part: number) => Pose {
  const sens = corps === renverse ? -1 : 1;
  const main = (degres: number, part: number) => tenue(corps(degres), part).bras.main!;
  const longueur = eloignement(main(de, 0), ancre);
  return (part) => {
    const degres =
      sens *
      resoudre(
        (angle) => sens * (longueur - eloignement(main(sens * angle, part), ancre)),
        sens > 0 ? 5 : -80,
        sens > 0 ? 82 : -2,
      );
    const pose = corps(degres);
    return { ...pose, ...tenue(pose, part) };
  };
}

export const ramener =
  (
    arrivee: Sagittal,
    ecart: [number, number],
    prise: Triplet | number,
    coudes: Triplet,
    accroche = ACCROCHE_DEVANT,
  ): Tenue =>
  (appui, part) => {
    const corps = {
      ...appui,
      omoplates: melanger(-9, 13, Math.min(1, part * 1.4)),
      dos: melanger(0, -4, part),
    };
    const depart = brasVersLAncre({ ...appui, omoplates: -9 }, ecart[0], accroche);
    const main = melangerLesAxes(depart, [ecart[1], ...surLeThorax(corps, arrivee)], part);
    const sousLaSangle = coudeSous(main, lEpaule(corps), versLaPoulie(accroche)(main));
    return {
      omoplates: corps.omoplates,
      dos: corps.dos,
      bras: {
        main,
        coude: melangerLesAxes(coudes, sousLaSangle, Math.min(1, part * 1.8)),
        ...(typeof prise === 'number' ? { pronation: prise } : { prise }),
      },
    };
  };

export const surLeRepereDuBuste = (appui: Appui, axe: Triplet): Triplet =>
  pencherAvec(axe, (appui.penche ?? 0) + (appui.dos ?? 0));

// WHY: bras tendus, la main décrit un arc autour de l'épaule. Quand elle part en haut et finit en bas, la
// corde de cet arc passe par l'épaule, et le bras se replierait pour rien.
const surLArc = (de: Triplet, vers: Triplet, part: number): Triplet => {
  const [a, b] = [de, vers].map((axe) => axe.map((x) => x / Math.hypot(...axe)));
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (angle < 1e-3) return vers;
  const [avant, apres] = [1 - part, part].map((x) => Math.sin(x * angle) / Math.sin(angle));
  return a.map((axe, rang) => axe * avant + b[rang] * apres) as Triplet;
};

export const ouvrirBrasTendus =
  (arrivee: Triplet, prises: [Triplet, Triplet], flexion: [number, number] = [6, 10]): Tenue =>
  (appui, part) => {
    const corps = { ...appui, omoplates: melanger(-6, 14, part) };
    const versLaSangle = brasVersLAncre(corps, 0.2, ACCROCHE_DEVANT).map(
      (axe, rang) => axe - lEpaule(corps)[rang],
    ) as Triplet;
    const bras = surLArc(versLaSangle, surLeRepereDuBuste(corps, arrivee), part);
    return {
      omoplates: corps.omoplates,
      bras: plierLeCoude(corps, {
        bras,
        flexion: melanger(...flexion, part),
        vers: pliNaturel(bras),
        prise: melangerLesAxes(prises[0], prises[1], part),
      }),
    };
  };

// WHY: au départ le bras prolonge la sangle, sinon elle ne tire sur rien. Ensuite le coude ne bouge
// plus dans l'espace du buste : seul l'avant-bras se replie, et les mains arrivent aux tempes.
export const curlDebout =
  (prise: Triplet): Tenue =>
  (appui, part) => {
    const epaule = lEpaule(appui);
    const versLaSangle = brasVersLAncre(appui, 0.15, ACCROCHE_DEVANT).map(
      (axe, rang) => axe - epaule[rang],
    ) as Triplet;
    const coudesHauts = surLeRepereDuBuste(appui, [-0.12, -0.06, 1]).map(
      (axe) => axe * 0.59,
    ) as Triplet;
    return {
      bras: plierLeCoude(appui, {
        bras: melangerLesAxes(versLaSangle, coudesHauts, Math.min(1, part * 1.3)),
        flexion: melanger(5, 112, part),
        vers: surLeRepereDuBuste(appui, [0, 1, 0]),
        ecart: 0.15,
        prise,
      }),
    };
  };

export const pompeAuxSangles: Tenue = (appui, part) => {
  const corps = { ...appui, omoplates: melanger(-9, 9, part) };
  const main: Triplet = [
    melanger(0.24, 0.36, part),
    ...surLeThorax(corps, [melanger(0.12, 0.06, part), melanger(0.55, 0.17, part)]),
  ];
  const epaule = lEpaule(corps, melanger(-0.1, -0.5, part));
  const verticale = coudeSous(main, epaule, [0, -1, 0]);
  return {
    omoplates: corps.omoplates,
    bras: {
      main,
      coude: melangerLesAxes(
        surLeRepereDuBuste(corps, [0.9, -0.5, 0]),
        verticale,
        Math.min(1, part * 1.6),
      ),
      prise: PRONATION,
    },
  };
};

export const ecarteAuxSangles: Tenue = (appui, part) => {
  const corps = { ...appui, omoplates: melanger(-8, 10, part) };
  const ouvre = (melanger(-4, 74, part) * Math.PI) / 180;
  return {
    omoplates: corps.omoplates,
    bras: plierLeCoude(corps, {
      bras: surLeRepereDuBuste(corps, [Math.sin(ouvre), -0.12, Math.cos(ouvre)]),
      flexion: melanger(12, 26, part),
      vers: surLeRepereDuBuste(corps, [-1, 0, 0.3]),
      prise: melangerLesAxes(
        PAUMES_FACE_A_FACE,
        surLeRepereDuBuste(corps, POUCES_EN_HAUT),
        1 - part * 0.2,
      ),
    }),
  };
};

const chuteAuxSangles: Tenue = (appui, part) => {
  const angle = (melanger(80, 166, part) * Math.PI) / 180;
  return {
    haussement: melanger(-2, 4, part),
    bras: plierLeCoude(appui, {
      bras: surLeRepereDuBuste(appui, [-0.08, -Math.cos(angle), Math.sin(angle)]),
      flexion: 6,
      vers: surLeRepereDuBuste(appui, [0, 1, 0.4]),
      ecart: 0.17,
      prise: PRONATION,
    }),
  };
};

export const tricepsAuxSangles: Tenue = (appui, part) => ({
  bras: plierLeCoude(appui, {
    bras: surLeRepereDuBuste(appui, [-0.16, melanger(0.05, 0.3, part), 1]),
    flexion: melanger(5, 100, part),
    vers: surLeRepereDuBuste(appui, [0, 1, -0.1]),
    ecart: 0.13,
    prise: PRONATION,
  }),
});

export const DE_FACE = { porte: 'jointes', azimut: 66, ancre: ACCROCHE_DEVANT } as const;
export const DE_DOS = { porte: 'jointes', azimut: 66, ancre: ACCROCHE_AU_DESSUS } as const;

export const tirerLaSangle = (tenue: Tenue, de = 40): Geste['cles'] =>
  repeter(tenirLaSangle(ACCROCHE_DEVANT, renverse, de, tenue), TIRER);
const descendreAuxSangles = (tenue: Tenue, de: number): Geste['cles'] =>
  repeter(tenirLaSangle(ACCROCHE_AU_DESSUS, incline, de, tenue), DESCENDRE);

const BRAS_PRESQUE_TENDUS = 0.565;
const MAINS_DEVANT_LE_STERNUM: Sagittal = [-0.02, 0.33];

// WHY: ici la sangle accompagne, elle ne porte pas. Elle garde sa longueur et pivote sur son accroche
// à mesure que le corps recule ; le coude s'ouvre jusqu'au bras presque tendu, tout en bas.
export function seTenirAuxSangles(corps: (part: number) => Appui): (part: number) => Pose {
  const [, accrocheY, accrocheZ] = ACCROCHE_DEVANT;
  const debout = corps(0);
  const [mainY, mainZ] = surLeThorax(debout, MAINS_DEVANT_LE_STERNUM);
  const longueur = Math.hypot(accrocheY - mainY, accrocheZ - mainZ);
  const suspendue = (angle: number): Triplet => [
    0.17,
    accrocheY - longueur * Math.cos(angle),
    accrocheZ - longueur * Math.sin(angle),
  ];
  const depart = eloignement(lEpaule(debout), [0.17, mainY, mainZ]);
  return (part) => {
    const pose = corps(part);
    const epaule = lEpaule(pose);
    const enFace = Math.atan2(accrocheZ - epaule[2], accrocheY - epaule[1]);
    const portee = melanger(depart, BRAS_PRESQUE_TENDUS, part);
    const angle = resoudre((essai) => eloignement(suspendue(essai), epaule) - portee, -0.2, enFace);
    return {
      ...pose,
      bras: { main: suspendue(angle), coude: [0.6, -1, -0.3], prise: POUCES_EN_HAUT },
    };
  };
}

export const accroupi = (part: number): Appui => {
  const penche = melanger(0, 20, part);
  return {
    ...surLesPieds({
      tibia: melanger(2, 24, part),
      cuisse: melanger(3, 100, part),
      ecart: 0.19,
      ouverture: 20,
    }),
    penche,
    dos: -4 * part,
    tete: -penche * 0.4,
  };
};

export const surUneJambe = (part: number): Appui => {
  const { bassin, jambe } = surLesPieds({
    tibia: melanger(2, 25, part),
    cuisse: melanger(3, 102, part),
    ecart: 0.075,
    ouverture: 6,
  });
  const penche = melanger(0, 24, part);
  return {
    bassin: [0.045, bassin[1], bassin[2]],
    penche,
    tete: -penche * 0.4,
    jambe,
    jambeDroite: {
      cuisse: [0.02, selon(part, -0.85, -0.3, 0.05), selon(part, 0.5, 0.95, 1)],
      tibia: [0, selon(part, -0.7, -0.2, 0.05), selon(part, 0.7, 1, 1)],
      genou: [0, 1, 0.4],
    },
  };
};

export const enFenteArriere = (part: number): Appui => ({
  bassin: [0, melanger(0.89, 0.5, part), melanger(0, -0.32, part)],
  penche: melanger(0, 10, part),
  tete: -4 * part,
  jambe: { pied: [0.12, 0, -0.02], ouverture: 5, genou: [0.08, 0, 1] },
  jambeDroite: {
    pied: [0.11, selon(part, 0, 0.09, 0.06, 0), melanger(-0.02, -0.86, part)],
    talon: melanger(4, 50, part),
    genou: [0.05, -0.2, 1],
  },
});

export const PIEDS_EN_L_AIR = { pieds: 0.32 };
export const PLANCHE = enPlanche(0.53, PIEDS_EN_L_AIR);
const EPAULES_AU_DESSUS_DES_MAINS: Sagittal = [0.6, 0.45];
export const AUX_PIEDS = {
  porte: 'chevilles',
  azimut: 66,
  ancre: [0.1, 2.3, -0.6] as Triplet,
} as const;
const POINTE_VERS_LE_SOL: Triplet = [0, -1, -0.1];
export const TENDUE: Jambe = {
  cuisse: [0.03, -0.06, -1],
  tibia: [0, -0.06, -1],
  pointe: POINTE_VERS_LE_SOL,
};
export const RAMENEE: Jambe = {
  cuisse: [0.05, -0.62, 0.8],
  tibia: [0, 0.03, -1],
  pointe: POINTE_VERS_LE_SOL,
};

const fondre = (a: Jambe, b: Jambe, part: number): Jambe => ({
  cuisse: melangerLesAxes(a.cuisse!, b.cuisse!, part),
  tibia: melangerLesAxes(a.tibia!, b.tibia!, part),
  pointe: melangerLesAxes(a.pointe!, b.pointe!, part),
});

export const enPlancheSuspendue = (
  penche: number,
  dos: number,
  jambe: Jambe,
  jambeDroite = jambe,
): Pose => {
  const auRepere = { bassin: [0, 0, 0] as Triplet, penche, dos };
  const [haut, devant] = surLeThorax(auRepere, [0.1965, -0.0341]);
  return {
    ...PLANCHE,
    bassin: [0, EPAULES_AU_DESSUS_DES_MAINS[0] - haut, EPAULES_AU_DESSUS_DES_MAINS[1] - devant],
    penche,
    dos,
    omoplates: -5,
    jambe,
    jambeDroite,
  };
};

const PLANCHE_A_PLAT = 88;
export const genouxRamenes = (part: number) =>
  enPlancheSuspendue(
    melanger(PLANCHE_A_PLAT, 100, part),
    melanger(-2, 16, part),
    fondre(TENDUE, RAMENEE, part),
  );
const grimper = (part: number) =>
  enPlancheSuspendue(
    PLANCHE_A_PLAT + 5,
    3,
    fondre(TENDUE, RAMENEE, part),
    fondre(RAMENEE, TENDUE, part),
  );
const enCarpe = (part: number) =>
  enPlancheSuspendue(
    melanger(PLANCHE_A_PLAT, 142, part),
    melanger(-2, 6, part),
    fondre(
      TENDUE,
      { cuisse: [0.03, -0.86, -0.42], tibia: [0, -0.86, -0.42], pointe: [0, -0.9, 0.5] },
      part,
    ),
  );

export const TALONS_ACCROCHES = {
  porte: 'chevilles',
  azimut: 72,
  ancre: [0.1, 2.3, 0.72] as Triplet,
} as const;
const PONT_HAUT = { bassin: [0, 0.31, 0.02] as Triplet, penche: -111, tete: 20 };
const JAMBES_AU_SOL_TENDUES: Jambe = {
  cuisse: [0.05, 0.05, 1],
  tibia: [0, 0.05, 1],
  pointe: [0, 1, 0.2],
};

export const SANGLES = differer({
  rowingSuspendu: () => ({
    ...DE_FACE,
    cles: tirerLaSangle(ramener([-0.08, 0.13], [0.16, 0.27], POUCES_EN_HAUT, [0.8, -0.6, 0]), 48),
  }),
  tirageVisageSuspendu: () => ({
    ...DE_FACE,
    cles: tirerLaSangle(ramener([0.33, 0.15], [0.16, 0.36], 80, [1, 0.1, 0]), 38),
  }),
  curlSuspendu: () => ({ ...DE_FACE, cles: tirerLaSangle(curlDebout(SUPINATION), 40) }),
  curlSuspenduPronation: () => ({ ...DE_FACE, cles: tirerLaSangle(curlDebout(PRONATION), 40) }),
  leveesEnY: () => ({
    ...DE_FACE,
    cles: tirerLaSangle(ouvrirBrasTendus([0.55, 0.88, 0.1], [PRONATION, [-0.4, 0.2, -1]]), 42),
  }),
  leveesEnT: () => ({
    ...DE_FACE,
    cles: tirerLaSangle(ouvrirBrasTendus([1, 0.08, 0.02], [POUCES_EN_HAUT, POUCES_EN_HAUT]), 42),
  }),
  leveesEnW: () => ({
    ...DE_FACE,
    cles: tirerLaSangle(ramener([0.28, 0.06], [0.16, 0.5], 80, [1, -0.6, 0]), 42),
  }),
  pompeSuspendue: () => ({ ...DE_DOS, cles: descendreAuxSangles(pompeAuxSangles, 48) }),
  ecarteSuspendu: () => ({ ...DE_DOS, cles: descendreAuxSangles(ecarteAuxSangles, 42) }),
  chuteSuspendue: () => ({ ...DE_DOS, cles: descendreAuxSangles(chuteAuxSangles, 32) }),
  extensionSuspendue: () => ({ ...DE_DOS, cles: descendreAuxSangles(tricepsAuxSangles, 38) }),
  squatSuspendu: () => ({ ...DE_FACE, cles: repeter(seTenirAuxSangles(accroupi), DESCENDRE) }),
  pistoletSuspendu: () => ({
    ...DE_FACE,
    cles: repeter(seTenirAuxSangles(surUneJambe), DESCENDRE),
  }),
  fenteSuspendue: () => ({
    ...DE_FACE,
    cles: repeter(seTenirAuxSangles(enFenteArriere), DESCENDRE),
  }),
  plancheSuspendue: () => ({
    ...AUX_PIEDS,
    cles: [{ duree: 1, pose: enPlancheSuspendue(PLANCHE_A_PLAT, -2, TENDUE) }],
  }),
  pompePiedsSuspendus: () => ({
    ...AUX_PIEDS,
    cles: repeter((part) => enPlanche(melanger(0.515, 0.25, part), PIEDS_EN_L_AIR), DESCENDRE),
  }),
  genouxRamenes: () => ({ ...AUX_PIEDS, cles: repeter(genouxRamenes, TIRER) }),
  grimpeurSuspendu: () => ({
    ...AUX_PIEDS,
    continu: true,
    cles: repeter(grimper, { aller: 0.6, retour: 0.6, paliers: 3 }),
  }),
  carpeSuspendue: () => ({ ...AUX_PIEDS, cles: repeter(enCarpe, TIRER) }),
  legCurlSuspendu: () => ({
    ...TALONS_ACCROCHES,
    cles: repeter(
      (part) =>
        allonge({
          ...PONT_HAUT,
          jambe: fondre(
            JAMBES_AU_SOL_TENDUES,
            { cuisse: [0.05, 0.85, 0.6], tibia: [0, -0.62, 0.6], pointe: [0, 0.7, 1] },
            part,
          ),
        }),
      TIRER,
    ),
  }),
  pontSuspendu: () => ({
    ...TALONS_ACCROCHES,
    cles: repeter(
      (part) =>
        allonge({
          bassin: [0, melanger(0.125, 0.31, part), melanger(0, 0.02, part)],
          penche: melanger(-88, -111, part),
          tete: melanger(0, 20, part),
          jambe: fondre(
            { cuisse: [0.05, 1, 0.45], tibia: [0, -0.28, 1], pointe: [0, 1, 0.4] },
            { cuisse: [0.05, 0.6, 0.85], tibia: [0, -0.28, 1], pointe: [0, 1, 0.4] },
            part,
          ),
        }),
      { ...TIRER, enHaut: 0.6 },
    ),
  }),
});
