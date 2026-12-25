import type { Muscle } from '../../../shared/statue';
import type { Chair, Noyaux } from './chair';
import type { Triplet } from './pose';
import { Moitie, mettreUneSemelle } from './semelle';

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

interface EnTete {
  min: Triplet;
  max: Triplet;
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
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

export interface Forme {
  attributs: Attribut[];
  faces: Uint16Array | Uint32Array;
}

export interface CorpsDecode {
  peau: Forme;
  poing: Forme;
  plat: Forme;
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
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

export function decoderLeFichier(fichier: ArrayBuffer): CorpsDecode {
  const longueur = new DataView(fichier).getUint32(0, true);
  const enTete: EnTete = JSON.parse(
    new TextDecoder().decode(new Uint8Array(fichier, 4, longueur)),
  ) as EnTete;
  const lire = (nom: string) => {
    const { debut, type, nombre } = enTete.tableaux[nom];
    return new LECTEURS[type](fichier, 4 + longueur + debut, nombre);
  };

  const quantifiees = lire('position');
  const positions = Float32Array.from(quantifiees, (valeur, i) => {
    const axe = i % 3;
    return enTete.min[axe] + (valeur / 65535) * (enTete.max[axe] - enTete.min[axe]);
  });
  const moitie = mettreUneSemelle(
    {
      position: positions,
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
    } as Moitie,
    enTete.sol,
    {
      pied: enTete.os.indexOf('piedD'),
      orteils: enTete.os.indexOf('orteilsD'),
      cheville: enTete.os.indexOf('chevilleD'),
      tibia: enTete.os.indexOf('jambeD'),
      zDesOrteils: enTete.reperes['orteils'][2],
    },
  );
  const sommets = moitie.region.length;
  const { os } = moitie;
  const opposes = autreCote(enTete.os);
  const osDesDeuxCotes = dedouble(os) as Uint8Array;
  for (let i = 0; i < os.length; i++) osDesDeuxCotes[os.length + i] = opposes[os[i]];

  const peau: Forme = {
    attributs: [
      attribut('position', enMiroir(moitie.position, 3), 3),
      attribut('normal', deLongueurUn(enMiroir(moitie.normale, 3)), 3),
      attribut('uv', dedouble(moitie.carte), 2, true),
      attribut('skinIndex', osDesDeuxCotes, 4),
      attribut('skinWeight', dedouble(moitie.poids), 4, true),
      attribut('muscles', dedouble(moitie.muscles), 2),
      attribut('forces', dedouble(moitie.forces), 2, true),
      attribut('matiere', dedouble(moitie.matiere), 1),
      attribut('ombre', dedouble(moitie.ombre), 1, true),
      attribut('region', dedouble(moitie.region), 1),
    ],
    faces: facesEnMiroir(moitie.faces, sommets),
  };

  const main = (nom: string): Forme => {
    const points = Float32Array.from(lire(`${nom}Position`), (valeur) => valeur / PAS_DE_LA_MAIN);
    const nombre = points.length / 3;
    return {
      attributs: [
        attribut('position', points, 3),
        attribut('normal', Float32Array.from(lire(`${nom}Normale`)), 3),
        attribut('uv', new Float32Array(nombre * 2).fill(PLAGE_UNIE_DE_LA_CARTE), 2),
        attribut('ombre', lire(`${nom}Ombre`).slice() as Uint8Array, 1, true),
        attribut('muscles', new Float32Array(nombre * 2), 2),
        attribut('forces', new Float32Array(nombre * 2), 2),
        attribut('matiere', new Float32Array(nombre), 1),
      ],
      faces: lire(`${nom}Faces`).slice() as Uint16Array,
    };
  };

  const { muscles, reperes, pli, sol } = enTete;
  return {
    peau,
    poing: main('poing'),
    plat: main('plat'),
    os: enTete.os,
    muscles,
    reperes,
    pli,
    sol,
    chair: {
      ...enTete.chair,
      sommets,
      correctifs: rangerLesCorrectifs(moitie.champs, sommets, enTete.chair.composantes),
    },
  };
}
