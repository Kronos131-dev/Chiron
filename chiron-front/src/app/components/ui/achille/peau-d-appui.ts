export type Bloc = 'bassin' | 'haut' | 'tete' | 'bras' | 'poitrine' | 'jambes';

export interface PeauDAppui {
  blocs: Bloc[];
  lieux: Float32Array;
  os: Uint8Array;
  poids: Float32Array;
  sommets: Uint32Array;
  regions: Uint8Array;
}

interface PeauLue {
  position: ArrayLike<number>;
  os: ArrayLike<number>;
  poids: ArrayLike<number>;
  matiere: ArrayLike<number>;
  region: ArrayLike<number>;
}

const MAILLE = 0.022;
const MAILLE_DE_LA_POITRINE = 0.007;
const DEMI_POITRINE = 0.2;
const OS_PAR_SOMMET = 4;
const POIDS_ENTIER = 255;
const HAUT_DE_LA_CUISSE = 0.8;
const PEAU_ET_VETEMENT_AJUSTE = new Set([0, 1, 6]);

const BLOC_DE_L_OS: Record<string, Bloc> = {
  bassin: 'bassin',
  hanche: 'bassin',
  cuisseHaut: 'bassin',
  cotes: 'haut',
  thorax: 'haut',
  clavicule: 'haut',
  epaule: 'haut',
  tete: 'tete',
  brasHaut: 'bras',
  brasBas: 'bras',
  jambe: 'jambes',
  pied: 'jambes',
};

const blocDe = (nom: string): Bloc | undefined =>
  BLOC_DE_L_OS[nom] ?? BLOC_DE_L_OS[nom.slice(0, -1)];

const caseDe = (position: ArrayLike<number>, sommet: number, maille = MAILLE) =>
  [0, 1, 2].map((axe) => Math.round(position[sommet * 3 + axe] / maille)).join();

const surLaPoitrine = (position: ArrayLike<number>, sommet: number, bas: number, haut: number) =>
  Math.abs(position[sommet * 3]) < DEMI_POITRINE &&
  position[sommet * 3 + 1] > bas &&
  position[sommet * 3 + 1] < haut &&
  position[sommet * 3 + 2] > 0;

function osDominant({ os, poids }: PeauLue, sommet: number): number {
  let dominant = sommet * OS_PAR_SOMMET;
  for (let i = dominant + 1; i < (sommet + 1) * OS_PAR_SOMMET; i++) {
    if (poids[i] > poids[dominant]) dominant = i;
  }
  return os[dominant];
}

// WHY: un corps ne se pose pas sur ses os. Fessiers, omoplates et crâne n'ont pas la même épaisseur d'une
// statue à l'autre : on garde donc un point de peau tous les deux centimètres là où un corps s'appuie. Une
// barre, elle, touche un sillon de trois centimètres : la poitrine qui la reçoit se relève au plus fin.
export function releverLaPeauDAppui(
  peau: PeauLue,
  noms: string[],
  [basDeLaPoitrine, hautDeLaPoitrine]: [number, number],
): PeauDAppui {
  const retenus: number[] = [];
  const blocs: Bloc[] = [];
  const prises = new Set<string>();
  for (let sommet = 0; sommet < peau.matiere.length; sommet++) {
    if (!PEAU_ET_VETEMENT_AJUSTE.has(peau.matiere[sommet])) continue;
    const nom = noms[osDominant(peau, sommet)];
    const bloc = blocDe(nom);
    const fine = `poitrine ${caseDe(peau.position, sommet, MAILLE_DE_LA_POITRINE)}`;
    if (
      bloc === 'haut' &&
      surLaPoitrine(peau.position, sommet, basDeLaPoitrine, hautDeLaPoitrine) &&
      !prises.has(fine)
    ) {
      prises.add(fine);
      retenus.push(sommet);
      blocs.push('poitrine');
    }
    const tropBas =
      nom.startsWith('cuisseHaut') && peau.position[sommet * 3 + 1] < HAUT_DE_LA_CUISSE;
    const maille = caseDe(peau.position, sommet);
    if (!bloc || tropBas || prises.has(maille)) continue;
    prises.add(maille);
    retenus.push(sommet);
    blocs.push(bloc);
  }
  const lire = (source: ArrayLike<number>, largeur: number, echelle = 1) =>
    retenus.flatMap((sommet) =>
      Array.from({ length: largeur }, (_, i) => source[sommet * largeur + i] / echelle),
    );
  return {
    blocs,
    lieux: Float32Array.from(lire(peau.position, 3)),
    os: Uint8Array.from(lire(peau.os, OS_PAR_SOMMET)),
    poids: Float32Array.from(lire(peau.poids, OS_PAR_SOMMET, POIDS_ENTIER)),
    sommets: Uint32Array.from(retenus),
    regions: Uint8Array.from(lire(peau.region, 1)),
  };
}
