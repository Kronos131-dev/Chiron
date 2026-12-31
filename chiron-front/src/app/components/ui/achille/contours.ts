import { MathUtils } from 'three';
import type { Porte } from './geste';
import type { Repos, Triplet } from './pose';

export interface Contour {
  bas: number;
  pas: number;
  z: number[];
}

export type FaceDuBuste = 'dos' | 'nuque' | 'poitrine';
export type NomDeContour = FaceDuBuste | 'hanches' | 'cuisse' | 'cuisseTendue' | 'tibia';
export type Jalon =
  | 'nombril'
  | 'basDesPectoraux'
  | 'milieuDesPectoraux'
  | 'hautDesPectoraux'
  | 'clavicules'
  | 'cou';

export interface Buste extends Record<FaceDuBuste, Contour> {
  jalons: Record<Jalon, number>;
}

export interface Contours extends Buste, Record<NomDeContour, Contour> {
  menton: [hauteur: number, devant: number];
  enveloppe: Record<string, Triplet[]>;
  modele?: Buste & { repos: Repos };
}

export type Appui = Extract<Porte, 'dos' | 'nuque' | 'clavicules' | 'hanches'>;

export const RAYON_DE_LA_BARRE = 0.0142;
export const RAYON_DE_LA_BARRE_FIXE = 0.016;
const DANS_LA_CHAIR = 0.003;

const PLACE_DE_LA_BARRE: Record<Appui, { contour: NomDeContour; repere: string; hauteur: number }> =
  {
    dos: { contour: 'dos', repere: 'cou', hauteur: -0.014 },
    nuque: { contour: 'dos', repere: 'cou', hauteur: 0.012 },
    clavicules: { contour: 'poitrine', repere: 'cou', hauteur: -0.041 },
    hanches: { contour: 'hanches', repere: 'hanche', hauteur: 0.057 },
  };

export const APPUIS_DU_MODELE: Record<Appui, [hauteur: number, devant: number]> = {
  dos: [1.475, -0.15],
  nuque: [1.5, -0.13],
  clavicules: [1.445, 0.125],
  hanches: [0.955, 0.16],
};

export const MENTON_DU_MODELE: Contours['menton'] = [1.55, 0.1435];

export const dehorsDe = (contour: NomDeContour) =>
  contour === 'dos' || contour === 'nuque' ? -1 : 1;
export const estUnAppui = (porte?: Porte): porte is Appui => !!porte && porte in APPUIS_DU_MODELE;

// WHY: une barre est un cylindre : elle touche là où le corps avance le plus sous elle, pas forcément à la
// hauteur de son axe. Elle s'enfonce de quelques millimètres, sans quoi elle semble flotter.
export function poserContre({ bas, pas, z }: Contour, hauteur: number, dehors: 1 | -1): number {
  const rayon = RAYON_DE_LA_BARRE - DANS_LA_CHAIR;
  let axe = -Infinity;
  z.forEach((avancee, rang) => {
    const ecart = bas + rang * pas - hauteur;
    if (Math.abs(ecart) > rayon) return;
    axe = Math.max(axe, avancee * dehors + Math.sqrt(rayon ** 2 - ecart ** 2));
  });
  return axe * dehors;
}

const HANCHE_TENDUE = 10;
const HANCHE_PLIEE = 75;

// WHY: le haut de la cuisse n'a pas la même épaisseur hanche tendue et hanche pliée : debout, le pli
// de l'aine se remplit. Un seul contour ferait entrer la barre de deux centimètres en fin de soulevé.
export function contourDeLaCuisse(
  { cuisse, cuisseTendue }: Contours,
  flexionDeLaHanche: number,
): Contour {
  const pliee = MathUtils.smoothstep(flexionDeLaHanche, HANCHE_TENDUE, HANCHE_PLIEE);
  return {
    ...cuisse,
    z: cuisse.z.map((z, rang) => MathUtils.lerp(cuisseTendue.z[rang] ?? z, z, pliee)),
  };
}

export function placerLaBarre(
  contours: Contours,
  porte: Appui,
  hauteurDuRepere: (nom: string) => number,
): [hauteur: number, devant: number] {
  const { contour, repere, hauteur: decalage } = PLACE_DE_LA_BARRE[porte];
  const hauteur = hauteurDuRepere(repere) + decalage;
  return [hauteur, poserContre(contours[contour], hauteur, dehorsDe(contour))];
}
