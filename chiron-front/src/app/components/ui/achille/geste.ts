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

export type Decor =
  | { type: 'banc'; de: Triplet; a: Triplet; largeur?: number; dossier?: boolean }
  | { type: 'barreFixe'; hauteur: number; z: number; largeur?: number; poignees?: number }
  | { type: 'paralleles'; hauteur: number; z: number; ecart: number }
  | { type: 'caisson'; lieu: Triplet; taille: Triplet }
  | { type: 'boudin'; membre: 'chevilles' | 'cuisses' | 'genoux'; devant: number }
  | { type: 'plateau'; incline: number; fixe?: boolean }
  | { type: 'roue' }
  | { type: 'chariot' }
  | { type: 'epaulieres' }
  | { type: 'assistance'; hauteur: number };

export type Effort = 'excentrique' | 'concentrique' | 'explosif' | 'passage' | 'tenue';

export interface Passage {
  part: number;
  pose: Pose;
}

export interface Cle {
  pose: Pose;
  duree: number;
  pause?: number;
  effort?: Effort;
  par?: Passage[];
  renfort?: Chaleurs;
  suite?: boolean;
}

export interface Geste {
  cles: Cle[];
  continu?: boolean;
  porte?: Porte;
  ancre?: Triplet;
  ancreUnique?: boolean;
  sansColonne?: boolean;
  sousLesPieds?: boolean;
  pivot?: Triplet;
  decor?: Decor[];
  azimut?: number;
  disques?: number;
}
