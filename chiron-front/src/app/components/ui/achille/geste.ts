import { Chaleurs } from '../../../shared/statue';
import { Pose, Triplet } from './pose';

export type Charge =
  | 'barre'
  | 'halteres'
  | 'kettlebells'
  | 'kettlebell'
  | 'haltere'
  | 'disque'
  | 'ballon'
  | 'poulie'
  | 'elastique'
  | 'sangles'
  | 'anneaux'
  | 'levier'
  | 'hexagonale'
  | 'landmine'
  | 'guidee'
  | 'chaines'
  | 'aucune';

export type Porte =
  | 'mains'
  | 'jointes'
  | 'dos'
  | 'clavicules'
  | 'hanches'
  | 'nuque'
  | 'coudes'
  | 'entre'
  | 'cheville'
  | 'chevilles';

export interface Attache {
  os: string;
  ecart?: Triplet;
  tourne?: boolean;
  auSol?: boolean;
}

export type Lieu = Triplet | Attache;
export type Matiere = 'acier' | 'fonte' | 'cuir' | 'caoutchouc' | 'toile' | 'bois' | 'pierre';

export type Decor =
  | { type: 'banc'; de: Triplet; a: Triplet; largeur?: number; dossier?: boolean }
  | { type: 'barreFixe'; hauteur: number; z: number; largeur?: number; poignees?: number }
  | { type: 'paralleles'; hauteur: number; z: number; ecart: number }
  | {
      type: 'caisson';
      lieu: Lieu;
      taille: Triplet;
      incline?: number;
      matiere?: Matiere;
      visibleEntre?: [bas: number, haut: number];
    }
  | { type: 'boule'; lieu: Lieu; rayon: number; matiere?: Matiere }
  | { type: 'cone'; lieu: Triplet; hauteur: number }
  | { type: 'tige'; de: Lieu; a: Lieu; rayon: number; matiere?: Matiere }
  | { type: 'boucle'; autour: 'cuisseBas' | 'jambe'; hauteur: number; rayon: number }
  | { type: 'boudin'; membre: 'chevilles' | 'cuisses' | 'genoux'; devant: number }
  | { type: 'plateau'; incline: number; fixe?: boolean }
  | { type: 'roue' }
  | { type: 'volant'; lieu: Triplet; rayon: number; rapport?: number; jante?: boolean }
  | { type: 'vagues'; ancre: Triplet; hauteur: number }
  | { type: 'cordeASauter'; rayon: number }
  | { type: 'eau'; hauteur: number }
  | { type: 'chariot' }
  | { type: 'epaulieres' }
  | { type: 'assistance'; hauteur: number };

export type Effort =
  | 'excentrique'
  | 'concentrique'
  | 'explosif'
  | 'passage'
  | 'tenue'
  | 'etirement'
  | 'relachement';

export interface Passage {
  part: number;
  pose: Pose;
}

export type MouvementCompte = 'traction' | 'pompe' | 'squat';

export interface Compte {
  mouvement: MouvementCompte;
  repetition: number;
  total: number;
}

export interface Cle {
  pose: Pose;
  duree: number;
  pause?: number;
  effort?: Effort;
  par?: Passage[];
  renfort?: Chaleurs;
  travail?: Chaleurs;
  suite?: boolean;
  balistique?: boolean;
  coupe?: boolean;
  compte?: Compte;
}

export type Attelage = 'corde' | 'etrier' | 'triangle' | 'poignees' | 'barre';

export interface Leviers {
  forme: 'sagittal' | 'potence' | 'laterale';
  colonne?: number;
}

export interface Geste {
  cles: Cle[];
  continu?: boolean;
  porte?: Porte;
  ancre?: Triplet;
  ancreUnique?: boolean;
  sansColonne?: boolean;
  sousLesPieds?: boolean;
  attelage?: Attelage;
  pivot?: Triplet;
  leviers?: Leviers;
  barreCoudee?: boolean;
  decor?: Decor[];
  azimut?: number;
  disques?: number;
  gabarit?: number;
  bouleEnLAir?: boolean;
  cadre?: string[];
}
