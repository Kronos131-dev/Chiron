import { MathUtils, Vector3 } from 'three';
import type { Decor, Geste } from './geste';
import type { Bloc } from './peau-d-appui';
import type { CorpsPose, Squelette, Triplet } from './pose';
import { Banc, DEMI_EPAISSEUR, Plan, planDe, TASSEMENT } from './sellerie';

const AU_DELA_DU_COUDE = 0.11;
const SOUS_L_AISSELLE = 0.45;
const DEMI_BRAS = 0.085;
const BUSTE: Bloc[] = ['haut', 'poitrine'];
const POITRINE_CONTRE_LE_COUSSIN = 0.008;

type Bande = [dedans: number, dehors: number];

const enTriplet = (lieu: Vector3): Triplet => [0, lieu.y, lieu.z];

function lelongDuBras({ os }: CorpsPose): { epaule: Vector3; coude: Vector3; axe: Vector3 } {
  const auMilieu = (nom: string) => os.get(nom)!.position.clone().setX(0);
  const [epaule, coude] = [auMilieu('brasHautG'), auMilieu('avantHautG')];
  return { epaule, coude, axe: coude.clone().sub(epaule).normalize() };
}

const sousLAisselle = (etat: CorpsPose): number => {
  const { epaule, coude, axe } = lelongDuBras(etat);
  return MathUtils.lerp(epaule.dot(axe), coude.dot(axe), SOUS_L_AISSELLE);
};

// WHY: le pli de l'aisselle descend bien plus bas que le triceps. Mesuré avec lui, le coussin resterait à
// quatre centimètres des bras : il ne doit chercher que ce qui se pose dessus.
function dessousDesBras(etats: CorpsPose[], normale: Vector3, squelette: Squelette): number {
  let plusBas = Infinity;
  for (const etat of etats) {
    const { axe } = lelongDuBras(etat);
    const aisselle = sousLAisselle(etat);
    squelette.parcourirLaPeau(etat, 'bras', (lieu) => {
      if (lieu.dot(axe) < aisselle) return;
      plusBas = Math.min(plusBas, lieu.dot(normale));
    });
  }
  return plusBas;
}

function devantDeLaPoitrine(
  etats: CorpsPose[],
  { normale, axe }: Plan,
  dessus: number,
  [dedans, dehors]: Bande,
  squelette: Squelette,
): number {
  let devant = -Infinity;
  for (const etat of etats) {
    for (const bloc of BUSTE) {
      squelette.parcourirLaPeau(etat, bloc, (lieu) => {
        const profondeur = dessus - lieu.dot(normale);
        if (profondeur < 0 || profondeur > 2 * DEMI_EPAISSEUR) return;
        const deCote = Math.abs(lieu.x);
        if (deCote > dedans && deCote < dehors) devant = Math.max(devant, lieu.dot(axe));
      });
    }
  }
  return devant;
}

// WHY: devant un torse large, un coussin droit s'arrête à la poitrine et ne porte plus que le coude. En salle il
// est échancré : le milieu reçoit la poitrine et, de chaque côté, un bord remonte sous le bras jusqu'à l'aisselle.
function glisserSousLesBras(pupitre: Banc, etats: CorpsPose[], squelette: Squelette): Banc[] {
  const { coude, axe } = lelongDuBras(etats[0]);
  const duCoude = Math.abs(etats[0].os.get('avantHautG')!.position.x);
  const plan = planDe({ ...pupitre, de: [0, 0, 0], a: enTriplet(axe) });
  const dessus = dessousDesBras(etats, plan.normale, squelette) + TASSEMENT.bras;
  const bas = coude.dot(axe) + AU_DELA_DU_COUDE;
  const lieu = (long: number, x: number): Triplet => {
    const { y, z } = plan.normale
      .clone()
      .multiplyScalar(dessus - DEMI_EPAISSEUR)
      .addScaledVector(axe, long);
    return [x, y, z];
  };
  const [dedans, dehors] = [duCoude - DEMI_BRAS, duCoude + DEMI_BRAS];
  const poser = (bande: Bande, milieu: number, largeur: number): Banc => {
    const poitrine = devantDeLaPoitrine(etats, plan, dessus, bande, squelette);
    const haut = Math.max(poitrine, sousLAisselle(etats[0])) - POITRINE_CONTRE_LE_COUSSIN;
    return { ...pupitre, largeur, de: lieu(haut, milieu), a: lieu(bas, milieu) };
  };
  return [
    poser([0, dedans], 0, 2 * dedans),
    ...[1, -1].map((cote) => poser([dedans, dehors], cote * duCoude, 2 * DEMI_BRAS)),
  ];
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
  const [centre, ...bords] = glisserSousLesBras(pupitre, etats, squelette);
  const milieu = (axe: 1 | 2) => (centre.de[axe] + centre.a[axe]) / 2;
  return {
    ...geste,
    decor: geste.decor!.flatMap((objet) => {
      if (objet === pupitre) return [centre, ...bords];
      if (objet.type !== 'tige' || !porteLePupitre(objet, pupitre)) return objet;
      return { ...objet, de: [0, milieu(1), milieu(2)], a: [0, 0, milieu(2)] };
    }),
  };
}
