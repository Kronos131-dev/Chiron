import { differer } from '../differe';
import { Cle, Decor } from '../geste';
import { Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, melanger, repeter, selon } from './appuis';
import { TOUR, surUnCycle } from './cardio';
import {
  Tronc,
  EN_RYTHME,
  ajouter,
  coudeAuPlafond,
  epauleDe,
  etirer,
  normer,
  poserLaMain,
} from './etirements-communs';
import { POUCES_DEVANT, POUCES_EN_HAUT, PRONATION, lEpaule, melangerLesAxes } from './membres';
import { ENTRE_LES_MAINS, passerPardessus } from './mobilite-debout';
import { FENDU, LE_LONG, MAIN_SUR_LA_HANCHE, debout, surLeBuste } from './postures';
import { ACCROCHE_AU_DESSUS } from './sangles';

const BUSTE_GRANDI: Partial<Pose> = { dos: -3, tete: 0 };

const ouvrirAuxSangles = (part: number): Pose => {
  const pose: Tronc = {
    ...debout(),
    ...FENDU,
    ...BUSTE_GRANDI,
    bassin: [0, melanger(0.895, 0.885, part), melanger(-0.05, 0.07, part)],
    penche: melanger(3, 12, part),
    dos: melanger(-3, -9, part),
    omoplates: melanger(2, 20, part),
  };
  const [x, y, z] = lEpaule(pose, 0);
  const vers = melangerLesAxes([0.9, -0.04, 0.42], [0.96, 0, -0.3], part);
  const main = ajouter([x, y, z], vers, 0.56);
  return { ...pose, bras: { main, coude: [0.1, -1, -0.3], prise: [0, 1, 0.1] } };
};

const MUR_DE_COTE = 0.62;
const LE_MUR_DE_COTE: Decor = {
  type: 'caisson',
  lieu: [MUR_DE_COTE, 0.95, -0.2],
  taille: [0.06, 1.9, 1.1],
  matiere: 'pierre',
};
const PAUME_DERRIERE: Triplet = [MUR_DE_COTE - 0.075, 1.4, -0.41];
const seDetournerDuMur = (part: number): Pose => {
  const pose: Tronc = debout({
    ...BUSTE_GRANDI,
    ...FENDU,
    bassin: [melanger(0.03, 0.0, part), 0.9, melanger(-0.02, -0.02, part)],
    torsion: melanger(14, -26, part),
    lacet: melanger(4, -8, part),
    regard: melanger(0, -14, part),
    omoplates: melanger(6, 20, part),
  });
  return {
    ...pose,
    bras: poserLaMain(pose, PAUME_DERRIERE, {
      omoplates: melanger(6, 20, part),
      coude: [0.3, -1, 0.2],
      paume: [0, 0.35, -1],
      pouce: [0, 1, 0.35],
    }),
    brasDroit: MAIN_SUR_LA_HANCHE,
  };
};

const rapprocherLesCoudes = (part: number): Pose =>
  debout({
    dos: melanger(-2, -11, part),
    tete: melanger(0, -4, part),
    omoplates: melanger(2, 28, part),
    bras: {
      main: [melanger(0.12, 0.1, part), 1.09, -0.155],
      coude: melangerLesAxes([1, 0, -0.35], [0.42, 0.05, -1], part),
      avecLeBuste: true,
      paume: [-0.25, -1, 0.05],
      pouce: [0.9, -0.2, 0.1],
    },
  });

const ouvrirLesBras = (part: number): Pose => {
  const angle = melanger(-29, 112, part) / EN_DEGRES;
  const vers: Triplet = [Math.sin(angle), 0, Math.cos(angle)];
  return debout({
    dos: melanger(2, -8, part),
    omoplates: melanger(-14, 20, part),
    bras: { bras: vers, avant: vers, coude: [0, -1, 0], tendue: true, prise: POUCES_EN_HAUT },
  });
};

const balancerLesBras = (degres: number): Pose => {
  const angle = degres / EN_DEGRES;
  const vers: Triplet = [0.06, -Math.cos(angle), Math.sin(angle)];
  return debout({
    dos: selon(Math.max(0, degres) / 180, 0, 0, -6),
    bras: {
      bras: vers,
      avant: vers,
      coude: [0.6, -Math.sin(angle), -Math.cos(angle)],
      tendue: true,
      prise: [0, Math.sin(angle), Math.cos(angle)],
    },
  });
};
const BRAS_DE_PLUS_EN_PLUS_HAUT: Cle[] = [70, 100, 130, 156, 178].flatMap((haut): Cle[] => [
  {
    pose: balancerLesBras(haut),
    duree: 0.5 + haut / 260,
    effort: 'passage',
    par: [{ part: 0.5, pose: balancerLesBras((haut - 14) / 2) }],
  },
  {
    pose: balancerLesBras(-14),
    duree: 0.5 + haut / 260,
    effort: 'passage',
    par: [{ part: 0.5, pose: balancerLesBras((haut - 14) / 2) }],
  },
]);

const cerclerLesCoudes = (phase: number): Pose => {
  const [devant, haut] = [Math.sin(phase * TOUR), Math.cos(phase * TOUR)];
  return debout({
    ...BUSTE_GRANDI,
    haussement: 5 + 7 * haut,
    omoplates: 4 - 12 * devant,
    bras: {
      ...surLeBuste([0.235, 1.475, 0.055], [0.7, 0.72 * haut, 0.72 * devant - 0.05]),
      paume: [-0.75, -0.15, -0.6],
      pouce: [0, -1, 0.2],
    },
  });
};
const roulerLesEpaules = (phase: number): Pose => {
  const [devant, haut] = [Math.cos(phase * TOUR), Math.sin(phase * TOUR)];
  return debout({
    ...BUSTE_GRANDI,
    haussement: 9 + 12 * haut,
    omoplates: 3 - 17 * devant,
    bras: LE_LONG,
  });
};
const hausser = (part: number): Pose =>
  debout({ ...BUSTE_GRANDI, haussement: melanger(-3, 25, part), bras: LE_LONG });

const amenerEnTravers = (part: number): Pose => {
  const pose: Tronc = debout({
    ...BUSTE_GRANDI,
    omoplates: melanger(-2, -12, part),
    torsion: -4 * part,
    haussement: -4,
  });
  const vers = normer(melangerLesAxes([-0.35, -0.02, 1], [-1, -0.04, 0.42], part));
  const epaule = epauleDe(pose);
  const coude = ajouter(epaule, vers, 0.27);
  return {
    ...pose,
    bras: { bras: vers, avant: vers, coude: [0.3, -1, 0], tendue: true, prise: POUCES_EN_HAUT },
    brasDroit: poserLaMain(
      { ...pose, omoplates: -4 },
      ajouter(coude, [-0.02, 0.06, 0.075]),
      { coude: [0.35, -1, 0.35], paume: [-0.25, 1, -0.1], pouce: [0.4, 0, -1] },
      -1,
    ),
  };
};

const tirerLePoignet = (part: number): Pose => {
  const pose: Tronc = debout({
    ...BUSTE_GRANDI,
    omoplates: melanger(-6, -14, part),
    torsion: -6 * part,
  });
  const vers = normer(melangerLesAxes([-0.42, -0.86, 0.42], [-0.86, -0.06, 0.55], part));
  const flexion = melanger(0.53, 0.575, part);
  const main = ajouter(epauleDe(pose), vers, flexion);
  const poignet = ajouter(main, vers, -0.105);
  return {
    ...pose,
    bras: {
      main,
      coude: [0.6, -0.6, 0.6],
      prise: melangerLesAxes([-0.3, 0.2, 1], [0.1, 1, 0], part),
    },
    brasDroit: poserLaMain(
      pose,
      ajouter(poignet, [-0.02, 0, 0.01]),
      {
        coude: [1, melanger(-0.3, -0.5, part), -0.3],
        prise: melangerLesAxes([-1, 0.3, 0.2], [-0.4, 0.6, -0.8], part),
      },
      -1,
    ),
  };
};

const pousserLesMainsDevant = (part: number): Pose => {
  const pose: Tronc = debout({
    dos: melanger(0, 36, part),
    tete: melanger(0, 26, part),
    omoplates: melanger(0, -26, part),
    bassin: [0, 0.905, melanger(0, -0.03, part)],
  });
  const [, y, z] = epauleDe(pose);
  return {
    ...pose,
    bras: poserLaMain(pose, [0.075, y - 0.05, z + melanger(0.36, 0.49, part)], {
      coude: [1, -0.35, 0],
      paume: [-1, 0.12, 0.12],
      pouce: [0, -1, 0],
    }),
  };
};

const BRAS_REPLIE = { elevation: 172, flexion: 136 };
const tirerLeCoude = (part: number): Pose => {
  const { bras } = coudeAuPlafond(
    melanger(160, 176, part),
    melanger(118, BRAS_REPLIE.flexion, part),
  );
  const dehors = melanger(0.24, -0.1, part);
  const vers = normer([dehors, bras.bras![1], bras.bras![2]]);
  const pose: Tronc = debout({
    ...BUSTE_GRANDI,
    flanc: 7 * part,
    tete: melanger(2, 7, part),
    haussement: melanger(4, 10, part),
  });
  const coude = ajouter(lEpaule(pose, 1), vers, 0.25);
  return {
    ...pose,
    bras: { ...bras, bras: vers },
    brasDroit: poserLaMain(
      { ...pose, haussement: 24 },
      ajouter(coude, [0.0, -0.01, -0.06]),
      { coude: [0.7, 0.7, -0.8], prise: [0, 1, 0.3] },
      -1,
    ),
  };
};

const BRAS_ET_AVANT_BRAS = { bras: 0.254, avant: 0.257 };
const pousserLeCoude = (part: number): Pose => {
  const pose: Tronc = debout({
    ...BUSTE_GRANDI,
    omoplates: melanger(-10, -16, part),
    haussement: -2,
  });
  const epaule = epauleDe(pose);
  const main: Triplet = [
    melanger(-0.17, -0.22, part),
    melanger(1.5, 1.49, part),
    melanger(0.07, -0.02, part),
  ];
  const axe = ajouter(main, epaule, -1);
  const corde = Math.hypot(...axe);
  const sens = normer(axe);
  const le =
    (BRAS_ET_AVANT_BRAS.bras ** 2 - BRAS_ET_AVANT_BRAS.avant ** 2 + corde ** 2) / (2 * corde);
  const large = Math.sqrt(Math.max(0, BRAS_ET_AVANT_BRAS.bras ** 2 - le ** 2));
  const vers: Triplet = [0.05, melanger(-0.25, 0.1, part), 1];
  const lePli = vers[0] * sens[0] + vers[1] * sens[1] + vers[2] * sens[2];
  const travers = normer(ajouter(vers, sens, -lePli));
  const coude = ajouter(ajouter(epaule, sens, le), travers, large);
  return {
    ...pose,
    bras: { main, coude: vers, paume: [-0.75, -0.25, -0.6], pouce: [0, -0.3, 1] },
    brasDroit: poserLaMain(
      pose,
      ajouter(coude, [-0.03, -0.02, 0.05]),
      { coude: [1, -0.8, 0.2], paume: [-0.9, 0.45, 0], pouce: [0.4, 0.9, 0] },
      -1,
    ),
  };
};

const leverDansLeDos = (part: number): Pose => {
  const angle = melanger(20, 56, part) / EN_DEGRES;
  const pose: Tronc = debout({
    dos: melanger(-3, -10, part),
    penche: melanger(0, 5, part),
    omoplates: melanger(8, 28, part),
    tete: 0,
  });
  const [x, y, z] = epauleDe(pose);
  const dedans = 0.045 - x;
  const reste = Math.sqrt(0.575 ** 2 - dedans ** 2);
  return {
    ...pose,
    bras: {
      omoplates: melanger(8, 28, part),
      main: [0.045, y - reste * Math.cos(angle), z - reste * Math.sin(angle)],
      coude: [1, 0.2, 0.2],
      prise: [0, -Math.sin(angle), -Math.cos(angle)],
    },
  };
};

const cerclerLesPoignets = (phase: number): Pose => {
  const [devant, haut] = [Math.sin(phase * TOUR), Math.cos(phase * TOUR)];
  return debout({
    ...BUSTE_GRANDI,
    bras: {
      bras: [1, -0.04, 0.05],
      avant: [1, -0.02, 0.05],
      coude: [0, -0.4, -1],
      paume: [1, 0.72 * haut, 0.62 * devant],
      pouce: POUCES_DEVANT,
    },
  });
};

const RAYON_DU_BALLON = 0.31;
const BALLON_SOUS_LE_DOS: Decor = {
  type: 'boule',
  lieu: [0, RAYON_DU_BALLON, -0.1],
  rayon: RAYON_DU_BALLON,
  matiere: 'caoutchouc',
};
const PIEDS_ANCRES: Jambe = { pied: [0.24, 0, 0.56], ouverture: 12, genou: [0.2, 1, 0.3] };
const sOuvrirSurLeBallon = (part: number): Pose => {
  const angle = melanger(8, 196, part) / EN_DEGRES;
  const penche = selon(part, -66, -70, -74, -76);
  const vers: Triplet = [0.12, Math.cos(angle - Math.PI / 2), -Math.sin(angle - Math.PI / 2)];
  return {
    bassin: [0, melanger(0.56, 0.6, part), melanger(0.26, 0.19, part)],
    penche,
    dos: melanger(-14, -40, part),
    tete: melanger(8, -20, part),
    bras: { bras: vers, avant: vers, coude: [1, 0, 0.3], tendue: true, prise: [-1, 0, 0] },
    jambe: PIEDS_ANCRES,
  };
};

const respirer = (reste: Partial<Pose>): Pose =>
  debout({ bras: { ...MAIN_SUR_LA_HANCHE, avecLeBuste: false }, ...reste });
const VIDE_D_AIR: Cle[] = [
  {
    pose: respirer({ dos: -7, haussement: 6, omoplates: 5, tete: -2 }),
    duree: 2.2,
    pause: 0.2,
    effort: 'relachement',
  },
  {
    pose: respirer({ dos: 6, haussement: -3, omoplates: -4, tete: 4 }),
    duree: 2.6,
    effort: 'concentrique',
    renfort: { ABDOMINAUX: 0.7 },
  },
  {
    pose: respirer({ dos: 3, haussement: 0, omoplates: 0, tete: 2 }),
    duree: 4.5,
    effort: 'tenue',
    renfort: { ABDOMINAUX: 1 },
  },
];

export const ETIREMENTS_DES_BRAS = differer({
  batonDerriereLaTete: () => ({
    azimut: 58,
    decor: [ENTRE_LES_MAINS(0.014, 'bois', 0.16)],
    cles: etirer(passerPardessus({ ecart: () => 0.56, angles: [18, 206], prise: PRONATION }), {
      aller: 3,
      retour: 2.6,
      enHaut: 2.4,
      paliers: 9,
    }),
  }),
  poitrineAuxSangles: () => ({
    porte: 'mains',
    azimut: 34,
    ancre: [0.1, ACCROCHE_AU_DESSUS[1], -ACCROCHE_AU_DESSUS[2]],
    cles: etirer(ouvrirAuxSangles),
  }),
  epauleAuMur: () => ({ azimut: -84, decor: [LE_MUR_DE_COTE], cles: etirer(seDetournerDuMur) }),
  coudesDansLeDos: () => ({ azimut: 164, cles: etirer(rapprocherLesCoudes) }),
  ouvertureDynamiqueDesBras: () => ({
    azimut: 24,
    cles: repeter(ouvrirLesBras, { ...EN_RYTHME, aller: 0.9, retour: 0.9, enHaut: 0, enBas: 0 }),
  }),
  balancementDesBras: () => ({ azimut: 66, cles: BRAS_DE_PLUS_EN_PLUS_HAUT }),
  cerclesDeCoudes: () => ({
    azimut: 34,
    continu: true,
    cles: surUnCycle(cerclerLesCoudes, 2.6, 16),
  }),
  roulementDEpaules: () => ({
    azimut: 58,
    continu: true,
    cles: surUnCycle(roulerLesEpaules, 2.8, 16),
  }),
  haussementRelache: () => ({
    azimut: 24,
    cles: repeter(hausser, {
      aller: 1.4,
      retour: 1,
      enHaut: 2,
      enBas: 0.6,
      effortAller: 'concentrique',
      effortRetour: 'relachement',
    }),
  }),
  brasEnTravers: () => ({ azimut: 18, cles: etirer(amenerEnTravers) }),
  poignetTireDeCote: () => ({ azimut: 12, cles: etirer(tirerLePoignet) }),
  dosRondBrasDevant: () => ({ azimut: 66, cles: etirer(pousserLesMainsDevant) }),
  coudeTireDerriereLaTete: () => ({ azimut: 150, cles: etirer(tirerLeCoude) }),
  coudePousseDevant: () => ({ azimut: 18, cles: etirer(pousserLeCoude) }),
  mainsJointesDansLeDos: () => ({ azimut: 112, cles: etirer(leverDansLeDos) }),
  cerclesDePoignets: () => ({
    azimut: 20,
    continu: true,
    cles: surUnCycle(cerclerLesPoignets, 1.8, 14),
  }),
  ventreSurBallon: () => ({
    azimut: 74,
    decor: [BALLON_SOUS_LE_DOS],
    cles: etirer(sOuvrirSurLeBallon),
  }),
  ventreRentre: () => ({ azimut: 40, cles: VIDE_D_AIR }),
});
