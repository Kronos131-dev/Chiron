import { BufferAttribute, BufferGeometry } from 'three';
import { Muscle } from '../../../shared/statue';
import { Chair, Noyaux } from './chair';
import { FICHIER_DU_CORPS } from './fichiers';
import { Triplet } from './pose';
import { Moitie, mettreUneSemelle } from './semelle';

const PAS_DE_LA_MAIN = 100_000;
const PLAGE_UNIE_DE_LA_CARTE = 0.004;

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

export interface Corps {
  peau: BufferGeometry;
  poing: BufferGeometry;
  plat: BufferGeometry;
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  chair: Chair;
}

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

export function decoder(fichier: ArrayBuffer): Corps {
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

  const peau = new BufferGeometry();
  peau.setAttribute('position', new BufferAttribute(enMiroir(moitie.position, 3), 3));
  peau.setAttribute('normal', new BufferAttribute(deLongueurUn(enMiroir(moitie.normale, 3)), 3));
  peau.setAttribute('uv', new BufferAttribute(dedouble(moitie.carte), 2, true));
  peau.setAttribute('skinIndex', new BufferAttribute(osDesDeuxCotes, 4));
  peau.setAttribute('skinWeight', new BufferAttribute(dedouble(moitie.poids), 4, true));
  peau.setAttribute('muscles', new BufferAttribute(dedouble(moitie.muscles), 2));
  peau.setAttribute('forces', new BufferAttribute(dedouble(moitie.forces), 2, true));
  peau.setAttribute('matiere', new BufferAttribute(dedouble(moitie.matiere), 1));
  peau.setAttribute('ombre', new BufferAttribute(dedouble(moitie.ombre), 1, true));
  peau.setAttribute('region', new BufferAttribute(dedouble(moitie.region), 1));
  peau.setIndex(new BufferAttribute(facesEnMiroir(moitie.faces, sommets), 1));

  const main = (nom: string) => {
    const geometrie = new BufferGeometry();
    const points = Float32Array.from(lire(`${nom}Position`), (valeur) => valeur / PAS_DE_LA_MAIN);
    const nombre = points.length / 3;
    const poser = (attribut: string, valeurs: Float32Array | Uint8Array, largeur: number) =>
      geometrie.setAttribute(
        attribut,
        new BufferAttribute(valeurs, largeur, valeurs instanceof Uint8Array),
      );
    poser('position', points, 3);
    poser('normal', Float32Array.from(lire(`${nom}Normale`)), 3);
    poser('uv', new Float32Array(nombre * 2).fill(PLAGE_UNIE_DE_LA_CARTE), 2);
    poser('ombre', lire(`${nom}Ombre`) as Uint8Array, 1);
    poser('muscles', new Float32Array(nombre * 2), 2);
    poser('forces', new Float32Array(nombre * 2), 2);
    poser('matiere', new Float32Array(nombre), 1);
    geometrie.setIndex(new BufferAttribute(lire(`${nom}Faces`), 1));
    return geometrie;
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
      champs: moitie.champs,
      region: moitie.region,
    },
  };
}

export async function chargerLeCorps(): Promise<Corps> {
  const reponse = await fetch(FICHIER_DU_CORPS);
  if (!reponse.ok) throw new Error(`${FICHIER_DU_CORPS} : ${reponse.status}`);
  return decoder(await reponse.arrayBuffer());
}
