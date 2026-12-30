import { Vector3 } from 'three';
import type { Decor, Geste } from './geste';
import type { CorpsPose, Squelette, Triplet } from './pose';
import { Banc, DEMI_EPAISSEUR, Plan, planDe, TASSEMENT } from './sellerie';

const AU_DELA_DU_COUDE = 0.11;
const POITRINE_CONTRE_LE_COUSSIN = 0.008;

const enTriplet = (lieu: Vector3): Triplet => [0, lieu.y, lieu.z];

function lelongDuBras({ os }: CorpsPose): { epaule: Vector3; coude: Vector3; axe: Vector3 } {
  const auMilieu = (nom: string) => os.get(nom)!.position.clone().setX(0);
  const [epaule, coude] = [auMilieu('brasHautG'), auMilieu('avantHautG')];
  return { epaule, coude, axe: coude.clone().sub(epaule).normalize() };
}

function dessousDesBras(etats: CorpsPose[], normale: Vector3, squelette: Squelette): number {
  let plusBas = Infinity;
  for (const etat of etats) {
    squelette.parcourirLaPeau(etat, 'bras', (lieu) => {
      plusBas = Math.min(plusBas, lieu.dot(normale));
    });
  }
  return plusBas;
}

function devantDeLaPoitrine(
  etats: CorpsPose[],
  { normale, axe, demiLargeur }: Plan,
  dessus: number,
  squelette: Squelette,
): number {
  let devant = -Infinity;
  for (const etat of etats) {
    squelette.parcourirLaPeau(etat, 'haut', (lieu) => {
      const profondeur = dessus - lieu.dot(normale);
      if (profondeur < 0 || profondeur > 2 * DEMI_EPAISSEUR) return;
      if (Math.abs(lieu.x) < demiLargeur) devant = Math.max(devant, lieu.dot(axe));
    });
  }
  return devant;
}

function glisserSousLesBras(pupitre: Banc, etats: CorpsPose[], squelette: Squelette): Banc {
  const { coude, axe } = lelongDuBras(etats[0]);
  const plan = planDe({ ...pupitre, de: [0, 0, 0], a: enTriplet(axe) });
  const dessus = dessousDesBras(etats, plan.normale, squelette) + TASSEMENT.bras;
  const haut = devantDeLaPoitrine(etats, plan, dessus, squelette) - POITRINE_CONTRE_LE_COUSSIN;
  const bas = coude.dot(axe) + AU_DELA_DU_COUDE;
  const lieu = (long: number) =>
    enTriplet(
      plan.normale
        .clone()
        .multiplyScalar(dessus - DEMI_EPAISSEUR)
        .addScaledVector(axe, long),
    );
  return { ...pupitre, de: lieu(haut), a: lieu(bas) };
}

const estLePupitre = (objet: Decor): objet is Banc => objet.type === 'banc' && !!objet.pourLesBras;

const porteLePupitre = (objet: Decor, { de, a }: Banc): boolean =>
  objet.type === 'tige' &&
  Array.isArray(objet.de) &&
  objet.de[2] >= Math.min(de[2], a[2]) &&
  objet.de[2] <= Math.max(de[2], a[2]);

// WHY: au pupitre, tout le bras repose sur le coussin, de l'aisselle au coude : c'est lui qui empêche de
// tricher. En salle, on règle la hauteur du siège pour y arriver ; ici, c'est le coussin qui vient sous le bras.
export function reglerLePupitre(geste: Geste, squelette: Squelette): Geste {
  const pupitre = geste.decor?.find(estLePupitre);
  if (!pupitre || !squelette.aUnePeau) return geste;
  const etats = geste.cles.map(({ pose }) => squelette.poser(pose));
  const regle = glisserSousLesBras(pupitre, etats, squelette);
  const milieu = (axe: 1 | 2) => (regle.de[axe] + regle.a[axe]) / 2;
  return {
    ...geste,
    decor: geste.decor!.map((objet) => {
      if (objet === pupitre) return regle;
      if (objet.type !== 'tige' || !porteLePupitre(objet, pupitre)) return objet;
      return { ...objet, de: [0, milieu(1), milieu(2)], a: [0, 0, milieu(2)] };
    }),
  };
}
