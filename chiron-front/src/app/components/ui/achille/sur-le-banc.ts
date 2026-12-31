import { MathUtils, Vector3 } from 'three';
import { RAYON_DE_LA_BARRE } from './contours';
import {
  type Bras,
  type CorpsPose,
  type Jambe,
  type Pose,
  RACINE_DE_LA_CLAVICULE,
  type Squelette,
  type Triplet,
} from './pose';
import { DEMI_EPAISSEUR, Plan, TASSEMENT, toucher } from './sellerie';

export interface ReleveDuBanc {
  inclinaisonDuHautDuDos: number;
  extensionThoracique: number;
  extensionLombaireAuPlus: number;
  reculDesEpaules: number;
  omoplatesBasses: number;
  tibia: number;
  ecartDesPieds: number;
  priseEnCarrures: [usuelle: number, auPlus: number];
  coudeEnBasAuPlus: number;
  ouverture: [enBas: number, aMiCourse: number, enHaut: number];
  verrou: number;
  poignet: number;
}

const COUCHE = -90;
const DICHOTOMIE = 22;
const REPRISES = 4;
const COU_EN_ARRIERE_OU_EN_AVANT: [number, number] = [-45, 45];
const MENTON_RENTRE_AU_PLUS = 20;
const FINESSE_DE_LA_NUQUE = 9;
const ETAGE_DE_LA_NUQUE = 0.025;
const JOUR_SOUS_LA_NUQUE = 0.006;
const PENTE_AU_PLUS = 50;
const UN_DEGRE = 0.1;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const PAS_DU_COUDE = 1;
const MAIN_AU_PLUS = 0.12;
const CHEVILLE = 0.0735;
const PIED_VERS_L_EXTERIEUR = 10;

function chercher(
  ecart: (essai: number) => number,
  bas: number,
  haut: number,
  finesse = DICHOTOMIE,
): number {
  const croit = ecart(haut) > ecart(bas);
  for (let reprise = 0; reprise < finesse; reprise++) {
    const milieu = (bas + haut) / 2;
    if (ecart(milieu) > 0 === croit) haut = milieu;
    else bas = milieu;
  }
  return (bas + haut) / 2;
}

type Tronc = Omit<Pose, 'bras' | 'jambe'>;
type Nuque = Pick<Pose, 'tete' | 'menton'>;
const BRAS_AU_ZENITH: Bras = { bras: [0.05, 1, 0], avant: [0, 1, 0] };
const enPose = (tronc: Tronc, bras = BRAS_AU_ZENITH): Pose => ({
  ...tronc,
  bras,
  jambe: { cuisse: [0.2, -0.3, 1], tibia: [0, -1, 0] },
});

const serrerLesOmoplates = ({ reculDesEpaules }: ReleveDuBanc, squelette: Squelette): number => {
  const clavicule = squelette
    .auRepos('epaule', 'G')
    .distanceTo(new Vector3(...RACINE_DE_LA_CLAVICULE));
  return MathUtils.radToDeg(Math.asin(reculDesEpaules / clavicule));
};

// WHY: l'inclinaison relevée sur les athlètes est celle de la ligne qui va de la nuque au bas des côtes.
// Le dos thoracique est ouvert à fond, il ne reste donc qu'une inconnue, le creux lombaire : une seule
// valeur pose à la fois les fessiers et les omoplates sur le banc. Le pontage se calcule, il ne se règle
// pas. Si l'anatomie n'y suffit pas, c'est la poitrine qui monte un peu moins.
function faireLePont(
  releve: ReleveDuBanc,
  plan: Plan,
  squelette: Squelette,
  nuque: Nuque = {},
): { tronc: Tronc; inclinaison: number } {
  const { extensionThoracique, extensionLombaireAuPlus } = releve;
  const cambrer = (creux: number, inclinaison: number): Tronc => ({
    bassin: [0, plan.origine.y + 0.16, 0],
    penche: COUCHE - inclinaison + extensionThoracique + creux,
    dos: -creux,
    poitrine: -extensionThoracique,
    omoplates: serrerLesOmoplates(releve, squelette),
    haussement: -releve.omoplatesBasses,
    omoplatesCalees: true,
    ...nuque,
  });
  const vide = (tronc: Tronc, bloc: 'bassin' | 'haut') =>
    (toucher(squelette, squelette.poser(enPose(tronc)), plan, bloc)?.ecart ?? 0) + TASSEMENT[bloc];
  const deTrop = (tronc: Tronc) => vide(tronc, 'bassin') - vide(tronc, 'haut');
  const pente = (inclinaison: number) => {
    const { os } = squelette.poser(enPose(cambrer(0, inclinaison)));
    const dos = os.get('cotes')!.position.clone().sub(os.get('cou')!.position);
    return MathUtils.radToDeg(Math.atan2(dos.y, dos.z));
  };
  const voulue = chercher(
    (inclinaison) => pente(inclinaison) - releve.inclinaisonDuHautDuDos,
    0,
    PENTE_AU_PLUS,
  );
  const creux = chercher((essai) => deTrop(cambrer(essai, voulue)), 0, extensionLombaireAuPlus);
  const inclinaison =
    extensionLombaireAuPlus - creux > UN_DEGRE
      ? voulue
      : chercher((essai) => deTrop(cambrer(creux, essai)), 0, voulue);
  const cambre = cambrer(creux, inclinaison);
  const [x, y, z] = cambre.bassin;
  return { tronc: { ...cambre, bassin: [x, y - vide(cambre, 'haut'), z] }, inclinaison };
}

// WHY: la nuque et le haut du dos partagent leur peau : poser la tête soulève les trapèzes d'un rien. On
// refait donc le pont tête posée, et l'inverse, jusqu'à ce que les deux tiennent ensemble.
function coucher(releve: ReleveDuBanc, plan: Plan, squelette: Squelette): Tronc {
  let nuque: Nuque = {};
  let couche: Tronc | null = null;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const { tronc, inclinaison } = faireLePont(releve, plan, squelette, nuque);
    nuque = poserLaTete(tronc, inclinaison, plan, squelette);
    couche = { ...tronc, ...nuque };
  }
  return couche!;
}

// WHY: un cou garde son creux naturel, et la nuque flotterait. L'athlète rentre donc le menton : la tête
// bascule vers la poitrine, le cou recule d'autant et se plaque au banc sans s'allonger. Le crâne, lui, ne
// quitte jamais la sellerie.
function poserLaTete(tronc: Tronc, droite: number, plan: Plan, squelette: Squelette): Nuque {
  const enPosant = (nuque: Nuque) => squelette.poser(enPose({ ...tronc, ...nuque }));
  const surLeCrane = (tete: number): Nuque => {
    const vide = (menton: number) =>
      (toucher(squelette, enPosant({ tete, menton }), plan, 'tete')?.ecart ?? 0) + TASSEMENT.tete;
    return { tete, menton: chercher(vide, ...COU_EN_ARRIERE_OU_EN_AVANT, FINESSE_DE_LA_NUQUE) };
  };
  const flotte = (tete: number) =>
    creuxDeLaNuque(squelette, enPosant(surLeCrane(tete)), plan) - JOUR_SOUS_LA_NUQUE;
  if (flotte(droite) <= 0) return surLeCrane(droite);
  return surLeCrane(chercher(flotte, droite, droite + MENTON_RENTRE_AU_PLUS, FINESSE_DE_LA_NUQUE));
}

export function creuxDeLaNuque(squelette: Squelette, posee: CorpsPose, plan: Plan): number {
  const etages = new Map<number, number>();
  squelette.parcourirLaPeau(posee, 'nuque', (lieu, auRepos) => {
    const etage = Math.floor(auRepos.y / ETAGE_DE_LA_NUQUE);
    const hauteur = lieu.y - plan.origine.y - DEMI_EPAISSEUR;
    etages.set(etage, Math.min(etages.get(etage) ?? Infinity, hauteur));
  });
  return etages.size ? Math.max(...etages.values()) : 0;
}

function planterLesPieds(releve: ReleveDuBanc, tronc: Tronc, squelette: Squelette): Jambe {
  const hanche = squelette.poser(enPose(tronc)).os.get('cuisseHautG')!.position;
  const femur = squelette.longueur('hanche', 'genou');
  const tibia = squelette.longueur('genou', 'cheville');
  const angle = MathUtils.degToRad(releve.tibia);
  const ecart = releve.ecartDesPieds * squelette.auRepos('epaule', 'G').x;
  const genou = new Vector3(ecart, CHEVILLE + tibia * Math.cos(angle), 0);
  const cote = hanche.x - genou.x;
  genou.z = hanche.z + Math.sqrt(femur ** 2 - cote ** 2 - (hanche.y - genou.y) ** 2);
  const recul = genou.z - tibia * Math.sin(angle);
  const pli = genou.clone().sub(
    hanche
      .clone()
      .add(new Vector3(ecart, CHEVILLE, recul))
      .divideScalar(2),
  );
  return {
    pied: [ecart, 0, recul],
    ouverture: PIED_VERS_L_EXTERIEUR,
    genou: pli.normalize().toArray() as Triplet,
  };
}

// WHY: une barre descend jusqu'à ce que la peau l'arrête. On la fait donc glisser du haut du ventre au cou,
// et l'on retient la place où c'est le bas des pectoraux, et rien d'autre, qui la touche.
export function auBasDesPectoraux(
  squelette: Squelette,
  posee: CorpsPose,
): { hauteur: number; devant: number } | null {
  const { contours } = squelette;
  if (!contours) return null;
  const { basDesPectoraux, milieuDesPectoraux } = contours.jalons;
  const vise = MathUtils.lerp(basDesPectoraux, milieuDesPectoraux, 0.1);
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

const ouvertureDuBras = (u: Vector3) => MathUtils.radToDeg(Math.atan2(Math.abs(u.x), u.z));

const parTrois = ([bas, milieu, haut]: [number, number, number], part: number) =>
  part < 0.5 ? MathUtils.lerp(bas, milieu, part * 2) : MathUtils.lerp(milieu, haut, part * 2 - 1);

// WHY: main et épaule en place, le coude peut encore tourner autour de la ligne qui les joint. L'ouverture
// relevée sur les athlètes choisit sa place sur ce cercle, toujours sous la barre.
function placerLeCoude(
  epaule: Vector3,
  poignet: Vector3,
  [l1, l2]: [number, number],
  ouverture: number,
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
    const erreur = Math.abs(ouvertureDuBras(u) - ouverture);
    if (erreur < retenu.erreur) retenu = { erreur, cote };
  }
  return retenu.cote.toArray() as Triplet;
}

export type ALaBarre = (part: number, reculVersLEpaule: number) => Pose;

export function developperSurLeBanc(
  releve: ReleveDuBanc,
  plan: Plan,
  squelette: Squelette,
): ALaBarre {
  const tronc = coucher(releve, plan, squelette);
  const jambe = planterLesPieds(releve, tronc, squelette);
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const longueurs: [number, number] = [
    squelette.longueur('epaule', 'coude'),
    squelette.longueur('coude', 'poignet'),
  ];
  const poser = (main: Triplet, ouverture: number): Pose => {
    let pose: Pose = {
      ...tronc,
      jambe,
      bras: { main, coude: [0, -1, 0], prise: [-1, 0, 0], poignet: releve.poignet },
    };
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const { os, mains } = squelette.poser(pose);
      const coude = placerLeCoude(
        os.get('brasHautG')!.position,
        mains.G.poignet,
        longueurs,
        ouverture,
      );
      pose = { ...pose, bras: { ...pose.bras, coude } };
    }
    return pose;
  };
  const couche = squelette.poser(enPose({ ...tronc }));
  const epaule = couche.os.get('brasHautG')!.position;
  const contact = auBasDesPectoraux(squelette, couche) ?? {
    hauteur: epaule.y + 0.15,
    devant: epaule.z + 0.13,
  };
  const plier = (main: Triplet, ouverture: number) => {
    const { os, mains } = squelette.poser(poser(main, ouverture));
    const coude = os.get('avantHautG')!.position;
    const bras = coude.clone().sub(os.get('brasHautG')!.position);
    return MathUtils.radToDeg(bras.angleTo(mains.G.poignet.clone().sub(coude)));
  };
  // WHY: à prise égale, une poitrine moins épaisse plie davantage les coudes. On écarte alors les mains, sans
  // jamais dépasser la largeur au-delà de laquelle l'épaule souffre, pour rendre les avant-bras à la verticale.
  const [usuelle, auPlus] = releve.priseEnCarrures;
  const enBas = (carrures: number) =>
    plier([carrures * carrure, contact.hauteur, contact.devant], releve.ouverture[0]);
  const prise =
    carrure *
    (enBas(usuelle) <= releve.coudeEnBasAuPlus
      ? usuelle
      : chercher((essai) => enBas(essai) - releve.coudeEnBasAuPlus, usuelle, auPlus));
  const enHaut = chercher(
    (hauteur) => releve.verrou - plier([prise, hauteur, epaule.z], releve.ouverture[2]),
    epaule.y + (longueurs[0] + longueurs[1]) * 0.8,
    epaule.y + longueurs[0] + longueurs[1] + MAIN_AU_PLUS,
  );
  return (part, reculVersLEpaule) =>
    poser(
      [
        prise,
        MathUtils.lerp(contact.hauteur, enHaut, part),
        MathUtils.lerp(contact.devant, epaule.z, reculVersLEpaule),
      ],
      parTrois(releve.ouverture, part),
    );
}
