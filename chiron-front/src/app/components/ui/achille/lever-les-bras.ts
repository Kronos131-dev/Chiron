import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import {
  type Piece,
  coussinDuCoude,
  jourAutourDe,
  piecesTenues,
  repereDuCoude,
} from './accessoires';
import type { AuFilDuGeste } from './developper';
import type { Installer } from './installer';
import { aEgaleDistance, surLArc } from './leviers';
import type { Bloc } from './peau-d-appui';
import type { Bras, CorpsPose, Jambe, Pose, Squelette, Triplet } from './pose';
import { coudeDe, enArriere, epauleDe, horsDe, pliDuCoude } from './reperes';
import { type Plan, TASSEMENT, toucher, versLeDessus } from './sellerie';
import {
  type Nuque,
  type ReleveDuCorps,
  type Sellerie,
  type Tronc,
  allonger,
  chercher,
  enPose,
  serrerLesOmoplates,
} from './sur-le-banc';

// WHY: tout est lu dans les sources, en degrés et en mètres. « Devant » se compte depuis la ligne des
// épaules, vue de dessus : zéro, le bras est pile sur le côté ; quatre-vingt-dix, il est droit devant.
export interface ReleveDuDeveloppeAssis {
  corps: ReleveDuCorps;
  poitrineOuverte: number;
  coudesDevant: number;
  brasSousLHorizon: number;
  flexionALaFin: number;
  brasDevantLaVerticaleALaFin: number;
  poignet: number;
}

export interface ReleveDeLElevation {
  coude: number;
  brasEnAvantAuDepart: number;
  brasDevantALaFin: number;
  charge: 'halteres' | 'coussins';
}

export interface ReleveDeLOiseau {
  coude: number;
  mainsAuDepart: 'jointes' | 'paralleles';
  brasDevantALaFin: number;
  avanceeDesEpaules: number;
  reculDesEpaules: number;
}

export interface CorpsInstalle {
  tronc: Tronc;
  jambe: Jambe;
}

const REPRISES = 5;
const EPAULES_BASSES = -4;
const TETE_AU_PLUS: [number, number] = [-60, 60];
const COU_AU_PLUS: [number, number] = [-45, 45];
const COU_EN_ARRIERE_SANS_FORCER = -25;
const TOUR_DU_COUDE: [number, number] = [-60, 60];
const FINESSE_DU_COUDE = 9;
const BRAS_OUVERT_AU_PLUS = 40;
const BRAS_LEVE_AU_PLUS = 5;
const JUPE_ET_SHORT = 0.012;
const RAYON_DU_BRAS = 0.045;
const UN_POING = 0.045;
const UN_CHEVEU = 0.004;
const DOS_DANS_LE_COUSSIN = 0.018;
const OMOPLATES_A_LA_FIN: [number, number] = [0.4, 1];
const LE_LONG_DU_CORPS: Bloc[] = ['bassin', 'flancs', 'haut', 'jambes'];
const VERS_LE_HAUT = new Vector3(0, 1, 0);
const DERRIERE = new Vector3(0, 0, -1);
const DEVANT = new Vector3(0, 0, 1);

const triplet = (vecteur: Vector3) => vecteur.toArray() as Triplet;

const devantLaLigne = (degres: number): Vector3 => {
  const angle = MathUtils.degToRad(degres);
  return new Vector3(Math.cos(angle), 0, Math.sin(angle));
};

const regard = ({ os }: CorpsPose): number =>
  MathUtils.radToDeg(Math.asin(DEVANT.clone().applyQuaternion(os.get('tete')!.rotation).y));

export const regarderA = (hauteur: number, tronc: Tronc, squelette: Squelette): Tronc => {
  const tourner = (tete: number): Tronc => ({ ...tronc, tete, menton: 0 });
  return tourner(
    chercher((tete) => regard(squelette.poser(enPose(tourner(tete)))) - hauteur, ...TETE_AU_PLUS),
  );
};

const regarderDevant = (tronc: Tronc, squelette: Squelette) => regarderA(0, tronc, squelette);

// WHY: la tête posée reste dans l'axe du dossier : ni levée vers le plafond, ni menton sur la poitrine.
// C'est le cou qui recule jusqu'à ce que le crâne touche.
function poserLaTeteDansLAxe(tronc: Tronc, dossier: Plan, squelette: Squelette): Tronc {
  const pente = MathUtils.radToDeg(Math.acos(Math.abs(dossier.axe.y)));
  const dansLAxe = regarderA(pente, tronc, squelette);
  const vide = (menton: number) =>
    (toucher(squelette, squelette.poser(enPose({ ...dansLAxe, menton })), dossier, 'tete')?.ecart ??
      0) + TASSEMENT.tete;
  return { ...dansLAxe, menton: chercher(vide, ...COU_AU_PLUS) };
}

// WHY: assis, la tête se règle une fois le dos en place. La poser sur le dossier à chaque reprise du pont
// coûterait des centaines de calculs pour rien.
const dansLAxeDuDos = (_: Tronc, inclinaison: number): Nuque => ({ tete: inclinaison, menton: 0 });

const adosserLeDos = (
  releve: ReleveDuCorps,
  sellerie: Sellerie,
  squelette: Squelette,
): CorpsInstalle => {
  const { tronc, jambe } = allonger(releve, sellerie, squelette, undefined, dansLAxeDuDos);
  return { tronc: { ...tronc, omoplatesCalees: false }, jambe };
};

// WHY: le dossier d'une machine à élévations s'arrête aux épaules. Le dos s'y pose comme sur un dossier
// entier, mais la tête reste libre, droite au-dessus du buste.
export function adosseLaTeteLibre(
  releve: ReleveDuCorps,
  sellerie: Sellerie,
  squelette: Squelette,
): CorpsInstalle {
  const { tronc, jambe } = adosserLeDos(releve, sellerie, squelette);
  return { tronc: regarderDevant(tronc, squelette), jambe };
}

// WHY: bras pendants ou tirés derrière le buste, les omoplates ressortent et s'enfoncent dans le dossier. Le corps
// s'en écarte alors du peu qu'il faut, comme on se cale contre un coussin.
export function caleContreLeDossier(pose: Pose, dossier: Plan, squelette: Squelette): Triplet {
  const dos = toucher(squelette, squelette.poser(pose), dossier, 'haut');
  const enTrop = Math.max(0, -(dos?.ecart ?? 0) - DOS_DANS_LE_COUSSIN);
  const { normale } = versLeDessus(dossier);
  return triplet(new Vector3(...pose.bassin).addScaledVector(normale, enTrop));
}

// WHY: un haut du dos épais tient la tête loin du dossier. Plutôt que de forcer sur le cou, l'athlète ouvre
// la poitrine : c'est le haut du dos qui ramène la tête en arrière. Un dos plus mince n'en a pas besoin.
export function adosseLaTetePosee(
  releve: ReleveDuCorps,
  poitrineOuverte: number,
  sellerie: Sellerie,
  squelette: Squelette,
): CorpsInstalle {
  const installer = (extensionThoracique: number): CorpsInstalle => {
    const corps = adosserLeDos({ ...releve, extensionThoracique }, sellerie, squelette);
    return { ...corps, tronc: poserLaTeteDansLAxe(corps.tronc, sellerie.dossier, squelette) };
  };
  const naturel = installer(releve.extensionThoracique);
  const forcee = (naturel.tronc.menton ?? 0) < COU_EN_ARRIERE_SANS_FORCER;
  return forcee ? installer(poitrineOuverte) : naturel;
}

export const droit = (
  buste: number,
  installer: Installer,
  squelette: Squelette,
  allure: Pick<Pose, 'omoplates' | 'dos'> = {},
): CorpsInstalle => {
  const pencher = (penche: number): Tronc => ({
    bassin: [0, 0, 0],
    penche,
    haussement: EPAULES_BASSES,
    ...allure,
  });
  const penche = enArriere(squelette.poser(enPose(pencher(0)))) - buste;
  const tronc = regarderDevant(pencher(penche), squelette);
  const { bassin, jambe, jambeDroite } = installer(tronc, squelette);
  return { tronc: { ...tronc, bassin, ...(jambeDroite && { jambeDroite }) }, jambe };
};

// WHY: la machine tient la poignée sur un arc, à largeur fixe, et l'avant-bras reste sous elle. Le coude ne
// garde alors qu'une liberté, tourner autour de la ligne qui va de l'épaule à la main : on l'y place pour que,
// vu de dessus, il reste à l'angle relevé du bas jusqu'en haut.
export function pousserAuDessus(
  releve: ReleveDuDeveloppeAssis,
  axeDessine: Triplet,
  { tronc, jambe }: CorpsInstalle,
  squelette: Squelette,
): { poser: AuFilDuGeste; pivot: Triplet } {
  const dehors = devantLaLigne(releve.coudesDevant);
  const auTravers = devantLaLigne(releve.coudesDevant + 90);
  let epaule = epauleDe(squelette.poser(enPose(tronc)));
  const tenir = (main: Vector3, tour = 0): Pose => {
    const ligne = main.clone().sub(epaule).normalize();
    const versLeCoude = horsDe(dehors, ligne).normalize().applyAxisAngle(ligne, tour);
    return {
      ...tronc,
      jambe,
      bras: {
        main: triplet(main),
        coude: triplet(versLeCoude),
        prise: [-1, 0, 0],
        poignet: releve.poignet,
      },
    };
  };
  const deTravers = (posee: CorpsPose) =>
    coudeDe(posee).clone().sub(epauleDe(posee)).dot(auTravers);
  const coudesALAngle = (main: Vector3): Pose => {
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      epaule = epauleDe(squelette.poser(tenir(main)));
    }
    const tour = chercher(
      (degres) => deTravers(squelette.poser(tenir(main, MathUtils.degToRad(degres)))),
      ...TOUR_DU_COUDE,
      FINESSE_DU_COUDE,
    );
    return tenir(main, MathUtils.degToRad(tour));
  };
  const auDepart = (): Vector3 => {
    const angle = MathUtils.degToRad(releve.brasSousLHorizon);
    const versLeCoude = dehors
      .clone()
      .multiplyScalar(Math.cos(angle))
      .addScaledVector(VERS_LE_HAUT, -Math.sin(angle))
      .multiplyScalar(squelette.longueur('epaule', 'coude'));
    let avantBras = squelette.longueur('coude', 'poignet');
    let main = new Vector3();
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      main = epaule.clone().add(versLeCoude).addScaledVector(VERS_LE_HAUT, avantBras);
      const posee = squelette.poser(tenir(main));
      epaule = epauleDe(posee);
      avantBras = posee.mains.G.prise.distanceTo(coudeDe(posee));
    }
    return main;
  };
  const depart = auDepart();
  const portee = squelette.portee({ prise: [-1, 0, 0] });
  const avancee = Math.tan(MathUtils.degToRad(releve.brasDevantLaVerticaleALaFin));
  const auDessusDeLEpaule = (hauteur: number): Vector3 =>
    new Vector3(depart.x, hauteur, epaule.z + avancee * (hauteur - epaule.y));
  const tendu = chercher(
    (hauteur) =>
      releve.flexionALaFin - pliDuCoude(squelette.poser(coudesALAngle(auDessusDeLEpaule(hauteur)))),
    depart.y,
    depart.y + portee,
  );
  const fin = auDessusDeLEpaule(tendu);
  const axe = aEgaleDistance(new Vector3(...axeDessine), depart, fin);
  return {
    poser: (part) => coudesALAngle(surLArc(axe, depart, fin, part)),
    pivot: triplet(axe),
  };
}

// WHY: à l'élévation comme à l'oiseau, le bras est une arche rigide : le coude garde le même angle et seule
// l'épaule tourne. L'arche se plie du côté opposé à celui où regarde le coude.
function enArche(
  bras: Vector3,
  coude: Vector3,
  flexion: number,
  pouce: (bras: Vector3, avant: Vector3) => Vector3,
): Bras {
  const angle = MathUtils.degToRad(flexion);
  const versLeCoude = horsDe(coude, bras).normalize();
  const avant = bras
    .clone()
    .multiplyScalar(Math.cos(angle))
    .addScaledVector(versLeCoude, -Math.sin(angle));
  return {
    bras: triplet(bras),
    avant: triplet(avant),
    coude: triplet(versLeCoude),
    prise: triplet(horsDe(pouce(bras, avant), avant).normalize()),
  };
}

const versLAvantDuPli = (bras: Vector3) => bras.clone().add(DEVANT);
const versLEpaule = (bras: Vector3) => bras.clone().negate();

const tournerDe = (de: Vector3, a: Vector3, part: number): Vector3 =>
  de
    .clone()
    .applyQuaternion(new Quaternion().slerp(new Quaternion().setFromUnitVectors(de, a), part));

function jourLeLongDuCorps(
  squelette: Squelette,
  posee: CorpsPose,
  pieces: Piece[],
  blocs: Bloc[],
): number {
  const jours = pieces.map(jourAutourDe);
  let jour = Infinity;
  for (const bloc of blocs) {
    squelette.parcourirLaPeau(posee, bloc, (lieu) => {
      for (const jourDe of jours) jour = Math.min(jour, jourDe(lieu));
    });
  }
  return jour;
}

const basDuBras = (posee: CorpsPose): Piece => ({
  de: epauleDe(posee).clone().lerp(coudeDe(posee), 0.6),
  a: coudeDe(posee),
  rayon: RAYON_DU_BRAS,
});

// WHY: le levier d'une machine tourne autour d'un axe fixe et emporte le bras et l'avant-bras d'un seul bloc.
// Il n'y a qu'un axe qui mène du départ à la fin ; c'est aussi lui qui garde l'avant-bras à plat en route.
function surLeLevier(depart: Vector3, fin: Vector3) {
  const repere = (bras: Vector3) => {
    const coude = horsDe(DERRIERE, bras).normalize();
    const cote = bras.clone().cross(coude);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(bras, coude, cote));
  };
  const [auDepart, aLaFin] = [depart, fin].map(repere);
  return (part: number): [bras: Vector3, coude: Vector3] => {
    const rotation = auDepart.clone().slerp(aLaFin, part);
    return [new Vector3(1, 0, 0), new Vector3(0, 1, 0)].map((axe) =>
      axe.applyQuaternion(rotation),
    ) as [Vector3, Vector3];
  };
}

export function elever(
  { coude, brasEnAvantAuDepart, brasDevantALaFin, charge }: ReleveDeLElevation,
  { tronc, jambe }: CorpsInstalle,
  squelette: Squelette,
): AuFilDuGeste {
  const pouce = charge === 'halteres' ? versLAvantDuPli : versLEpaule;
  const poser = (bras: Vector3, versLeCoude = DERRIERE): Pose => ({
    ...tronc,
    jambe,
    bras: enArche(bras, versLeCoude, coude, pouce),
  });
  const enAvant = MathUtils.degToRad(brasEnAvantAuDepart);
  const leLongDuBuste = (ouverture: number) => {
    const angle = MathUtils.degToRad(ouverture);
    return new Vector3(
      Math.sin(angle),
      -Math.cos(angle) * Math.cos(enAvant),
      Math.cos(angle) * Math.sin(enAvant),
    );
  };
  const jour = (ouverture: number): number => {
    const posee = squelette.poser(poser(leLongDuBuste(ouverture)));
    return charge === 'halteres'
      ? jourLeLongDuCorps(
          squelette,
          posee,
          piecesTenues('halteres', posee.mains),
          LE_LONG_DU_CORPS,
        ) - JUPE_ET_SHORT
      : jourLeLongDuCorps(squelette, posee, [basDuBras(posee)], ['flancs']) + TASSEMENT.flancs;
  };
  const depart = leLongDuBuste(chercher(jour, 0, BRAS_OUVERT_AU_PLUS));
  // WHY: la main tient l'haltère sous l'avant-bras. Coude pile à l'horizontale, la charge resterait quatre
  // centimètres trop bas : le bras monte d'un rien, pour que coude et charge encadrent la hauteur d'épaule.
  const enHaut = (leve: number) => {
    const angle = MathUtils.degToRad(leve);
    return devantLaLigne(brasDevantALaFin)
      .multiplyScalar(Math.cos(angle))
      .addScaledVector(VERS_LE_HAUT, Math.sin(angle));
  };
  const auDessusDeLEpaule = (leve: number): number => {
    const posee = squelette.poser(poser(enHaut(leve)));
    return coudeDe(posee).y + posee.mains.G.prise.y - 2 * epauleDe(posee).y;
  };
  const fin = enHaut(charge === 'halteres' ? chercher(auDessusDeLEpaule, 0, BRAS_LEVE_AU_PLUS) : 0);
  if (charge === 'halteres') return (part) => poser(tournerDe(depart, fin, part));
  const emporter = surLeLevier(depart, fin);
  return (part) => poser(...emporter(part));
}

export function ouvrirLesBras(
  releve: ReleveDeLOiseau,
  { tronc, jambe }: CorpsInstalle,
  squelette: Squelette,
): AuFilDuGeste {
  const avancees = serrerLesOmoplates(-releve.avanceeDesEpaules, squelette);
  const serrees = serrerLesOmoplates(releve.reculDesEpaules, squelette);
  const poser = (devant: number, part: number): Pose => ({
    ...tronc,
    jambe,
    omoplates: MathUtils.lerp(avancees, serrees, MathUtils.smoothstep(part, ...OMOPLATES_A_LA_FIN)),
    bras: enArche(devantLaLigne(devant), devantLaLigne(devant - 90), releve.coude, () =>
      VERS_LE_HAUT.clone(),
    ),
  });
  const ecart = (devant: number): number => {
    const posee = squelette.poser(poser(devant, 0));
    const { x } = posee.mains.G.prise;
    return releve.mainsAuDepart === 'jointes' ? x - UN_POING - UN_CHEVEU : x - epauleDe(posee).x;
  };
  const auDepart = chercher(ecart, 60, 120);
  return (part) => poser(MathUtils.lerp(auDepart, releve.brasDevantALaFin, part), part);
}

function centreDuCercle(a: Vector3, b: Vector3, c: Vector3, plan: ['x', 'y' | 'z']): Vector3 {
  const [u, v] = plan;
  const [ab, ac] = [b, c].map((lieu) => [lieu[u] - a[u], lieu[v] - a[v]]);
  const [carreB, carreC] = [ab, ac].map(([x, y]) => (x * x + y * y) / 2);
  const determinant = ab[0] * ac[1] - ab[1] * ac[0];
  const centre = a.clone();
  centre[u] += (carreB * ac[1] - carreC * ab[1]) / determinant;
  centre[v] += (carreC * ab[0] - carreB * ac[0]) / determinant;
  return centre;
}

const TROIS_LIEUX = [0, 0.5, 1];

// WHY: un levier garde sa longueur. Son axe est donc le centre du cercle que décrit la charge, et non un
// point choisi à l'œil : derrière l'épaule aux élévations, au-dessus d'elle à l'oiseau.
export function axeDuLevier(
  poser: AuFilDuGeste,
  squelette: Squelette,
  dessine: Triplet,
  suivre: { type: 'mains' } | { type: 'coussins'; horsDuCoude: number },
): Triplet {
  const [a, b, c] = TROIS_LIEUX.map((part) => {
    const posee = squelette.poser(poser(part));
    return suivre.type === 'mains'
      ? posee.mains.G.prise
      : coussinDuCoude(posee, 'G', suivre.horsDuCoude).de;
  });
  const [, y, z] = dessine;
  const deFace = suivre.type === 'coussins';
  const centre = centreDuCercle(a, b, c, ['x', deFace ? 'y' : 'z']);
  return triplet(deFace ? centre.setZ(z) : centre.setY(y));
}

// WHY: le coussin appuie sur la peau du bas du bras, du coude et de l'avant-bras, pas sur l'os. Chaque statue
// a son épaisseur de membre : on pose donc le coussin sur le point de peau qui dépasse le plus.
export function epaisseurDuCoude(poser: AuFilDuGeste, squelette: Squelette): number {
  const horsDeLOs = (part: number): number => {
    const posee = squelette.poser(poser(part));
    const { dehors } = repereDuCoude(posee, 'G');
    const { de, a, rayon } = coussinDuCoude(posee, 'G', 0);
    const axe = a.clone().sub(de);
    const longueur = axe.length();
    axe.divideScalar(longueur);
    let auPlus = 0;
    for (const bloc of ['bras', 'avantBras'] as const) {
      squelette.parcourirLaPeau(posee, bloc, (lieu) => {
        const depuis = lieu.clone().sub(de);
        const [long, hors] = [depuis.dot(axe), depuis.dot(dehors)];
        const deCote = Math.sqrt(Math.max(0, depuis.lengthSq() - long ** 2 - hors ** 2));
        if (long < 0 || long > longueur || deCote > rayon) return;
        auPlus = Math.max(auPlus, hors + Math.sqrt(rayon ** 2 - deCote ** 2));
      });
    }
    return auPlus;
  };
  return Math.max(...TROIS_LIEUX.map(horsDeLOs)) - TASSEMENT.avantBras;
}
