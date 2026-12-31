import { MathUtils, Vector3 } from 'three';
import {
  type Bras,
  type CorpsPose,
  type Jambe,
  type Pose,
  RACINE_DE_LA_CLAVICULE,
  type Squelette,
  type Triplet,
} from './pose';
import { DEMI_EPAISSEUR, Plan, TASSEMENT, toucher, versLeDessus } from './sellerie';

export interface ReleveDuCorps {
  inclinaisonDuHautDuDos: number;
  extensionThoracique: number;
  extensionLombaireAuPlus: number;
  reculDesEpaules: number;
  omoplatesBasses: number;
  tibia: number;
  ecartDesPieds: number;
}

export interface Sellerie {
  dossier: Plan;
  assise?: Plan;
}

export interface CorpsAllonge {
  tronc: Tronc;
  jambe: Jambe;
}

const DICHOTOMIE = 13;
const EPAISSEUR_DU_BASSIN = 0.16;
const REPRISES = 4;
const COU_EN_ARRIERE_OU_EN_AVANT: [number, number] = [-45, 45];
const MENTON_RENTRE_AU_PLUS = 20;
const FINESSE_DE_LA_NUQUE = 9;
const ETAGE_DE_LA_NUQUE = 0.025;
const JOUR_SOUS_LA_NUQUE = 0.006;
const PENTE_AU_PLUS = 50;
const PENTES_POSSIBLES: [number, number] = [-20, 50];
const VERS_LES_PIEDS = new Vector3(0, 0, 1);
const UN_DEGRE = 0.1;
const CHEVILLE = 0.0735;
const PIED_VERS_L_EXTERIEUR = 10;

export function chercher(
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

export type Tronc = Omit<Pose, 'bras' | 'jambe'>;
export type Nuque = Pick<Pose, 'tete' | 'menton'>;
const BRAS_AU_ZENITH: Bras = { bras: [0.05, 1, 0], avant: [0, 1, 0] };
const JAMBES_EN_ATTENTE: Jambe = { cuisse: [0.2, -0.3, 1], tibia: [0, -1, 0] };
export const enPose = (tronc: Tronc, jambe = JAMBES_EN_ATTENTE): Pose => ({
  ...tronc,
  bras: BRAS_AU_ZENITH,
  jambe,
});

export const serrerLesOmoplates = (reculDesEpaules: number, squelette: Squelette): number => {
  const clavicule = squelette
    .auRepos('epaule', 'G')
    .distanceTo(new Vector3(...RACINE_DE_LA_CLAVICULE));
  return MathUtils.radToDeg(Math.asin(reculDesEpaules / clavicule));
};

const penteDe = ({ axe }: Plan) => MathUtils.radToDeg(Math.atan2(axe.y, -axe.z));

// WHY: deux appuis dont on connaît la normale fixent le déplacement dans le plan sagittal : on résout les
// deux équations d'un coup au lieu de pousser le corps d'un côté puis de l'autre.
function rejoindre(a: Vector3, versA: number, b: Vector3, versB: number): [y: number, z: number] {
  const determinant = a.y * b.z - a.z * b.y;
  return [(versA * b.z - versB * a.z) / determinant, (versB * a.y - versA * b.y) / determinant];
}

// WHY: l'inclinaison relevée sur les athlètes est celle de la ligne qui va de la nuque au bas des côtes.
// Le dos thoracique est ouvert à fond, il ne reste donc qu'une inconnue, le creux lombaire : une seule
// valeur pose à la fois les fessiers et les omoplates sur le banc. Le pontage se calcule, il ne se règle
// pas. Si l'anatomie n'y suffit pas, c'est la poitrine qui monte un peu moins.
function faireLePont(
  releve: ReleveDuCorps,
  { dossier, assise }: Sellerie,
  squelette: Squelette,
  avant: Pick<Tronc, 'bassin' | 'tete' | 'menton'>,
  jambe?: Jambe,
): { tronc: Tronc; inclinaison: number } {
  const { extensionThoracique, extensionLombaireAuPlus } = releve;
  const { bassin: lieu, tete, menton } = avant;
  const cambrer = (creux: number, inclinaison: number): Tronc => ({
    bassin: lieu,
    penche: penteDe(dossier) - 90 - inclinaison + extensionThoracique + creux,
    dos: -creux,
    poitrine: -extensionThoracique,
    omoplates: serrerLesOmoplates(releve.reculDesEpaules, squelette),
    haussement: -releve.omoplatesBasses,
    omoplatesCalees: true,
    tete,
    menton,
  });
  const vide = (tronc: Tronc, bloc: 'bassin' | 'haut', plan = dossier) =>
    (toucher(squelette, squelette.poser(enPose(tronc, jambe)), plan, bloc)?.ecart ?? 0) +
    TASSEMENT[bloc];
  const deTrop = (tronc: Tronc) => vide(tronc, 'bassin') - vide(tronc, 'haut');
  const pente = (inclinaison: number) => {
    const { os } = squelette.poser(enPose(cambrer(0, inclinaison)));
    const dos = os.get('cotes')!.position.clone().sub(os.get('cou')!.position);
    return MathUtils.radToDeg(Math.atan2(dos.dot(dossier.normale), -dos.dot(dossier.axe)));
  };
  const voulue = chercher(
    (inclinaison) => pente(inclinaison) - releve.inclinaisonDuHautDuDos,
    0,
    PENTE_AU_PLUS,
  );
  const creux = chercher((essai) => deTrop(cambrer(essai, voulue)), 0, extensionLombaireAuPlus);
  const alAise = creux > UN_DEGRE && extensionLombaireAuPlus - creux > UN_DEGRE;
  const inclinaison = alAise
    ? voulue
    : chercher((essai) => deTrop(cambrer(creux, essai)), ...PENTES_POSSIBLES);
  const cambre = cambrer(creux, inclinaison);
  const versLeDossier = -vide(cambre, 'haut');
  const [appui, versLAppui] = assise
    ? [assise.normale, -vide(cambre, 'bassin', assise)]
    : [VERS_LES_PIEDS, -lieu[2]];
  const [haut, devant] = rejoindre(dossier.normale, versLeDossier, appui, versLAppui);
  const [x, y, z] = lieu;
  return { tronc: { ...cambre, bassin: [x, y + haut, z + devant] }, inclinaison };
}

// WHY: la nuque et le haut du dos partagent leur peau : poser la tête soulève les trapèzes d'un rien. On
// refait donc le pont tête posée, et l'inverse, jusqu'à ce que les deux tiennent ensemble. Les fessiers
// suivent de même les cuisses : le pont se refait jambes en place.
export function allonger(
  releve: ReleveDuCorps,
  { dossier, assise }: Sellerie,
  squelette: Squelette,
  accrochees?: Jambe,
  tenirLaTete = poserLaTete,
): CorpsAllonge {
  const sellerie = {
    dossier: versLeDessus(dossier),
    ...(assise && { assise: versLeDessus(assise) }),
  };
  let allonge: Tronc = { bassin: [0, dossier.origine.y + EPAISSEUR_DU_BASSIN, 0] };
  let jambe = accrochees;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const { tronc, inclinaison } = faireLePont(releve, sellerie, squelette, allonge, jambe);
    allonge = { ...tronc, ...tenirLaTete(tronc, inclinaison, sellerie.dossier, squelette) };
    jambe = accrochees ?? planterLesPieds(releve, allonge, squelette);
  }
  return { tronc: allonge, jambe: jambe! };
}

// WHY: un cou garde son creux naturel, et la nuque flotterait. L'athlète rentre donc le menton : la tête
// bascule vers la poitrine, le cou recule d'autant et se plaque au banc sans s'allonger. Le crâne, lui, ne
// quitte jamais la sellerie.
export function poserLaTete(tronc: Tronc, droite: number, plan: Plan, squelette: Squelette): Nuque {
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
  const { origine, normale } = versLeDessus(plan);
  squelette.parcourirLaPeau(posee, 'nuque', (lieu, auRepos) => {
    const etage = Math.floor(auRepos.y / ETAGE_DE_LA_NUQUE);
    const hauteur = lieu.clone().sub(origine).dot(normale) - DEMI_EPAISSEUR;
    etages.set(etage, Math.min(etages.get(etage) ?? Infinity, hauteur));
  });
  return etages.size ? Math.max(...etages.values()) : 0;
}

export function planterLesPieds(
  releve: Pick<ReleveDuCorps, 'tibia' | 'ecartDesPieds'>,
  tronc: Tronc,
  squelette: Squelette,
): Jambe {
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
