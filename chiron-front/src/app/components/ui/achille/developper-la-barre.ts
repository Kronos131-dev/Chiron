import { MathUtils, Vector3 } from 'three';
import { type Jalon, RAYON_DE_LA_BARRE } from './contours';
import type { CorpsPose, Jambe, Pose, Squelette, Triplet } from './pose';
import { TASSEMENT } from './sellerie';
import { type ReleveDuCorps, type Sellerie, allonger, chercher, enPose } from './sur-le-banc';

export interface Endroit {
  du: Jalon;
  vers: Jalon;
  part: number;
}

export interface ReleveDeLaBarre {
  corps: ReleveDuCorps;
  priseEnCarrures: [usuelle: number, auPlus: number];
  coudeEnBasAuPlus: number;
  ouverture: [enBas: number, aMiCourse: number, enHaut: number];
  verrou: number;
  poignet: number;
  touche: Endroit;
  trajet: 'versLEpaule' | 'vertical';
  prise?: Triplet;
}

export const BAS_DES_PECTORAUX: Endroit = {
  du: 'basDesPectoraux',
  vers: 'milieuDesPectoraux',
  part: 0.1,
};

export const MILIEU_DES_PECTORAUX: Endroit = {
  du: 'milieuDesPectoraux',
  vers: 'hautDesPectoraux',
  part: 0,
};

const REPRISES = 4;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const PAS_DU_COUDE = 1;
const MAIN_AU_PLUS = 0.12;
const PAUMES_VERS_LES_PIEDS: Triplet = [-1, 0, 0];

export const niveauDe = (jalons: Record<Jalon, number>, { du, vers, part }: Endroit) =>
  MathUtils.lerp(jalons[du], jalons[vers], part);

interface Contact {
  hauteur: number;
  devant: number;
}

// WHY: une barre descend jusqu'à ce que la peau l'arrête. On la fait donc glisser du haut du ventre au cou,
// et l'on retient la place où c'est l'endroit voulu, et rien d'autre, qui la touche.
export function surLaPoitrine(
  squelette: Squelette,
  posee: CorpsPose,
  endroit: Endroit = BAS_DES_PECTORAUX,
): Contact | null {
  const { contours } = squelette;
  if (!contours) return null;
  const vise = niveauDe(contours.jalons, endroit);
  const peau: { lieu: Vector3; auRepos: number }[] = [];
  squelette.parcourirLaPeau(posee, 'poitrine', (lieu, auRepos) => {
    peau.push({ lieu: lieu.clone(), auRepos: auRepos.y });
  });
  const rayon = RAYON_DE_LA_BARRE - TASSEMENT.poitrine;
  const poser = (devant: number) => {
    let contact = { hauteur: -Infinity, auRepos: 0 };
    for (const { lieu, auRepos } of peau) {
      const ecart = lieu.z - devant;
      if (Math.abs(ecart) > rayon) continue;
      const hauteur = lieu.y + Math.sqrt(rayon ** 2 - ecart ** 2);
      if (hauteur > contact.hauteur) contact = { hauteur, auRepos };
    }
    return contact;
  };
  const lieux = peau
    .filter(({ auRepos }) => Math.abs(auRepos - vise) < 0.03)
    .map(({ lieu }) => lieu.z);
  let proche: { hauteur: number; devant: number; erreur: number } | null = null;
  for (let devant = Math.min(...lieux); devant <= Math.max(...lieux); devant += 0.002) {
    const { hauteur, auRepos } = poser(devant);
    const erreur = Math.abs(auRepos - vise);
    if (hauteur > 0 && (!proche || erreur < proche.erreur)) proche = { hauteur, devant, erreur };
  }
  return proche;
}

const ouvertureDuBras = (u: Vector3, versLaTete: Vector3) =>
  MathUtils.radToDeg(Math.atan2(u.x, -u.dot(versLaTete)));

const parTrois = ([bas, milieu, haut]: [number, number, number], part: number) =>
  part < 0.5 ? MathUtils.lerp(bas, milieu, part * 2) : MathUtils.lerp(milieu, haut, part * 2 - 1);

// WHY: main et épaule en place, le coude peut encore tourner autour de la ligne qui les joint. L'ouverture
// relevée sur les athlètes choisit sa place sur ce cercle, toujours sous la barre.
function placerLeCoude(
  epaule: Vector3,
  poignet: Vector3,
  [l1, l2]: [number, number],
  ouverture: number,
  versLaTete: Vector3,
): Triplet {
  const axe = poignet.clone().sub(epaule);
  const distance = Math.min(axe.length(), l1 + l2 - 1e-4);
  axe.normalize();
  const cosinus = (l1 ** 2 + distance ** 2 - l2 ** 2) / (2 * l1 * distance);
  const rayon = Math.sqrt(Math.max(0, 1 - cosinus ** 2));
  const bas = new Vector3(0, -1, 0).addScaledVector(axe, axe.y).normalize();
  let retenu = { erreur: Infinity, cote: bas };
  for (let tour = -90; tour <= 90; tour += PAS_DU_COUDE) {
    const cote = bas.clone().applyAxisAngle(axe, MathUtils.degToRad(tour));
    const u = axe.clone().multiplyScalar(cosinus).addScaledVector(cote, rayon);
    const erreur = Math.abs(ouvertureDuBras(u, versLaTete) - ouverture);
    if (erreur < retenu.erreur) retenu = { erreur, cote };
  }
  return retenu.cote.toArray() as Triplet;
}

export type ALaBarre = (part: number, reculVersLEpaule: number) => Pose;

export function developperLaBarre(
  releve: ReleveDeLaBarre,
  sellerie: Sellerie,
  squelette: Squelette,
  accrochees?: Jambe,
): ALaBarre {
  const { tronc, jambe } = allonger(releve.corps, sellerie, squelette, accrochees);
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const longueurs: [number, number] = [
    squelette.longueur('epaule', 'coude'),
    squelette.longueur('coude', 'poignet'),
  ];
  const { prise = PAUMES_VERS_LES_PIEDS } = releve;
  const poser = (main: Triplet, ouverture: number): Pose => {
    let pose: Pose = {
      ...tronc,
      jambe,
      bras: { main, coude: [0, -1, 0], prise, poignet: releve.poignet },
    };
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const { os, mains } = squelette.poser(pose);
      const coude = placerLeCoude(
        os.get('brasHautG')!.position,
        mains.G.poignet,
        longueurs,
        ouverture,
        sellerie.dossier.axe,
      );
      pose = { ...pose, bras: { ...pose.bras, coude } };
    }
    return pose;
  };
  const couche = squelette.poser(enPose(tronc));
  const epaule = couche.os.get('brasHautG')!.position;
  const [usuelle, auPlus] = releve.priseEnCarrures;
  const toucher = (posee: CorpsPose, sinon: Contact): Contact =>
    surLaPoitrine(squelette, posee, releve.touche) ?? sinon;
  // WHY: les bras qui se placent sous la barre font bouger la peau du haut de la poitrine. On cherche donc
  // le contact une première fois bras au repos, puis de nouveau avec les bras en place.
  const brasAuRepos = toucher(couche, { hauteur: epaule.y + 0.15, devant: epaule.z + 0.13 });
  const sousLaBarre = poser(
    [usuelle * carrure, brasAuRepos.hauteur, brasAuRepos.devant],
    releve.ouverture[0],
  );
  const contact = toucher(squelette.poser(sousLaBarre), brasAuRepos);
  const plier = (main: Triplet, ouverture: number) => {
    const { os, mains } = squelette.poser(poser(main, ouverture));
    const coude = os.get('avantHautG')!.position;
    const bras = coude.clone().sub(os.get('brasHautG')!.position);
    return MathUtils.radToDeg(bras.angleTo(mains.G.poignet.clone().sub(coude)));
  };
  // WHY: à prise égale, une poitrine moins épaisse plie davantage les coudes. On écarte alors les mains, sans
  // jamais dépasser la largeur au-delà de laquelle l'épaule souffre, pour rendre les avant-bras à la verticale.
  const enBas = (carrures: number) =>
    plier([carrures * carrure, contact.hauteur, contact.devant], releve.ouverture[0]);
  const large =
    carrure *
    (enBas(usuelle) <= releve.coudeEnBasAuPlus
      ? usuelle
      : chercher((essai) => enBas(essai) - releve.coudeEnBasAuPlus, usuelle, auPlus));
  const arrivee = releve.trajet === 'vertical' ? contact.devant : epaule.z;
  const enHaut = chercher(
    (hauteur) => releve.verrou - plier([large, hauteur, arrivee], releve.ouverture[2]),
    epaule.y + (longueurs[0] + longueurs[1]) * 0.8,
    epaule.y + longueurs[0] + longueurs[1] + MAIN_AU_PLUS,
  );
  return (part, reculVersLEpaule) =>
    poser(
      [
        large,
        MathUtils.lerp(contact.hauteur, enHaut, part),
        MathUtils.lerp(contact.devant, arrivee, reculVersLEpaule),
      ],
      parTrois(releve.ouverture, part),
    );
}
