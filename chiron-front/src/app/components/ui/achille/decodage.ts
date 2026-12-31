import type { Muscle } from '../../../shared/statue';
import type { Chair, Noyaux } from './chair';
import type { Triplet } from './pose';
import { Moitie, OsDuPied, mettreUneSemelle, solidifierLePied } from './semelle';
import type { Contours } from './contours';
import { PeauDAppui, releverLaPeauDAppui } from './peau-d-appui';
import type { Volume } from './volumes';

const PAS_DE_LA_MAIN = 100_000;
const PLAGE_UNIE_DE_LA_CARTE = 0.004;

const OCTETS_PAR_SOMMET = 6;

export const LARGEUR_DE_LA_TEXTURE = 2048;
export const TEXELS_PAR_CORRECTIF = 2;

const LECTEURS = {
  u8: Uint8Array,
  i8: Int8Array,
  u16: Uint16Array,
  i16: Int16Array,
} as const;

interface Tableau {
  debut: number;
  type: keyof typeof LECTEURS;
  nombre: number;
}

interface Coupe {
  ancre: string;
  os: string[];
  chaines: Record<string, Triplet[]>;
  volumes: Volume[];
}

interface CoupeRangee extends Coupe {
  min: Triplet;
  max: Triplet;
}

interface EnTete {
  min: Triplet;
  max: Triplet;
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  volumes?: Volume[];
  contours?: Contours;
  piedEntier?: boolean;
  parures: Record<string, CoupeRangee>;
  chair: Pick<Chair, 'composantes' | 'amplitudes' | 'pentes'> & { haut: Noyaux; bas: Noyaux };
  tableaux: Record<string, Tableau>;
}

export type Valeurs = Float32Array | Uint8Array | Uint16Array;

export interface Attribut {
  nom: string;
  valeurs: Valeurs;
  largeur: number;
  normalise: boolean;
}

export interface Silhouette {
  position: Float32Array;
  normal: Float32Array;
}

export interface Forme {
  attributs: Attribut[];
  variantes?: Silhouette[];
  faces: Uint16Array | Uint32Array;
}

export interface EtoffeDecodee extends Coupe {
  forme: Forme;
}

export interface CorpsDecode {
  peau: Forme;
  main: Forme;
  parures: EtoffeDecodee[];
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  volumes?: Volume[];
  contours?: Contours;
  peauDAppui: PeauDAppui;
  chair: Chair;
}

const attribut = (nom: string, valeurs: Valeurs, largeur: number, normalise = false): Attribut => ({
  nom,
  valeurs,
  largeur,
  normalise,
});

function enMiroir(source: ArrayLike<number>, largeur: number): Float32Array {
  const taille = source.length;
  const resultat = new Float32Array(taille * 2);
  resultat.set(source);
  for (let i = 0; i < taille; i++) {
    resultat[taille + i] = i % largeur === 0 ? -source[i] : source[i];
  }
  return resultat;
}

function dedouble(source: Uint8Array | Uint16Array): Uint8Array | Uint16Array {
  const resultat = new (source.constructor as Uint8ArrayConstructor)(source.length * 2);
  resultat.set(source);
  resultat.set(source, source.length);
  return resultat;
}

function autreCote(os: string[]): number[] {
  const opposes: Record<string, string> = { D: 'G', G: 'D' };
  return os.map((nom, rang) => {
    const oppose = os.indexOf(nom.slice(0, -1) + opposes[nom.slice(-1)]);
    return oppose < 0 ? rang : oppose;
  });
}

function facesEnMiroir(faces: Uint16Array, sommets: number): Uint32Array {
  const resultat = new Uint32Array(faces.length * 2);
  resultat.set(faces);
  for (let i = 0; i < faces.length; i += 3) {
    resultat[faces.length + i] = faces[i] + sommets;
    resultat[faces.length + i + 1] = faces[i + 2] + sommets;
    resultat[faces.length + i + 2] = faces[i + 1] + sommets;
  }
  return resultat;
}

// WHY: le fichier range chaque normale sur trois octets signés, donc longue de 127. Le gonflement
// des muscles et les correctifs de la chair l'attendent longue de 1.
function deLongueurUn(normales: Float32Array): Float32Array {
  for (let i = 0; i < normales.length; i += 3) {
    const longueur = Math.hypot(normales[i], normales[i + 1], normales[i + 2]);
    if (!longueur) normales[i + 1] = 1;
    else for (let axe = 0; axe < 3; axe++) normales[i + axe] /= longueur;
  }
  return normales;
}

function rangerLesCorrectifs(champs: Int8Array, sommets: number, composantes: number): Uint8Array {
  const texels = sommets * composantes * TEXELS_PAR_CORRECTIF;
  const hauteur = Math.ceil(texels / LARGEUR_DE_LA_TEXTURE);
  const donnees = new Uint8Array(LARGEUR_DE_LA_TEXTURE * hauteur * 4).fill(128);
  for (let sommet = 0; sommet < sommets; sommet++) {
    for (let k = 0; k < composantes; k++) {
      const source = (k * sommets + sommet) * OCTETS_PAR_SOMMET;
      const but = (sommet * composantes + k) * TEXELS_PAR_CORRECTIF * 4;
      for (let i = 0; i < OCTETS_PAR_SOMMET; i++) donnees[but + i] = champs[source + i] + 128;
    }
  }
  return donnees;
}

type Lecture = (nom: string) => Valeurs | Int8Array | Int16Array;

function deplier(
  quantifiees: ArrayLike<number>,
  { min, max }: { min: Triplet; max: Triplet },
): Float32Array {
  return Float32Array.from(quantifiees, (valeur, i) => {
    const axe = i % 3;
    return min[axe] + (valeur / 65535) * (max[axe] - min[axe]);
  });
}

const sansMuscle = (nombre: number): Attribut[] => [
  attribut('uv', new Float32Array(nombre * 2).fill(PLAGE_UNIE_DE_LA_CARTE), 2),
  attribut('muscles', new Float32Array(nombre * 2), 2),
  attribut('forces', new Float32Array(nombre * 2), 2),
];

function chausser(moitie: Moitie, { os, reperes, sol, piedEntier }: EnTete): Moitie {
  const osDuPied: OsDuPied = {
    pied: os.indexOf('piedD'),
    orteils: os.indexOf('orteilsD'),
    cheville: os.indexOf('chevilleD'),
    tibia: os.indexOf('jambeD'),
    zDesOrteils: reperes['orteils'][2],
  };
  if (!piedEntier) return mettreUneSemelle(moitie, sol, osDuPied);
  const chaussee = {
    ...moitie,
    os: moitie.os.slice(),
    poids: moitie.poids.slice(),
    champs: moitie.champs.slice(),
  };
  solidifierLePied(chaussee, osDuPied);
  return chaussee;
}

function vetir(
  nom: string,
  { ancre, os, chaines, volumes, ...bornes }: CoupeRangee,
  lire: Lecture,
): EtoffeDecodee {
  const position = deplier(lire(`${nom}Position`), bornes);
  const octets = (suite: string) => lire(`${nom}${suite}`).slice() as Uint8Array;
  const forme: Forme = {
    attributs: [
      attribut('position', position, 3),
      attribut('normal', deLongueurUn(Float32Array.from(lire(`${nom}Normale`))), 3),
      ...sansMuscle(position.length / 3),
      attribut('skinIndex', octets('Os'), 4),
      attribut('skinWeight', octets('Poids'), 4, true),
      attribut('matiere', octets('Matiere'), 1),
      attribut('ombre', octets('Ombre'), 1, true),
    ],
    faces: lire(`${nom}Faces`).slice() as Uint16Array,
  };
  return { ancre, os, chaines, volumes, forme };
}

export function decoderLeFichier(fichier: ArrayBuffer): CorpsDecode {
  const longueur = new DataView(fichier).getUint32(0, true);
  const enTete: EnTete = JSON.parse(
    new TextDecoder().decode(new Uint8Array(fichier, 4, longueur)),
  ) as EnTete;
  const lire: Lecture = (nom) => {
    const { debut, type, nombre } = enTete.tableaux[nom];
    return new LECTEURS[type](fichier, 4 + longueur + debut, nombre);
  };

  const brute = {
    position: deplier(lire('position'), enTete),
    normale: lire('normale').slice(),
    carte: lire('carte'),
    os: lire('os'),
    poids: lire('poids'),
    muscles: lire('muscles'),
    forces: lire('forces'),
    matiere: lire('matiere'),
    ombre: lire('ombre'),
    region: lire('region'),
    faces: lire('faces'),
    champs: lire('champs'),
  } as Moitie;
  const moitie = chausser(brute, enTete);
  const sommets = moitie.region.length;
  const { os } = moitie;
  const opposes = autreCote(enTete.os);
  const osDesDeuxCotes = dedouble(os) as Uint8Array;
  for (let i = 0; i < os.length; i++) osDesDeuxCotes[os.length + i] = opposes[os[i]];

  const position = enMiroir(moitie.position, 3);
  const poids = dedouble(moitie.poids);
  const matiere = dedouble(moitie.matiere);
  const region = dedouble(moitie.region);
  const peau: Forme = {
    attributs: [
      attribut('position', position, 3),
      attribut('normal', deLongueurUn(enMiroir(moitie.normale, 3)), 3),
      attribut('uv', dedouble(moitie.carte), 2, true),
      attribut('skinIndex', osDesDeuxCotes, 4),
      attribut('skinWeight', poids, 4, true),
      attribut('muscles', dedouble(moitie.muscles), 2),
      attribut('forces', dedouble(moitie.forces), 2, true),
      attribut('matiere', matiere, 1),
      ...(enTete.tableaux['teinte']
        ? [attribut('teinte', dedouble(lire('teinte') as Uint8Array), 1, true)]
        : []),
      attribut('ombre', dedouble(moitie.ombre), 1, true),
      attribut('region', region, 1),
    ],
    faces: facesEnMiroir(moitie.faces, sommets),
  };

  const silhouette = (nom: string): Silhouette => ({
    position: Float32Array.from(lire(`${nom}Position`), (valeur) => valeur / PAS_DE_LA_MAIN),
    normal: deLongueurUn(Float32Array.from(lire(`${nom}Normale`))),
  });
  const ouverte = silhouette('plat');
  const main: Forme = {
    attributs: [
      attribut('position', ouverte.position, 3),
      attribut('normal', ouverte.normal, 3),
      ...sansMuscle(ouverte.position.length / 3),
      attribut('ombre', lire('mainOmbre').slice() as Uint8Array, 1, true),
      attribut('matiere', new Float32Array(ouverte.position.length / 3), 1),
    ],
    variantes: [silhouette('souple'), silhouette('poing')],
    faces: lire('mainFaces').slice() as Uint16Array,
  };

  const { muscles, reperes, pli, sol, volumes, contours } = enTete;
  return {
    peau,
    main,
    parures: Object.entries(enTete.parures).map(([nom, coupe]) => vetir(nom, coupe, lire)),
    os: enTete.os,
    muscles,
    reperes,
    pli,
    sol,
    volumes,
    contours,
    peauDAppui: releverLaPeauDAppui(
      { position, os: osDesDeuxCotes, poids, matiere, region },
      enTete.os,
      {
        poitrine: contours ? [contours.jalons.nombril, contours.jalons.hautDesPectoraux] : [0, 0],
        nuque: [enTete.reperes['cou'][1], enTete.reperes['tete'][1]],
      },
    ),
    chair: {
      ...enTete.chair,
      sommets,
      correctifs: rangerLesCorrectifs(moitie.champs, sommets, enTete.chair.composantes),
    },
  };
}
