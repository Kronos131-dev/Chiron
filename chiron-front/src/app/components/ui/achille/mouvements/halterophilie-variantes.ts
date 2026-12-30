import { differer } from '../differe';
import { Cle } from '../geste';
import { Pose, Triplet } from '../pose';
import {
  Repetition,
  BARRE_SUR_LES_CLAVICULES,
  BARRE_SUR_LES_TRAPEZES,
  GENOU_DEVERROUILLE,
  equilibrer,
  jalonner,
  melanger,
  repeter,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { PETITS_DISQUES } from './bancs';
import { AU_DESSUS_DU_COU_DE_PIED, EN_DESCENDANT_D_ABORD, auFilDesJambes } from './charnieres';
import {
  Appui,
  Tenue,
  FENTE_DU_JETE,
  FENTE_PROFONDE,
  PIEDS_DE_RECEPTION,
  PIEDS_RASSEMBLES,
  PIEDS_SOUS_LES_HANCHES,
  flechirAvantLElan,
  jeter,
  lancerDesJambes,
  rassembler,
} from './elan';
import { pousserLeBassin, reprendre } from './envol';
import {
  ARRACHE_DU_SOL,
  AU_CONTACT_DU_BUSTE,
  DEVANT_LE_VISAGE,
  EPAULE_DU_SOL,
  PRISE_DU_JETE,
  PRISE_D_ARRACHE,
  PRISE_D_EPAULE,
  barreAuDessusDeLaTete,
  barreSurLesEpaules,
  enSquatBrasTendus,
  enTransition,
  jeterLaBarre,
  passerSous,
  ramenerAuxEpaules,
  suite,
  surLesEpaules,
  tenueDuJete,
  tirerDesHanches,
  tirerDuSol,
  tripleExtension,
} from './halterophilie';
import { BARRE_SUR_LE_DOS, SANS_CHARGE, squat } from './jambes';
import { PRONATION, brasPendants, lEpaule, melangerLesAxes } from './membres';
import { aGenoux } from './tronc';
import { deplacer } from './variantes';

const HAUSSER_D_UN_COUP: Repetition = {
  aller: 0.55,
  retour: 1.2,
  enHaut: 0.35,
  enBas: 0.35,
  paliers: 4,
  effortAller: 'explosif',
  effortRetour: 'excentrique',
};
const DESCENDRE_PUIS_POUSSER: Repetition = {
  aller: 0.85,
  retour: 0.55,
  enHaut: 0.15,
  enBas: 0.5,
  effortAller: 'excentrique',
  effortRetour: 'explosif',
};

const hausserEnExtension = (ecart: number): Cle[] => {
  const extension = tripleExtension(ecart, 0);
  return repeter((part) => extension(part * 0.86), HAUSSER_D_UN_COUP);
};

const avecPriseDArrache: Tenue = (appui) => {
  const pose = { ...appui, haussement: 6, omoplates: 6 };
  return { ...pose, bras: barreAuDessusDeLaTete(pose, PRISE_D_ARRACHE) };
};

// WHY: au tirage haut, les coudes montent plus haut que la barre et vers l'extérieur. Une barre tirée
// avec les avant-bras s'éloignerait du buste, et l'arraché se perdrait devant.
const COUDES_AU_DESSUS_DE_LA_BARRE: Triplet = [0.7, 1, -0.35];
const tirerHaut = (): Cle[] => {
  const [retour, tirage, extension] = tirerDuSol(ARRACHE_DU_SOL);
  const fin = extension.pose;
  const enHaut: Pose = {
    ...fin,
    haussement: 20,
    bras: {
      main: [PRISE_D_ARRACHE, ...surLeThorax(fin, [0.09, 0.19])],
      coude: COUDES_AU_DESSUS_DE_LA_BARRE,
      prise: PRONATION,
    },
  };
  const tiree: Cle = {
    duree: 0.34,
    pause: 0.12,
    effort: 'explosif',
    suite: true,
    pose: enHaut,
  };
  const [, ...descente] = retour.par!;
  return [
    {
      ...retour,
      par: [{ part: 0.16, pose: tripleExtension(PRISE_D_ARRACHE, 0)(0.9) }, ...descente],
    },
    tirage,
    extension,
    tiree,
  ];
};

const arracherEnMuscle = (): Cle[] => {
  const tirage = tirerDesHanches(ARRACHE_DU_SOL);
  const debout = enSquatBrasTendus(3);
  const extension = tirage.at(-1)!.pose;
  const passage = (part: number, haut: number, devant: number, coude: Triplet) => ({
    part,
    pose: {
      ...debout,
      bassin: melangerLesAxes(extension.bassin, debout.bassin, part),
      penche: melanger(extension.penche ?? 0, debout.penche ?? 0, part),
      haussement: melanger(18, 6, part),
      bras: { main: [PRISE_D_ARRACHE, haut, devant] as Triplet, coude, prise: PRONATION },
      jambe: { ...debout.jambe, talon: melanger(28, 0, Math.min(1, part * 1.6)) },
    },
  });
  return [
    ...tirage,
    {
      duree: 0.75,
      pause: 0.6,
      effort: 'explosif',
      suite: true,
      par: [
        passage(0.28, 1.32, 0.2, [0.8, 0.8, -0.3]),
        passage(0.5, 1.54, 0.235, [1, 0.1, -0.1]),
        passage(0.76, 1.76, 0.15, [1, -0.5, 0.3]),
      ],
      pose: debout,
    },
  ];
};

const RECU_EN_FENTE = surLesEpaules({ ...FENTE_PROFONDE, haussement: 4 });
const ARRACHE_EN_FENTE = avecPriseDArrache(FENTE_PROFONDE);

const enFente = (tirage: Cle[], reception: Pose, devant: Triplet, tenir: Tenue): Cle[] => {
  const extension = tirage.at(-1)!.pose;
  const passages = enTransition(extension, reception, devant).map(({ part, pose }) => {
    const glisser = (vers: Pose['jambe']) => ({
      ...vers,
      pied: melangerLesAxes(extension.jambe.pied!, vers.pied!, part).map(
        (axe, rang) => axe + (rang === 1 ? 0.035 : 0),
      ) as Triplet,
      talon: melanger(30, vers.talon ?? 0, part),
    });
    return {
      part,
      pose: {
        ...pose,
        jambe: glisser(reception.jambe),
        jambeDroite: glisser(reception.jambeDroite!),
      },
    };
  });
  return [
    ...tirage,
    { ...passerSous(extension, reception, devant, 0.46), par: passages },
    rassembler(FENTE_PROFONDE, tenir),
  ];
};

const EN_QUART_DE_SQUAT: Appui = {
  ...surLesPieds({ ...PIEDS_DE_RECEPTION, tibia: 22, cuisse: 42 }),
  penche: 5,
  dos: -3,
};
const JETE_ACCROUPI = enSquatBrasTendus(98, PRISE_DU_JETE);

const seReleverBrasTendus = (de: number, ecart: number): Cle =>
  suite((part) => enSquatBrasTendus(melanger(de, 3, part), ecart), {
    duree: 1.2,
    pause: 0.6,
    effort: 'concentrique',
  });

const surLeDos =
  (ecart: number): Tenue =>
  (appui) => ({
    ...appui,
    haussement: 2,
    omoplates: 14,
    tete: 6,
    bras: {
      main: [ecart, ...surLeThorax(appui, [0.262, -0.142])],
      coude: [0.35, -1, -0.5],
      prise: PRONATION,
    },
  });
const DEBOUT_BARRE_AU_DOS = (ecart: number): Pose => surLeDos(ecart)(flechirAvantLElan(0));

const ramenerSurLeDos = (enHaut: Tenue, ecart: number): Cle => {
  const elan = { enBas: surLeDos(ecart), enHaut, reception: PIEDS_RASSEMBLES, devant: -0.02 };
  return {
    duree: 1.5,
    pause: 0.5,
    effort: 'excentrique',
    par: lancerDesJambes(elan)
      .slice(1)
      .map(({ part, pose }) => ({
        part: 1 - part,
        pose: { ...pose, bassin: PIEDS_RASSEMBLES.bassin, jambe: PIEDS_RASSEMBLES.jambe },
      }))
      .reverse(),
    pose: DEBOUT_BARRE_AU_DOS(ecart),
  };
};

const balancerSousLaBarre = (pieds = PIEDS_DE_RECEPTION): Cle[] => [
  {
    ...ramenerSurLeDos(avecPriseDArrache, PRISE_D_ARRACHE),
    pose: surLeDos(PRISE_D_ARRACHE)(flechirAvantLElan(0, pieds)),
  },
  ...jeter({
    enBas: surLeDos(PRISE_D_ARRACHE),
    enHaut: () => enSquatBrasTendus(98),
    reception: enSquatBrasTendus(98),
    pieds,
    devant: -0.02,
    chute: 0.56,
    pause: 0.35,
  }),
  seReleverBrasTendus(98, PRISE_D_ARRACHE),
];

const PRISE_NUQUE = 0.44;
const verrouilleDepuisLaNuque: Tenue = (appui) => {
  const pose = { ...appui, haussement: 8, omoplates: 6 };
  return { ...pose, bras: barreAuDessusDeLaTete(pose, PRISE_NUQUE) };
};

const PIEDS_DECALES: Appui = {
  bassin: [0, 0.885, -0.04],
  penche: 0,
  jambe: { pied: [0.14, 0, 0.1], ouverture: 4, genou: [0.08, 0, 1] },
  jambeDroite: { pied: [0.14, 0, -0.24], talon: 14, genou: [0.05, 0, 1] },
};
const FENTE_SUR_LE_PIED_ARRIERE: Appui = {
  ...FENTE_DU_JETE,
  bassin: [0, 0.7, 0.13],
  jambe: { ...FENTE_DU_JETE.jambe, pied: [0.14, 0, 0.53] },
  jambeDroite: { pied: [0.14, 0, -0.24], talon: 58, genou: [0.05, -0.25, 1] },
};

// WHY: le pied arrière ne quitte pas sa place, c'est lui qui pousse le corps vers l'avant. L'exercice
// corrige celui qui recule sous sa barre au lieu d'entrer dessous.
const equilibrerLeJete = (): Cle[] => {
  const abaisse = (bas: number, talon: number): Appui => ({
    ...PIEDS_DECALES,
    bassin: [0, 0.885 - bas, -0.04],
    jambeDroite: { ...PIEDS_DECALES.jambeDroite!, talon },
    jambe: { ...PIEDS_DECALES.jambe, talon: talon - 14 },
  });
  const epaules = (appui: Appui) => surLesEpaules({ ...appui, haussement: 4 });
  const enVol = (part: number, monte: number, avance: number, leve: number): Pose => {
    const verrou = tenueDuJete(FENTE_SUR_LE_PIED_ARRIERE);
    const lance = epaules(abaisse(-0.045, 34));
    const main = melangerLesAxes(barreSurLesEpaules(lance), verrou.bras.main!, monte);
    main[2] += 0.1 * Math.sin(Math.PI * monte);
    return {
      ...verrou,
      bassin: melangerLesAxes(lance.bassin, verrou.bassin, part),
      tete: -16 * Math.sin(Math.PI * monte),
      bras: {
        main,
        coude: melangerLesAxes([0.5, -0.6, 0.8], [1, 0, -0.1], monte),
        prise: PRONATION,
      },
      jambe: {
        ...FENTE_SUR_LE_PIED_ARRIERE.jambe,
        pied: [0.14, leve, melanger(0.1, 0.53, avance)],
        talon: 160 * leve,
      },
      jambeDroite: { ...FENTE_SUR_LE_PIED_ARRIERE.jambeDroite!, talon: melanger(34, 58, part) },
    };
  };
  const depart = epaules(PIEDS_DECALES);
  return [
    {
      duree: 1.6,
      pause: 0.5,
      effort: 'passage',
      par: [
        { part: 0.3, pose: tenueDuJete(abaisse(0, 14)) },
        { part: 0.65, pose: { ...enVol(0, 0.5, 0, 0), ...abaisse(0, 14) } },
      ],
      pose: depart,
    },
    { duree: 0.45, effort: 'excentrique', pose: epaules(abaisse(0.075, 14)) },
    {
      duree: 0.55,
      pause: 0.7,
      effort: 'explosif',
      suite: true,
      par: [
        { part: 0.3, pose: epaules(abaisse(-0.045, 34)) },
        { part: 0.52, pose: enVol(0.25, 0.42, 0.45, 0.05) },
        { part: 0.76, pose: enVol(0.7, 0.8, 0.92, 0.01) },
      ],
      pose: tenueDuJete(FENTE_SUR_LE_PIED_ARRIERE),
    },
  ];
};

const BRAS_DEVANT = {
  bras: [0.12, 0.12, 1],
  avant: [0, 0.1, 1],
  paume: [0, 0.1, 1],
} satisfies Pose['bras'];

const genouxAuSol = (cuisse: number, penche: number): Pose => ({
  ...aGenoux(cuisse),
  penche,
  dos: -4,
  tete: -penche * 0.4,
  bras: BARRE_SUR_LE_DOS,
});
const accroupiSurLesPieds = (cuisse: number): Pose => {
  const part = Math.min(1, cuisse / 100);
  const flexion = surLesPieds({
    ecart: 0.2,
    ouverture: 20,
    tibia: 34 * Math.sin((part * Math.PI) / 2) + 2,
    cuisse,
  });
  const pose = equilibrer({ ...flexion, dos: -5, bras: BARRE_SUR_LE_DOS }, BARRE_SUR_LES_TRAPEZES);
  return deplacer({ ...pose, tete: -(pose.penche ?? 0) * 0.45 }, 0, 0.06);
};

const sauterDepuisLesGenoux = (): Cle[] => {
  const recu = accroupiSurLesPieds(100);
  const lance = genouxAuSol(4, 4);
  const enLAir = (part: number, haut: number, pied: Triplet, talon: number): Pose => ({
    ...recu,
    bassin: melangerLesAxes(lance.bassin, recu.bassin, part).map(
      (axe, rang) => axe + (rang === 1 ? haut : 0),
    ) as Triplet,
    penche: melanger(4, recu.penche ?? 0, part),
    jambe: { ...recu.jambe, pied, talon },
  });
  return [
    reprendre(genouxAuSol(-2, 3)),
    {
      duree: 1,
      pause: 0.12,
      effort: 'excentrique',
      par: jalonner((part) => genouxAuSol(melanger(-2, -58, part), melanger(3, 28, part))),
      pose: genouxAuSol(-58, 28),
    },
    {
      duree: 0.85,
      pause: 0.25,
      effort: 'explosif',
      par: [
        ...[0.12, 0.22, 0.3].map((part) => ({
          part,
          pose: genouxAuSol(melanger(-58, 4, part / 0.36), melanger(28, 4, part / 0.36)),
        })),
        { part: 0.36, pose: lance },
        { part: 0.45, pose: enLAir(0.04, 0.12, [0.15, 0.09, -0.44], 84) },
        { part: 0.54, pose: enLAir(0.24, 0.19, [0.16, 0.14, -0.32], 66) },
        { part: 0.63, pose: enLAir(0.5, 0.2, [0.18, 0.13, -0.17], 42) },
        { part: 0.72, pose: enLAir(0.76, 0.14, [0.19, 0.07, -0.05], 20) },
        { part: 0.81, pose: enLAir(0.94, 0.05, recu.jambe.pied!, 4) },
      ],
      pose: recu,
    },
    suite((part) => accroupiSurLesPieds(melanger(100, 3, part)), {
      duree: 1.2,
      pause: 0.6,
      effort: 'concentrique',
    }),
  ];
};

// WHY: l'épouvantail fige l'instant où la barre s'arrête de monter : bras à l'horizontale, avant-bras
// qui pendent. Il ne reste qu'à faire tourner les coudes autour d'elle.
const EPOUVANTAIL: Pose = (() => {
  const appui: Appui = { ...PIEDS_RASSEMBLES, haussement: 10 };
  const [, y] = lEpaule(appui, 0);
  return {
    ...appui,
    bras: {
      main: [PRISE_D_EPAULE, y - 0.3, 0.17],
      coude: [1, 0.75, 0.15],
      prise: PRONATION,
    },
  };
})();
const RECUE = surLesEpaules({ ...PIEDS_RASSEMBLES, haussement: 4 });
const livrerAuxEpaules = (part: number): Pose => {
  if (part === 1) return RECUE;
  const [, haut, devant] = barreSurLesEpaules(RECUE);
  const [x, y, z] = EPOUVANTAIL.bras.main!;
  const contour = Math.sin(Math.PI * part);
  return {
    ...RECUE,
    haussement: melanger(10, 4, part),
    epaulee: 0,
    bras: {
      main: [
        x,
        melanger(y, haut, part) + 0.03 * contour,
        melanger(z, devant, part) + 0.02 * contour,
      ],
      coude: [selon(part, 1, 1, 0.2), selon(part, 0.75, -0.45, -0.5), selon(part, 0.15, 0.5, 1)],
      prise: PRONATION,
    },
  };
};

const RAIL_EN_Z = 0.175;
const ECART_SUR_LE_RAIL = PRISE_D_EPAULE;

// WHY: à la Smith machine la barre ne peut pas contourner le corps, elle monte sur son rail. C'est donc
// le corps qui bouge : hanches en arrière pendant le tirage, puis sous la barre pour la recevoir.
const leLongDuRail = (part: number): Pose => {
  const appui: Appui = {
    ...surLesPieds({
      tibia: selon(part, 14, 9, 4, 0),
      cuisse: selon(part, 52, 34, 14, 1),
      z: 0.01,
      talon: selon(part, 0, 0, 6, 30),
    }),
    penche: selon(part, 44, 30, 9, -4),
    dos: -3,
    haussement: selon(part, 0, 0, 4, 16),
    tete: selon(part, -14, -9, -3, 2),
  };
  const [x, y, z] = brasPendants(appui, ECART_SUR_LE_RAIL, RAIL_EN_Z);
  return {
    ...appui,
    bras: {
      main: [x, y + 0.14 * Math.max(0, part - 0.7), z],
      coude: [0.8, 0.5 * part, -0.7],
      prise: PRONATION,
    },
  };
};
const recuSurLeRail = (cuisse: number): Pose => {
  const flexion = surLesPieds({
    ...PIEDS_DE_RECEPTION,
    z: 0.05,
    tibia: 26 * Math.min(1, cuisse / 50) + 2,
    cuisse,
  });
  const pose = equilibrer({ ...flexion, dos: -4, bras: {} }, BARRE_SUR_LES_CLAVICULES, RAIL_EN_Z);
  return surLesEpaules({ ...pose, haussement: 4, tete: -(pose.penche ?? 0) * 0.4 });
};
const epaulerSurLeRail = (): Cle[] => {
  const debout = recuSurLeRail(3);
  const surLeRail = (haut: number, coude: Triplet): Pose => ({
    ...debout,
    bassin: [0, debout.bassin[1], 0],
    epaulee: 0,
    bras: { main: [ECART_SUR_LE_RAIL, haut, RAIL_EN_Z], coude, prise: PRONATION },
  });
  return [
    {
      duree: 1.6,
      pause: 0.35,
      effort: 'excentrique',
      par: [
        { part: 0.2, pose: surLeRail(1.22, [1, 0.1, -0.2]) },
        { part: 0.42, pose: leLongDuRail(0.72) },
        ...jalonner((part) => leLongDuRail(melanger(0.72, 0, part)), 3).map(({ part, pose }) => ({
          part: melanger(0.42, 1, part),
          pose,
        })),
      ],
      pose: leLongDuRail(0),
    },
    suite(leLongDuRail, { duree: 0.62, effort: 'explosif' }),
    passerSous(leLongDuRail(1), recuSurLeRail(46), [ECART_SUR_LE_RAIL, 1.2, RAIL_EN_Z], 0.4),
    suite((part) => recuSurLeRail(melanger(46, 3, part)), {
      duree: 0.8,
      pause: 0.5,
      effort: 'concentrique',
    }),
  ];
};

const JAMBES_ECARTEES = {
  genou: GENOU_DEVERROUILLE,
  ecart: 0.36,
  ouverture: 24,
  resserre: 19,
};

export const HALTEROPHILIE_VARIANTES = differer({
  shrugDEpaule: () => ({ porte: 'mains', azimut: 56, cles: hausserEnExtension(PRISE_D_EPAULE) }),
  shrugDArrache: () => ({ porte: 'mains', azimut: 56, cles: hausserEnExtension(PRISE_D_ARRACHE) }),
  tirageHautDArrache: () => ({ porte: 'mains', azimut: 56, cles: tirerHaut() }),
  arracheEnMuscle: () => ({ porte: 'mains', azimut: 56, cles: arracherEnMuscle() }),
  epauleSmith: () => ({ porte: 'mains', azimut: 62, cles: epaulerSurLeRail() }),
  epauleFendu: () => ({
    porte: 'mains',
    azimut: 62,
    cles: enFente(tirerDuSol(EPAULE_DU_SOL), RECU_EN_FENTE, AU_CONTACT_DU_BUSTE, (appui) =>
      surLesEpaules({ ...appui, haussement: 4 }),
    ),
  }),
  arracheFendu: () => ({
    porte: 'mains',
    azimut: 62,
    cles: enFente(
      tirerDuSol(ARRACHE_DU_SOL),
      ARRACHE_EN_FENTE,
      DEVANT_LE_VISAGE,
      avecPriseDArrache,
    ),
  }),
  jetePuissance: () => ({
    porte: 'mains',
    azimut: 56,
    cles: [
      ramenerAuxEpaules(),
      ...jeterLaBarre(EN_QUART_DE_SQUAT, { pieds: PIEDS_SOUS_LES_HANCHES }),
      { duree: 0.7, pause: 0.5, effort: 'concentrique', pose: tenueDuJete(PIEDS_RASSEMBLES) },
    ],
  }),
  jeteAccroupi: () => ({
    porte: 'mains',
    azimut: 56,
    cles: [
      ramenerAuxEpaules(),
      ...jeterLaBarre(JETE_ACCROUPI, {
        enHaut: () => JETE_ACCROUPI,
        pieds: PIEDS_SOUS_LES_HANCHES,
        chute: 0.58,
      }),
      seReleverBrasTendus(98, PRISE_DU_JETE),
    ],
  }),
  pousseeDeJambesNuque: () => ({
    porte: 'mains',
    azimut: 126,
    disques: PETITS_DISQUES,
    cles: [
      ramenerSurLeDos(verrouilleDepuisLaNuque, PRISE_NUQUE),
      ...jeter({
        enBas: surLeDos(PRISE_NUQUE),
        enHaut: verrouilleDepuisLaNuque,
        reception: PIEDS_RASSEMBLES,
        devant: -0.02,
        chute: 0.62,
      }),
    ],
  }),
  livraisonAuxEpaules: () => ({
    porte: 'mains',
    azimut: 50,
    disques: PETITS_DISQUES,
    cles: repeter(livrerAuxEpaules, {
      aller: 0.45,
      retour: 1,
      enHaut: 0.6,
      enBas: 0.5,
      paliers: 5,
      effortAller: 'explosif',
      effortRetour: 'passage',
    }),
  }),
  equilibreDArrache: () => ({
    porte: 'mains',
    azimut: 60,
    cles: balancerSousLaBarre(PIEDS_SOUS_LES_HANCHES),
  }),
  equilibreDArracheElance: () => ({ porte: 'mains', azimut: 60, cles: balancerSousLaBarre() }),
  equilibreDuJete: () => ({ porte: 'mains', azimut: 66, cles: equilibrerLeJete() }),
  appelDuJete: () => ({
    porte: 'mains',
    azimut: 60,
    cles: repeter(
      (part) =>
        surLesEpaules({ ...flechirAvantLElan(part, PIEDS_SOUS_LES_HANCHES), haussement: 4 }),
      DESCENDRE_PUIS_POUSSER,
    ),
  }),
  squatFrankenstein: () => ({
    porte: 'clavicules',
    azimut: 56,
    cles: squat({
      ...SANS_CHARGE,
      bras: BRAS_DEVANT,
      charge: BARRE_SUR_LES_CLAVICULES,
      aplomb: 0.045,
    }),
  }),
  sautDepuisLesGenoux: () => ({ porte: 'dos', azimut: 62, cles: sauterDepuisLesGenoux() }),
  souleveJambesEcartees: () => ({
    porte: 'mains',
    azimut: 42,
    cles: repeter(
      auFilDesJambes(80, JAMBES_ECARTEES, {
        ecart: 0.17,
        devant: [0.12, 0.1, AU_DESSUS_DU_COU_DE_PIED],
      }),
      EN_DESCENDANT_D_ABORD,
    ),
  }),
});
