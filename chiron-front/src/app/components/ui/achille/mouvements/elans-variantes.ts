import { differer } from '../differe';
import { Cle, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { Repetition, jalonner, melanger, repeter, selon, surLeThorax, surLesPieds } from './appuis';
import {
  Appui,
  Jete,
  FENTE_DU_JETE,
  FENTE_PROFONDE,
  PIEDS_DE_RECEPTION,
  PIEDS_RASSEMBLES,
  jeter,
  lancerDesJambes,
  rassembler,
} from './elan';
import { MAINS_VERS_LE_SOL } from './burpees';
import {
  DEBOUT_RELACHE,
  ECART_DES_CHARGES,
  VERS_LE_ZENITH,
  aUneMain,
  arracher,
  auDessusDeLEpaule,
  auRack,
  chargesEntreLesPieds,
  epauler,
  flechi,
  recevoir,
} from './elans';
import { BRAS_AU_CIEL, BRAS_LANCES, BRAS_RELACHES } from './envol';
import {
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  PRONATION,
  avantBrasPendant,
  balancier,
  brasPendants,
  lEpaule,
  melangerLesAxes,
  pouceEnPriseNeutre,
  tirerVers,
} from './membres';
import { MAIN_LIBRE } from './postures';
import { corpsGaine } from './poussee';
import { enMiroir, unCotePuisLAutre } from './variantes';

const JETER_LES_CHARGES = {
  enBas: auRack,
  enHaut: (appui: Appui) => auDessusDeLEpaule(appui),
  devant: 0.03,
};
const EN_QUART_DE_SQUAT: Appui = {
  ...surLesPieds({ ...PIEDS_DE_RECEPTION, tibia: 20, cuisse: 38 }),
  penche: 5,
  dos: -3,
};
const DEBOUT_AU_RACK = auRack(PIEDS_RASSEMBLES);
const DEBOUT_AU_DESSUS = auDessusDeLEpaule(PIEDS_RASSEMBLES);

const ramenerAuRack = (duree = 1.2): Cle => ({
  duree,
  pause: 0.4,
  effort: 'excentrique',
  par: lancerDesJambes({ ...JETER_LES_CHARGES, reception: PIEDS_RASSEMBLES })
    .slice(1)
    .map(({ part, pose }) => ({
      part: 1 - part,
      pose: { ...pose, bassin: PIEDS_RASSEMBLES.bassin, tete: 0 },
    }))
    .reverse(),
  pose: DEBOUT_AU_RACK,
});
const seRedresser: Cle = {
  duree: 0.65,
  pause: 0.5,
  effort: 'concentrique',
  pose: DEBOUT_AU_DESSUS,
};
const jeterLesCharges = (reception: Appui, reste: Partial<Jete> = {}): Cle[] =>
  jeter({ ...JETER_LES_CHARGES, reception, ...reste });

const pousserDesJambes = (): Cle[] => [
  ramenerAuRack(),
  ...jeterLesCharges(PIEDS_RASSEMBLES, { chute: 0.6 }),
];
const jeterDebout = (): Cle[] => [
  ramenerAuRack(),
  ...jeterLesCharges(EN_QUART_DE_SQUAT),
  seRedresser,
];
const jeterEnFente = (): Cle[] => [
  ramenerAuRack(),
  ...jeterLesCharges(FENTE_DU_JETE),
  rassembler(FENTE_DU_JETE, (appui) => auDessusDeLEpaule(appui)),
];

const epaulerPuisJeter = (): Cle[] => {
  const [descendre, monter, ...reste] = epauler();
  return [
    descendre,
    monter,
    ...reste,
    ...jeterLesCharges(EN_QUART_DE_SQUAT),
    seRedresser,
    ramenerAuRack(1),
  ];
};

const arracherEnFente = (): Cle[] => {
  const [descendre, monter] = arracher();
  const recu = auDessusDeLEpaule(FENTE_PROFONDE);
  const reception = recevoir(monter.pose, recu, VERS_LE_ZENITH);
  const glisser = (vers: Jambe, part: number): Jambe => ({
    ...vers,
    pied: melangerLesAxes(monter.pose.jambe.pied!, vers.pied!, part).map(
      (axe, rang) => axe + (rang === 1 ? 0.035 * Math.sin(Math.PI * part) : 0),
    ) as Triplet,
    talon: melanger(28, vers.talon ?? 0, part),
  });
  return [
    descendre,
    monter,
    {
      ...reception,
      duree: 0.48,
      par: reception.par!.map(({ part, pose }) => ({
        part,
        pose: {
          ...pose,
          jambe: glisser(FENTE_PROFONDE.jambe, part),
          jambeDroite: glisser(FENTE_PROFONDE.jambeDroite!, part),
        },
      })),
    },
    rassembler(FENTE_PROFONDE, (appui) => auDessusDeLEpaule(appui)),
  ];
};

const SUSPENDU = 0.42;
const pendreACote = (pose: Pose): Bras => {
  const { bras: _, brasDroit: __, ...appui } = pose;
  return {
    main: brasPendants(appui, 0.3, lEpaule(appui)[2] + 0.03),
    coude: [0.5, 0, -1],
    prise: POUCES_DEVANT,
  };
};
const lAutreMainPend = (pose: Pose): Pose => ({ ...pose, brasDroit: pendreACote(pose) });
const auxDeuxMains = (pose: Pose): Pose => {
  const bras = pendreACote(pose);
  return { ...pose, bras, brasDroit: bras };
};

// WHY: chaque côté part de la suspension, jamais du sol. La kettlebell qui attend reste pendue contre
// la cuisse : elle leste les hanches au lieu de balancer.
const epaulerEnAlternance = (): Geste => {
  const [, , reception, debout] = epauler();
  const suspendu = auxDeuxMains(chargesEntreLesPieds(SUSPENDU));
  const tirer = (part: number): Pose => {
    const pose = chargesEntreLesPieds(melanger(SUSPENDU, 1, part));
    const [x, y, z] = pose.bras.main!;
    const [, , depart] = suspendu.bras.main!;
    return lAutreMainPend({
      ...pose,
      bras: { ...pose.bras, main: [melanger(0.3, x, part), y, melanger(depart, z, part)] },
    });
  };
  const versLeBas = [1.2, 0.95].map((hauteur, rang) => ({
    part: 0.28 * (rang + 1),
    pose: lAutreMainPend({
      ...DEBOUT_RELACHE,
      bras: {
        main: [ECART_DES_CHARGES + 0.04, hauteur, 0.26],
        coude: [0.7, -0.4, -0.8],
        pronation: 90,
      },
    }),
  }));
  return unCotePuisLAutre({
    porte: 'mains',
    azimut: 34,
    cles: [
      {
        duree: 1,
        pause: 0.25,
        effort: 'excentrique',
        par: [...versLeBas, { part: 0.78, pose: tirer(0.35) }],
        pose: suspendu,
      },
      { duree: 0.5, effort: 'explosif', par: jalonner(tirer, 3), pose: tirer(1) },
      {
        ...reception,
        par: reception.par!.map(({ part, pose }) => ({ part, pose: lAutreMainPend(pose) })),
        pose: lAutreMainPend(reception.pose),
      },
      { ...debout, pose: lAutreMainPend(debout.pose) },
    ],
  });
};

// WHY: boule en l'air, le poignet reste droit et l'avant-bras vertical. La main écrase la poignée du
// balancé jusqu'à l'épaule ; à la moindre détente, la boule retombe sur l'avant-bras.
const BOULE_AU_ZENITH = (appui: Appui): Pose => ({
  ...appui,
  haussement: 2,
  bras: {
    main: [0.3, ...surLeThorax(appui, [0.26, 0.2])],
    coude: [0.25, -1, 0.1],
    prise: PAUMES_FACE_A_FACE,
  },
});
const epaulerBouleEnLAir = (): Cle[] => {
  const debout = BOULE_AU_ZENITH(DEBOUT_RELACHE);
  const enBalance = (part: number): Pose => {
    const appui: Appui = {
      ...flechi(selon(part, 40, 22, 3, 2), selon(part, 52, 28, 2, -2)),
      dos: -3,
    };
    const angle = selon(part, -24, 2, 26, 46);
    return {
      ...appui,
      bras: {
        main: balancier(appui, 0.19, angle),
        coude: [1, -0.2, -0.4],
        pronation: melanger(125, 90, part),
      },
    };
  };
  const enMontee = (part: number, haut: number, devant: number, coude: Triplet): Cle['par'] => [
    {
      part,
      pose: {
        ...DEBOUT_RELACHE,
        haussement: 4,
        bras: {
          main: [melanger(0.2, 0.3, part), haut, devant],
          coude,
          pronation: 90,
        },
      },
    },
  ];
  return [
    {
      duree: 1.3,
      pause: 0.05,
      effort: 'excentrique',
      par: [
        ...enMontee(0.24, 1.36, 0.4, [0.3, -1, -0.1])!,
        { part: 0.5, pose: enBalance(0.95) },
        { part: 0.74, pose: enBalance(0.5) },
      ],
      pose: enBalance(0),
    },
    { duree: 0.55, effort: 'explosif', par: jalonner(enBalance, 3), pose: enBalance(1) },
    {
      duree: 0.5,
      pause: 0.9,
      effort: 'explosif',
      suite: true,
      par: [
        ...enMontee(0.4, 1.24, 0.42, [0.3, -1, -0.2])!,
        ...enMontee(0.72, 1.44, 0.3, [0.28, -1, 0])!,
      ],
      pose: debout,
    },
  ];
};

const MAINS_SUR_L_ANSE = 0.06;
const PAUMES_AU_CIEL: Triplet = [-0.5, 0.1, 0.9];
const BOULE_SOUS_L_ANSE = 0.135;
const UN_TOUR = -360;

// WHY: la kettlebell est lâchée au point mort, quand elle ne pèse plus rien. Elle fait un tour complet
// devant la poitrine, et sa boule vient se poser dans les paumes ouvertes, coudes serrés.
const epaulerPaumesOuvertes = (autre?: Bras): Cle[] => {
  const seul = !!autre;
  const ecart = seul ? 0.07 : MAINS_SUR_L_ANSE;
  const avecLAutre = (pose: Pose): Pose => (seul ? { ...pose, brasDroit: autre } : pose);
  const centre = (z: number, y: number): Triplet => [seul ? 0.12 : 0, y, z];
  const tirer = (part: number): Pose => {
    const { bras: _, ...appui } = chargesEntreLesPieds(part);
    const [x, y, z] = brasPendants(appui, ecart, selon(part, 0.09, 0.11, 0.17, 0.26));
    const main: Triplet = [x, y + 0.24 * Math.max(0, part - 0.66), z];
    return avecLAutre({
      ...appui,
      bras: { main, coude: [1, 0.2 * part, -0.6], prise: PRONATION },
      objet: centre(z, main[1]),
      vol: 1,
      bascule: 0,
    });
  };
  const paumes = (haut: number, devant: number): Bras => ({
    main: [seul ? 0.12 : 0.085, haut, devant],
    coude: [0.8, -1, -0.5],
    paume: PAUMES_AU_CIEL,
  });
  const enLAir = (part: number, haut: number, tour: number, mains: Bras): Pose =>
    avecLAutre({
      ...DEBOUT_RELACHE,
      ...(part < 0.5 && { jambe: { ...DEBOUT_RELACHE.jambe, talon: 12 } }),
      bras: mains,
      objet: centre(melanger(0.36, 0.33, part), haut),
      vol: 1,
      bascule: tour,
    });
  const POSEE = 1.2;
  const recue = avecLAutre({
    ...DEBOUT_RELACHE,
    bras: paumes(POSEE - 0.105, 0.22),
    objet: centre(0.31, POSEE + BOULE_SOUS_L_ANSE),
    vol: 1,
    bascule: UN_TOUR,
  });
  return [
    {
      duree: 1.9,
      pause: 0.35,
      effort: 'excentrique',
      par: [
        { part: 0.16, pose: enLAir(0.4, 1.42, 0.7 * UN_TOUR, paumes(1.12, 0.22)) },
        {
          part: 0.3,
          pose: enLAir(0, 1.14, 0.12 * UN_TOUR, { ...tirer(1).bras, main: [ecart, 1.12, 0.4] }),
        },
        { part: 0.48, pose: tirer(0.86) },
        { part: 0.74, pose: tirer(0.42) },
      ],
      pose: tirer(0),
    },
    { duree: 0.75, effort: 'explosif', par: jalonner(tirer), pose: tirer(1) },
    {
      duree: 0.55,
      pause: 0.6,
      effort: 'passage',
      par: [
        { part: 0.3, pose: enLAir(0.2, 1.26, 0.3 * UN_TOUR, paumes(0.98, 0.22)) },
        { part: 0.62, pose: enLAir(0.6, 1.43, 0.72 * UN_TOUR, paumes(1.06, 0.22)) },
      ],
      pose: recue,
    },
  ];
};

// WHY: l'haltère est lancé par les hanches et finit au-dessus de la tête parce que tout le corps s'est
// ouvert dessous, jusqu'aux chevilles. Les bras ne font que le guider.
const balancerAuZenith = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ecart: 0.24,
      ouverture: 16,
      tibia: selon(part, 9, 5, 1, 0, 0),
      cuisse: selon(part, 48, 28, 6, 1, 1),
      resserre: selon(part, 0, 4, 9, 9, 9),
      talon: selon(part, 0, 0, 6, 24, 38),
    }),
    penche: selon(part, 64, 38, 6, -3, -4),
    dos: selon(part, -4, -4, -1, 0, -2),
    tete: selon(part, -19, -12, -2, 4, 8),
    haussement: selon(part, 0, 0, 0, 5, 9),
  };
  return {
    ...appui,
    bras: {
      main: balancier(appui, 0.05, selon(part, -26, 4, 58, 122, 172), 0.555),
      coude: [1, -0.2, -0.2],
      prise: PRONATION,
    },
  };
};
const BALANCER_HAUT: Repetition = {
  aller: 0.8,
  retour: 1.15,
  enBas: 0.05,
  enHaut: 0.12,
  paliers: 9,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};

const POIGNEE_DE_L_HALTERE = 0.062;
const ECART_AU_SOL = 0.26;
const SUR_LES_HALTERES: Bras = {
  main: [ECART_AU_SOL, POIGNEE_DE_L_HALTERE, 0.47],
  coude: [0.7, 0.1, -1],
  prise: POUCES_DEVANT,
};
const enAppui = corpsGaine({ mains: 0.03, pieds: 0, ecart: ECART_AU_SOL, bas: 0.24 });
const enPompe = (epaule: number, ecarte = 0.14): Pose => {
  const { jambe, ...corps } = enAppui(epaule);
  return {
    ...corps,
    tete: -14,
    jambe: { ...jambe, pied: [ecarte, jambe.pied![1], jambe.pied![2]] },
    bras: SUR_LES_HALTERES,
  };
};
const PLANCHE_SUR_HALTERES = enPompe(0.61);
const POITRINE_EN_BAS = enPompe(0.29);

const accroupiSurLesHalteres = (reste: Partial<Pose> = {}): Pose => ({
  bassin: [0, 0.525, 0.08],
  penche: 74,
  dos: 2,
  tete: -22,
  bras: SUR_LES_HALTERES,
  jambe: { pied: [0.36, 0, 0.36], ouverture: 18, genou: [0.4, 0.2, 1] },
  ...reste,
});
const PENCHE_VERS_LES_HALTERES: Pose = {
  ...accroupiSurLesHalteres(),
  bassin: [0, 0.74, 0.12],
  penche: 62,
  bras: { main: [0.26, 0.34, 0.5], coude: [0.7, 0.1, -1], prise: POUCES_DEVANT },
};
const PIEDS_EN_L_AIR: Pose = {
  ...PLANCHE_SUR_HALTERES,
  bassin: [0, 0.66, 0],
  penche: 88,
  jambe: { pied: [0.26, 0.12, -0.2], talon: 60, genou: [0.4, 0, 1] },
};

const DEVANT_LES_PIEDS = 0.36;
const avancer = (pose: Pose): Pose => {
  const plusLoin = ([x, y, z]: Triplet): Triplet => [x, y, z + DEVANT_LES_PIEDS];
  const bras = ({ main, ...reste }: Bras): Bras => ({
    ...reste,
    ...(main && { main: plusLoin(main) }),
  });
  return {
    ...pose,
    bassin: plusLoin(pose.bassin),
    bras: bras(pose.bras),
    ...(pose.brasDroit && { brasDroit: bras(pose.brasDroit) }),
    jambe: { ...pose.jambe, pied: plusLoin(pose.jambe.pied!) },
  };
};

const PIEDS_AUTOUR = { ecart: 0.34, ouverture: 20 };
const lancerDepuisLesJambes = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      ...PIEDS_AUTOUR,
      tibia: selon(part, 14, 10, 4, 0, 0),
      cuisse: selon(part, 66, 48, 14, 2, 2),
      resserre: selon(part, 0, 6, 14, 17, 17),
      talon: selon(part, 0, 0, 0, 8, 0),
    }),
    penche: selon(part, 70, 60, 16, -3, 0),
    dos: selon(part, 0, -4, -2, 0, 0),
    tete: selon(part, -22, -18, -5, 2, 2),
    haussement: selon(part, 0, 0, 0, 3, 6),
  };
  const enHaut = auDessusDeLEpaule(appui).bras.main!;
  const angle = selon(part, -4, -26, 26, 100, 172);
  const arc = balancier(appui, selon(part, 0.22, 0.14, 0.2, 0.25, 0.27), angle);
  const main = part > 0.75 ? melangerLesAxes(arc, enHaut, (part - 0.75) * 4) : arc;
  if (part > 0.45 && part < 0.75) main[2] -= 0.12 * Math.sin((Math.PI * (part - 0.45)) / 0.3);
  return {
    ...appui,
    bras: {
      main,
      coude: [1, -0.3, -0.3],
      prise: melangerLesAxes(PRONATION, PAUMES_FACE_A_FACE, part),
    },
  };
};

const descendreAuxHalteres = (enHaut: Pose): Cle => {
  return {
    duree: 1.7,
    pause: 0.1,
    effort: 'excentrique',
    par: [
      { part: 0.26, pose: avancer(auRack(sansLesBras(enHaut))) },
      { part: 0.5, pose: avancer(lancerDepuisLesJambes(0.42)) },
      { part: 0.76, pose: PENCHE_VERS_LES_HALTERES },
    ],
    pose: accroupiSurLesHalteres(),
  };
};
const sansLesBras = ({ bras: _, brasDroit: __, ...appui }: Pose): Appui => appui;

const sauterEnPlanche: Cle = {
  duree: 0.42,
  effort: 'explosif',
  par: [{ part: 0.5, pose: PIEDS_EN_L_AIR }],
  pose: PLANCHE_SUR_HALTERES,
};
const ramenerLesPieds: Cle = {
  duree: 0.42,
  effort: 'explosif',
  par: [{ part: 0.5, pose: PIEDS_EN_L_AIR }],
  pose: accroupiSurLesHalteres(),
};
const faireUnePompe: Cle[] = [
  {
    duree: 0.7,
    pause: 0.1,
    effort: 'excentrique',
    par: jalonner((part) => enPompe(melanger(0.61, 0.29, part)), 3),
    pose: POITRINE_EN_BAS,
  },
  {
    duree: 0.6,
    pause: 0.05,
    effort: 'concentrique',
    par: jalonner((part) => enPompe(melanger(0.29, 0.61, part)), 3),
    pose: PLANCHE_SUR_HALTERES,
  },
];

const pressionDuDiable = (): Cle[] => [
  descendreAuxHalteres(lancerDepuisLesJambes(1)),
  sauterEnPlanche,
  ...faireUnePompe,
  ramenerLesPieds,
  {
    duree: 1.05,
    pause: 0.3,
    effort: 'explosif',
    par: jalonner((part) => avancer(lancerDepuisLesJambes(part)), 9),
    pose: avancer(lancerDepuisLesJambes(1)),
  },
];

const LARGE = 0.24;
const tirerUnHaltere = (cote: 1 | -1): Cle[] => {
  const planche = enPompe(0.61, LARGE);
  const { bras: _, ...tronc } = planche;
  const chemin = (part: number): Pose => {
    const { bras, omoplates, torsion, ...corps } = tirerVers({
      tronc: () => ({ ...tronc, torsion: 5 * part }),
      depart: () => SUR_LES_HALTERES.main!,
      arrivee: avantBrasPendant([0.12, -1, -0.5]),
      prise: POUCES_DEVANT,
      coudes: [0.4, 0.2, -1],
      omoplates: [-4, 8],
    })(part);
    const pose: Pose = {
      ...corps,
      torsion,
      bras: { ...bras, omoplates },
      brasDroit: { ...SUR_LES_HALTERES, omoplates: -4 },
    };
    return cote > 0 ? pose : enMiroir(pose);
  };
  return [
    { duree: 0.75, pause: 0.25, effort: 'concentrique', par: jalonner(chemin, 3), pose: chemin(1) },
    {
      duree: 0.8,
      pause: 0.1,
      effort: 'excentrique',
      par: jalonner((part) => chemin(1 - part), 3),
      pose: chemin(0),
    },
  ];
};

const enThruster = (part: number): Pose => {
  const jambes = Math.min(1, part / 0.7);
  const appui: Appui = {
    ...surLesPieds({
      ...PIEDS_AUTOUR,
      ecart: 0.28,
      tibia: melanger(30, 2, jambes),
      cuisse: melanger(98, 2, jambes),
      resserre: 10 * jambes,
    }),
    penche: melanger(18, 0, jambes),
    dos: -3,
    tete: melanger(-6, 0, jambes),
  };
  const pousse = Math.max(0, (part - 0.6) / 0.4);
  const depart = auRack(appui);
  if (!pousse) return depart;
  const arrivee = auDessusDeLEpaule(appui);
  return {
    ...appui,
    haussement: melanger(2, 6, pousse),
    bras: {
      main: melangerLesAxes(depart.bras.main!, arrivee.bras.main!, pousse),
      coude: melangerLesAxes([0.35, -1, 0.45], [1, 0, 0.1], pousse),
      prise: PAUMES_FACE_A_FACE,
    },
  };
};

const lHommeAToutFaire = (): Cle[] => {
  return [
    { ...descendreAuxHalteres(enThruster(1)), pause: 0.1 },
    { ...sauterEnPlanche, pose: enPompe(0.61, LARGE) },
    ...faireUnePompe,
    ...tirerUnHaltere(1),
    ...tirerUnHaltere(-1),
    ramenerLesPieds,
    {
      duree: 0.75,
      pause: 0.15,
      effort: 'explosif',
      par: [
        { part: 0.42, pose: avancer(lancerDepuisLesJambes(0.34)) },
        {
          part: 0.68,
          pose: avancer({
            ...sansLesBras(enThruster(0.35)),
            haussement: 10,
            bras: {
              main: [0.27, 1.02, 0.27],
              coude: [1, 0.3, -0.5],
              prise: pouceEnPriseNeutre(60),
            },
          }),
        },
      ],
      pose: avancer(enThruster(0)),
    },
    {
      duree: 1.2,
      pause: 0.35,
      effort: 'explosif',
      par: jalonner((part) => avancer(enThruster(part)), 7),
      pose: avancer(enThruster(1)),
    },
  ];
};

const PIED_DANS_L_ETRIER = (z: number, haut = 0.4): Jambe => ({
  pied: [0.1, haut, z],
  talon: 62,
  genou: [0.05, -0.4, 1],
});
const PIED_POSE: Triplet = [0.07, 0, 0.12];
const planchePiedSuspendu = (epaule: number): Pose => {
  const corps = corpsGaine({ mains: 0, pieds: 0, ecart: 0.32, bas: 0.235 })(epaule);
  return {
    ...corps,
    tete: -14,
    bras: { main: [0.32, 0.045, 0.47], coude: [0.7, 0.2, -1], paume: [0, 0, 1] },
    jambeDroite: PIED_DANS_L_ETRIER(-0.84, 0.26),
  };
};
const ACCROUPI_PIED_SUSPENDU: Pose = {
  bassin: [0.02, 0.42, -0.04],
  penche: 76,
  tete: -24,
  bras: { main: [0.32, 0.045, 0.47], coude: [0.8, 0.2, -0.6], paume: [0, 0, 1] },
  jambe: { pied: PIED_POSE, talon: 22, genou: [0.4, 0, 1] },
  jambeDroite: PIED_DANS_L_ETRIER(-0.62, 0.36),
};
const surUnPied = (haut: number, bras: Bras, reste: Partial<Pose> = {}): Pose => ({
  bassin: [0.03, 0.9 + haut, 0.1],
  penche: 4,
  bras,
  jambe: {
    pied: [0.07, Math.max(0, haut - 0.03), 0.12],
    talon: haut > 0 ? 50 : 0,
    genou: [0.05, 0, 1],
  },
  jambeDroite: PIED_DANS_L_ETRIER(-0.36, 0.44 + haut * 0.5),
  ...reste,
});

const burpeePiedSuspendu = (): Cle[] => {
  const jambeQuiVole = (z: number): Pose => ({
    ...ACCROUPI_PIED_SUSPENDU,
    bassin: [0, 0.52, -0.06],
    penche: 84,
    jambe: { pied: [0.08, 0.12, z], talon: 66, genou: [0.2, 0, 1] },
    jambeDroite: PIED_DANS_L_ETRIER(-0.72, 0.32),
  });
  const poser = (de: number, a: number, duree: number, effort: Cle['effort']): Cle => ({
    duree,
    pause: 0.1,
    effort,
    par: jalonner((part) => planchePiedSuspendu(melanger(de, a, part)), 3),
    pose: planchePiedSuspendu(a),
  });
  return [
    { duree: 0.4, pause: 0.5, effort: 'passage', pose: surUnPied(0, BRAS_RELACHES) },
    { duree: 0.9, pause: 0.05, effort: 'excentrique', pose: ACCROUPI_PIED_SUSPENDU },
    {
      duree: 0.42,
      effort: 'explosif',
      par: [{ part: 0.5, pose: jambeQuiVole(-0.36) }],
      pose: planchePiedSuspendu(0.53),
    },
    poser(0.53, 0.235, 0.7, 'excentrique'),
    poser(0.235, 0.53, 0.6, 'concentrique'),
    {
      duree: 0.42,
      effort: 'explosif',
      par: [{ part: 0.5, pose: jambeQuiVole(-0.36) }],
      pose: ACCROUPI_PIED_SUSPENDU,
    },
    {
      duree: 0.6,
      effort: 'explosif',
      par: [
        {
          part: 0.2,
          pose: {
            ...ACCROUPI_PIED_SUSPENDU,
            bassin: [0.02, 0.5, -0.03],
            penche: 62,
            bras: { ...ACCROUPI_PIED_SUSPENDU.bras, main: [0.28, 0.24, 0.45] },
          },
        },
        {
          part: 0.42,
          pose: surUnPied(-0.2, MAINS_VERS_LE_SOL, {
            bassin: [0.03, 0.7, 0.02],
            penche: 34,
            tete: -12,
          }),
        },
        { part: 0.66, pose: surUnPied(0.015, BRAS_LANCES, { tete: 2 }) },
      ],
      pose: surUnPied(0.14, BRAS_AU_CIEL, { tete: 4 }),
    },
  ];
};

export const ELANS_VARIANTES = differer({
  epauleAlterne: () => epaulerEnAlternance(),
  epauleBouleEnLAir: () => ({
    porte: 'mains',
    azimut: 50,
    bouleEnLAir: true,
    cles: aUneMain(epaulerBouleEnLAir()),
  }),
  epaulePaumesOuvertes: () => ({ porte: 'jointes', azimut: 50, cles: epaulerPaumesOuvertes() }),
  epaulePaumeOuverte: () => ({
    porte: 'jointes',
    azimut: 50,
    cles: epaulerPaumesOuvertes(MAIN_LIBRE),
  }),
  arracheDeuxCharges: () => ({ porte: 'mains', azimut: 50, cles: arracher() }),
  arracheFenduUnBras: () => ({ porte: 'mains', azimut: 58, cles: aUneMain(arracherEnFente()) }),
  epauleJeteUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(epaulerPuisJeter()) }),
  jeteUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(jeterDebout()) }),
  jeteDeuxCharges: () => ({ porte: 'mains', azimut: 50, cles: jeterDebout() }),
  jeteFenduUnBras: () => ({ porte: 'mains', azimut: 58, cles: aUneMain(jeterEnFente()) }),
  pousseeDeJambesUnBras: () => ({ porte: 'mains', azimut: 50, cles: aUneMain(pousserDesJambes()) }),
  balanceAuZenith: () => ({
    porte: 'jointes',
    azimut: 66,
    cles: repeter(balancerAuZenith, BALANCER_HAUT),
  }),
  devilPress: () => ({ porte: 'mains', azimut: 62, cles: pressionDuDiable() }),
  burpeePiedSuspendu: () => ({
    porte: 'cheville',
    azimut: 62,
    ancre: [-0.1, 2.3, -0.75],
    cles: burpeePiedSuspendu(),
  }),
  manMaker: () => ({ porte: 'mains', azimut: 62, cles: lHommeAToutFaire() }),
});
