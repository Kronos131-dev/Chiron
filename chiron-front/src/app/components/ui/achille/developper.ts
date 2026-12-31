import { MathUtils, Vector3 } from 'three';
import { type Endroit, niveauDe } from './developper-la-barre';
import type { Bras, Jambe, Pose, Squelette, Triplet } from './pose';
import { TASSEMENT, versLeDessus } from './sellerie';
import {
  type CorpsAllonge,
  type ReleveDuCorps,
  type Sellerie,
  allonger,
  chercher,
  enPose,
} from './sur-le-banc';

// WHY: un haltère de musculation montre deux têtes de part et d'autre de la main. Ces cotes sont celles que
// dessinent les agrès : c'est la tête, et non la main, qui vient toucher la poitrine.
export const TETE_D_HALTERE = { rayon: 0.056, demiLongueur: 0.0375, ecartDeLaMain: 0.1 };

export interface ReleveDuDeveloppe {
  corps: ReleveDuCorps;
  ouverture: number;
  poussee: number;
  verrou: number;
  poignet: number;
  hauteurDesMains: Endroit;
  avantBrasRentre?: number;
}

export interface ReleveDeLEcarte {
  corps: ReleveDuCorps;
  coude: number;
  jourEntreLesCharges: number;
  demiCharge: number;
}

export type AuFilDuGeste = (part: number) => Pose;

const REPRISES = 4;
const AUTOUR_DU_JALON = 0.015;
const DE_COTE = new Vector3(1, 0, 0);
const AVANT_BRAS_PENCHE_AU_PLUS = 20;
const CROISEES_AU_PLUS = 40;
const CREUX_AU_PLUS = 56;
const PAS_DE_LA_DESCENTE = 4;

interface Repere {
  versLaTete: Vector3;
  versLeHaut: Vector3;
}

const repereDe = ({ dossier }: Sellerie): Repere => ({
  versLaTete: dossier.axe.clone(),
  versLeHaut: versLeDessus(dossier).normale.clone(),
});

const poussant = (degres: number) => {
  const angle = MathUtils.degToRad(degres);
  return new Vector3(0, Math.sin(angle), Math.cos(angle));
};

// WHY: au bas du développé, les poignées s'arrêtent au niveau du devant de la poitrine : plus profond,
// l'épaule partirait en avant de l'omoplate.
export function devantDeLaPoitrine(
  squelette: Squelette,
  pose: Pose,
  versLeHaut: Vector3,
  endroit: Endroit,
): Vector3 | null {
  if (!squelette.contours) return null;
  const vise = niveauDe(squelette.contours.jalons, endroit);
  let devant: Vector3 | null = null;
  squelette.parcourirLaPeau(squelette.poser(pose), 'poitrine', (lieu, auRepos) => {
    if (Math.abs(auRepos.y - vise) > AUTOUR_DU_JALON) return;
    if (!devant || lieu.dot(versLeHaut) > devant.dot(versLeHaut)) devant = lieu.clone();
  });
  return devant;
}

const horsDeLaTete = (point: Vector3, centre: Vector3, axe: Vector3): number => {
  const { rayon, demiLongueur } = TETE_D_HALTERE;
  const depuis = point.clone().sub(centre);
  const long = depuis.dot(axe);
  const autour = depuis.addScaledVector(axe, -long).length() - rayon;
  const auBout = Math.abs(long) - demiLongueur;
  return autour > 0 && auBout > 0 ? Math.hypot(autour, auBout) : Math.max(autour, auBout);
};

export function jourSousLHaltere(squelette: Squelette, pose: Pose): number {
  const posee = squelette.poser(pose);
  const { prise, axe } = posee.mains.G;
  const centres = [-1, 1].map((cote) =>
    prise.clone().addScaledVector(axe, cote * TETE_D_HALTERE.ecartDeLaMain),
  );
  let jour = Infinity;
  squelette.parcourirLaPeau(posee, 'flancs', (lieu) => {
    for (const centre of centres) jour = Math.min(jour, horsDeLaTete(lieu, centre, axe));
  });
  return jour;
}

// WHY: la tête d'haltère frôle la poitrine, puis s'en éloigne si l'on descend encore. On descend donc pas à
// pas jusqu'au premier contact, au lieu de chercher entre deux extrêmes qui l'enjamberaient.
function premierContact(jour: (degres: number) => number): number {
  let creux = 0;
  while (creux < CREUX_AU_PLUS && jour(creux + PAS_DE_LA_DESCENTE) > 0) creux += PAS_DE_LA_DESCENTE;
  return chercher(jour, creux, creux + PAS_DE_LA_DESCENTE, 6);
}

// WHY: une charge libre ne pousse que dans l'axe de l'avant-bras. L'avant-bras garde donc la direction de la
// poussée du bas jusqu'en haut, à quelques degrés près quand une poignée se règle sur la poitrine, et c'est le bras qui tourne : de l'ouverture lue dans les sources, coude sous
// l'épaule, jusqu'à l'alignement complet. Les mains se rapprochent d'elles-mêmes, comme sur un athlète.
export function developper(
  releve: ReleveDuDeveloppe,
  sellerie: Sellerie,
  squelette: Squelette,
  accrochees?: Jambe,
): AuFilDuGeste {
  const corps = allonger(releve.corps, sellerie, squelette, accrochees);
  const repere = repereDe(sellerie);
  const { versLaTete, versLeHaut } = repere;
  const pousse = poussant(releve.poussee);
  const epaule = squelette.poser(enPose(corps.tronc)).os.get('brasHautG')!.position;
  const l1 = squelette.longueur('epaule', 'coude');
  const l2 = squelette.longueur('coude', 'poignet');
  const angle = MathUtils.degToRad(releve.ouverture);
  const dehors = DE_COTE.clone()
    .multiplyScalar(Math.sin(angle))
    .addScaledVector(versLaTete, -Math.cos(angle));
  let versLaPrise = new Vector3();
  const poserLes = (bras: Vector3, avant: Vector3): Pose => {
    const coude = epaule.clone().addScaledVector(bras, l1);
    let pose = enPose(corps.tronc);
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const main = coude.clone().addScaledVector(avant, l2).add(versLaPrise);
      const milieu = epaule.clone().add(main).divideScalar(2);
      pose = {
        ...corps.tronc,
        jambe: corps.jambe,
        bras: {
          main: main.toArray() as Triplet,
          coude: coude.clone().sub(milieu).normalize().toArray() as Triplet,
          prise: [-1, 0, 0],
          poignet: releve.poignet,
        },
      };
      const { mains } = squelette.poser(pose);
      versLaPrise = mains.G.prise.clone().sub(mains.G.poignet);
    }
    return pose;
  };
  const enProfondeur = (creux: number) =>
    dehors.clone().multiplyScalar(Math.cos(creux)).addScaledVector(versLeHaut, -Math.sin(creux));
  const versLaTeteDeCote = pousse.clone().applyAxisAngle(DE_COTE, -Math.PI / 2);
  const rentrer = new Vector3().crossVectors(DE_COTE, pousse);
  const pencher = (deProfil: number, deFace: number) =>
    pousse
      .clone()
      .applyAxisAngle(rentrer, MathUtils.degToRad(deFace))
      .applyAxisAngle(DE_COTE, -MathUtils.degToRad(deProfil));
  const rentre = releve.avantBrasRentre ?? 0;
  const devant = devantDeLaPoitrine(
    squelette,
    enPose(corps.tronc),
    versLeHaut,
    releve.hauteurDesMains,
  );
  const jour = (pose: Pose) => {
    if (rentre) return jourSousLHaltere(squelette, pose) + TASSEMENT.flancs;
    const niveau = devant?.dot(versLeHaut) ?? epaule.dot(versLeHaut) + l2 / 2;
    return squelette.poser(pose).mains.G.prise.dot(versLeHaut) - niveau;
  };
  const auPlusBas = (deProfil: number) => {
    const creux = premierContact((degres) =>
      jour(poserLes(enProfondeur(MathUtils.degToRad(degres)), pencher(deProfil, rentre))),
    );
    return enProfondeur(MathUtils.degToRad(creux));
  };
  const audessusDuNiveau = (deProfil: number) => {
    const pose = poserLes(auPlusBas(deProfil), pencher(deProfil, rentre));
    return squelette.poser(pose).mains.G.prise.sub(devant!).dot(versLaTeteDeCote);
  };
  const penche =
    rentre || !devant
      ? 0
      : chercher(audessusDuNiveau, -AVANT_BRAS_PENCHE_AU_PLUS, AVANT_BRAS_PENCHE_AU_PLUS, 7);
  const enBas = auPlusBas(penche);
  const plan = enBas.clone().addScaledVector(pousse, -enBas.dot(pousse)).normalize();
  const monteeEnBas = enBas.dot(pousse);
  const monteeEnHaut = Math.cos(MathUtils.degToRad(releve.verrou));
  return (part) => {
    const montee = MathUtils.lerp(monteeEnBas, monteeEnHaut, part);
    const bras = plan
      .clone()
      .multiplyScalar(Math.sqrt(1 - montee ** 2))
      .addScaledVector(pousse, montee);
    return poserLes(bras, pencher(penche * (1 - part), rentre * (1 - part)));
  };
}

// WHY: à l'écarté, le bras est une arche rigide : le coude garde le même angle et seule l'épaule tourne,
// autour de l'axe du corps. L'arche s'ouvre jusqu'à l'horizontale et se ferme quand les charges se frôlent.
export function ecarter(
  releve: ReleveDeLEcarte,
  sellerie: Sellerie,
  squelette: Squelette,
): AuFilDuGeste {
  const corps = allonger(releve.corps, sellerie, squelette);
  const { versLaTete, versLeHaut } = repereDe(sellerie);
  const enArche = (degres: number) => {
    const angle = MathUtils.degToRad(degres);
    return DE_COTE.clone()
      .multiplyScalar(Math.cos(angle))
      .addScaledVector(versLeHaut, Math.sin(angle));
  };
  const poser = (leve: number): Pose => {
    const bras: Bras = {
      bras: enArche(leve).toArray() as Triplet,
      avant: enArche(leve + releve.coude).toArray() as Triplet,
      coude: enArche(leve - 90).toArray() as Triplet,
      prise: versLaTete.toArray() as Triplet,
    };
    return { ...corps.tronc, jambe: corps.jambe, bras };
  };
  const jour = (leve: number) =>
    squelette.poser(poser(leve)).mains.G.prise.x -
    releve.demiCharge -
    releve.jourEntreLesCharges / 2;
  const ferme = chercher(jour, 60, 90 + CROISEES_AU_PLUS, 14);
  return (part) => poser(part * ferme);
}
