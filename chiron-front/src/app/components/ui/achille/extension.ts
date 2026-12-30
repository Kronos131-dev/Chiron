import { MathUtils, Vector3 } from 'three';
import type { Buste } from './contours';
import { attacheAuBuste, serreUnePrise, tientUneCharge } from './contact';
import {
  brasDe,
  COTES,
  ecrire,
  mesurer,
  Portee,
  rapprocher,
  remplacerLesBras,
  tenueDUnSeulBloc,
  TOUT_AU_BOUT,
} from './envergure';
import { hausser, pivoterSurLAppui } from './exigences';
import type { Geste } from './geste';
import type { Bras, CorpsPose, Cote, Pose, Squelette } from './pose';

const PLIE = 0.86;
const TENDU = 0.965;
const NEGLIGEABLE = 0.0005;
const PAR_TERRE = 0.35;
const EN_APPUI_SOUS_L_EPAULE = 0.25;
const PENCHE_EN_AVANT = 40;
const SUR_LA_POINTE = 45;
const REPRISES = 3;
const A_L_APLOMB = 0.012;
const PRESQUE_DEPLIE = 0.9;
const DEBATTEMENT_DU_VERROU = 0.04;
const A_UN_DEGRE_PRES = 1;
const PRES_DU_BUSTE = 0.5;
const REPRISES_DU_VERROU = 8;
const UN_PEU_PLUS_LOIN = 0.001;

type Etirement = number | null;

const suitLesMains = ({ porte, decor = [] }: Geste) =>
  !porte &&
  decor.some(
    (element) => element.type === 'epaulieres' || /"mains?[GD]?"/.test(JSON.stringify(element)),
  );

function etirements(pose: Pose, modele: Squelette): Etirement[] {
  const posee = modele.poser(pose);
  return COTES.map((cote) => {
    const portee = mesurer(modele, posee, brasDe(pose, cote), cote);
    return portee && Math.min(TOUT_AU_BOUT, portee.distance / portee.permise);
  });
}

function manque({ distance, permise }: Portee, etirement: number): number {
  const part = MathUtils.smoothstep(etirement, PLIE, TENDU);
  return Math.max(0, (etirement * permise - distance) * part);
}

function tendreVersLaCharge(
  pose: Pose,
  posee: CorpsPose,
  voulus: Etirement[],
  auPlusBas: number,
  squelette: Squelette,
): Pose {
  return remplacerLesBras(pose, (bras, cote) => {
    const portee = mesurer(squelette, posee, bras, cote);
    const etirement = voulus[COTES.indexOf(cote)];
    if (!portee || etirement === null || !serreUnePrise(bras)) return bras;
    const ecart = manque(portee, etirement);
    if (ecart < NEGLIGEABLE) return bras;
    const lieu = rapprocher(portee, portee.distance + ecart);
    return ecrire(squelette, posee, bras, cote, lieu.setY(Math.max(lieu.y, auPlusBas)));
  });
}

interface Consigne {
  direction: Vector3;
  etirement: number;
  attache: number;
}

function consignesDuModele(
  ecrites: Pose[],
  modele: Squelette,
  relief: Buste | undefined,
  cote: Cote,
): (Consigne | null)[] {
  return ecrites.map((pose) => {
    const posee = modele.poser(pose);
    const portee = mesurer(modele, posee, brasDe(pose, cote), cote);
    if (!portee) return null;
    const { but, epaule, distance, permise } = portee;
    return {
      direction: but.clone().sub(epaule),
      etirement: Math.min(TOUT_AU_BOUT, distance / permise),
      attache: relief ? attacheAuBuste(modele, relief, posee, cote) : 0,
    };
  });
}

function monteDroit(poses: Pose[], modele: Squelette, cote: Cote): boolean {
  const devants = poses.map((pose) => modele.poser(pose).mains[cote].prise.z);
  return Math.max(...devants) - Math.min(...devants) < A_L_APLOMB;
}

function suivreLeBras(
  pose: Pose,
  bras: Bras,
  cote: Cote,
  consigne: Consigne | null,
  aplomb: number | null,
  squelette: Squelette,
): Bras {
  const posee = squelette.poser(pose);
  const portee = mesurer(squelette, posee, bras, cote);
  if (!portee || !consigne || !serreUnePrise(bras)) return bras;
  const { epaule, but } = portee;
  const voulue = consigne.etirement * portee.permise;
  const vise = epaule.clone().add(consigne.direction).setX(but.x);
  if (aplomb !== null) vise.setZ(aplomb);
  const lieu =
    aplomb === null
      ? rapprocher({ ...portee, but: vise, distance: vise.distanceTo(epaule) }, voulue)
      : alLongDuRail(vise, epaule, voulue);
  return ecrire(squelette, posee, bras, cote, lieu.lerp(but, consigne.attache));
}

function alLongDuRail(vise: Vector3, epaule: Vector3, voulue: number): Vector3 {
  const cote = Math.hypot(vise.x - epaule.x, vise.z - epaule.z);
  const hauteur = Math.sqrt(Math.max(0, voulue ** 2 - cote ** 2));
  return vise.clone().setY(epaule.y + Math.sign(vise.y - epaule.y) * hauteur);
}

// WHY: deux mains sur la même barre ne s'écartent jamais. Dès que le buste tourne, chaque bras pris à part
// enverrait sa main d'un côté et la barre serait tenue par le vide : le déplacement est donc commun, et
// c'est le bras le plus tendu qui l'arrête.
function garderLEcartDesMains(pose: Pose, suivie: Pose, squelette: Squelette): Pose {
  const posee = squelette.poser(pose);
  const portees = COTES.map((cote) => mesurer(squelette, posee, brasDe(pose, cote), cote));
  const visees = COTES.map((cote) => mesurer(squelette, posee, brasDe(suivie, cote), cote));
  if (portees.some((portee) => !portee) || visees.some((visee) => !visee)) return suivie;
  const elan = new Vector3();
  portees.forEach((portee, rang) =>
    elan.add(visees[rang]!.but.clone().sub(portee!.but).divideScalar(COTES.length)),
  );
  for (let reprise = 0; reprise < REPRISES * COTES.length; reprise++) {
    const [{ bras, reste }] = portees
      .map((portee, rang) => {
        const bras = portee!.but.clone().add(elan).sub(portee!.epaule);
        return { bras, reste: visees[rang]!.distance - bras.length() };
      })
      .sort((a, b) => a.reste - b.reste);
    elan.addScaledVector(bras, reste / bras.length());
  }
  return remplacerLesBras(pose, (bras, cote) =>
    ecrire(squelette, posee, bras, cote, portees[COTES.indexOf(cote)]!.but.clone().add(elan)),
  );
}

// WHY: au contact du corps, la barre reste où elle touche : la répétition se juge là, pas à l'angle du coude.
// Partout ailleurs, une statue plus menue qui poserait ses mains aux mêmes endroits plierait ses coudes
// là où il les tend. Une charge libre n'a pas d'endroit : c'est l'angle de chaque articulation qui fait
// l'exercice. Le bras part donc dans la même direction, avec la même flexion, à la mesure de chacun.
function garderLesAngles(
  poses: Pose[],
  ecrites: Pose[],
  geste: Geste,
  squelette: Squelette,
  modele: Squelette,
) {
  const suivis = COTES.map((cote) => {
    const consignes = consignesDuModele(ecrites, modele, squelette.contours?.modele, cote);
    const deploiement = Math.max(...consignes.map((consigne) => consigne?.etirement ?? 0));
    const aplomb = deploiement > PRESQUE_DEPLIE && monteDroit(ecrites, modele, cote);
    const attaches = consignes.map((consigne) => consigne?.attache ?? 0);
    const auPlusPres = Math.max(...attaches);
    const ancrage = attaches.indexOf(auPlusPres);
    const auContact = geste.contact && auPlusPres > PRES_DU_BUSTE ? 1 / auPlusPres : 1;
    const rail = aplomb ? squelette.poser(poses[ancrage]).mains[cote].prise.z : null;
    return poses.map((pose, rang) =>
      suivreLeBras(
        pose,
        brasDe(pose, cote),
        cote,
        consignes[rang] && { ...consignes[rang], attache: attaches[rang] * auContact },
        rail,
        squelette,
      ),
    );
  });
  const ensemble = tenueDUnSeulBloc(ecrites, modele);
  return poses.map((pose, rang) => {
    const suivie = {
      ...pose,
      bras: suivis[0][rang],
      ...(pose.brasDroit && { brasDroit: suivis[1][rang] }),
    };
    return ensemble ? garderLEcartDesMains(pose, suivie, squelette) : suivie;
  });
}

// WHY: une répétition se juge bras tendus, et à cet endroit un centimètre de trop ou de moins vaut une
// quinzaine de degrés au coude. Le geste annonce donc l'angle, et la main se place là où il se lit. Trop
// loin, le coude ne s'ouvre plus : c'est l'épaule qui part avec la charge.
export function verrouillerLesCoudes(poses: Pose[], ecrites: Pose[], squelette: Squelette): Pose[] {
  return poses.map((pose, rang) => {
    const demandes = COTES.map((cote) => brasDe(ecrites[rang], cote).verrou);
    if (demandes.every((flexion) => flexion === undefined)) return pose;
    const posee = squelette.poser(pose);
    const voulus = COTES.map((cote, i) =>
      flexionDuCoude(posee, cote) > (demandes[i] ?? Infinity) + A_UN_DEGRE_PRES
        ? demandes[i]
        : undefined,
    );
    if (voulus.every((flexion) => flexion === undefined)) return pose;
    const portees = COTES.map((cote) => mesurer(squelette, posee, brasDe(pose, cote), cote));
    const eloigner = (reculs: number[]) =>
      remplacerLesBras(pose, (bras, cote) => {
        const portee = portees[COTES.indexOf(cote)];
        const recul = reculs[COTES.indexOf(cote)];
        if (!portee || !recul) return bras;
        const lieu = rapprocher(portee, portee.distance + recul);
        return ecrire(squelette, posee, bras, cote, lieu);
      });
    const bornes = COTES.map(() => [-DEBATTEMENT_DU_VERROU, DEBATTEMENT_DU_VERROU]);
    const milieux = () => bornes.map(([pres, loin]) => (pres + loin) / 2);
    for (let reprise = 0; reprise < REPRISES_DU_VERROU; reprise++) {
      const reculs = milieux();
      const essai = squelette.poser(eloigner(reculs));
      const plusLoin = squelette.poser(eloigner(reculs.map((recul) => recul + UN_PEU_PLUS_LOIN)));
      COTES.forEach((cote, rang) => {
        const flexion = flexionDuCoude(essai, cote);
        const souvre = flexionDuCoude(plusLoin, cote) < flexion;
        bornes[rang][souvre && flexion > (voulus[rang] ?? 0) ? 0 : 1] = reculs[rang];
      });
    }
    return eloigner(milieux().map((recul, rang) => (voulus[rang] === undefined ? 0 : recul)));
  });
}

function flexionDuCoude({ os, mains }: CorpsPose, cote: Cote): number {
  const coude = os.get(`avantHaut${cote}`)!.position;
  const bras = coude.clone().sub(os.get(`brasHaut${cote}`)!.position);
  return MathUtils.radToDeg(bras.angleTo(mains[cote].poignet.clone().sub(coude)));
}

const estEnPlanche = ({ penche = 0, jambe }: Pose) =>
  penche > PENCHE_EN_AVANT && (!jambe.pied || (jambe.talon ?? 0) > SUR_LA_POINTE);

function eloignerLeCorps(pose: Pose, voulus: Etirement[], squelette: Squelette): Pose {
  const posee = squelette.poser(pose);
  const ecarts = COTES.map((cote, rang) => {
    const portee = mesurer(squelette, posee, brasDe(pose, cote), cote);
    const etirement = voulus[rang];
    if (!portee || etirement === null) return 0;
    if (portee.epaule.y - portee.but.y < EN_APPUI_SOUS_L_EPAULE) return 0;
    return manque(portee, etirement);
  });
  const ecart = Math.max(...ecarts);
  if (ecart < NEGLIGEABLE) return pose;
  if (estEnPlanche(pose)) return pivoterSurLAppui({ pose, posee }, -ecart);
  if (brasDe(pose, 'G').fixe && pose.jambe.pied) return pose;
  return hausser({ pose, posee }, new Vector3(0, ecart, 0));
}

// WHY: les épaules d'Atalante sont sept centimètres plus bas que celles d'Achille. À la même hauteur de
// barre, ses coudes restent pliés là où un soulevé, un swing ou un développé les veut tendus. Le bras
// garde donc l'extension du modèle : la charge s'éloigne, et si elle est au sol, c'est le corps qui monte.
export function tendreCommeLeModele(
  poses: Pose[],
  ecrites: Pose[],
  geste: Geste,
  squelette: Squelette,
): Pose[] {
  const deplace =
    !!squelette.modele || !!geste.contact || geste.exigence?.type === 'barreAuxJambes';
  const modele = squelette.modele ?? squelette;
  const enAppui = poses.every(({ bras }) => bras.fixe);
  const charge = tientUneCharge(geste) || suitLesMains(geste);
  if (!deplace || (!charge && !enAppui)) return poses;
  const hauteurs = ecrites.flatMap(({ bras }) =>
    bras.main && !bras.avecLeBuste ? [bras.main[1]] : [],
  );
  const lePlusBas = Math.min(...hauteurs);
  const auPlusBas = lePlusBas < PAR_TERRE ? lePlusBas : -Infinity;
  if (charge && !enAppui && auPlusBas < 0 && squelette.modele && !geste.exigence) {
    return garderLesAngles(poses, ecrites, geste, squelette, modele);
  }
  return poses.map((pose, rang) => {
    const voulus = etirements(ecrites[rang], modele);
    let tendue = pose;
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      if (charge) {
        const posee = squelette.poser(tendue);
        tendue = tendreVersLaCharge(tendue, posee, voulus, auPlusBas, squelette);
      }
      if (enAppui || auPlusBas > 0) tendue = eloignerLeCorps(tendue, voulus, squelette);
    }
    return tendue;
  });
}
