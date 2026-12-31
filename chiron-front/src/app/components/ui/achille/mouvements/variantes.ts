import { Cle, Decor, Geste, Lieu, Matiere } from '../geste';
import type { Bras, Pose, Squelette, Triplet } from '../pose';

// WHY: un geste piloté par un relevé se calcule sur la statue elle-même. Sa variante change donc les deux
// écritures, sans quoi un développé à un bras se jouerait à deux.
const surLesCles = (
  geste: Geste,
  changer: (cles: Cle[]) => Cle[],
  reste: Partial<Geste> = {},
): Geste => {
  const { cles, pourLaStatue } = geste;
  return {
    ...geste,
    ...(pourLaStatue && {
      pourLaStatue: (squelette: Squelette) => {
        const { cles: calculees, ...reglage } = pourLaStatue(squelette);
        return { ...reglage, cles: changer(calculees) };
      },
    }),
    ...reste,
    cles: changer(cles),
  };
};

export const surChaquePose = (
  geste: Geste,
  changer: (pose: Pose) => Pose,
  reste: Partial<Geste> = {},
): Geste => surLesCles(geste, (cles) => cles.map((cle) => changerLaCle(cle, changer)), reste);

const changerLaCle = (cle: Cle, changer: (pose: Pose) => Pose): Cle => ({
  ...cle,
  pose: changer(cle.pose),
  ...(cle.par && { par: cle.par.map(({ part, pose }) => ({ part, pose: changer(pose) })) }),
});

export const dUnSeulBras = (geste: Geste, autre: Bras, reste: Partial<Geste> = {}): Geste =>
  surChaquePose(
    geste,
    ({ omoplates = 0, haussement = 0, ...pose }) => ({
      ...pose,
      bras: { omoplates, haussement, ...pose.bras },
      brasDroit: { omoplates: 0, haussement: 0, ...autre },
    }),
    reste,
  );

const opposer = ([x, y, z]: Triplet): Triplet => [-x, y, z];

export const enMiroir = (pose: Pose): Pose => {
  const { bras, jambe, bassin, brasDroit = bras, jambeDroite = jambe, objet } = pose;
  const {
    roulis = 0,
    lacet = 0,
    roule = 0,
    torsion = 0,
    flanc = 0,
    regard = 0,
    oreille = 0,
  } = pose;
  return {
    ...pose,
    bassin: opposer(bassin),
    roulis: -roulis,
    lacet: -lacet,
    roule: -roule,
    torsion: -torsion,
    flanc: -flanc,
    regard: -regard,
    oreille: -oreille,
    bras: brasDroit,
    brasDroit: bras,
    jambe: jambeDroite,
    jambeDroite: jambe,
    ...(objet && { objet: opposer(objet) }),
  };
};

// WHY: un côté puis l'autre. La première clé est la position commune aux deux côtés : on y revient par
// le chemin du côté qu'on quitte, jamais par celui du côté qui vient.
export const unCotePuisLAutre = (geste: Geste, reste: Partial<Geste> = {}): Geste =>
  surLesCles(
    geste,
    ([commune, ...suite]) => {
      const miroir = changerLaCle(commune, enMiroir);
      return [
        { ...commune, par: miroir.par },
        ...suite,
        { ...miroir, par: commune.par },
        ...suite.map((cle) => changerLaCle(cle, enMiroir)),
      ];
    },
    reste,
  );

// WHY: le chemin du retour appartient au geste qui vient de finir. Mettre deux gestes bout à bout sans
// échanger leurs retours fait changer de geste en une image, en plein milieu de la descente.
export const enchainer = ([debut, ...suite]: Cle[], [reprise, ...fin]: Cle[]): Cle[] => [
  { ...debut, par: reprise.par },
  ...suite,
  { ...reprise, par: debut.par },
  ...fin,
];

export const enAlternance = (geste: Geste, reste: Partial<Geste> = {}): Geste => {
  const { bras, omoplates = 0, haussement = 0 } = geste.cles[0].pose;
  return unCotePuisLAutre(dUnSeulBras(geste, { ...bras, omoplates, haussement }), reste);
};

export const parLaDescente = (geste: Geste): Geste =>
  surLesCles(geste, ([bas, ...suite]) => [...suite, bas]);

export const avecDecor = (geste: Geste, ...decor: Decor[]): Geste => ({
  ...geste,
  decor: [...(geste.decor ?? []), ...decor],
});

const BOUT_DE_LA_BARRE = 0.66;
const auBoutDeLaBarre = (cote: number, auSol = false): Lieu => ({
  os: 'mains',
  ecart: [cote * BOUT_DE_LA_BARRE, 0, 0],
  auSol,
});
const pendreAuxBouts = (rayon: number, matiere: Matiere, ancrage?: Triplet): Decor[] =>
  [1, -1].map((cote) => ({
    type: 'tige',
    de: auBoutDeLaBarre(cote),
    a: ancrage ? [cote * ancrage[0], ancrage[1], ancrage[2]] : auBoutDeLaBarre(cote, true),
    rayon,
    matiere,
  }));

export const CHAINES = pendreAuxBouts(0.017, 'acier');
export const bandesDepuis = (hauteur: number, devant = 0): Decor[] =>
  pendreAuxBouts(0.009, 'caoutchouc', [BOUT_DE_LA_BARRE + 0.04, hauteur, devant]);

export const bandeAutourDes = (membres: 'genoux' | 'chevilles'): Decor[] => [
  membres === 'genoux'
    ? { type: 'boucle', autour: 'cuisseBas', hauteur: -0.14, rayon: 0.078 }
    : { type: 'boucle', autour: 'jambe', hauteur: -0.33, rayon: 0.05 },
];

export const surEleve = (geste: Geste, hauteur: number, reste: Partial<Geste> = {}): Geste =>
  surChaquePose(geste, (pose) => deplacer(pose, hauteur), reste);

export const deplacer = (pose: Pose, haut: number, devant = 0): Pose => {
  const ailleurs = ([x, y, z]: Triplet): Triplet => [x, y + haut, z + devant];
  const pied = (jambe: Pose['jambe']): Pose['jambe'] =>
    jambe.pied ? { ...jambe, pied: ailleurs(jambe.pied) } : jambe;
  const main = (bras: Bras): Bras =>
    bras.main && !bras.avecLeBuste ? { ...bras, main: ailleurs(bras.main) } : bras;
  return {
    ...pose,
    bassin: ailleurs(pose.bassin),
    bras: main(pose.bras),
    jambe: pied(pose.jambe),
    ...(pose.brasDroit && { brasDroit: main(pose.brasDroit) }),
    ...(pose.jambeDroite && { jambeDroite: pied(pose.jambeDroite) }),
    ...(pose.objet && { objet: ailleurs(pose.objet) }),
  };
};

export const avecLesBras = (geste: Geste, bras: Bras, reste: Partial<Geste> = {}): Geste =>
  surChaquePose(geste, (pose) => ({ ...pose, bras }), reste);

export const haltereSur = (os: string, [x, y, z]: Triplet): Decor[] => [
  tigeSur(os, [x - 0.08, y, z], [x + 0.08, y, z], 0.015, 'acier'),
  tigeSur(os, [x - 0.16, y, z], [x - 0.07, y, z], 0.055, 'fonte'),
  tigeSur(os, [x + 0.07, y, z], [x + 0.16, y, z], 0.055, 'fonte'),
];

export const kettlebellSur = (os: string, [x, y, z]: Triplet): Decor[] => [
  { type: 'boule', lieu: { os, ecart: [x, y, z], tourne: true }, rayon: 0.095, matiere: 'fonte' },
  tigeSur(os, [x - 0.055, y + 0.05, z + 0.06], [x - 0.055, y + 0.09, z + 0.13], 0.014, 'fonte'),
  tigeSur(os, [x + 0.055, y + 0.05, z + 0.06], [x + 0.055, y + 0.09, z + 0.13], 0.014, 'fonte'),
  tigeSur(os, [x - 0.055, y + 0.09, z + 0.13], [x + 0.055, y + 0.09, z + 0.13], 0.014, 'fonte'),
];

export const tigeSur = (
  os: string,
  de: Triplet,
  a: Triplet,
  rayon: number,
  matiere: Matiere,
): Decor => ({
  type: 'tige',
  de: { os, ecart: de, tourne: true },
  a: { os, ecart: a, tourne: true },
  rayon,
  matiere,
});
