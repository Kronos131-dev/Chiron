import { MathUtils, Vector3 } from 'three';
import { resoudre } from './mouvements/appuis';
import type { Bras, CorpsPose, Cote, Pose, Squelette } from './pose';
import { dresserLesVolumes } from './volumes';

const PRES_DU_GENOU = 0.8;
const EPAISSEUR_DU_TRICEPS = 0.034;
const ENROULEMENT = { min: -26, max: 42 };
const PART_DU_DOS = 0.45;
// WHY: une main qui vise une barre trop basse entraîne l'épaule avec elle. Le buste se règle donc bras pendants,
// comme il sera une fois le coude calé, sinon il croit toucher et s'arrête dix centimètres trop haut.
const BRAS_PENDANTS: Bras = { bras: [0, -1, 0.1], avant: [0, -1, 0.1] };

export interface Calage {
  poses: Pose[];
  bras: Partial<Record<Cote, Vector3>>;
}

const signeDe = (cote: Cote) => (cote === 'G' ? 1 : -1);

function interieurDeLaCuisse(posee: CorpsPose, cote: Cote, squelette: Squelette): Vector3 {
  const hanche = posee.os.get(`cuisseHaut${cote}`)!.position;
  const genou = posee.os.get(`jambe${cote}`)!.position;
  const axe = genou.clone().sub(hanche);
  const longueur = axe.length();
  axe.normalize();
  const muscles = squelette.volumes.filter(({ os }) => os === `cuisseBas${cote}`);
  const tranches = dresserLesVolumes(muscles, posee.os, (nom) => squelette.pivot(nom));
  const part = (lieu: Vector3) => lieu.clone().sub(hanche).dot(axe) / longueur;
  const { de, a, rayons } = tranches.find((tranche) => part(tranche.a) > PRES_DU_GENOU)!;
  const avancee = MathUtils.mapLinear(PRES_DU_GENOU, part(de), part(a), 0, 1);
  const dedans = new Vector3(-0.72 * signeDe(cote), 0.65, 0.2);
  dedans.addScaledVector(axe, -dedans.dot(axe)).normalize();
  const rayon = MathUtils.lerp(...rayons, avancee) + EPAISSEUR_DU_TRICEPS;
  return de.clone().lerp(a, avancee).addScaledVector(dedans, rayon);
}

// WHY: au curl concentré, l'arrière du bras se cale contre l'intérieur de la cuisse : c'est cet appui qui
// empêche l'épaule d'aider. Deux statues n'ont ni le même bras ni la même cuisse ; le buste de chacune se
// penche et s'arrondit donc jusqu'à ce que son coude arrive sur l'appui.
export function seCalerSurLesCuisses(poses: Pose[], cotes: Cote[], squelette: Squelette): Calage {
  const bras = squelette.longueur('epaule', 'coude');
  const versLAppui = (posee: CorpsPose, cote: Cote) =>
    interieurDeLaCuisse(posee, cote, squelette).sub(posee.os.get(`brasHaut${cote}`)!.position);
  const enrouler = (pose: Pose, angle: number): Pose => ({
    ...pose,
    penche: (pose.penche ?? 0) + angle * (1 - PART_DU_DOS),
    dos: (pose.dos ?? 0) + angle * PART_DU_DOS,
  });
  const poserBrasPendants = (pose: Pose) =>
    squelette.poser({
      ...pose,
      bras: cotes.includes('G') ? BRAS_PENDANTS : pose.bras,
      ...(pose.brasDroit && {
        brasDroit: cotes.includes('D') ? BRAS_PENDANTS : pose.brasDroit,
      }),
    });
  const manque = (angle: number) => {
    const posee = poserBrasPendants(enrouler(poses[0], angle));
    const distances = cotes.map((cote) => versLAppui(posee, cote).length());
    return distances.reduce((somme, distance) => somme + distance, 0) / cotes.length - bras;
  };
  const angle = resoudre(manque, ENROULEMENT.min, ENROULEMENT.max);
  const calees = poses.map((pose) => enrouler(pose, angle));
  const posee = poserBrasPendants(calees[0]);
  const auBuste = posee.os.get('thorax')!.rotation.clone().invert();
  return {
    poses: calees,
    bras: Object.fromEntries(
      cotes.map((cote) => {
        const direction = versLAppui(posee, cote).normalize().applyQuaternion(auBuste);
        return [cote, direction.setX(direction.x * signeDe(cote))];
      }),
    ),
  };
}
