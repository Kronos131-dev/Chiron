import { MathUtils, Quaternion, Vector3 } from 'three';
import type { Decor, Geste } from './geste';
import type { Bloc } from './peau-d-appui';
import type { Bras, CorpsPose, Jambe, Pose, Squelette } from './pose';

export const DEMI_EPAISSEUR = 0.035;
const LARGEUR_USUELLE = 0.3;
const APPUI_CERTAIN = 0.055;
const APPUI_EXCLU = 0.09;
const REPRISES = 6;
const ASSEZ_PRES = 0.0006;
const LEVIER_DU_BUSTE = 0.35;
const AMORTI = 1e-5;
const NUQUE = { creusee: -32, rentree: 38 };
const RETRAIT_DU_COU = { naturel: -14, auPlus: -22, auMoins: 14 };
const REPRISES_DE_LA_NUQUE = 9;
const POITRINE_SORTIE = { pas: 4, auPlus: -24 };
const MENTON_RENTRE = 0.07;
const PRESQUE_ASSIS = 0.6;
const REGARD_DEVANT = 0.4;
const TETE_LIBRE = 0.2;
const DOSSIER_QUI_PORTE_LA_TETE = Math.PI / 4;
export const TASSEMENT: Record<Bloc, number> = {
  bassin: 0.012,
  reins: 0.01,
  haut: 0.01,
  nuque: 0.006,
  tete: 0.006,
  bras: 0.012,
  avantBras: 0.008,
  poitrine: 0.003,
  flancs: 0.003,
  jambes: 0.002,
  genoux: 0.002,
};

export type Banc = Extract<Decor, { type: 'banc' }>;

export interface Plan {
  origine: Vector3;
  axe: Vector3;
  normale: Vector3;
  travers: Vector3;
  longueur: number;
  demiLargeur: number;
}

export interface Toucher {
  ecart: number;
  lieu: Vector3;
}

interface Contrainte {
  reste: number;
  pentes: [haut: number, devant: number, penche: number];
}

export function planDe({ de, a, largeur = LARGEUR_USUELLE }: Banc): Plan {
  const origine = new Vector3(...de);
  const axe = new Vector3(...a).sub(origine);
  const longueur = axe.length();
  axe.normalize();
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), axe);
  return {
    origine,
    axe,
    normale: new Vector3(0, 1, 0).applyQuaternion(rotation),
    travers: new Vector3(1, 0, 0).applyQuaternion(rotation),
    longueur,
    demiLargeur: largeur / 2,
  };
}

// WHY: selon le sens où l'on trace une planche, son dessus et son dessous s'échangent.
export const versLeDessus = (plan: Plan): Plan =>
  plan.normale.y < 0 ? { ...plan, normale: plan.normale.clone().negate() } : plan;

const duCoteDuCorps = (plan: Plan, bassin: Vector3): Plan => {
  const dessus = bassin.clone().sub(plan.origine).dot(plan.normale) >= 0;
  return dessus ? plan : { ...plan, normale: plan.normale.clone().negate() };
};

export function toucher(
  squelette: Squelette,
  posee: CorpsPose,
  plan: Plan,
  bloc: Bloc,
): Toucher | null {
  const { origine, axe, travers, longueur, demiLargeur } = plan;
  const { normale } = duCoteDuCorps(plan, posee.os.get('bassin')!.position);
  let proche: Toucher | null = null;
  const depuis = new Vector3();
  squelette.parcourirLaPeau(posee, bloc, (lieu) => {
    depuis.copy(lieu).sub(origine);
    const long = depuis.dot(axe);
    if (long < 0 || long > longueur || Math.abs(depuis.dot(travers)) > demiLargeur) return;
    const ecart = depuis.dot(normale) - DEMI_EPAISSEUR;
    if (!proche || ecart < proche.ecart) proche = { ecart, lieu: lieu.clone() };
  });
  return proche;
}

const assurance = (ecart: number) =>
  1 - MathUtils.smoothstep(Math.abs(ecart), APPUI_CERTAIN, APPUI_EXCLU);

function contraindre(
  plan: Plan,
  { ecart, lieu }: Toucher,
  bloc: Bloc,
  posee: CorpsPose,
  poids: number,
): Contrainte {
  const bassin = posee.os.get('bassin')!.position;
  const { normale } = duCoteDuCorps(plan, bassin);
  const levier = new Vector3(1, 0, 0).cross(lieu.clone().sub(bassin));
  return {
    reste: (ecart + TASSEMENT[bloc]) * poids,
    pentes: [normale.y * poids, normale.z * poids, (levier.dot(normale) / LEVIER_DU_BUSTE) * poids],
  };
}

function resoudreLeSysteme(matrice: number[][], but: number[]): number[] {
  const taille = but.length;
  const lignes = matrice.map((ligne, rang) => [...ligne, but[rang]]);
  for (let k = 0; k < taille; k++) {
    const pivot = lignes
      .slice(k)
      .reduce((a, b) => (Math.abs(b[k]) > Math.abs(a[k]) ? b : a), lignes[k]);
    const rang = lignes.indexOf(pivot);
    [lignes[k], lignes[rang]] = [lignes[rang], lignes[k]];
    for (let i = k + 1; i < taille; i++) {
      const facteur = lignes[i][k] / lignes[k][k];
      for (let j = k; j <= taille; j++) lignes[i][j] -= facteur * lignes[k][j];
    }
  }
  const solution = new Array<number>(taille).fill(0);
  for (let k = taille - 1; k >= 0; k--) {
    const connu = solution.reduce((somme, valeur, j) => somme + valeur * lignes[k][j], 0);
    solution[k] = (lignes[k][taille] - connu) / lignes[k][k];
  }
  return solution;
}

// WHY: le corps a trois libertés (monter, avancer, basculer) et rarement trois appuis. Entre toutes les
// façons de toucher la sellerie, on garde le plus petit déplacement : la pose écrite reste reconnaissable.
function plusPetitDeplacement(contraintes: Contrainte[]): Contrainte['pentes'] {
  const croisees = contraintes.map(({ pentes }, i) =>
    contraintes.map(
      (autre, j) =>
        pentes.reduce((somme, pente, axe) => somme + pente * autre.pentes[axe], 0) +
        (i === j ? AMORTI : 0),
    ),
  );
  const efforts = resoudreLeSysteme(
    croisees,
    contraintes.map(({ reste }) => -reste),
  );
  return [0, 1, 2].map((axe) =>
    contraintes.reduce((somme, { pentes }, rang) => somme + pentes[axe] * efforts[rang], 0),
  ) as Contrainte['pentes'];
}

function poserLeBuste(pose: Pose, plans: Plan[], squelette: Squelette, deplacer: Deplacer): Pose {
  const auDepart = squelette.poser(pose);
  const appuis = plans.flatMap((plan) =>
    (['bassin', 'haut'] as const).flatMap((bloc) => {
      const contact = toucher(squelette, auDepart, plan, bloc);
      const poids = contact ? assurance(contact.ecart) : 0;
      return poids > 0 ? [{ plan, bloc, poids }] : [];
    }),
  );
  if (!appuis.length) return pose;
  let posee = pose;
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const etat = squelette.poser(posee);
    const contraintes = appuis.flatMap(({ plan, bloc, poids }) => {
      const contact = toucher(squelette, etat, plan, bloc);
      return contact ? [contraindre(plan, contact, bloc, etat, poids)] : [];
    });
    if (contraintes.every(({ reste }) => Math.abs(reste) < ASSEZ_PRES)) break;
    const [haut, devant, bascule] = plusPetitDeplacement(contraintes);
    posee = {
      ...deplacer(posee, haut, devant),
      penche: (posee.penche ?? 0) + MathUtils.radToDeg(bascule / LEVIER_DU_BUSTE),
    };
  }
  return posee;
}

// WHY: l'élévation se compte depuis les pieds vers le crâne : 90° regarde le plafond, au-delà la tête bascule
// en arrière. Une simple hauteur du regard confondrait un menton rentré et une nuque cassée.
const elevation = (direction: Vector3, { axe }: Plan) => {
  const versLesPieds = new Vector3(-axe.x, 0, -axe.z).normalize();
  return Math.atan2(direction.y, direction.dot(versLesPieds));
};

// WHY: couché, le visage regarde droit au-dessus du banc ; assis contre un dossier, il regarde devant lui.
function flexionDeLaTete(pose: Pose, plan: Plan, squelette: Squelette): number {
  const { rotation } = squelette.poser({ ...pose, tete: 0, menton: 0 }).os.get('tete')!;
  const regard = elevation(new Vector3(0, 0, 1).applyQuaternion(rotation), plan);
  const auDessusDuBanc = elevation(plan.normale, plan);
  const vise =
    auDessusDuBanc > PRESQUE_ASSIS
      ? auDessusDuBanc - MENTON_RENTRE
      : auDessusDuBanc * REGARD_DEVANT;
  return MathUtils.radToDeg(regard - vise);
}

function appuyerLaNuque(
  pose: Pose,
  plan: Plan,
  squelette: Squelette,
  auPlus = RETRAIT_DU_COU.naturel,
): { pose: Pose; reste: number } {
  const tete = MathUtils.clamp(
    flexionDeLaTete(pose, plan, squelette),
    NUQUE.creusee,
    NUQUE.rentree,
  );
  const essayer = (menton: number) => {
    const essai = { ...pose, tete, menton };
    const contact = toucher(squelette, squelette.poser(essai), plan, 'tete');
    return { pose: essai, reste: contact ? contact.ecart + TASSEMENT.tete : Infinity };
  };
  let [recule, avance] = [auPlus, RETRAIT_DU_COU.auMoins];
  const auFond = essayer(recule);
  if (auFond.reste > 0) return auFond;
  for (let reprise = 0; reprise < REPRISES_DE_LA_NUQUE; reprise++) {
    const milieu = (recule + avance) / 2;
    if (essayer(milieu).reste > 0) avance = milieu;
    else recule = milieu;
  }
  return essayer((recule + avance) / 2);
}

// WHY: au-delà de 45° de pente, le dossier monte derrière la tête sans la porter : l'athlète regarde devant lui.
const porteLaTete = ({ axe }: Plan) => Math.abs(axe.y) < Math.sin(DOSSIER_QUI_PORTE_LA_TETE);

const estAdosse = (squelette: Squelette, posee: CorpsPose, plan: Plan): boolean => {
  if (!porteLaTete(plan)) return false;
  const dos = toucher(squelette, posee, plan, 'haut');
  const tete = toucher(squelette, posee, plan, 'tete');
  return !!dos && !!tete && Math.abs(dos.ecart) < APPUI_CERTAIN && tete.ecart < TETE_LIBRE;
};

// WHY: un haut du dos épais tient la nuque loin du banc, et la tête pend en arrière pour le retrouver. On fait
// comme sous la barre : poitrine sortie, trapèzes posés, menton rentré, l'arrière du crâne contre le banc.
function poserLeCorps(pose: Pose, plans: Plan[], squelette: Squelette, deplacer: Deplacer): Pose {
  const assise = poserLeBuste(pose, plans, squelette, deplacer);
  if (assise === pose) return pose;
  const posee = squelette.poser(assise);
  const dossier = plans.find((plan) => estAdosse(squelette, posee, plan));
  if (!dossier) return assise;
  const plan = duCoteDuCorps(dossier, posee.os.get('bassin')!.position);
  let nuque = appuyerLaNuque(assise, plan, squelette);
  let poitrine = pose.poitrine ?? 0;
  while (nuque.reste > ASSEZ_PRES && poitrine > POITRINE_SORTIE.auPlus) {
    poitrine -= POITRINE_SORTIE.pas;
    const corps = poserLeBuste({ ...nuque.pose, poitrine }, plans, squelette, deplacer);
    nuque = appuyerLaNuque(corps, plan, squelette);
  }
  const rassise = poserLeBuste(nuque.pose, plans, squelette, deplacer);
  return appuyerLaNuque(rassise, plan, squelette, RETRAIT_DU_COU.auPlus).pose;
}

function suivreLesEpaules(avant: Pose, apres: Pose, squelette: Squelette): Pose {
  const milieu = (pose: Pose) => {
    const { os } = squelette.poser(pose);
    return os.get('brasHautG')!.position.clone().add(os.get('brasHautD')!.position).divideScalar(2);
  };
  const { x, y, z } = milieu(apres).sub(milieu(avant));
  const suivre = (bras: Bras): Bras =>
    bras.main && !bras.avecLeBuste && !bras.avecLaTete && !bras.fixe
      ? { ...bras, main: [bras.main[0] + x, bras.main[1] + y, bras.main[2] + z] }
      : bras;
  return {
    ...apres,
    bras: suivre(apres.bras),
    ...(apres.brasDroit && { brasDroit: suivre(apres.brasDroit) }),
  };
}

export const sellerieDe = ({ decor = [] }: Geste): Plan[] =>
  decor.filter((objet): objet is Banc => objet.type === 'banc' && !objet.pourLesBras).map(planDe);

type Deplacer = (pose: Pose, haut: number, devant: number) => Pose;

const glisserLeBassin: Deplacer = (pose, haut, devant) => {
  const [x, y, z] = pose.bassin;
  return { ...pose, bassin: [x, y + haut, z + devant] };
};

const avancerLesPieds = (pose: Pose, haut: number, devant: number): Pose => {
  const suivre = (jambe: Jambe): Jambe =>
    jambe.pied && !jambe.avecLeBassin
      ? { ...jambe, pied: [jambe.pied[0], jambe.pied[1] + haut, jambe.pied[2] + devant] }
      : jambe;
  return {
    ...pose,
    jambe: suivre(pose.jambe),
    ...(pose.jambeDroite && { jambeDroite: suivre(pose.jambeDroite) }),
  };
};

const hancheDe = (pose: Pose, squelette: Squelette) =>
  squelette.poser(pose).os.get('cuisseHautG')!.position.clone();

const glisserAvecLaPlateforme: Deplacer = (pose, haut, devant) =>
  avancerLesPieds(glisserLeBassin(pose, haut, devant), haut, devant);

const tenueDuTronc = ({
  bassin,
  penche,
  dos,
  poitrine,
  tete,
  roulis,
  lacet,
  torsion,
  flanc,
}: Pose) => JSON.stringify([bassin, penche, dos, poitrine, tete, roulis, lacet, torsion, flanc]);

// WHY: à la presse, c'est la plateforme qui se règle à la taille de l'athlète, pas l'inverse. Un centimètre de
// hanche perdu dans le dossier laisserait dix degrés de trop au genou, jambes tendues : les pieds suivent donc
// la hanche une fois assise, pas le bassin écrit.
function reglerLaPlateforme(
  poses: Pose[],
  plans: Plan[],
  squelette: Squelette,
  appuis: Map<string, Pose>,
): Pose[] {
  const [premiere] = poses;
  const assise = poserLeCorps(premiere, plans, squelette, glisserAvecLaPlateforme);
  const { y: haut, z: devant } = hancheDe(assise, squelette).sub(hancheDe(premiere, squelette));
  appuis.set(tenueDuTronc(premiere), assise);
  return poses.map((pose) => avancerLesPieds(pose, haut, devant));
}

// WHY: un tronc écrit immobile doit le rester. Recalé image par image, il glisserait d'un demi-centimètre sur
// l'assise à chaque fois que les cuisses bougent : son appui se cherche une fois et vaut pour tout le geste.
export function poserSurLaSellerie(poses: Pose[], geste: Geste, squelette: Squelette): Pose[] {
  const plans = sellerieDe(geste);
  if (!plans.length || !squelette.aUnePeau) return poses;
  const auPlateau = geste.decor?.some(({ type }) => type === 'plateau');
  const appuis = new Map<string, Pose>();
  const reglees = auPlateau ? reglerLaPlateforme(poses, plans, squelette, appuis) : poses;
  return reglees.map((pose, rang) => {
    const tenue = tenueDuTronc(pose);
    const posee = appuis.get(tenue) ?? poserLeCorps(pose, plans, squelette, glisserLeBassin);
    appuis.set(tenue, posee);
    if (posee === pose) return pose;
    const { bassin, penche, poitrine, tete, menton } = posee;
    return suivreLesEpaules(
      poses[rang],
      { ...pose, bassin, penche, poitrine, tete, menton },
      squelette,
    );
  });
}
