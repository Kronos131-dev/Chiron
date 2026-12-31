import { BufferGeometry, Mesh, Quaternion, Vector3 } from 'three';
import { Agres, MatieresDesAgres } from './agres';
import { Corps } from './corps';
import { reglerLesCoussins } from './coussin';
import { Deroule, harmoniserLeGeste } from './deroule';
import { Charge, Geste } from './geste';
import { silhouetteDeLaMain } from './mains';
import { CorpsPose, Cote, Pose, Squelette } from './pose';

const COTES: Cote[] = ['G', 'D'];
const HAUT = new Vector3(0, 1, 0);
const PAS_DE_LA_PEAU = 7;
const PAS_DE_LA_MAIN = 12;
const PAS_DE_L_AVANT_BRAS = 24;
const BRONZE = 0;
const TIGE_FINE = 0.04;
const SOUS_LE_PAGNE = -0.04;
const PAS_LE_LONG_D_UNE_TIGE = 0.015;
const LOIN_DE_L_EPAULE = 0.16;
const ENFONCEMENT_MAXIMAL = 0.14;
const VOISINS = 3;
const MAILLE_DE_LA_PEAU = 0.02;
const DE_FACE = 0.6;

export type Region =
  | 'tronc'
  | 'tete'
  | `${'bras' | 'avant' | 'main' | 'cuisse' | 'jambe' | 'pied'}${Cote}`;

export interface Image {
  instant: number;
  brute: Pose;
  posee: CorpsPose;
}

export interface Contact {
  quoi: string;
  dans: Region;
  profondeur: number;
  instant: number;
}

export interface Peau {
  lieux: Float32Array;
  normales: Float32Array;
  bornes: Map<Region, { min: Vector3; max: Vector3; sommets: number[] }>;
}

const REGION_DE_L_OS: Record<string, string> = {
  bassin: 'tronc',
  lombes: 'tronc',
  cotes: 'tronc',
  thorax: 'tronc',
  clavicule: 'tronc',
  cou: 'tete',
  tete: 'tete',
  epaule: 'bras',
  brasHaut: 'bras',
  brasBas: 'bras',
  coude: 'avant',
  avantHaut: 'avant',
  avantBas: 'avant',
  hanche: 'cuisse',
  cuisseHaut: 'cuisse',
  cuisseBas: 'cuisse',
  genou: 'jambe',
  jambe: 'jambe',
  cheville: 'pied',
  pied: 'pied',
  orteils: 'pied',
};

function regionDeLOs(nom: string): Region {
  const direct = REGION_DE_L_OS[nom];
  if (direct) return direct as Region;
  const region = REGION_DE_L_OS[nom.slice(0, -1)];
  return (region === 'tronc' ? region : region + nom.slice(-1)) as Region;
}

export const enDegres = (radians: number): number => (radians * 180) / Math.PI;

export const etendue = (valeurs: number[]): number => Math.max(...valeurs) - Math.min(...valeurs);

export class BancDeMesure {
  readonly squelette: Squelette;
  private readonly sommets: number[] = [];
  private readonly regions: Region[] = [];
  private readonly pivots: Vector3[];
  private readonly matieres = new MatieresDesAgres();

  constructor(private readonly corps: Corps) {
    this.squelette = new Squelette(corps);
    this.pivots = corps.os.map((nom) => this.squelette.pivot(nom));
    const { skinIndex, skinWeight, matiere } = corps.peau.attributes;
    for (let i = 0; i < skinIndex.count; i += PAS_DE_LA_PEAU) {
      if (Math.round(matiere.getX(i)) !== BRONZE) continue;
      let dominant = 0;
      for (let k = 1; k < 4; k++) {
        if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, dominant)) dominant = k;
      }
      this.sommets.push(i);
      this.regions.push(regionDeLOs(corps.os[skinIndex.getComponent(i, dominant)]));
    }
  }

  rejouer(geste: Geste, parSeconde = 12): Image[] {
    const deroule = new Deroule(harmoniserLeGeste(geste, this.squelette));
    const nombre = Math.max(24, Math.ceil(deroule.duree * parSeconde));
    return Array.from({ length: nombre }, (_, rang) => {
      const instant = (rang * deroule.duree) / nombre;
      const brute = deroule.poseA(instant);
      return { instant, brute, posee: this.squelette.poser(brute) };
    });
  }

  habiller({ os }: CorpsPose): Peau {
    const { position, normal, skinIndex, skinWeight } = this.corps.peau.attributes;
    const nombre = this.sommets.length;
    const lieux = new Float32Array(nombre * 3);
    const normales = new Float32Array(nombre * 3);
    const places = this.corps.os.map((nom) => os.get(nom)!);
    const bornes: Peau['bornes'] = new Map();
    const [point, lieu, sens, somme, direction] = Array.from({ length: 5 }, () => new Vector3());
    this.sommets.forEach((sommet, rang) => {
      somme.set(0, 0, 0);
      direction.set(0, 0, 0);
      point.fromBufferAttribute(position, sommet);
      sens.fromBufferAttribute(normal, sommet);
      for (let k = 0; k < 4; k++) {
        const poids = skinWeight.getComponent(sommet, k);
        if (!poids) continue;
        const numero = skinIndex.getComponent(sommet, k);
        const place = places[numero];
        lieu.copy(point).sub(this.pivots[numero]).applyQuaternion(place.rotation);
        somme.addScaledVector(lieu.add(place.position), poids);
        direction.addScaledVector(lieu.copy(sens).applyQuaternion(place.rotation), poids);
      }
      direction.normalize();
      somme.toArray(lieux, rang * 3);
      direction.toArray(normales, rang * 3);
      const region = this.regions[rang];
      const borne = bornes.get(region) ?? {
        min: new Vector3(9, 9, 9),
        max: new Vector3(-9, -9, -9),
        sommets: [],
      };
      borne.min.min(somme);
      borne.max.max(somme);
      borne.sommets.push(rang);
      bornes.set(region, borne);
    });
    return { lieux, normales, bornes };
  }

  // WHY: la peau posée n'est pas un volume fermé une fois un membre mis à part. Le sommet le plus proche
  // et sa normale disent de quel côté on se trouve ; trois voisins doivent s'accorder et le
  // plus proche se présenter de face, pour qu'un creux du cou ne passe pas pour une pénétration.
  enfoncement(
    peau: Peau,
    point: Vector3,
    sauf: ReadonlySet<Region>,
    epaisseur = 0,
    voisine?: Region,
  ): { dans: Region; profondeur: number } | null {
    const { lieux, normales, bornes } = peau;
    const proches: { distance: number; cote: number; region: Region }[] = [];
    for (const [region, { min, max, sommets }] of bornes) {
      if (sauf.has(region)) continue;
      if (
        point.x < min.x - epaisseur ||
        point.y < min.y - epaisseur ||
        point.z < min.z - epaisseur ||
        point.x > max.x + epaisseur ||
        point.y > max.y + epaisseur ||
        point.z > max.z + epaisseur
      ) {
        continue;
      }
      for (const rang of sommets) {
        const i = rang * 3;
        const x = point.x - lieux[i];
        const y = point.y - lieux[i + 1];
        const z = point.z - lieux[i + 2];
        const distance = x * x + y * y + z * z;
        if (proches.length === VOISINS && distance >= proches[VOISINS - 1].distance) continue;
        const cote = x * normales[i] + y * normales[i + 1] + z * normales[i + 2];
        proches.push({ distance, cote, region });
        proches.sort((a, b) => a.distance - b.distance);
        if (proches.length > VOISINS) proches.pop();
      }
    }
    if (proches.length < VOISINS || proches[0].region === voisine) return null;
    const ecart = Math.sqrt(proches[0].distance);
    const deFace = ecart < MAILLE_DE_LA_PEAU || -proches[0].cote > ecart * DE_FACE;
    const dedans = deFace && proches.every(({ cote }) => cote < 0);
    const profondeur = epaisseur + (dedans ? ecart : -ecart);
    if (profondeur <= 0 || profondeur > ENFONCEMENT_MAXIMAL + epaisseur) return null;
    return { dans: proches[0].region, profondeur };
  }

  contacts(geste: Geste, charge: Charge, images: Image[]): Contact[] {
    const posees = images.map(({ posee }) => posee);
    const regle = reglerLesCoussins(geste, posees, this.squelette);
    const agres = new Agres(regle, charge, this.matieres, this.squelette);
    const pires = new Map<string, Contact>();
    for (const { posee, instant } of images) {
      agres.suivre(posee);
      agres.groupe.updateMatrixWorld(true);
      const peau = this.habiller(posee);
      const noter = (quoi: string, touche: { dans: Region; profondeur: number } | null) => {
        if (!touche) return;
        const cle = `${quoi} > ${touche.dans}`;
        if ((pires.get(cle)?.profondeur ?? 0) >= touche.profondeur) return;
        pires.set(cle, { quoi, instant, ...touche });
      };
      for (const cote of COTES) this.sonderLeBras(posee, peau, cote, noter);
      this.sonderLesJambes(peau, noter);
      this.sonderLesAgres(agres, posee, peau, noter);
    }
    agres.liberer();
    return [...pires.values()].sort((a, b) => b.profondeur - a.profondeur);
  }

  private sonderLeBras(
    posee: CorpsPose,
    peau: Peau,
    cote: Cote,
    noter: (quoi: string, touche: { dans: Region; profondeur: number } | null) => void,
  ): void {
    const main = posee.mains[cote];
    const position = silhouetteDeLaMain(this.corps.main, main);
    const point = new Vector3();
    const horsDeLAvantBras = new Set<Region>([`avant${cote}`]);
    for (let i = 0; i < position.count; i += PAS_DE_LA_MAIN) {
      point.fromBufferAttribute(position, i);
      if (point.y < 0.02) continue;
      if (cote === 'D') point.x *= -1;
      point.applyQuaternion(main.orientation).add(main.poignet);
      noter(`main${cote}`, this.enfoncement(peau, point, horsDeLAvantBras));
    }
    const avantBras = peau.bornes.get(`avant${cote}`)!.sommets;
    for (let i = 0; i < avantBras.length; i += PAS_DE_L_AVANT_BRAS / 4) {
      point.fromArray(peau.lieux, avantBras[i] * 3);
      noter(`avant${cote}`, this.enfoncement(peau, point, horsDeLAvantBras, 0, `bras${cote}`));
    }
    const epaule = posee.os.get(`brasHaut${cote}`)!.position;
    const horsDuBras = new Set<Region>([`avant${cote}`, `bras${cote}`]);
    const bras = peau.bornes.get(`bras${cote}`)!.sommets;
    for (let i = 0; i < bras.length; i += PAS_DE_L_AVANT_BRAS / 4) {
      point.fromArray(peau.lieux, bras[i] * 3);
      if (point.distanceTo(epaule) < LOIN_DE_L_EPAULE) continue;
      noter(`bras${cote}`, this.enfoncement(peau, point, horsDuBras, 0, 'tronc'));
    }
  }

  private sonderLesJambes(
    peau: Peau,
    noter: (quoi: string, touche: { dans: Region; profondeur: number } | null) => void,
  ): void {
    const point = new Vector3();
    for (const cote of COTES) {
      const sienne = new Set<Region>([`jambe${cote}`, `pied${cote}`]);
      for (const membre of ['jambe', 'pied'] as const) {
        const { sommets } = peau.bornes.get(`${membre}${cote}`)!;
        for (let i = 0; i < sommets.length; i += PAS_DE_L_AVANT_BRAS / 4) {
          point.fromArray(peau.lieux, sommets[i] * 3);
          noter(`${membre}${cote}`, this.enfoncement(peau, point, sienne, 0, `cuisse${cote}`));
        }
      }
    }
  }

  private matiereDe({ geometry, material }: Mesh): string {
    const matiere = Object.entries(this.matieres).find(([, autre]) => autre === material);
    return `${matiere?.[0] ?? 'disque'}${geometry.type.replace('Geometry', '')}`;
  }

  // WHY: la peau s'arrête sous le pagne. Vu d'un pied de siège, le bassin est donc ouvert par le bas et
  // tout ce qui passe dessous semblerait être dedans.
  private sousLePagne(point: Vector3, { os }: CorpsPose): boolean {
    const { position, rotation } = os.get('bassin')!;
    return point.clone().sub(position).applyQuaternion(rotation.clone().invert()).y < SOUS_LE_PAGNE;
  }

  private sonderLesAgres(
    agres: Agres,
    posee: CorpsPose,
    peau: Peau,
    noter: (quoi: string, touche: { dans: Region; profondeur: number } | null) => void,
  ): void {
    const personne = new Set<Region>();
    let rang = 0;
    agres.groupe.traverse((objet) => {
      if (!(objet instanceof Mesh) || !estVisible(objet)) return;
      const nom = `${this.matiereDe(objet)}#${rang++}`;
      const forme = formeDe(objet.geometry);
      if (!forme) return;
      const lieu = new Vector3();
      const sens = new Quaternion();
      const echelle = new Vector3();
      objet.matrixWorld.decompose(lieu, sens, echelle);
      if (forme.type === 'cylindre' && forme.rayon < TIGE_FINE) {
        const demi = (forme.hauteur * echelle.y) / 2;
        const axe = HAUT.clone().applyQuaternion(sens);
        for (let y = -demi; y <= demi; y += PAS_LE_LONG_D_UNE_TIGE) {
          const point = lieu.clone().addScaledVector(axe, y);
          const touche = this.enfoncement(peau, point, personne, forme.rayon * echelle.x);
          if (touche?.dans === 'tronc' && this.sousLePagne(point, posee)) continue;
          noter(nom, touche);
        }
        return;
      }
      const inverse = sens.clone().invert();
      const portee = forme.portee * Math.max(echelle.x, echelle.y, echelle.z);
      const point = new Vector3();
      for (const [region, { min, max, sommets }] of peau.bornes) {
        if (
          lieu.x < min.x - portee ||
          lieu.y < min.y - portee ||
          lieu.z < min.z - portee ||
          lieu.x > max.x + portee ||
          lieu.y > max.y + portee ||
          lieu.z > max.z + portee
        ) {
          continue;
        }
        for (const sommet of sommets) {
          point.fromArray(peau.lieux, sommet * 3).sub(lieu);
          if (point.lengthSq() > portee * portee) continue;
          point.applyQuaternion(inverse).divide(echelle);
          const profondeur = profondeurDans(forme, point);
          if (profondeur > 0) noter(nom, { dans: region, profondeur });
        }
      }
    });
  }
}

function estVisible(objet: Mesh): boolean {
  for (let noeud: Mesh['parent'] = objet; noeud; noeud = noeud.parent) {
    if (!noeud.visible) return false;
  }
  return objet.scale.y > 0.001;
}

type Forme = { portee: number } & (
  | { type: 'boite'; demi: Vector3 }
  | { type: 'cylindre'; rayon: number; hauteur: number }
  | { type: 'gelule'; rayon: number; hauteur: number }
  | { type: 'sphere'; rayon: number }
);

function formeDe(geometrie: BufferGeometry): Forme | null {
  const cotes = (geometrie as BufferGeometry & { parameters?: Record<string, number> }).parameters;
  geometrie.computeBoundingBox();
  const demi = geometrie.boundingBox!.getSize(new Vector3()).multiplyScalar(0.5);
  const portee = demi.length();
  switch (geometrie.type) {
    case 'BoxGeometry':
      return { type: 'boite', demi, portee };
    case 'CylinderGeometry':
    case 'LatheGeometry':
      return { type: 'cylindre', rayon: demi.x, hauteur: demi.y * 2, portee };
    case 'CapsuleGeometry':
      return { type: 'gelule', rayon: cotes!['radius'], hauteur: cotes!['height'], portee };
    case 'SphereGeometry':
      return { type: 'sphere', rayon: demi.x, portee };
    default:
      return null;
  }
}

function profondeurDans(forme: Forme, { x, y, z }: Vector3): number {
  switch (forme.type) {
    case 'boite':
      return Math.min(
        forme.demi.x - Math.abs(x),
        forme.demi.y - Math.abs(y),
        forme.demi.z - Math.abs(z),
      );
    case 'cylindre':
      return Math.min(forme.rayon - Math.hypot(x, z), forme.hauteur / 2 - Math.abs(y));
    case 'gelule':
      return forme.rayon - Math.hypot(x, Math.max(0, Math.abs(y) - forme.hauteur / 2), z);
    case 'sphere':
      return forme.rayon - Math.hypot(x, y, z);
  }
}

const os = ({ os }: CorpsPose, nom: string): Vector3 => os.get(nom)!.position;

const versLeBas = ({ os }: CorpsPose, nom: string): Vector3 =>
  new Vector3(0, -1, 0).applyQuaternion(os.get(nom)!.rotation);

export const flexionDuCoude = (pose: CorpsPose, cote: Cote): number => {
  const coude = os(pose, `avantHaut${cote}`);
  const bras = coude.clone().sub(os(pose, `brasHaut${cote}`));
  return enDegres(bras.angleTo(pose.mains[cote].poignet.clone().sub(coude)));
};

export const flexionDuGenou = (pose: CorpsPose, cote: Cote): number => {
  const genou = os(pose, `jambe${cote}`);
  const cuisse = genou.clone().sub(os(pose, `cuisseHaut${cote}`));
  return enDegres(cuisse.angleTo(pose.chevilles[cote].clone().sub(genou)));
};

export const flexionDeLaHanche = (pose: CorpsPose, cote: Cote): number => {
  const cuisse = os(pose, `jambe${cote}`)
    .clone()
    .sub(os(pose, `cuisseHaut${cote}`));
  return enDegres(cuisse.angleTo(versLeBas(pose, 'bassin')));
};

export const elevationDuBras = (pose: CorpsPose, cote: Cote): number => {
  const bras = os(pose, `avantHaut${cote}`)
    .clone()
    .sub(os(pose, `brasHaut${cote}`));
  return enDegres(bras.angleTo(versLeBas(pose, 'thorax')));
};

export const inclinaisonDuTronc = (pose: CorpsPose): number =>
  enDegres(os(pose, 'cou').clone().sub(os(pose, 'bassin')).angleTo(HAUT));

export const inclinaisonDeLaCuisse = (pose: CorpsPose, cote: Cote): number => {
  const cuisse = os(pose, `cuisseHaut${cote}`)
    .clone()
    .sub(os(pose, `jambe${cote}`));
  return 90 - enDegres(cuisse.angleTo(HAUT));
};
