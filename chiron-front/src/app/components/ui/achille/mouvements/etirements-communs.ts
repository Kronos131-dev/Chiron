import { Cle, Decor } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { Chaleurs } from '../../../../shared/statue';
import { Repetition, EN_DEGRES, jalonner, repeter } from './appuis';
import { lEpaule } from './membres';

import { enMiroir } from './variantes';

const FEMUR = 0.4137;
const TIBIA = 0.4118;
const DU_BASSIN_A_LA_HANCHE: Triplet = [0.0937, -0.0044, -0.0027];
const DE_LA_CHEVILLE_A_LA_PLANTE = { devant: 0.1419, dessous: 0.0847 };
const PORTEE_DU_POIGNET = 0.5;
const PORTEE_DE_LA_PRISE = 0.585;
const LONGUEUR_DE_LA_SANGLE = 0.62;

export type Chemin = (part: number) => Pose;

export const ETIRER: Repetition = {
  aller: 2.2,
  retour: 1.7,
  enHaut: 4,
  enBas: 0.5,
  effortAller: 'etirement',
  effortRetour: 'relachement',
  paliers: 7,
};
export const EN_RYTHME: Repetition = {
  aller: 1.5,
  retour: 1.5,
  enHaut: 0.4,
  enBas: 0.3,
  effortAller: 'passage',
  effortRetour: 'passage',
  paliers: 7,
};

export const etirer = (chemin: Chemin, tempo: Repetition = {}): Cle[] =>
  repeter(chemin, { ...ETIRER, ...tempo });

// WHY: contracter le muscle contre une résistance puis le relâcher lui fait gagner de l'amplitude.
// Pendant la contraction rien ne bouge : seul le muscle s'allume, l'étirement ne vient qu'après.
export const contracterPuisCeder = (chemin: Chemin, renfort: Chaleurs): Cle[] => [
  {
    pose: chemin(0),
    duree: 1.8,
    pause: 0.3,
    effort: 'relachement',
    par: jalonner((part) => chemin(1 - part), 7),
  },
  { pose: chemin(0), duree: 2.8, effort: 'tenue', renfort },
  { pose: chemin(1), duree: 2.4, pause: 3.2, effort: 'etirement', par: jalonner(chemin, 7) },
];

export const dUnCoteALAutre = (pose: (part: number) => Pose): Cle[] =>
  [pose, (part: number) => enMiroir(pose(part))].flatMap((cote): Cle[] => [
    {
      pose: cote(0),
      duree: 1.7,
      pause: 0.1,
      effort: 'relachement',
      par: jalonner((p) => cote(1 - p), 7),
    },
    { pose: cote(1), duree: 1.7, pause: 0.9, effort: 'etirement', par: jalonner(cote, 7) },
  ]);

export const longueur = (v: Triplet) => Math.hypot(...v);
export const normer = (v: Triplet): Triplet => {
  const norme = longueur(v) || 1;
  return [v[0] / norme, v[1] / norme, v[2] / norme];
};
export const ajouter = (a: Triplet, b: Triplet, part = 1): Triplet => [
  a[0] + b[0] * part,
  a[1] + b[1] * part,
  a[2] + b[2] * part,
];
const produit = (a: Triplet, b: Triplet) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const enVis = ([x, y, z]: Triplet): Triplet => [-x, y, z];

const pivoter = ([a, b]: [number, number], degres: number): [number, number] => {
  const angle = degres / EN_DEGRES;
  return [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)];
};

type Assise = Pick<Pose, 'bassin' | 'penche' | 'roulis' | 'lacet' | 'roule'>;

export function dansLeBassin(
  { bassin, penche = 0, roulis = 0, lacet = 0, roule = 0 }: Assise,
  [x, y, z]: Triplet,
): Triplet {
  [z, x] = pivoter([z, x], roule);
  [x, y] = pivoter([x, y], roulis);
  [y, z] = pivoter([y, z], penche);
  [z, x] = pivoter([z, x], lacet);
  return ajouter(bassin, [x, y, z]);
}

export const hancheDe = (assise: Assise, sens: 1 | -1 = 1): Triplet =>
  dansLeBassin(assise, [
    DU_BASSIN_A_LA_HANCHE[0] * sens,
    DU_BASSIN_A_LA_HANCHE[1],
    DU_BASSIN_A_LA_HANCHE[2],
  ]);

export const enElevation = (degres: number, lateral = 0): Triplet => [
  lateral,
  Math.sin(degres / EN_DEGRES),
  Math.cos(degres / EN_DEGRES),
];

// WHY: l'angle se compte depuis l'horizontale devant soi : 0 allonge la jambe vers l'avant, 90 la
// dresse au plafond, -90 la laisse pendre. Le genou plie toujours vers l'arrière de la cuisse.
export const jambeLevee = (degres: number, pli = 3, lateral = 0): Jambe => {
  const [, haut, long] = enElevation(degres);
  const devant: Triplet = [0, long, -haut];
  const tibia = enElevation(degres - pli, lateral);
  return {
    cuisse: enElevation(degres, lateral),
    tibia,
    genou: devant,
    pointe: ajouter([0, Math.cos((degres - pli) / EN_DEGRES), -tibia[1]], tibia, 0.12),
  };
};

export const plante = (hanche: Triplet, { cuisse, tibia, pointe }: Jambe): Triplet => {
  const jambe = normer(tibia!);
  const devant = normer(pointe!);
  const dessous = normer(ajouter(jambe, devant, -produit(jambe, devant)));
  const cheville = ajouter(ajouter(hanche, normer(cuisse!), FEMUR), jambe, TIBIA);
  return ajouter(
    ajouter(cheville, devant, DE_LA_CHEVILLE_A_LA_PLANTE.devant),
    dessous,
    DE_LA_CHEVILLE_A_LA_PLANTE.dessous,
  );
};

export const genouDe = (hanche: Triplet, cuisse: Triplet): Triplet =>
  ajouter(hanche, normer(cuisse), FEMUR);

// WHY: une cheville posée au sol, dans la main ou sur l'autre genou ne se laisse pas décrire par des
// angles. On connaît ses deux bouts ; le genou est le seul point qui garde les deux longueurs.
export const jambeJusqua = (
  hanche: Triplet,
  cheville: Triplet,
  versLeGenou: Triplet,
  pointe: Triplet,
): Jambe => {
  const axe = ajouter(cheville, hanche, -1);
  const corde = Math.min(longueur(axe), FEMUR + TIBIA - 0.001);
  const sens = normer(axe);
  const travers = normer(ajouter(versLeGenou, sens, -produit(versLeGenou, sens)));
  const avance = (FEMUR ** 2 - TIBIA ** 2 + corde ** 2) / (2 * corde);
  const ecart = Math.sqrt(Math.max(0, FEMUR ** 2 - avance ** 2));
  const cuisse = ajouter(ajouter([0, 0, 0], sens, avance), travers, ecart);
  return {
    cuisse,
    tibia: ajouter(ajouter([0, 0, 0], sens, corde), cuisse, -1),
    genou: travers,
    pointe,
  };
};

const aPortee = (epaule: Triplet, lieu: Triplet, portee: number): Triplet => {
  const ecart = ajouter(lieu, epaule, -1);
  const distance = longueur(ecart);
  return distance <= portee ? lieu : ajouter(epaule, ecart, portee / distance);
};

export type Tronc = Omit<Pose, 'bras'>;

export const epauleDe = (pose: Tronc, sens: 1 | -1 = 1): Triplet => {
  const { dos, omoplates, haussement, torsion = 0 } = pose;
  const [x, y, z] = lEpaule({
    bassin: [0, 0, 0],
    dos,
    omoplates,
    haussement,
    torsion: torsion * sens,
  });
  return dansLeBassin(pose, [x * sens, y, z]);
};

// WHY: le lieu de la main se donne tel qu'on le voit, dans le monde. Un bras trop court ne l'atteint
// pas : la main s'arrête alors sur le chemin, bras tendu, au lieu de se détacher de l'avant-bras.
export const poserLaMain = (
  pose: Tronc,
  lieu: Triplet,
  reste: Omit<Bras, 'main'>,
  sens: 1 | -1 = 1,
): Bras => {
  const main = aPortee(
    epauleDe({ ...pose, ...reste }, sens),
    lieu,
    reste.paume || reste.tendue || reste.auPoignet ? PORTEE_DU_POIGNET : PORTEE_DE_LA_PRISE,
  );
  return { ...reste, main: sens > 0 ? main : enVis(main) };
};

export const aDeuxMains = (
  pose: Tronc,
  lieu: Triplet,
  ecart: number,
  reste: Omit<Bras, 'main'>,
): Pick<Pose, 'bras' | 'brasDroit'> => ({
  bras: poserLaMain(pose, ajouter(lieu, [ecart, 0, 0]), reste),
  brasDroit: poserLaMain(pose, ajouter(lieu, [-ecart, 0, 0]), reste, -1),
});

export const surLaSangle = (
  pied: Triplet,
  epaule: Triplet,
  portee = LONGUEUR_DE_LA_SANGLE,
): Triplet => ajouter(pied, normer(ajouter(epaule, pied, -1)), portee);

export const sangleAuPied = (dehors: string, dedans = dehors): Decor[] => [
  ...(
    [
      [0.042, dehors],
      [-0.042, dedans],
    ] as [number, string][]
  ).map(
    ([cote, main]): Decor => ({
      type: 'tige',
      de: { os: 'orteilsG', ecart: [cote, -0.022, -0.01], tourne: true },
      a: { os: main, ecart: [0, 0, 0] },
      rayon: 0.008,
      matiere: 'toile',
    }),
  ),
  {
    type: 'tige',
    de: { os: 'orteilsG', ecart: [-0.046, -0.026, -0.01], tourne: true },
    a: { os: 'orteilsG', ecart: [0.046, -0.026, -0.01], tourne: true },
    rayon: 0.012,
    matiere: 'toile',
  },
];

// WHY: l'élévation se compte bras pendant à 0, bras au plafond à 180. L'avant-bras replié retombe
// derrière la tête, main vers l'omoplate, sans que le coude quitte son plan.
export const coudeAuPlafond = (elevation: number, flexion: number): Pick<Pose, 'bras'> => {
  const [leve, plie] = [elevation / EN_DEGRES, (elevation + flexion) / EN_DEGRES];
  return {
    bras: {
      bras: [0.3 * Math.sin(leve), -Math.cos(leve), Math.sin(leve)],
      avant: [-0.28, -Math.cos(plie), Math.sin(plie)],
      coude: [0, 0, 1],
      tendue: true,
      pronation: 20,
      avecLeBuste: true,
    },
  };
};
