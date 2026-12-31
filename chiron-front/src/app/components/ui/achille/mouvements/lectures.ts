import { MathUtils, Vector3 } from 'three';
import { Image, enDegres, flexionDuCoude } from '../mesures';
import type { Lecture, Phase, Plage, Releve } from './releves';

type Repere = Pick<Releve, 'pente' | 'poussee'>;
type Lecteur = (image: Image, repere: Repere) => number;

const VERTICALE = 90;

export const lieuDeLOs = ({ posee }: Image, nom: string): Vector3 => posee.os.get(nom)!.position;

export const milieuDeLaCharge = ({ posee: { mains } }: Image): Vector3 =>
  mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);

const penteEntre = (de: Vector3, a: Vector3) => enDegres(Math.atan2(a.y - de.y, a.z - de.z));

const versLaCharge = ({ poussee = VERTICALE }: Repere): Vector3 => {
  const angle = MathUtils.degToRad(poussee);
  return new Vector3(0, Math.sin(angle), Math.cos(angle));
};

const leBras = (image: Image): Vector3 =>
  lieuDeLOs(image, 'avantHautG').clone().sub(lieuDeLOs(image, 'brasHautG')).normalize();

export const axeDuBuste = (image: Image): Vector3 =>
  lieuDeLOs(image, 'cou').clone().sub(lieuDeLOs(image, 'bassin')).setX(0).normalize();

const dansLeDossier = (image: Image, { pente = 0 }: Repere): Vector3 =>
  lieuDeLOs(image, 'avantHautG')
    .clone()
    .sub(lieuDeLOs(image, 'brasHautG'))
    .applyAxisAngle(new Vector3(1, 0, 0), MathUtils.degToRad(-pente))
    .normalize();

const dansLeBuste = (image: Image): Vector3 =>
  lieuDeLOs(image, 'avantHautG')
    .clone()
    .sub(lieuDeLOs(image, 'brasHautG'))
    .applyQuaternion(image.posee.os.get('thorax')!.rotation.clone().invert())
    .normalize();

const avantBras = (image: Image): Vector3 =>
  image.posee.mains.G.prise.clone().sub(lieuDeLOs(image, 'avantHautG'));

export const LIRE: Record<Lecture, Lecteur> = {
  hautDuDos: (image) => penteEntre(lieuDeLOs(image, 'cou'), lieuDeLOs(image, 'cotes')),
  cuisse: (image) => penteEntre(lieuDeLOs(image, 'cuisseHautG'), lieuDeLOs(image, 'jambeG')),
  tibia: (image) => {
    const os = lieuDeLOs(image, 'jambeG').clone().sub(image.posee.chevilles.G);
    return enDegres(Math.atan2(os.z, os.y));
  },
  ouvertureDuBras: (image, repere) => {
    const { x, z } = dansLeDossier(image, repere);
    return enDegres(Math.atan2(Math.abs(x), z));
  },
  leveeDuBras: (image, repere) => enDegres(Math.asin(dansLeDossier(image, repere).y)),
  flexionDuCoude: ({ posee }) => flexionDuCoude(posee, 'G'),
  avantBrasDeProfil: (image, { poussee = VERTICALE }) => {
    const { y, z } = avantBras(image);
    return enDegres(Math.atan2(y, z)) - poussee;
  },
  avantBrasDeFace: (image, repere) => {
    const os = avantBras(image);
    return enDegres(Math.atan2(-os.x, os.dot(versLaCharge(repere))));
  },
  elevationDuBras: (image) => enDegres(Math.acos(-dansLeBuste(image).y)),
  planDuBras: (image) => {
    const { x, z } = dansLeBuste(image);
    return enDegres(Math.atan2(z, x));
  },
  brasSurLHorizon: (image) => {
    const { y, z } = leBras(image);
    return enDegres(Math.atan2(y, Math.abs(z)));
  },
  ouvertureLeLongDuBuste: (image) => {
    const os = leBras(image);
    return enDegres(Math.atan2(Math.abs(os.x), -os.dot(axeDuBuste(image))));
  },
  hauteurDuBras: (image) => enDegres(Math.asin(leBras(image).y)),
  devantLesEpaules: (image) => {
    const { x, z } = leBras(image);
    return enDegres(Math.atan2(z, x));
  },
  avantBrasSurLHorizon: (image) => {
    const os = image.posee.mains.G.poignet.clone().sub(lieuDeLOs(image, 'avantHautG'));
    return enDegres(Math.asin(os.y / os.length()));
  },
  regard: ({ posee }) =>
    enDegres(Math.asin(new Vector3(0, 0, 1).applyQuaternion(posee.os.get('tete')!.rotation).y)),
  brasDeProfil: (image) => {
    const { y, z } = leBras(image);
    return enDegres(Math.atan2(z, -y));
  },
  avantBrasVuDeDessus: (image) => {
    const { x, z } = avantBras(image);
    return enDegres(Math.atan2(x, z));
  },
  ligneDuBuste: (image) => {
    const ligne = lieuDeLOs(image, 'cou').clone().sub(lieuDeLOs(image, 'bassin'));
    return enDegres(Math.atan2(-ligne.z, ligne.y));
  },
};

export const laPlusProche = (images: Image[], ecart: (image: Image) => number): Image =>
  images.reduce((retenue, image) =>
    Math.abs(ecart(image)) < Math.abs(ecart(retenue)) ? image : retenue,
  );

// WHY: selon l'exercice, une répétition commence en haut ou en bas. Le milieu relevé dans les études est
// celui de la montée : on le cherche entre deux images dont la seconde est plus haute que la première.
export function troisPhases(
  images: Image[],
  hauteur: (image: Image) => number,
): Record<Phase, Image> {
  const hauteurs = images.map(hauteur);
  const [auPlusBas, auPlusHaut] = [Math.min(...hauteurs), Math.max(...hauteurs)];
  const montee = images.filter((_, i) => hauteurs[(i + 1) % images.length] > hauteurs[i]);
  return {
    depart: images[hauteurs.indexOf(auPlusBas)],
    milieu: laPlusProche(montee, (image) => hauteur(image) - (auPlusBas + auPlusHaut) / 2),
    fin: images[hauteurs.indexOf(auPlusHaut)],
  };
}

export function ecartsAuReleve(
  { lectures, ...repere }: Releve,
  phases: Record<Phase, Image>,
): { ou: string; lu: number; ecart: number }[] {
  return Object.entries(lectures).flatMap(([lecture, plages]) =>
    (Object.entries(plages) as [Phase, Plage][]).map(([phase, [auMoins, auPlus]]) => {
      const lu = LIRE[lecture as Lecture](phases[phase], repere);
      const ecart = Math.max(auMoins - lu, lu - auPlus, 0);
      return { ou: `${lecture}, ${phase}`, lu, ecart };
    }),
  );
}
