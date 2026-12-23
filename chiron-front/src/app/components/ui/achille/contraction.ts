import { Vector3 } from 'three';
import { Muscle } from '../../../shared/statue';
import { CorpsPose, Cote, Squelette, Triplet } from './pose';

const COURSE_NEGLIGEABLE = 0.025;
const CONTRACTION_ISOMETRIQUE = 0.65;

interface Attache {
  os: string;
  repere: string;
  ecart: Triplet;
}

type Faisceau = [origine: Attache, insertion: Attache];

const sur = (os: string, repere: string, x: number, y: number, z: number): Attache => ({
  os,
  repere,
  ecart: [x, y, z],
});

// WHY: un muscle gonfle parce qu'il se raccourcit à volume constant. Sa longueur se lit entre son
// origine et son insertion osseuses ; les écarts sont en mètres, pour le côté droit au repos.
const FAISCEAUX: Partial<Record<Muscle, Faisceau>> = {
  PECTORAUX: [
    sur('thorax', 'thorax', -0.02, 0.13, 0.1),
    sur('brasHaut', 'epaule', -0.04, -0.06, 0.02),
  ],
  DOS: [sur('lombes', 'lombes', -0.03, 0.05, -0.08), sur('brasHaut', 'epaule', -0.03, -0.05, 0.01)],
  EPAULES: [sur('thorax', 'epaule', 0.05, 0.06, 0), sur('brasHaut', 'epaule', -0.09, -0.08, 0)],
  TRAPEZES: [sur('cou', 'cou', 0, 0.04, -0.06), sur('clavicule', 'epaule', 0.02, 0.03, -0.03)],
  BICEPS: [
    sur('clavicule', 'epaule', 0, 0.03, 0.03),
    sur('avantHaut', 'coude', -0.03, -0.05, 0.02),
  ],
  TRICEPS: [
    sur('clavicule', 'epaule', 0.03, -0.02, -0.03),
    sur('avantHaut', 'coude', 0.01, 0.01, -0.035),
  ],
  AVANT_BRAS: [sur('brasBas', 'coude', 0, 0.05, 0.02), sur('avantBas', 'poignet', 0, 0, 0.02)],
  ABDOMINAUX: [sur('thorax', 'thorax', -0.03, 0, 0.12), sur('bassin', 'bassin', -0.02, -0.02, 0.1)],
  LOMBAIRES: [sur('thorax', 'thorax', -0.03, 0, -0.09), sur('bassin', 'bassin', -0.03, 0, -0.09)],
  FESSIERS: [
    sur('bassin', 'bassin', -0.05, 0.05, -0.1),
    sur('cuisseHaut', 'hanche', -0.04, -0.12, -0.03),
  ],
  QUADRICEPS: [sur('bassin', 'hanche', 0, 0.02, 0.05), sur('jambe', 'genou', 0, -0.05, 0.05)],
  ISCHIO_JAMBIERS: [
    sur('bassin', 'hanche', 0, -0.05, -0.07),
    sur('jambe', 'genou', 0, -0.05, -0.04),
  ],
  MOLLETS: [sur('cuisseBas', 'genou', 0, 0.02, -0.04), sur('pied', 'cheville', 0, -0.05, -0.05)],
  ADDUCTEURS: [
    sur('bassin', 'bassin', -0.01, -0.05, 0.02),
    sur('cuisseBas', 'genou', 0.03, 0.12, 0),
  ],
  ABDUCTEURS: [
    sur('bassin', 'bassin', -0.11, 0.07, 0),
    sur('cuisseHaut', 'hanche', -0.05, -0.04, 0),
  ],
};

const PAIRES = new Set(['thorax', 'lombes', 'cou', 'bassin']);

export class Contraction {
  private readonly bornes = new Map<string, { court: number; long: number }>();

  constructor(
    private readonly squelette: Squelette,
    private readonly muscles: Muscle[],
  ) {}

  mesurer(poses: CorpsPose[]): void {
    this.bornes.clear();
    for (const cote of ['D', 'G'] as const) {
      for (const muscle of this.muscles) {
        const longueurs = poses.map((pose) => this.longueur(muscle, cote, pose));
        this.bornes.set(muscle + cote, {
          court: Math.min(...longueurs),
          long: Math.max(...longueurs),
        });
      }
    }
  }

  contraction(muscle: Muscle, cote: Cote, pose: CorpsPose): number {
    const bornes = this.bornes.get(muscle + cote);
    if (!bornes || !FAISCEAUX[muscle]) return 0;
    const course = bornes.long - bornes.court;
    const part = Math.min(1, course / (bornes.long * COURSE_NEGLIGEABLE));
    const raccourci = course ? (bornes.long - this.longueur(muscle, cote, pose)) / course : 0;
    return raccourci * part + CONTRACTION_ISOMETRIQUE * (1 - part);
  }

  private longueur(muscle: Muscle, cote: Cote, pose: CorpsPose): number {
    const faisceau = FAISCEAUX[muscle];
    if (!faisceau) return 0;
    const [origine, insertion] = faisceau.map((attache) => this.placer(attache, cote, pose));
    return origine.distanceTo(insertion);
  }

  private placer({ os, repere, ecart }: Attache, cote: Cote, pose: CorpsPose): Vector3 {
    const signe = cote === 'G' ? -1 : 1;
    const impair = PAIRES.has(os);
    const { position, rotation } = pose.os.get(impair ? os : os + cote)!;
    const [x, y, z] = ecart;
    return this.squelette
      .auRepos(repere, PAIRES.has(repere) ? '' : cote)
      .add(new Vector3(x * signe, y, z))
      .sub(this.squelette.pivot(impair ? os : os + cote))
      .applyQuaternion(rotation)
      .add(position);
  }
}
