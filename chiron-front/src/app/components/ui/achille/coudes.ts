import { MathUtils, Quaternion, Vector3 } from 'three';
import { brasDe, COTES, ecrire, mesurer, rapprocher, remplacerLesBras } from './envergure';
import type { Amplitude } from './geste';
import { DU_POIGNET_A_LA_PRISE } from './pose';
import type { Bras, CorpsPose, Cote, Pose, Squelette, Triplet } from './pose';

const COURSE_DU_COUDE = 6;
const JEU_D_UNE_BARRE = 0.025;
const PLACE_D_UNE_MAIN = 0.06;
const REPRISES = 16;
const DEMI_PLI = MathUtils.degToRad(70);
const PLI_A_RENDRE = 4;
const PLI_MINIMAL = 88;
const BRAS_TENDU = 15;
const PAS_DU_DEGAGEMENT = MathUtils.degToRad(2);
const DEJA_FIXE = 0.002;
const LARGEUR = new Vector3(1, 0, 0);

interface Mesure {
  epaule: Vector3;
  bras: Vector3;
  avant: Vector3;
  flexion: number;
  main: Vector3;
}

function mesurerLeBras({ os, mains }: CorpsPose, cote: Cote): Mesure {
  const { position, rotation } = os.get('thorax')!;
  const signe = cote === 'G' ? 1 : -1;
  const auBuste = rotation.clone().invert();
  const versLeBuste = (lieu: Vector3) => {
    const vu = lieu.clone().sub(position).applyQuaternion(auBuste);
    return vu.setX(vu.x * signe);
  };
  const epaule = versLeBuste(os.get(`brasHaut${cote}`)!.position);
  const coude = versLeBuste(os.get(`avantHaut${cote}`)!.position);
  const poignet = versLeBuste(mains[cote].poignet);
  const bras = coude.clone().sub(epaule).normalize();
  const avant = poignet.sub(coude).normalize();
  return {
    epaule,
    bras,
    avant,
    flexion: bras.angleTo(avant),
    main: versLeBuste(mains[cote].prise),
  };
}

function porterALAmplitude(mesures: Mesure[], [tendu, plie]: Amplitude): Mesure[] {
  const flexions = mesures.map(({ flexion }) => flexion);
  const [debut, fin] = [Math.min(...flexions), Math.max(...flexions)];
  return mesures.map((mesure) => ({
    ...mesure,
    flexion: MathUtils.degToRad(MathUtils.mapLinear(mesure.flexion, debut, fin, tendu, plie)),
  }));
}

const avantBrasEtPrise = (squelette: Squelette) =>
  squelette.longueur('coude', 'poignet') + DU_POIGNET_A_LA_PRISE;

const etendue = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);

// WHY: deux mains serrées sur une barre gardent leur écart. L'avant-bras tourne alors autour du coude
// sans jamais changer de déport latéral : il décrit un arc dans un plan parallèle à celui du corps.
function tournerSurUneBarre(bras: Vector3, deport: number, { avant, flexion }: Mesure): Vector3 {
  const large = MathUtils.clamp(deport, -0.98, 0.98);
  const [auBras, aLaMain] = [Math.hypot(bras.y, bras.z), Math.sqrt(1 - large ** 2)];
  const cosinus = (Math.cos(flexion) - large * bras.x) / Math.max(1e-6, auBras * aLaMain);
  const ouverture = Math.acos(MathUtils.clamp(cosinus, -1, 1));
  const depart = Math.atan2(bras.z, bras.y);
  const [devant, derriere] = [1, -1].map((sens) => {
    const angle = depart + sens * ouverture;
    return new Vector3(large, aLaMain * Math.cos(angle), aLaMain * Math.sin(angle));
  });
  return devant.angleTo(avant) <= derriere.angleTo(avant) ? devant : derriere;
}

function alignerLeBras({ epaule, bras, avant, main }: Mesure, squelette: Squelette): void {
  const deport = (main.x - epaule.x) / porteeDuBras(squelette, 0);
  for (const axe of [bras, avant]) {
    const reste = Math.sqrt(1 - deport ** 2) / Math.hypot(axe.y, axe.z);
    axe.set(deport, axe.y * reste, axe.z * reste);
  }
}

function appuyerLeBras(
  { epaule, bras, avant, main }: Mesure,
  appui: Vector3,
  surUneBarre: boolean,
  squelette: Squelette,
): void {
  bras.copy(appui);
  if (!surUneBarre) return;
  const coude = epaule.x + appui.x * squelette.longueur('epaule', 'coude');
  avant.setX((main.x - coude) / avantBrasEtPrise(squelette));
}

// WHY: écarter les coudes d'une barre changerait l'écart des mains ou empêcherait les bras de se tendre.
// Quand la barre bute sur les cuisses ou sur le front, c'est tout le bras qui passe devant ou derrière.
function avancerLeBras(haut: Vector3, pousse: Vector3): Vector3 {
  const angle = (axe: Vector3) => Math.atan2(axe.z, axe.y);
  const ecart =
    MathUtils.euclideanModulo(angle(pousse) - angle(haut) + Math.PI, 2 * Math.PI) - Math.PI;
  const pas = Math.sign(ecart || -1) * Math.max(Math.abs(ecart), PAS_DU_DEGAGEMENT);
  return haut.clone().applyAxisAngle(new Vector3(1, 0, 0), pas);
}

function planDuCoude(mesures: Mesure[]): Vector3 {
  const plan = new Vector3();
  for (const { bras, avant } of mesures) {
    plan.add(avant).addScaledVector(bras, -avant.dot(bras));
  }
  return plan;
}

function tournerLibrement(bras: Vector3, plan: Vector3, { flexion }: Mesure): Vector3 {
  const cote = plan.clone().addScaledVector(bras, -plan.dot(bras)).normalize();
  return bras.clone().multiplyScalar(Math.cos(flexion)).addScaledVector(cote, Math.sin(flexion));
}

// WHY: les mains d'Atalante, plus étroite d'épaules, se rejoignaient sur la corde jusqu'à se traverser.
// Tourner l'avant-bras autour du bras rend aux mains leur place sans toucher au pli du coude.
function laisserPasserLAutreMain(
  haut: Vector3,
  avant: Vector3,
  { epaule }: Mesure,
  ecrite: number,
  squelette: Squelette,
): Vector3 {
  const [bras, avantBras] = [squelette.longueur('epaule', 'coude'), avantBrasEtPrise(squelette)];
  const place = Math.min(ecrite, PLACE_D_UNE_MAIN);
  const deport = (place - epaule.x - haut.x * bras) / avantBras;
  if (avant.x >= deport) return avant;
  const cosinus = avant.dot(haut);
  const dansLAxe = haut.clone().multiplyScalar(cosinus);
  const rayon = avant.clone().sub(dansLAxe);
  const travers = haut.clone().cross(rayon);
  const portee = Math.hypot(rayon.x, travers.x);
  if (portee < 1e-6) return avant;
  const manque = MathUtils.clamp((deport - dansLAxe.x) / portee, -1, 1);
  const [milieu, ouverture] = [Math.atan2(travers.x, rayon.x), Math.acos(manque)];
  const tours = [milieu - ouverture, milieu + ouverture].map(
    (tour) => MathUtils.euclideanModulo(tour + Math.PI, 2 * Math.PI) - Math.PI,
  );
  const tour = tours.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
  return avant.clone().applyAxisAngle(haut, tour);
}

const inclinaison = ({ y, z }: Vector3) => Math.atan2(z, y);

function changerDeRepere(axe: Vector3, repere: Quaternion, signe: number): Vector3 {
  const tourne = axe
    .clone()
    .setX(axe.x * signe)
    .applyQuaternion(repere);
  return tourne.setX(tourne.x * signe);
}

// WHY: un étrier ou un haltère tenu à deux mains ne se déforme pas : il tourne d'un bloc avec les
// avant-bras. Garder son axe immobile pendant que l'avant-bras descend rapprochait les deux mains.
function serrerLaBarre(
  ecrits: Bras[],
  relevees: Mesure[],
  posees: CorpsPose[],
  cote: Cote,
): ((avant: Vector3) => Vector3) | undefined {
  const axes = ecrits.map(({ prise, avecLeBuste }, rang) => {
    if (!prise) return undefined;
    const buste = posees[rang].os.get('thorax')!.rotation.clone().invert();
    const axe = new Vector3(...prise).normalize();
    return avecLeBuste ? axe : changerDeRepere(axe, buste, cote === 'G' ? 1 : -1);
  });
  const enTravers = axes.map((axe, rang) => (axe ? Math.abs(axe.dot(relevees[rang].avant)) : 1));
  const franche = enTravers.indexOf(Math.min(...enTravers));
  const axe = axes[franche];
  if (!axe) return undefined;
  const depart = inclinaison(relevees[franche].avant);
  return (avant) => axe.clone().applyAxisAngle(LARGEUR, inclinaison(avant) - depart);
}

const enTriplet = ({ x, y, z }: Vector3): Triplet => [x, y, z];

function ecrireEnAngles(
  { main: _, avecLeBuste, auPoignet: __, ...bras }: Bras,
  { os }: CorpsPose,
  cote: Cote,
  haut: Vector3,
  avant: Vector3,
  plan: Vector3,
  prise?: Vector3,
): Bras {
  const signe = cote === 'G' ? 1 : -1;
  const { rotation } = os.get('thorax')!;
  const dansLeMonde = (axe: Vector3) => enTriplet(changerDeRepere(axe, rotation, signe));
  const suivre = (axe?: Triplet) => (axe && avecLeBuste ? dansLeMonde(new Vector3(...axe)) : axe);
  const tenue = prise ? dansLeMonde(prise) : suivre(bras.prise);
  return {
    ...bras,
    bras: dansLeMonde(haut),
    avant: dansLeMonde(avant),
    coude: dansLeMonde(plan.clone().normalize().negate()),
    ...(tenue && { prise: tenue }),
    ...(bras.paume && { paume: suivre(bras.paume) }),
    ...(bras.pouce && { pouce: suivre(bras.pouce) }),
  };
}

function porteeDuBras(squelette: Squelette, flexion: number): number {
  const [haut, bas] = [squelette.longueur('epaule', 'coude'), avantBrasEtPrise(squelette)];
  return Math.sqrt(haut ** 2 + bas ** 2 + 2 * haut * bas * Math.cos(flexion));
}

function brasTenduSurLaBarre(
  pose: Pose,
  ecrite: Pose,
  flexion: number,
  cote: Cote,
  squelette: Squelette,
  modele: Squelette,
): Mesure {
  const chezLeModele = mesurer(modele, modele.poser(ecrite), brasDe(ecrite, cote), cote);
  const ici = mesurer(squelette, squelette.poser(pose), brasDe(pose, cote), cote);
  if (!chezLeModele || !ici) return mesurerLeBras(squelette.poser(pose), cote);
  const direction = chezLeModele.but.clone().sub(chezLeModele.epaule);
  const but = ici.epaule.clone().add(direction).setX(ici.but.x);
  const lieu = rapprocher(
    { ...ici, but, distance: but.distanceTo(ici.epaule) },
    porteeDuBras(squelette, flexion),
  );
  const posee = squelette.poser(pose);
  const tendu = remplacerLesBras(pose, (ecrit, autre) =>
    autre === cote ? ecrire(squelette, posee, ecrit, cote, lieu) : ecrit,
  );
  return mesurerLeBras(squelette.poser(tendu), cote);
}

function fixer(
  poses: Pose[],
  ecrites: Pose[],
  amplitude: Amplitude,
  cote: Cote,
  squelette: Squelette,
  modele: Squelette,
  appui?: Vector3,
): Bras[] {
  const ecrits = poses.map((pose) => brasDe(pose, cote));
  const relevees = ecrites.map((pose) => mesurerLeBras(modele.poser(pose), cote));
  const flexions = relevees.map(({ flexion }) => flexion);
  if (MathUtils.radToDeg(etendue(flexions)) < COURSE_DU_COUDE) return ecrits;
  let mesures = porterALAmplitude(relevees, amplitude);
  const leplusTendu = flexions.indexOf(Math.min(...flexions));
  const surUneBarre =
    etendue(mesures.map(({ main }) => main.x)) < JEU_D_UNE_BARRE &&
    ecrits.every(({ main }) => !!main);
  const reference = surUneBarre
    ? brasTenduSurLaBarre(
        poses[leplusTendu],
        ecrites[leplusTendu],
        mesures[leplusTendu].flexion,
        cote,
        squelette,
        modele,
      )
    : mesures[leplusTendu];
  if (appui) appuyerLeBras(reference, appui, surUneBarre, squelette);
  else if (surUneBarre && amplitude[0] <= BRAS_TENDU) alignerLeBras(reference, squelette);
  const plan = planDuCoude(mesures);
  const posees = poses.map((pose) => squelette.poser(pose));
  let haut = reference.bras.clone();
  const [tendu] = amplitude;
  let plie = amplitude[1];
  let fixes = ecrits;
  const tenir = surUneBarre && serrerLaBarre(ecrits, relevees, posees, cote);
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    fixes = ecrits.map((ecrit, rang) => {
      const avant = surUneBarre
        ? tournerSurUneBarre(haut, reference.avant.x, mesures[rang])
        : laisserPasserLAutreMain(
            haut,
            tournerLibrement(haut, plan, mesures[rang]),
            mesurerLeBras(posees[rang], cote),
            relevees[rang].main.x,
            squelette,
          );
      const prise = tenir ? tenir(avant) : undefined;
      return ecrireEnAngles(ecrit, posees[rang], cote, haut, avant, plan, prise);
    });
    const obtenus = poses.map((pose, rang) => {
      const essai = remplacerLesBras({ ...pose, brasDroit: brasDe(pose, 'D') }, (bras, autre) =>
        autre === cote ? fixes[rang] : bras,
      );
      return mesurerLeBras(squelette.poser(essai), cote).bras;
    });
    const ecartes = obtenus.map((obtenu) => obtenu.distanceTo(haut));
    const pire = (plies: boolean) =>
      ecartes.reduce(
        (rang, ecart, autre) =>
          mesures[autre].flexion > DEMI_PLI === plies && ecart > (ecartes[rang] ?? DEJA_FIXE)
            ? autre
            : rang,
        -1,
      );
    const [genant, bute] = [pire(false), pire(true)];
    const pousse = genant >= 0 ? genant : bute;
    if (pousse < 0) break;
    if (pousse === bute && plie > PLI_MINIMAL) {
      plie -= PLI_A_RENDRE;
      mesures = porterALAmplitude(relevees, [tendu, plie]);
    } else {
      haut = surUneBarre ? avancerLeBras(haut, obtenus[pousse]) : obtenus[pousse].clone();
    }
  }
  return fixes;
}

// WHY: dans un curl, une extension de triceps ou un kickback, seul le coude travaille : le bras reste
// immobile contre le buste et l'avant-bras tourne autour. Laisser le coude avancer ou reculer fait
// travailler l'épaule à sa place ; c'est la faute que ces exercices interdisent tous.
export function garderLesCoudesFixes(
  poses: Pose[],
  ecrites: Pose[],
  amplitude: Amplitude,
  squelette: Squelette,
  appuis: Partial<Record<Cote, Vector3>> = {},
): Pose[] {
  const modele = squelette.modele ?? squelette;
  const [gauches, droites] = COTES.map((cote) =>
    fixer(poses, ecrites, amplitude, cote, squelette, modele, appuis[cote]),
  );
  return poses.map((pose, rang) => ({
    ...pose,
    bras: gauches[rang],
    ...(pose.brasDroit && { brasDroit: droites[rang] }),
  }));
}
