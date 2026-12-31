import { differer } from '../differe';
import { Cle, Decor, Geste } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import {
  BRAS_TENDU,
  EN_DEGRES,
  jalonner,
  melanger,
  repeter,
  resoudre,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import { DECLINE, PETITS_DISQUES, PLAT, dessiner, installer } from './bancs';
import { SAC_A_DOS } from './bras-variantes';
import {
  DOS,
  MAINS_JOINTES_COUDES_AU_LARGE,
  MAIN_SUR_LA_CUISSE_AVANT,
  MAIN_SUR_LA_POIGNEE_LIBRE,
  POITRINE_CALEE,
  POULIE_AU_VENTRE_A_GAUCHE,
  POULIE_BASSE,
  ROWING_ASSIS,
  assisFaceALaPoulie,
  buste,
  caleContreLeCoussin,
  contreLeCoussin,
  faceALaPoulie,
  fenduPenche,
  rowing,
  surLeVentre,
} from './dos';
import { ASSIS_AU_SOL, EPAULES } from './epaules';
import {
  Tirage,
  BARRE_EN_Z,
  BARRE_FIXE,
  COUDES_VERS_L_EXTERIEUR,
  HAUTEUR_DE_LA_BARRE,
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  POUCES_EN_HAUT,
  pouceEnPriseNeutre,
  PRONATION,
  SUPINATION,
  avantBrasPendant,
  brasVersLAncre,
  coudeSous,
  dUnBras,
  enTournant,
  lEpaule,
  melangerLesAxes,
  pendreA,
  plierLeCoude,
  saisirLaBarre,
  tirerVers,
  versLaPoulie,
} from './membres';
import { MAIN_SUR_LA_HANCHE, TABOURET, assis, bancVentral, renverse } from './postures';
import { TBAR_ALLONGE } from './releves';
import { HAUTEUR_DU_REPOSE_PIEDS, PENCHE_SUR_LE_COUSSIN, selonLeTirage } from './tirants';
import { DEBOUT_GAINE, DERRIERE_LA_BARRE, LEVER, fendu } from './poussee';
import {
  Tenue,
  ACCROCHE_DEVANT,
  DE_FACE,
  ouvrirBrasTendus,
  ramener,
  surLeRepereDuBuste,
  tenirLaSangle,
  tirerLaSangle,
} from './sangles';
import { NUQUE, SE_HISSER, TIRAGE, TIRER, seHisser, tirageHaut } from './tirage';
import { aGenoux } from './tronc';
import { dUnSeulBras, enchainer, surChaquePose, surEleve, unCotePuisLAutre } from './variantes';

type Appui = Omit<Pose, 'bras'>;

const JAMBES_A_L_EQUERRE: Jambe = {
  cuisse: [0.05, 0.02, 1],
  tibia: [0, 0.02, 1],
  pointe: [0, 0.6, 1],
};
const JAMBES_DEVANT_SOI: Jambe = {
  cuisse: [0.05, -1, 0.62],
  tibia: [0, -1, 0.55],
  pointe: [0, -0.5, 1],
};
const GENOUX_AU_BUSTE: Jambe = {
  cuisse: [0.05, 0.62, 0.62],
  tibia: [0, 0.1, -1],
  pointe: [0, 0.75, -0.5],
};
const A_GENOUX_SUR_LE_COUSSIN: Jambe = {
  cuisse: [0.05, -1, 0.3],
  tibia: [0, -0.12, -1],
  pointe: [0, -0.5, -1],
};

const SERVIETTE = 0.03;
const pendreDeLaBarre = (main: 'mainG' | 'mainD', x: number, hauteur: number): Decor => ({
  type: 'tige',
  de: [x, hauteur, BARRE_EN_Z],
  a: { os: main, ecart: [0, -0.16, 0] },
  rayon: SERVIETTE,
  matiere: 'toile',
});
const BARRE_AU_DESSUS_DES_SERVIETTES = 2.56;
const MAINS_SUR_LES_SERVIETTES = 0.2;

const tractionSur = (
  traction: Parameters<typeof seHisser>[0],
  reste: Partial<Geste> = {},
): Geste => ({
  azimut: 150,
  decor: [BARRE_FIXE],
  cles: repeter(seHisser(traction), SE_HISSER),
  ...reste,
});

const barreAvecPoignees = (poignees: number): Decor => ({
  type: 'barreFixe',
  hauteur: HAUTEUR_DE_LA_BARRE,
  z: BARRE_EN_Z,
  poignees,
});

const BARRE_A_HAUTEUR_DE_POITRINE = 1.62;
const PIEDS_QUI_AIDENT: Jambe = { pied: [0.13, 0, 0.2], talon: 0, genou: [0.15, 0.2, 1] };

// WHY: le bras qui tient la serviette travaille plus bas que la barre. Sa main ne bouge pas, c'est le
// corps qui la dépasse en montant.
const aLaServiette = (part: number): Pose => {
  const { omoplates, haussement, ...pose } = seHisser({
    ecart: 0.17,
    prise: SUPINATION,
    buste: -20,
    contact: [0.15, 0.17],
    corps: (avance) => ({ torsion: melanger(-3, 6, avance) }),
  })(part);
  return {
    ...pose,
    bras: { ...pose.bras, omoplates, haussement },
    brasDroit: {
      main: [0.17, MAIN_SUR_LA_SERVIETTE, BARRE_EN_Z],
      coude: [1, -0.5, -0.2],
      pronation: 90,
      omoplates: melanger(-4, 10, part),
      haussement: melanger(4, -6, part),
    },
  };
};
const MAIN_SUR_LA_SERVIETTE = 1.98;

const PRISE_TRES_LARGE = 0.5;
const DECALAGE_VERS_LA_MAIN = 0.2;

// WHY: monter vers une main replie ce bras et laisse l'autre presque tendu. Les deux mains restent où
// elles sont, seul le corps se déplace en travers de la barre.
const seHisserVersLaGauche = (part: number): Pose => {
  const droit = seHisser({ ecart: PRISE_TRES_LARGE, contact: [0.12, 0.2] })(part);
  const cote = DECALAGE_VERS_LA_MAIN * Math.sin((Math.PI / 2) * part);
  const [x, y, z] = droit.bassin;
  return {
    ...droit,
    bassin: [x + cote, y, z],
    flanc: -6 * part,
    brasDroit: { ...droit.bras, coude: [0.6, -1, -0.1] },
  };
};

const derriereLaNuque = seHisser({
  ecart: 0.52,
  buste: 16,
  contact: NUQUE,
  reculSuspendu: 0.02,
  corps: (part) => ({ tete: melanger(6, 24, part), omoplates: melanger(-2, 14, part) }),
});

// WHY: jambes par-dessus la barre, le corps est couché sous elle : le geste est un rowing. Les épaules
// restent derrière les mains pour que le poids du bassin tienne en équilibre devant.
const groupeSousLaBarre = (part: number): Pose => {
  const tronc: Appui = {
    bassin: [0, 0, 0],
    penche: melanger(-70, -74, part),
    dos: melanger(12, 4, part),
    tete: 16,
    omoplates: melanger(-8, 14, part),
    jambe: GENOUX_AU_BUSTE,
  };
  const main: Triplet = [0.36, HAUTEUR_DE_LA_BARRE, BARRE_EN_Z];
  const [large, haut, devant] = lEpaule(tronc, melanger(0, -0.7, part));
  const recul = melanger(0.24, 0.16, part);
  const portee = melanger(BRAS_TENDU, 0.33, part);
  const chute = Math.sqrt(portee ** 2 - (main[0] - large) ** 2 - recul ** 2);
  const epaule: Triplet = [large, main[1] - chute, main[2] - recul];
  return {
    ...tronc,
    bassin: [0, epaule[1] - haut, epaule[2] - devant],
    bras: {
      main,
      coude: melangerLesAxes([1, -0.3, -0.3], coudeSous(main, epaule, [0, 1, 0.2]), part),
      prise: PRONATION,
    },
  };
};

const CORDE_EN_Z = 0.17;
const surLaCorde = (hauteur: number, coude: Triplet = [1, -0.6, 0.1]): Bras => ({
  main: [0.012, hauteur, CORDE_EN_Z],
  coude,
  prise: POUCES_EN_HAUT,
});
const piedsSurLaCorde = (hauteur: number): Jambe => ({
  pied: [0.045, hauteur, CORDE_EN_Z - 0.09],
  talon: 24,
  genou: [0.5, 0.1, 1],
});
const grimpe = (
  duree: number,
  [gauche, droite]: [number, number],
  pieds: number,
  reste: Partial<Cle> & { buste?: Partial<Pose> } = {},
): Cle => {
  const { buste, ...cle } = reste;
  return {
    duree,
    ...cle,
    pose: {
      bassin: [0, 1.04, -0.05],
      penche: -4,
      dos: 2,
      tete: -8,
      bras: surLaCorde(gauche),
      brasDroit: surLaCorde(droite),
      jambe: piedsSurLaCorde(pieds),
      ...buste,
    },
  };
};

// WHY: en montant, on ne quitte jamais l'image : c'est la corde qui descend. Les pieds et les mains qui
// la serrent descendent donc avec elle, et remontent quand ils la relâchent.
const MONTER_A_LA_CORDE: Cle[] = [
  grimpe(0.7, [2.1, 1.98], 0.16, { effort: 'passage', pause: 0.2 }),
  grimpe(0.9, [2.0, 1.88], 0.6, {
    effort: 'concentrique',
    pause: 0.2,
    buste: { bassin: [0, 1.02, -0.14], dos: 16, penche: -8, haussement: -4 },
  }),
  grimpe(1, [1.56, 1.44], 0.16, {
    effort: 'concentrique',
    buste: { bassin: [0, 1.04, -0.05], dos: -2, omoplates: 8, haussement: -6 },
  }),
  grimpe(0.5, [1.56, 1.98], 0.16, { effort: 'passage', suite: true }),
];

const ANCRE_DU_PONT: Triplet = [0, 3.05, 0.42];
const CAISSON_DU_PONT = 0.42;

// WHY: la main serrée sur la corde ne glisse pas. Quand le corps bascule, sa distance à l'accroche
// reste la même : c'est elle qui donne l'angle suivant, une main après l'autre.
const penduAuBoutDeLaCorde = (): Cle[] => {
  const HAUTE = 0.54;
  const BASSE = 0.27;
  const auxDegres = (degres: number) => {
    const corps = renverse(degres);
    const [x, y, z] = corps.bassin;
    const pose: Appui = {
      ...corps,
      bassin: [x, y + CAISSON_DU_PONT, z],
      tete: 14,
      jambe: surElever(corps.jambe, CAISSON_DU_PONT),
    };
    const epaule = lEpaule(pose);
    const vers = ANCRE_DU_PONT.map((axe, rang) => (rang ? axe - epaule[rang] : 0)) as Triplet;
    return { pose, epaule, vers, distance: Math.hypot(...vers) };
  };
  const main = (degres: number, portee: number): Bras => {
    const { epaule, vers, distance } = auxDegres(degres);
    const a = (rang: number) => epaule[rang] + (vers[rang] / distance) * portee;
    return { main: [0.01, a(1), a(2)], coude: [1, -0.9, -0.2], prise: POUCES_EN_HAUT };
  };
  const angles = [16];
  for (let prise = 0; prise < 4; prise++) {
    const tenue = auxDegres(angles[prise]).distance - BASSE;
    angles.push(resoudre((degres) => tenue - (auxDegres(degres).distance - HAUTE), 10, 89));
  }
  const aLaPrise = (rang: number): Pose => ({
    ...auxDegres(angles[rang]).pose,
    bras: main(angles[rang], rang % 2 ? BASSE : HAUTE),
    brasDroit: main(angles[rang], rang % 2 ? HAUTE : BASSE),
  });
  const poses = angles.map((_, rang) => aLaPrise(rang));
  return [
    { duree: 0.8, pose: poses[0], effort: 'concentrique', pause: 0.3 },
    ...[1, 2, 3, 4].map(
      (rang): Cle => ({
        duree: 0.75,
        pose: poses[rang],
        effort: 'excentrique',
        suite: rang > 1,
        ...(rang === 4 && { pause: 0.4 }),
      }),
    ),
    ...[3, 2, 1].map(
      (rang): Cle => ({
        duree: 0.75,
        pose: poses[rang],
        effort: 'concentrique',
        suite: rang < 3,
      }),
    ),
  ];
};
const surElever = (jambe: Jambe, hauteur: number): Jambe =>
  jambe.pied ? { ...jambe, pied: [jambe.pied[0], jambe.pied[1] + hauteur, jambe.pied[2]] } : jambe;

const ANNEAUX: Triplet = [0.24, 3.35, BARRE_EN_Z];
const A_L_APLOMB_DES_ANNEAUX = 0.24;
const JAMBES_JOINTES: Jambe = {
  cuisse: [0.02, -1, 0.1],
  tibia: [0, -1, -0.05],
  pointe: [0, -1, 0.4],
};

const auxAnneaux = seHisser({
  ecart: A_L_APLOMB_DES_ANNEAUX,
  prise: PAUMES_FACE_A_FACE,
  buste: -34,
  contact: [0.1, 0.17],
  corps: () => ({ jambe: JAMBES_JOINTES }),
});

// WHY: au-dessus des anneaux, l'épaule passe devant les mains avant de se redresser. C'est ce passage,
// coudes tirés droit derrière soi, qui fait la différence entre une traction et une montée.
const auDessusDesAnneaux = (part: number): Pose => {
  const penche = selon(part, 44, 26, 6);
  const tronc: Appui = {
    bassin: [0, 0, 0],
    penche,
    dos: selon(part, 8, 2, -2),
    tete: -penche * 0.5,
    haussement: selon(part, 6, -2, -10),
    omoplates: selon(part, 8, 2, -2),
    jambe: JAMBES_JOINTES,
  };
  const main: Triplet = [A_L_APLOMB_DES_ANNEAUX, HAUTEUR_DE_LA_BARRE, BARRE_EN_Z];
  const [, haut, devant] = lEpaule(tronc);
  const epaule = HAUTEUR_DE_LA_BARRE + selon(part, 0.2, 0.36, 0.575);
  return {
    ...tronc,
    bassin: [0, epaule - haut, BARRE_EN_Z + selon(part, 0.1, 0.1, 0.02) - devant],
    bras: { main, coude: [0.25, 0.3, -1], prise: POUCES_DEVANT },
  };
};

// WHY: les anneaux passent de devant l'épaule à dessous sans jamais la toucher : c'est le buste qui
// bascule par-dessus, coudes repliés qui remontent derrière. Droit au but, la main traverserait l'épaule.
const basculerSurLesAnneaux = (
  penche: number,
  auDessus: number,
  devant: number,
  coude: Triplet,
  prise: Triplet,
): Pose => {
  const tronc: Appui = {
    bassin: [0, 0, 0],
    penche,
    dos: 8,
    tete: -penche * 0.5,
    haussement: 5,
    omoplates: 10,
    jambe: JAMBES_JOINTES,
  };
  const [, haut, epauleZ] = lEpaule(tronc);
  return {
    ...tronc,
    bassin: [0, HAUTEUR_DE_LA_BARRE + auDessus - haut, BARRE_EN_Z + devant - epauleZ],
    bras: { main: [A_L_APLOMB_DES_ANNEAUX, HAUTEUR_DE_LA_BARRE, BARRE_EN_Z], coude, prise },
  };
};
const SOUS_LES_ANNEAUX = basculerSurLesAnneaux(-6, 0.02, -0.21, [0.3, -1, 0.1], POUCES_EN_HAUT);
const PAR_DESSUS_LES_ANNEAUX = basculerSurLesAnneaux(
  22,
  0.19,
  -0.1,
  [0.3, -0.2, -1],
  pouceEnPriseNeutre(45),
);

const monterAuxAnneaux = (elan: Cle[]): Cle[] => [
  {
    duree: 2.4,
    pose: auxAnneaux(0),
    effort: 'excentrique',
    pause: 0.3,
    par: [
      { part: 0.2, pose: auDessusDesAnneaux(0.45) },
      { part: 0.36, pose: auDessusDesAnneaux(0) },
      { part: 0.48, pose: PAR_DESSUS_LES_ANNEAUX },
      { part: 0.62, pose: SOUS_LES_ANNEAUX },
      { part: 0.76, pose: auxAnneaux(0.8) },
      { part: 0.88, pose: auxAnneaux(0.4) },
    ],
  },
  ...elan,
  {
    duree: 1.1,
    pose: auxAnneaux(1),
    par: jalonner(auxAnneaux, 5),
    effort: elan.length ? 'explosif' : 'concentrique',
  },
  {
    duree: 0.7,
    pose: auDessusDesAnneaux(0),
    effort: 'explosif',
    suite: true,
    par: [
      { part: 0.35, pose: SOUS_LES_ANNEAUX },
      { part: 0.7, pose: PAR_DESSUS_LES_ANNEAUX },
    ],
  },
  {
    duree: 1,
    pose: auDessusDesAnneaux(1),
    par: jalonner(auDessusDesAnneaux, 4),
    effort: 'concentrique',
    pause: 0.4,
  },
];
const balancerSousLesAnneaux = (angle: number, jambes: Jambe, dos: number): Pose => {
  const pose = auxAnneaux(0);
  const recul = Math.sin(angle / EN_DEGRES) * 0.58;
  return {
    ...pendreA({ penche: angle * 0.5, dos, tete: 0, jambe: jambes, haussement: 6 }, 0.24, -recul),
    bras: pose.bras,
  };
};
const ELAN_DES_JAMBES: Cle[] = [
  {
    duree: 0.45,
    effort: 'passage',
    pose: balancerSousLesAnneaux(
      18,
      { cuisse: [0.02, -1, -0.45], tibia: [0, -0.8, -0.8], pointe: [0, -0.8, -0.6] },
      -14,
    ),
  },
  {
    duree: 0.45,
    effort: 'explosif',
    pose: balancerSousLesAnneaux(
      -16,
      { cuisse: [0.02, -0.55, 0.85], tibia: [0, -0.35, 1], pointe: [0, 0, 1] },
      14,
    ),
  },
];

const A_GENOUX =
  (penche: [number, number]) =>
  (part: number): Appui => ({
    ...aGenoux(2),
    penche: melanger(...penche, part),
    dos: melanger(0, -6, part),
    tete: melanger(-8, 4, part),
  });
const GENOU_A_TERRE: Pick<Pose, 'bassin' | 'jambe' | 'jambeDroite'> = {
  bassin: [0, 0.5, 0],
  jambe: {
    cuisse: [0.02, -1, -0.02],
    tibia: [0, 0.03, -1],
    genou: [0, 0, 1],
    pointe: [0, -0.3, -1],
  },
  jambeDroite: { pied: [0.13, 0, 0.42], genou: [0.1, 0.4, 1] },
};

const ELASTIQUE_EN_HAUT: Triplet = [0.05, 2.3, 0.42];
const POULIE_DEVANT_SOI: Triplet = [0, 2.1, 1.05];
const POULIE_DEVANT_UNE_MAIN: Triplet = [0.16, 2.1, 1.05];

const tirerDeHaut = (
  tronc: (part: number) => Appui,
  ancre: Triplet,
  { ecart, ...reste }: Partial<Tirage> & { ecart: [number, number] },
): ((part: number) => Pose) =>
  tirerVers({
    tronc,
    depart: (pose) => brasVersLAncre(pose, ecart[0], ancre),
    arrivee: [0.1, 0.2],
    ecart,
    charge: versLaPoulie(ancre),
    coudes: COUDES_VERS_L_EXTERIEUR,
    omoplates: [-8, 13],
    haussement: [7, -6],
    ...reste,
  });

const BUSTE_DROIT_DEVANT_LA_POULIE = (part: number): Appui => ({
  ...faceALaPoulie(),
  penche: melanger(10, 6, part),
});
const fenduDevantLaPoulie = (part: number): Appui => ({
  ...fendu(melanger(14, 8, part)),
  dos: -4,
  jambe: { pied: [0.13, 0, -0.34], talon: 14, genou: [0.08, 0, 1] },
  jambeDroite: { pied: [0.13, 0, 0.26], genou: [0.08, 0, 1] },
});

const CORDE_SUR_LE_CABLE: Triplet = [0, 0.62, 1.4];
const CORDE_EN_HAUT: Triplet = [0, 1.45, 1.4];

// WHY: coudes à hauteur d'épaule, l'avant-bras ne suit plus le câble à la fin : les mains montent vers
// les oreilles pendant que les bras s'ouvrent, et c'est l'arrière d'épaule qui tire.
const coudesALaHauteurDesEpaules = (
  ancre: Triplet,
  arrivee: Triplet,
  coude: Triplet,
): ((part: number) => Pose) => {
  const chemin = (part: number): Appui => ({
    ...assisFaceALaPoulie(1, -3)(part),
    omoplates: melanger(-10, 14, part),
  });
  const depart = brasVersLAncre(chemin(0), 0.07, ancre);
  const [x, haut, devant] = arrivee;
  const fin: Triplet = [x, ...surLeThorax(chemin(1), [haut, devant])];
  return (part) => ({
    ...chemin(part),
    bras: {
      main: melangerLesAxes(depart, fin, part).map(
        (axe, rang) => axe + (rang === 1 ? 0.09 * Math.sin(Math.PI * part) : 0),
      ) as Triplet,
      coude: melangerLesAxes([1, 0.1, 0], coude, part),
      pronation: melanger(150, 75, part),
    },
  });
};

const CADRE_DE_LA_MACHINE: Bras = {
  main: [0.27, 1.04, 0.42],
  coude: [0.6, -0.8, 0],
  prise: POUCES_EN_HAUT,
};

const PIVOT_DU_PULLOVER: Triplet = [0.42, 1.02, -0.03];
const COUSSINS_SOUS_LES_COUDES: Decor[] = (['avantHautG', 'avantHautD'] as const).map((os) => ({
  type: 'tige',
  de: { os, ecart: [-0.08, 0.05, 0.075], tourne: true },
  a: { os, ecart: [0.08, 0.05, 0.075], tourne: true },
  rayon: 0.04,
  matiere: 'cuir',
}));

// WHY: à la machine, ce sont les coudes qui poussent les coussins. L'avant-bras garde son angle du
// début à la fin et la main ne fait que tenir la barre.
const pousserAvecLesCoudes = (part: number): Pose => {
  const tronc: Appui = {
    ...assis(),
    penche: melanger(-7, -3, part),
    dos: melanger(-6, 2, part),
    tete: 4,
    omoplates: melanger(-4, 8, part),
    haussement: melanger(6, -6, part),
  };
  const angle = melanger(158, 16, part) / EN_DEGRES;
  return {
    ...tronc,
    bras: plierLeCoude(tronc, {
      bras: [0.16, -Math.cos(angle), Math.sin(angle)],
      flexion: 78,
      vers: [0, Math.sin(angle), Math.cos(angle)],
      ecart: 0.19,
      prise: PRONATION,
    }),
  };
};

const pulloverSur = (
  tronc: (part: number) => Appui,
  { flexion, ecart, angles }: { flexion: number; ecart: number; angles: [number, number] },
): Cle[] =>
  repeter(
    (part) => {
      const pose = tronc(part);
      const angle = melanger(...angles, part) / EN_DEGRES;
      return {
        ...pose,
        bras: plierLeCoude(pose, {
          bras: [flexion > 40 ? -0.04 : 0.14, Math.cos(angle), -Math.sin(angle)],
          flexion,
          vers: [0, Math.sin(angle), Math.cos(angle)],
          ecart,
          prise: PRONATION,
        }),
      };
    },
    {
      aller: 1.3,
      retour: 2.1,
      enHaut: 0.3,
      enBas: 0.25,
      paliers: 7,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    },
  );

const POIGNEE_EN_TRAVERS: Decor = {
  type: 'tige',
  de: { os: 'mainG', ecart: [0.05, 0, 0] },
  a: { os: 'mainD', ecart: [-0.05, 0, 0] },
  rayon: 0.0145,
};
const LEVIER_SOUS_LE_COUSSIN: Triplet = [0, 0.35, -1.2];
const COUSSIN_A_QUARANTE_CINQ: Decor[] = [
  {
    type: 'banc',
    de: [0, 0.98, 0.03],
    a: [0, 1.26, 0.31],
    dossier: true,
    contre: 'poitrine',
  },
  { type: 'caisson', lieu: [0, HAUTEUR_DU_REPOSE_PIEDS / 2, -0.26], taille: [0.6, 0.06, 0.36] },
];

const BARRE_DEPUIS_LE_COTE: Triplet = [2, 0.03, 0.2];
const fendueDeProfil = (part: number): Appui => ({
  ...fenduPenche(),
  penche: 60,
  torsion: melanger(-5, 5, part),
});

const ACCROCHE_AU_DESSUS_DE_SOI: Triplet = [0.1, 2.4, -1.02];

// WHY: couché sous l'accroche, les sangles tombent presque à la verticale. Le bras se plie autour d'un
// coude qui reste levé devant l'épaule, et c'est tout le corps qui monte vers les mains.
const curlSousLAccroche: Tenue = (appui, part) => {
  const corps = { ...appui, omoplates: melanger(-6, 4, part) };
  const epaule = lEpaule(corps);
  const versLaSangle = brasVersLAncre(corps, 0.16, ACCROCHE_AU_DESSUS_DE_SOI).map(
    (axe, rang) => axe - epaule[rang],
  ) as Triplet;
  return {
    omoplates: corps.omoplates,
    bras: plierLeCoude(corps, {
      bras: versLaSangle,
      flexion: melanger(5, 112, part),
      vers: surLeRepereDuBuste(corps, [0, 1, 0]),
      ecart: 0.16,
      prise: SUPINATION,
    }),
  };
};

const PORTE_EN_Z = 0.62;
const LINTEAU: Triplet = [0.09, 1.98, PORTE_EN_Z];
const PORTE: Decor[] = [
  {
    type: 'caisson',
    lieu: [0, 1.0, PORTE_EN_Z + 0.03],
    taille: [0.86, 2.0, 0.045],
    matiere: 'bois',
  },
];

const TIRER_D_UN_BRAS: [number, number] = [0.14, 0.24];
const tirerSuspenduDUnBras = (
  autreBras: (corps: Appui, part: number) => Bras,
  torsion: [number, number],
): Tenue => {
  const tirage = ramener([-0.08, 0.12], TIRER_D_UN_BRAS, POUCES_EN_HAUT, [0.6, -0.8, 0]);
  return (appui, part) => {
    const corps = { ...appui, torsion: melanger(...torsion, part) };
    const { bras, omoplates, dos } = tirage(corps, part);
    return {
      dos,
      torsion: corps.torsion,
      bras: { ...bras, omoplates, haussement: 0 },
      brasDroit: autreBras({ ...corps, dos }, part),
    };
  };
};
const unBrasAuxSangles = (tenue: Tenue, de: number): Geste => ({
  ...DE_FACE,
  ancre: [0.05, ACCROCHE_DEVANT[1], ACCROCHE_DEVANT[2]],
  ancreUnique: true,
  cles: tirerLaSangle(tenue, de),
});

const versLeBuste = (corps: Appui, bras: Triplet, avant: Triplet, paume: Triplet): Bras => ({
  bras: surLeRepereDuBuste(corps, bras),
  avant: surLeRepereDuBuste(corps, avant),
  paume: surLeRepereDuBuste(corps, paume),
});

// WHY: l'épouvantail se fait en deux temps. Les coudes montent d'abord en croix, avant-bras vers la
// sangle ; ils ne bougent plus ensuite, et ce sont les avant-bras qui basculent vers le haut.
const enEpouvantail: Tenue = (appui, part) => {
  const tirage = Math.min(1, part / 0.55);
  const rotation = Math.max(0, (part - 0.55) / 0.45);
  const corps = { ...appui, omoplates: melanger(-8, 14, tirage) };
  const epaule = lEpaule(corps);
  const versLaSangle = brasVersLAncre(corps, 0.2, ACCROCHE_DEVANT).map(
    (axe, rang) => (axe - epaule[rang]) / 0.59,
  ) as Triplet;
  const enCroix = surLeRepereDuBuste(corps, [1, -0.02, 0.05]);
  const leve = (rotation * 82) / EN_DEGRES;
  return {
    omoplates: corps.omoplates,
    bras: plierLeCoude(corps, {
      bras: melangerLesAxes(versLaSangle, enCroix, tirage),
      flexion: melanger(5, 90, tirage),
      vers: surLeRepereDuBuste(corps, [0, Math.sin(leve), Math.cos(leve)]),
      prise: surLeRepereDuBuste(corps, [-1, 0, 0]),
    }),
  };
};

const ouvrirEnDiagonale =
  (gaucheEnHaut: boolean): Tenue =>
  (appui, part) => {
    const vers = (haut: boolean) =>
      ouvrirBrasTendus(haut ? [0.35, 1, 0.1] : [0.35, -0.95, 0.12], [
        POUCES_EN_HAUT,
        haut ? [0, 0.2, -1] : [0, 0.3, 1],
      ])(appui, part);
    const gauche = vers(gaucheEnHaut);
    return {
      omoplates: gauche.omoplates,
      bras: gauche.bras,
      brasDroit: vers(!gaucheEnHaut).bras,
    };
  };

const SOL_DES_KETTLEBELLS: Triplet = [0.2, 0.235, 0.16];
const kettlebellAuSol: Bras = {
  main: SOL_DES_KETTLEBELLS,
  coude: [0.4, 0.2, -1],
  prise: POUCES_DEVANT,
};
const tirerUneKettlebell = dUnBras(
  tirerVers({
    tronc: enTournant(
      () =>
        saisirLaBarre(
          {
            ...surLesPieds({ tibia: 5, cuisse: 58, ecart: 0.24, ouverture: 14, z: -0.02 }),
            dos: -4,
            tete: -18,
          },
          SOL_DES_KETTLEBELLS,
        ),
      -2,
      5,
    ),
    depart: () => SOL_DES_KETTLEBELLS,
    arrivee: avantBrasPendant([0.12, -1, -0.45]),
    prise: POUCES_DEVANT,
    coudes: [0.4, 0.2, -1],
    omoplates: [-8, 12],
  }),
  kettlebellAuSol,
);

const TIRAGES_AU_MENTON = {
  libre: (part: number): Pose => ({
    ...DERRIERE_LA_BARRE,
    haussement: selon(part, -2, 0, 7),
    omoplates: 2,
    bras: {
      main: [
        selon(part, 0.21, 0.23, 0.25),
        melanger(0.86, 1.29, part),
        selon(part, 0.135, 0.15, 0.13),
      ],
      coude: [1, melanger(-0.2, 0.8, part), 0.1],
      prise: PRONATION,
    },
  }),
};

export const TIRAGES_VARIANTES = differer({
  suspensionServiette: () => ({
    azimut: 34,
    decor: [
      { type: 'barreFixe', hauteur: BARRE_AU_DESSUS_DES_SERVIETTES, z: BARRE_EN_Z },
      ...(['mainG', 'mainD'] as const).map((main, rang) =>
        pendreDeLaBarre(
          main,
          (rang ? -1 : 1) * MAINS_SUR_LES_SERVIETTES,
          BARRE_AU_DESSUS_DES_SERVIETTES,
        ),
      ),
    ],
    cles: [
      {
        duree: 1,
        pose: seHisser({ ecart: 0.2, prise: POUCES_EN_HAUT, corps: () => ({ haussement: -3 }) })(0),
      },
    ],
  }),
  tractionPiedsAuSol: () =>
    tractionSur(
      {
        ecart: 0.36,
        hauteur: BARRE_A_HAUTEUR_DE_POITRINE,
        buste: -14,
        contact: [0.12, 0.2],
        corps: () => ({ jambe: PIEDS_QUI_AIDENT }),
      },
      {
        azimut: 62,
        decor: [{ type: 'barreFixe', hauteur: BARRE_A_HAUTEUR_DE_POITRINE, z: BARRE_EN_Z }],
      },
    ),
  tractionGironda: () =>
    tractionSur(
      {
        ecart: 0.24,
        prise: SUPINATION,
        buste: -74,
        contact: [-0.02, 0.2],
        reculSuspendu: 0.12,
        corps: (part) => ({
          tete: melanger(-10, -26, part),
          jambe: {
            cuisse: melangerLesAxes([0.04, -1, 0.3], [0.04, -0.8, 0.75], part),
            tibia: melangerLesAxes([0, -1, 0.05], [0, -0.8, 0.6], part),
            pointe: [0, -0.6, 0.8],
          },
        }),
      },
      { azimut: 78 },
    ),
  tractionEquerre: () =>
    tractionSur(
      {
        ecart: 0.36,
        buste: -14,
        reculSuspendu: 0.16,
        recul: 0.26,
        corps: (part) => ({ jambe: JAMBES_A_L_EQUERRE, dos: melanger(8, 2, part) }),
      },
      { azimut: 66 },
    ),
  tractionMachineAssistee: () =>
    tractionSur(
      { ecart: 0.42, buste: -14, corps: () => ({ jambe: A_GENOUX_SUR_LE_COUSSIN }) },
      {
        azimut: 140,
        decor: [
          BARRE_FIXE,
          {
            type: 'caisson',
            lieu: { os: 'bassin', ecart: [0, -0.545, 0.03] },
            taille: [0.42, 0.07, 0.34],
            matiere: 'cuir',
          },
          {
            type: 'tige',
            de: { os: 'bassin', ecart: [0.3, -0.56, 0.12] },
            a: { os: 'bassin', ecart: [0.3, -0.56, 0.75] },
            rayon: 0.022,
            matiere: 'fonte',
          },
          {
            type: 'tige',
            de: { os: 'bassin', ecart: [0.3, -0.56, 0.12] },
            a: { os: 'bassin', ecart: [-0.2, -0.56, 0.12] },
            rayon: 0.022,
            matiere: 'fonte',
          },
        ],
      },
    ),
  tractionPriseMixte: () =>
    surChaquePose(tractionSur({ ecart: 0.3, prise: SUPINATION, buste: -16 }), (pose) => ({
      ...pose,
      brasDroit: { ...pose.bras, prise: PRONATION },
    })),
  tractionUnBrasServiette: () => ({
    azimut: 34,
    decor: [BARRE_FIXE, pendreDeLaBarre('mainD', -0.17, HAUTEUR_DE_LA_BARRE)],
    cles: repeter(aLaServiette, SE_HISSER),
  }),
  tractionNuque: () => ({
    azimut: 145,
    decor: [BARRE_FIXE],
    cles: repeter(derriereLaNuque, SE_HISSER),
  }),
  tractionDevantPuisNuque: () => ({
    azimut: 145,
    decor: [BARRE_FIXE],
    cles: enchainer(
      repeter(seHisser({ ecart: 0.52, contact: [0.13, 0.2] }), SE_HISSER),
      repeter(derriereLaNuque, SE_HISSER),
    ),
  }),
  tractionPriseV: () =>
    tractionSur(
      {
        ecart: 0.075,
        prise: PAUMES_FACE_A_FACE,
        buste: -40,
        contact: [0.06, 0.27],
        reculSuspendu: 0.07,
        corps: (part) => ({ tete: melanger(-4, -14, part), jambe: JAMBES_DEVANT_SOI }),
      },
      { azimut: 72, decor: [barreAvecPoignees(0.075)] },
    ),
  tractionDUnCoteALAutre: () =>
    unCotePuisLAutre({
      azimut: 160,
      decor: [BARRE_FIXE],
      cles: repeter(seHisserVersLaGauche, SE_HISSER),
    }),
  rowingGroupeALaBarre: () => ({
    azimut: 74,
    decor: [BARRE_FIXE],
    cles: repeter(groupeSousLaBarre, SE_HISSER),
  }),
  monteeDeCorde: () => ({
    azimut: 48,
    decor: [
      {
        type: 'tige',
        de: [0, 0.02, CORDE_EN_Z],
        a: [0, 3, CORDE_EN_Z],
        rayon: 0.017,
        matiere: 'toile',
      },
    ],
    cles: MONTER_A_LA_CORDE,
  }),
  pontDeLondres: () => ({
    azimut: 72,
    decor: [
      {
        type: 'caisson',
        lieu: [0, CAISSON_DU_PONT / 2, 0.02],
        taille: [0.6, CAISSON_DU_PONT, 0.36],
        matiere: 'bois',
      },
      { type: 'tige', de: ANCRE_DU_PONT, a: { os: 'mainG' }, rayon: 0.016, matiere: 'toile' },
      { type: 'tige', de: { os: 'mainG' }, a: { os: 'mainD' }, rayon: 0.016, matiere: 'toile' },
      {
        type: 'tige',
        de: { os: 'mainD' },
        a: { os: 'mainD', auSol: true },
        rayon: 0.016,
        matiere: 'toile',
      },
    ],
    cles: penduAuBoutDeLaCorde(),
  }),
  monteeAuxAnneaux: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: ANNEAUX,
    cles: monterAuxAnneaux([]),
  }),
  monteeAuxAnneauxAvecElan: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: ANNEAUX,
    cles: monterAuxAnneaux(ELAN_DES_JAMBES),
  }),
  tirageAGenoux: () => ({
    porte: 'jointes',
    azimut: 145,
    ancre: ELASTIQUE_EN_HAUT,
    cles: repeter(
      tirerDeHaut(A_GENOUX([-4, -9]), ELASTIQUE_EN_HAUT, {
        ecart: [0.2, 0.3],
        arrivee: [0.06, 0.18],
        prise: PRONATION,
        priseEnFin: PAUMES_FACE_A_FACE,
      }),
      TIRER,
    ),
  }),
  tirageAssisAuSol: () => ({
    porte: 'jointes',
    azimut: 145,
    ancre: ELASTIQUE_EN_HAUT,
    cles: repeter(
      tirerDeHaut(
        (part) => ({ ...ASSIS_AU_SOL, penche: melanger(-2, -7, part), dos: melanger(0, -5, part) }),
        ELASTIQUE_EN_HAUT,
        { ecart: [0.2, 0.31], arrivee: [0.12, 0.14], priseEnFin: PAUMES_FACE_A_FACE },
      ),
      TIRER,
    ),
  }),
  tirageMachineLarge: () => ({
    ...tirageHaut({ ecart: [0.5, 0.44], arrivee: [0.1, 0.19] }),
    pivot: [0.5, 2.28, 0.72],
  }),
  tirageCordeAGenoux: () => ({
    porte: 'jointes',
    azimut: 60,
    ancre: POULIE_DEVANT_SOI,
    cles: repeter(
      tirerDeHaut(A_GENOUX([8, -2]), POULIE_DEVANT_SOI, {
        ecart: [0.06, 0.2],
        arrivee: [0.13, 0.22],
        prise: POUCES_EN_HAUT,
        coudes: [1, -0.1, -0.1],
        haussement: [4, -3],
      }),
      TIRER,
    ),
  }),
  tirageUnBrasAGenoux: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: POULIE_DEVANT_UNE_MAIN,
    ancreUnique: true,
    cles: repeter(
      dUnBras(
        tirerDeHaut(enTournant(A_GENOUX([6, -2]), -6, 6), POULIE_DEVANT_UNE_MAIN, {
          ecart: [0.2, 0.25],
          arrivee: [0.02, 0.14],
          prise: PRONATION,
          priseEnFin: PAUMES_FACE_A_FACE,
        }),
        MAIN_SUR_LA_HANCHE,
      ),
      TIRER,
    ),
  }),
  tirageVisageAGenoux: () => ({
    porte: 'jointes',
    azimut: 50,
    ancre: [0, 2.0, 1.25],
    cles: surChaquePose({ cles: EPAULES.tirageVisage.cles }, ({ bras, ...pose }) => {
      const [, y] = DEBOUT_GAINE.bassin;
      const descente = y - GENOU_A_TERRE.bassin[1];
      const main = bras.main!;
      return {
        ...pose,
        ...GENOU_A_TERRE,
        bassin: [0, GENOU_A_TERRE.bassin[1], pose.bassin[2]],
        bras: bras.avecLeBuste ? bras : { ...bras, main: [main[0], main[1] - descente, main[2]] },
      };
    }).cles,
  }),
  tirageCoudesHautsAssis: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: CORDE_SUR_LE_CABLE,
    decor: ROWING_ASSIS,
    cles: repeter(
      coudesALaHauteurDesEpaules(CORDE_SUR_LE_CABLE, [0.24, 0.17, 0.2], [1, 0.42, -0.35]),
      TIRER,
    ),
  }),
  tirageVisageAssis: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: CORDE_EN_HAUT,
    decor: ROWING_ASSIS,
    cles: repeter(
      coudesALaHauteurDesEpaules(CORDE_EN_HAUT, [0.24, 0.38, 0.14], [1, -0.2, -0.3]),
      TIRER,
    ),
  }),
  tirageAuCou: () => ({
    porte: 'jointes',
    azimut: 58,
    ancre: CORDE_SUR_LE_CABLE,
    decor: ROWING_ASSIS,
    cles: repeter(
      coudesALaHauteurDesEpaules(CORDE_SUR_LE_CABLE, [0.24, 0.35, 0.12], [1, -0.55, -0.2]),
      TIRER,
    ),
  }),
  tirageHorizontalLarge: () => ({
    porte: 'mains',
    azimut: 52,
    ancre: POULIE_BASSE,
    decor: ROWING_ASSIS,
    cles: repeter(
      tirerVers({
        tronc: assisFaceALaPoulie(2, -4),
        depart: (pose) => brasVersLAncre(pose, 0.38, POULIE_BASSE),
        arrivee: [-0.04, 0.2],
        ecart: 0.38,
        charge: versLaPoulie(POULIE_BASSE),
        prise: PRONATION,
        coudes: [1, 0.1, 0],
        omoplates: [-11, 15],
      }),
      TIRER,
    ),
  }),
  rowingHautPoulieUnBras: () => ({
    porte: 'mains',
    azimut: 140,
    ancre: [0.2, 2.1, 1.25],
    ancreUnique: true,
    decor: POITRINE_CALEE,
    cles: repeter(
      dUnBras(
        tirerDeHaut(enTournant(caleContreLeCoussin, -4, 7), [0.2, 2.1, 1.25], {
          ecart: [0.22, 0.29],
          arrivee: [-0.04, 0.08],
          prise: PRONATION,
          priseEnFin: PAUMES_FACE_A_FACE,
          coudes: [0.8, -0.6, 0.2],
        }),
        { ...MAIN_SUR_LA_POIGNEE_LIBRE, vide: true },
      ),
      TIRER,
    ),
  }),
  rowingHautMachineUnBras: () => dUnSeulBras(TIRAGE.rowingHautMachine, CADRE_DE_LA_MACHINE),
  rowingMachineSupination: () => ({
    ...DOS.rowingMachine,
    pourLaStatue: undefined,
    cles: repeter(
      contreLeCoussin({ ecart: [0.22, 0.24], arrivee: [-0.13, 0.1], prise: SUPINATION }),
      TIRER,
    ),
  }),
  pulloverMachine: () => ({
    porte: 'mains',
    azimut: 66,
    pivot: PIVOT_DU_PULLOVER,
    leviers: { forme: 'sagittal' },
    decor: [
      TABOURET,
      { type: 'banc', de: [0, 0.68, -0.265], a: [0, 1.08, -0.32], dossier: true, contre: 'dos' },
      ...COUSSINS_SOUS_LES_COUDES,
    ],
    cles: repeter(pousserAvecLesCoudes, TIRER),
  }),
  pulloverCoudesFlechis: () => ({
    porte: 'mains',
    azimut: 70,
    disques: PETITS_DISQUES,
    decor: dessiner(PLAT),
    cles: pulloverSur((part) => installer(PLAT, { pont: melanger(20, 14, part) }), {
      flexion: 78,
      ecart: 0.2,
      angles: [82, 14],
    }),
  }),
  pulloverDecline: () => ({
    porte: 'mains',
    azimut: 70,
    disques: PETITS_DISQUES,
    decor: [...dessiner(DECLINE), { type: 'boudin', membre: 'chevilles', devant: 0.09 }],
    cles: pulloverSur((part) => installer(DECLINE, { pont: melanger(16, 10, part) }), {
      flexion: 10,
      ecart: 0.42,
      angles: [88, 0],
    }),
  }),
  rowingAlterneAuSol: () =>
    unCotePuisLAutre({
      porte: 'mains',
      azimut: 56,
      cles: repeter(tirerUneKettlebell, TIRER),
    }),
  rowingSac: () => ({
    azimut: 62,
    decor: SAC_A_DOS,
    cles: repeter(
      rowing({
        ecart: 0.07,
        tronc: buste(56),
        arrivee: [-0.11, 0.24],
        charge: () => MAINS_JOINTES_COUDES_AU_LARGE,
        coudes: [1, 0.2, -0.5],
        prise: PRONATION,
      }),
      TIRER,
    ),
  }),
  rowingBarreLongueUnBras: () => ({
    porte: 'jointes',
    azimut: 66,
    ancre: [0.12, 0.03, -1.15],
    cles: repeter(
      dUnBras(
        rowing({
          ecart: 0.17,
          tronc: enTournant(buste(66, { ecart: 0.27, ouverture: 16 }), -4, 5),
          arrivee: avantBrasPendant([0.02, -1, -0.45]),
          coudes: [0.3, 0.2, -1],
          prise: POUCES_DEVANT,
        }),
        { main: [0.24, 0.55, 0.12], coude: [1, 0.2, -0.4], paume: [0, -0.8, 0.6] },
      ),
      TIRER,
    ),
  }),
  rowingMeadows: () => ({
    porte: 'jointes',
    azimut: 34,
    ancre: BARRE_DEPUIS_LE_COTE,
    cles: repeter(
      dUnBras(
        rowing({
          ecart: 0.3,
          tronc: fendueDeProfil,
          arrivee: avantBrasPendant([0.5, -1, -0.5]),
          coudes: [0.8, 0.2, -0.8],
          prise: PRONATION,
        }),
        MAIN_SUR_LA_CUISSE_AVANT,
      ),
      TIRER,
    ),
  }),
  rowingTBar: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: [0, 0.1, -1.15],
    decor: [
      POIGNEE_EN_TRAVERS,
      { type: 'caisson', lieu: [0, 0.03, -0.02], taille: [0.78, 0.06, 0.42] },
    ],
    cles: surEleve(
      {
        cles: repeter(
          rowing({
            ecart: 0.24,
            tronc: buste(48, { ecart: 0.24, ouverture: 14 }),
            arrivee: [-0.1, 0.25],
            coudes: [0.7, 0.2, -0.8],
          }),
          TIRER,
        ),
      },
      0.06,
    ).cles,
  }),
  rowingTBarAllonge: () => ({
    porte: 'jointes',
    azimut: 62,
    ancre: LEVIER_SOUS_LE_COUSSIN,
    barreSousLesMains: 0.2,
    decor: COUSSIN_A_QUARANTE_CINQ,
    pourLaStatue: selonLeTirage(
      TBAR_ALLONGE,
      PENCHE_SUR_LE_COUSSIN,
      { type: 'barreAncree', centre: LEVIER_SOUS_LE_COUSSIN },
      TIRER,
    ),
    cles: repeter(
      rowing({
        ecart: 0.28,
        tronc: surLeVentre,
        arrivee: [-0.02, 0.27],
        coudes: [0.8, 0.2, -0.6],
        prise: PRONATION,
      }),
      TIRER,
    ),
  }),
  rowingArriereDEpaule: () => ({
    porte: 'mains',
    azimut: 40,
    disques: PETITS_DISQUES,
    cles: repeter(
      rowing({
        ecart: 0.48,
        tronc: buste(80, { tibia: 5 }, -0.2),
        arrivee: [0.1, 0.22],
        coudes: [1, 0.1, 0],
        charge: () => [-0.12, -1, 0],
        omoplates: [-8, 15],
      }),
      TIRER,
    ),
  }),
  rowingArriereDEpauleUnBras: () => ({
    porte: 'mains',
    azimut: 52,
    ancre: [0.22, 1.42, 1.45],
    ancreUnique: true,
    cles: repeter(
      dUnBras(
        tirerVers({
          tronc: enTournant(BUSTE_DROIT_DEVANT_LA_POULIE, -5, 5),
          depart: (pose) => brasVersLAncre(pose, 0.24, [0.22, 1.42, 1.45]),
          arrivee: [0.17, 0.24],
          ecart: [0.24, 0.47],
          charge: versLaPoulie([0.22, 1.42, 1.45]),
          prise: PRONATION,
          coudes: [1, 0.15, 0],
          omoplates: [-10, 14],
        }),
        MAIN_SUR_LA_HANCHE,
      ),
      TIRER,
    ),
  }),
  rowingPoulieUnBrasSupination: () => ({
    porte: 'mains',
    azimut: 62,
    ancre: POULIE_AU_VENTRE_A_GAUCHE,
    ancreUnique: true,
    cles: repeter(
      dUnBras(
        tirerVers({
          tronc: enTournant(fenduDevantLaPoulie, -7, 7),
          depart: (pose) => brasVersLAncre(pose, 0.21, POULIE_AU_VENTRE_A_GAUCHE),
          arrivee: [-0.1, 0.11],
          ecart: [0.21, 0.25],
          charge: versLaPoulie(POULIE_AU_VENTRE_A_GAUCHE),
          prise: SUPINATION,
          coudes: [0.5, -0.9, 0],
          omoplates: [-11, 14],
        }),
        MAIN_SUR_LA_HANCHE,
      ),
      TIRER,
    ),
  }),
  tirageMentonUnBras: () =>
    dUnSeulBras(
      { porte: 'mains', azimut: 34, cles: repeter(TIRAGES_AU_MENTON.libre, LEVER) },
      MAIN_SUR_LA_HANCHE,
    ),
  tirageMentonGuideUnBras: () => dUnSeulBras(EPAULES.tirageMentonGuide, MAIN_SUR_LA_HANCHE),
  curlSousLesSangles: () => ({
    porte: 'jointes',
    azimut: 72,
    ancre: ACCROCHE_AU_DESSUS_DE_SOI,
    cles: repeter(tenirLaSangle(ACCROCHE_AU_DESSUS_DE_SOI, renverse, 66, curlSousLAccroche), TIRER),
  }),
  rowingServiettePorte: () => ({
    porte: 'jointes',
    azimut: 100,
    ancre: LINTEAU,
    sansColonne: true,
    decor: PORTE,
    cles: repeter(
      tenirLaSangle(
        LINTEAU,
        renverse,
        34,
        ramener([-0.02, 0.15], [0.12, 0.24], POUCES_EN_HAUT, [0.8, -0.6, 0], LINTEAU),
      ),
      TIRER,
    ),
  }),
  rowingSuspenduUnBras: () =>
    unBrasAuxSangles(
      tirerSuspenduDUnBras(
        (corps) => versLeBuste(corps, [0.45, -1, 0.1], [-0.35, -0.5, 0.75], [-0.6, -0.5, 0.4]),
        [-3, 3],
      ),
      38,
    ),
  rowingSuspenduEnRotation: () =>
    unBrasAuxSangles(
      tirerSuspenduDUnBras(
        (corps, part) =>
          versLeBuste(
            corps,
            melangerLesAxes([0.5, -1, -0.35], [0.15, 0.75, 0.75], part),
            melangerLesAxes([0.35, -1, -0.3], [0, 0.9, 0.6], part),
            melangerLesAxes([0.35, -1, -0.3], [0, 1, 0.5], part),
          ),
        [-32, 10],
      ),
      36,
    ),
  epouvantailSuspendu: () => ({
    ...DE_FACE,
    azimut: 40,
    cles: repeter(tenirLaSangle(ACCROCHE_DEVANT, renverse, 34, enEpouvantail), {
      aller: 1.8,
      retour: 2.2,
      enHaut: 0.4,
      enBas: 0.2,
      paliers: 9,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    }),
  }),
  ecarteCroiseSuspendu: () =>
    unCotePuisLAutre({
      ...DE_FACE,
      azimut: 40,
      cles: tirerLaSangle(ouvrirEnDiagonale(true), 34),
    }),
});
