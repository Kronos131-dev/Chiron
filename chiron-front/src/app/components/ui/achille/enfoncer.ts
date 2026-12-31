import { MathUtils, Vector3 } from 'three';
import type { AuFilDuGeste } from './developper';
import type { CorpsInstalle } from './lever-les-bras';
import { aEgaleDistance, surLArc } from './leviers';
import type { Bloc } from './peau-d-appui';
import type { Bras, Pose, Squelette, Triplet } from './pose';
import { epauleDe } from './reperes';
import { chercher } from './sur-le-banc';

// WHY: tout est lu dans les sources, en degrés depuis la verticale, de profil : le bras vers l'arrière,
// l'avant-bras vers l'avant.
interface DeProfil {
  brasEnArriere: number;
  avantBrasEnAvant: number;
}

export interface ReleveDuDipALaMachine {
  depart: DeProfil;
  fin: DeProfil;
}

const REPRISES = 4;
const DEMI_POIGNEE = 0.06;
const POING = 0.045;
const JUPE_ET_SHORT = 0.03;
const BRAS_OUVERT_AU_PLUS: [number, number] = [0, 30];
const A_COTE_DES_HANCHES: Bloc[] = ['bassin', 'jambes', 'flancs'];
const POUCES_DEVANT: Triplet = [0, 0, 1];

const triplet = (vecteur: Vector3) => vecteur.toArray() as Triplet;

// WHY: les poignées descendent de chaque côté du bassin. Les bras restent donc parallèles, ouverts juste assez
// pour que les poings passent à côté des hanches, et la machine tient les poignées sur l'arc de son levier.
export function enfoncerLesPoignees(
  releve: ReleveDuDipALaMachine,
  axeDessine: Triplet,
  { tronc, jambe }: CorpsInstalle,
  squelette: Squelette,
): { poser: AuFilDuGeste; pivot: Triplet } {
  const tenir = (bras: Bras): Pose => ({ ...tronc, jambe, bras: { ...bras, fixe: true } });
  const tendreVers = ({ brasEnArriere, avantBrasEnAvant }: DeProfil, ouverts: number): Pose => {
    const deCote = Math.sin(MathUtils.degToRad(ouverts));
    const versLeBas = (degres: number, sens: number): Triplet => {
      const angle = MathUtils.degToRad(degres);
      const reste = Math.sqrt(1 - deCote ** 2);
      return [deCote, -Math.cos(angle) * reste, sens * Math.sin(angle) * reste];
    };
    return tenir({
      bras: versLeBas(brasEnArriere, -1),
      avant: versLeBas(avantBrasEnAvant, 1),
      coude: [0, 0, -1],
      prise: POUCES_DEVANT,
    });
  };
  const prisesDe = (ouverts: number) =>
    [releve.depart, releve.fin].map((moment) => {
      const posee = squelette.poser(tendreVers(moment, ouverts));
      return { posee, prise: posee.mains.G.prise };
    });
  const jour = (ouverts: number): number => {
    const jours = prisesDe(ouverts).map(({ posee, prise }) => {
      let large = 0;
      for (const bloc of A_COTE_DES_HANCHES) {
        squelette.parcourirLaPeau(posee, bloc, ({ x, y, z }) => {
          if (Math.abs(y - prise.y) < POING && Math.abs(z - prise.z) < DEMI_POIGNEE + POING) {
            large = Math.max(large, Math.abs(x));
          }
        });
      }
      return prise.x - POING - JUPE_ET_SHORT - large;
    });
    return Math.min(...jours);
  };
  const ouverts = jour(0) >= 0 ? 0 : chercher(jour, ...BRAS_OUVERT_AU_PLUS, 9);
  const [depart, fin] = prisesDe(ouverts).map(({ prise }) => prise.clone());
  const large = Math.max(depart.x, fin.x);
  depart.setX(large);
  fin.setX(large);
  const axe = aEgaleDistance(new Vector3(...axeDessine), depart, fin);

  const pousser = (part: number): Pose => {
    const main = surLArc(axe, depart, fin, part);
    let epaule = epauleDe(squelette.poser(tendreVers(releve.depart, ouverts)));
    let pose = tendreVers(releve.depart, ouverts);
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const ligne = main.clone().sub(epaule).normalize();
      const versLArriere = new Vector3(0, ligne.z, -ligne.y).negate().normalize();
      if (versLArriere.z > 0) versLArriere.negate();
      pose = tenir({ main: triplet(main), coude: triplet(versLArriere), prise: POUCES_DEVANT });
      epaule = epauleDe(squelette.poser(pose));
    }
    return pose;
  };
  return { poser: pousser, pivot: triplet(axe) };
}
