import { MathUtils, Vector3 } from 'three';
import type { Contours } from './contours';
import type { Bras, CorpsPose, Cote, Jambe, Pose, Squelette, Triplet } from './pose';

const COTES: Cote[] = ['G', 'D'];
const TASSEMENT = 0.012;
const NEGLIGEABLE = 0.003;
const REPRISES = 4;
const DU_COU_AU_FRONT = 0.2;
const DU_BASSIN_AU_FRONT = 0.65;
const NUQUE_RELEVEE = 25;
const MAIN_AU_SOL = 0.08;

const TRONC = ['bassin', 'lombes', 'cotes', 'thorax', 'hancheG', 'hancheD', 'claviculeG', 'claviculeD'];
const HAUT_DU_BRAS = ['brasHaut', 'brasBas', 'coude'];
const CUISSE = ['cuisseHaut', 'cuisseBas', 'genou'];
const TIBIA = ['jambe', 'cheville', 'pied', 'orteils'];
const PIED = ['cheville', 'pied', 'orteils'];

const duCote = (os: string[], cote: Cote) => os.map((nom) => nom + cote);

function profondeur(
  { os }: CorpsPose,
  noms: string[],
  { enveloppe }: Contours,
  squelette: Squelette,
): number {
  let plusBas = 0;
  const point = new Vector3();
  for (const nom of noms) {
    const place = os.get(nom);
    const pivot = squelette.pivot(nom);
    for (const lieu of (place && enveloppe[nom]) || []) {
      const { y } = point
        .set(...lieu)
        .sub(pivot)
        .applyQuaternion(place!.rotation);
      plusBas = Math.min(plusBas, y + place!.position.y);
    }
  }
  return Math.max(0, -plusBas - TASSEMENT);
}

function relever(membre: Triplet, longueur: number, hauteur: number): Triplet {
  const [x, y, z] = new Vector3(...membre).setLength(longueur).toArray();
  return [x, y + hauteur, z];
}

export function leverDuSol(poses: Pose[], squelette: Squelette): Pose[] {
  const { contours } = squelette;
  if (!contours) return poses;
  const sousLeSol = (posee: CorpsPose, noms: string[]) =>
    profondeur(posee, noms, contours, squelette);

  const leverLaJambe = (jambe: Jambe, posee: CorpsPose, cote: Cote): Jambe => {
    if (jambe.pied) {
      const enfonce = sousLeSol(posee, duCote(PIED, cote));
      const [x, y, z] = jambe.pied;
      return enfonce < NEGLIGEABLE ? jambe : { ...jambe, pied: [x, y + enfonce, z] };
    }
    if (jambe.avecLeBassin) return jambe;
    const cuisse = sousLeSol(posee, duCote(CUISSE, cote));
    const tibia = Math.max(0, sousLeSol(posee, duCote(TIBIA, cote)) - cuisse);
    if (Math.max(cuisse, tibia) < NEGLIGEABLE) return jambe;
    return {
      ...jambe,
      ...(jambe.cuisse && {
        cuisse: relever(jambe.cuisse, squelette.longueur('hanche', 'genou'), cuisse),
      }),
      ...(jambe.tibia && {
        tibia: relever(jambe.tibia, squelette.longueur('genou', 'cheville'), tibia),
      }),
    };
  };

  const leverLeCorps = (pose: Pose): Pose => {
    const posee = squelette.poser(pose);
    const tronc = sousLeSol(posee, [
      ...TRONC,
      ...COTES.flatMap((cote) => duCote(HAUT_DU_BRAS, cote)),
    ]);
    const tete = Math.max(0, sousLeSol(posee, ['tete', 'cou']) - tronc);
    const [x, y, z] = pose.bassin;
    const { penche = 0 } = pose;
    const jambe = leverLaJambe(pose.jambe, posee, 'G');
    const jambeDroite = pose.jambeDroite && leverLaJambe(pose.jambeDroite, posee, 'D');
    const jambesPosees = jambe === pose.jambe && jambeDroite === pose.jambeDroite;
    if (tronc < NEGLIGEABLE && tete < NEGLIGEABLE && jambesPosees) return pose;
    const nuque = Math.max(
      (pose.tete ?? 0) - MathUtils.radToDeg(tete / DU_COU_AU_FRONT),
      Math.min(pose.tete ?? 0, -NUQUE_RELEVEE),
    );
    const reste = tete - MathUtils.degToRad((pose.tete ?? 0) - nuque) * DU_COU_AU_FRONT;
    const suivre = (bras: Bras): Bras =>
      bras.main && !bras.avecLeBuste && !bras.fixe && bras.main[1] > MAIN_AU_SOL
        ? { ...bras, main: [bras.main[0], bras.main[1] + tronc, bras.main[2]] }
        : bras;
    return {
      ...pose,
      bassin: [x, y + tronc, z],
      bras: suivre(pose.bras),
      ...(pose.brasDroit && { brasDroit: suivre(pose.brasDroit) }),
      ...(tete > NEGLIGEABLE && {
        tete: nuque,
        penche:
          penche - Math.sign(penche) * MathUtils.radToDeg(Math.max(0, reste) / DU_BASSIN_AU_FRONT),
      }),
      jambe,
      ...(jambeDroite && { jambeDroite }),
    };
  };

  return poses.map((pose) => {
    let levee = pose;
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const suivante = leverLeCorps(levee);
      if (suivante === levee) break;
      levee = suivante;
    }
    return levee;
  });
}
