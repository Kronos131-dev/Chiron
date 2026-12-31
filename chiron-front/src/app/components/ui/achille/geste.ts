import type { FaceDuBuste, Jalon } from './contours';
import { Chaleurs } from '../../../shared/statue';
import type { Cote, Pose, Squelette, Triplet } from './pose';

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

// WHY: une répétition n'est valide que si la barre touche là où elle doit : le bas des pectoraux au
// développé couché, la nuque au tirage nuque. Le geste nomme l'endroit, chaque statue y mène sa barre.
export type Contact = Jalon | 'nuque';

// WHY: quand l'appui ne bouge pas, c'est le corps qui doit arriver : le menton passe la barre fixe, la
// poitrine descend au ras du sol, la barre d'un soulevé longe les jambes.
export type Exigence =
  | { type: 'mentonAuDessus'; marge: number }
  | { type: 'poitrineAuSol'; garde: number }
  | { type: 'teteAuSol'; garde: number }
  | { type: 'poitrineAuxMains'; garde: number }
  | { type: 'corpsALaBarre'; endroit: Contact }
  | { type: 'barreAuxJambes'; jusquAuxGenoux?: boolean };

export interface Attache {
  os: string;
  ecart?: Triplet;
  tourne?: boolean;
  auSol?: boolean;
}

export type Lieu = Triplet | Attache;
export type Matiere = 'acier' | 'fonte' | 'cuir' | 'caoutchouc' | 'toile' | 'bois' | 'pierre';

export type Decor =
  | {
      type: 'banc';
      de: Triplet;
      a: Triplet;
      largeur?: number;
      dossier?: boolean;
      pourLesBras?: boolean;
      contre?: FaceDuBuste;
    }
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
  | { type: 'boudin'; membre: 'chevilles' | 'genoux'; devant: number }
  | { type: 'boudin'; membre: 'cuisses' }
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
  horsDuCoude?: number;
}

export type Amplitude = [tendu: number, plie: number];

export interface Souplesse {
  tourne?: number;
  penche?: number;
  contrepoids?: number;
  ouvre?: number;
  redresse?: number;
}

// WHY: une machine se règle à la taille de chacun : l'axe de ses leviers et la hauteur de ses poulies
// dépendent donc de la statue, comme les poses elles-mêmes.
export type SurLaStatue = (
  squelette: Squelette,
) => Pick<Geste, 'cles' | 'pivot' | 'ancre' | 'leviers' | 'decor'>;

export interface Geste {
  cles: Cle[];
  pourLaStatue?: SurLaStatue;
  continu?: boolean;
  porte?: Porte;
  contact?: Contact;
  exigence?: Exigence;
  coudesFixes?: Amplitude;
  coudesSurLaCuisse?: Cote[];
  souplesse?: Souplesse;
  ancre?: Triplet;
  ancreUnique?: boolean;
  sansColonne?: boolean;
  potence?: number;
  barreSousLesMains?: number;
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
