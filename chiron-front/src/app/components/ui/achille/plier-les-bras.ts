import { MathUtils, Vector3 } from 'three';
import { type Piece, jourAutourDe, piecesTenues } from './accessoires';
import type { AuFilDuGeste } from './developper';
import type { CorpsInstalle } from './lever-les-bras';
import type { Bloc } from './peau-d-appui';
import type { CorpsPose, Pose, Squelette, Triplet } from './pose';
import { coudeDe, epauleDe, horsDe } from './reperes';
import { DEMI_EPAISSEUR, type Plan, versLeDessus } from './sellerie';
import { chercher } from './sur-le-banc';

type DuDebutALaFin = [auDepart: number, aLaFin: number];

type LargeurDesMains = number | 'auxCuisses';
type MainDuCurl = 'quiTourne' | 'marteau' | 'supination' | 'demiSupination' | 'enV';

// WHY: tout est lu dans les sources, en degrés et en largeurs d'épaules. Le bras se compte depuis la verticale, vers
// l'avant : zéro, il pend ; cent quatre-vingts, il est levé. L'ouverture est celle de l'avant-bras, vue de dessus.
export interface ReleveDuCoude {
  bras: number;
  serre?: number;
  flexion: DuDebutALaFin;
  ouverture: number;
  main: MainDuCurl;
  mains:
    | { type: 'halteres' }
    | { type: 'barreCoudee' }
    | { type: 'carrures'; largeur: [LargeurDesMains, LargeurDesMains] };
}

const REPRISES = 4;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const TOURNE_ENTRE: DuDebutALaFin = [0.2, 0.5];
const DEMI_TOUR_DE_LA_BARRE_COUDEE = 24;
// WHY: une barre coudée se tient dans ses pentes, et leur milieu est toujours au même endroit : la carrure n'y
// change rien.
const DANS_LES_PENTES_DE_LA_BARRE: DuDebutALaFin = [0.24, 0.24];
const PENTE_DU_V = 37;
const BRAS_OUVERT: DuDebutALaFin = [0, 30];
const BRAS_EN_LIGNE: DuDebutALaFin = [-15, 30];
const DE_COTE_AU_PLUS = 0.95;
const FINESSE = 9;
const JUPE_ET_SHORT = 0.012;
const BAS_DU_BRAS = 0.35;
const LE_LONG_DES_CUISSES: DuDebutALaFin = [0.08, 0.38];
const VERS_LA_MI_COURSE = [0.15, 0.25, 0.35, 0.45, 0.55];
const AVANT_BRAS_ECARTE_AU_PLUS = 40;
const EN_BUTEE_AU_PLUS_TOT = 0.8;
const CHAIR_QUI_CEDE = 0.006;
const LES_CUISSES: Bloc[] = ['bassin', 'jambes'];
const L_EPAULE: Bloc[] = ['haut', 'flancs', 'poitrine'];
const DEHORS = new Vector3(1, 0, 0);

const triplet = (vecteur: Vector3) => vecteur.toArray() as Triplet;

const tournerVers = (de: Vector3, a: Vector3, degres: number): Vector3 => {
  const angle = MathUtils.degToRad(degres);
  return de.clone().multiplyScalar(Math.cos(angle)).addScaledVector(a, Math.sin(angle));
};

function jourAvec(squelette: Squelette, posee: CorpsPose, pieces: Piece[], blocs: Bloc[]): number {
  const jours = pieces.map(jourAutourDe);
  let jour = Infinity;
  for (const bloc of blocs) {
    squelette.parcourirLaPeau(posee, bloc, (lieu) => {
      for (const jourDe of jours) jour = Math.min(jour, jourDe(lieu));
    });
  }
  return jour;
}

// WHY: sur un banc incliné, le bras pend à côté du dossier et passe derrière lui. Seule l'épaule s'y appuie :
// le reste du bras longe le bord du coussin sans y entrer.
function jourAuBordDuDossier(squelette: Squelette, posee: CorpsPose, dossier: Plan): number {
  const { origine, axe, normale, travers, longueur, demiLargeur } = versLeDessus(dossier);
  const epaule = epauleDe(posee);
  const bras = coudeDe(posee).clone().sub(epaule);
  let jour = Infinity;
  const depuis = new Vector3();
  for (const bloc of ['bras', 'avantBras'] as const) {
    squelette.parcourirLaPeau(posee, bloc, (lieu, { x }) => {
      if (x < 0) return;
      if (depuis.copy(lieu).sub(epaule).dot(bras) / bras.lengthSq() < BAS_DU_BRAS) return;
      depuis.copy(lieu).sub(origine);
      const long = depuis.dot(axe);
      if (long < 0 || long > longueur) return;
      const auBord = depuis.dot(travers) - demiLargeur;
      const auDessus = Math.abs(depuis.dot(normale)) - DEMI_EPAISSEUR;
      jour = Math.min(jour, Math.max(auBord, auDessus));
    });
  }
  return jour;
}

interface Membre {
  bras: Vector3;
  versLePli: Vector3;
}

// WHY: au curl comme à l'extension, le bras ne bouge pas : seul l'avant-bras tourne autour du coude. Main
// libre, il tourne dans un plan fixe. Quand la main tient une barre ou une corde, c'est la charge qui fixe
// l'écart des mains, et l'avant-bras se penche de côté juste ce qu'il faut pour l'atteindre.
export function plierLesCoudes(
  releve: ReleveDuCoude,
  { tronc, jambe }: CorpsInstalle,
  squelette: Squelette,
  dossier?: Plan,
): AuFilDuGeste {
  const { mains } = releve;
  const libres = mains.type === 'halteres';
  const leve = MathUtils.degToRad(releve.bras);
  const avantBras = squelette.portee({}) - squelette.longueur('epaule', 'coude');
  const tendu = releve.flexion[0] < releve.flexion[1] ? 0 : 1;

  const ouvrirLeBras = (degres: number, contourne = 0): Membre => {
    const angle = MathUtils.degToRad(degres);
    const tourne = MathUtils.degToRad(releve.ouverture + contourne);
    const bras = new Vector3(
      Math.sin(angle),
      -Math.cos(leve) * Math.cos(angle),
      Math.sin(leve) * Math.cos(angle),
    );
    const plan = new Vector3(
      Math.sin(tourne),
      Math.cos(tourne) * Math.sin(leve),
      Math.cos(tourne) * Math.cos(leve),
    );
    return { bras, versLePli: horsDe(plan, bras).normalize() };
  };

  const pouceDe = (part: number, neutre: Vector3, avant: Vector3): Vector3 => {
    const versLExterieur = libres ? neutre.clone().cross(avant).normalize() : DEHORS.clone();
    switch (releve.main) {
      case 'marteau':
        return neutre;
      case 'supination':
        return versLExterieur;
      case 'demiSupination':
        return tournerVers(versLExterieur, neutre, DEMI_TOUR_DE_LA_BARRE_COUDEE);
      case 'enV':
        return tournerVers(versLExterieur.negate(), neutre, PENTE_DU_V);
      case 'quiTourne':
        return tournerVers(
          neutre,
          versLExterieur,
          90 * MathUtils.smoothstep(part, ...TOURNE_ENTRE),
        );
    }
  };

  const plierDansLePlan = ({ bras, versLePli }: Membre, flexion: number) => ({
    avant: tournerVers(bras, versLePli, flexion),
    neutre: tournerVers(versLePli, bras, -flexion),
  });

  const plierDeCote = ({ bras }: Membre, flexion: number, deCote: number) => {
    const reste = Math.sqrt(1 - deCote ** 2);
    const cosinus =
      (Math.cos(MathUtils.degToRad(flexion)) - deCote * bras.x) /
      (reste * Math.hypot(bras.y, bras.z));
    const profil = leve + Math.acos(MathUtils.clamp(cosinus, -1, 1));
    return {
      avant: new Vector3(deCote, -Math.cos(profil) * reste, Math.sin(profil) * reste),
      neutre: new Vector3(0, Math.sin(profil), Math.cos(profil)),
    };
  };

  let butee = releve.flexion;
  const enPosant = (part: number, membre: Membre, deCote?: number): Pose => {
    const flexion = MathUtils.lerp(...butee, part);
    const { avant, neutre } =
      deCote === undefined
        ? plierDansLePlan(membre, flexion)
        : plierDeCote(membre, flexion, deCote);
    return {
      ...tronc,
      jambe,
      bras: {
        bras: triplet(membre.bras),
        avant: triplet(avant),
        coude: triplet(membre.versLePli.clone().negate()),
        prise: triplet(pouceDe(part, neutre, avant)),
        fixe: true,
      },
    };
  };

  const versLaCharge = (part: number, membre: Membre, ecart: number): number => {
    let deCote = membre.bras.x;
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const { prise } = squelette.poser(enPosant(part, membre, deCote)).mains.G;
      deCote += (ecart - prise.x) / avantBras;
      deCote = MathUtils.clamp(deCote, -DE_COTE_AU_PLUS, DE_COTE_AU_PLUS);
    }
    return deCote;
  };

  if (mains.type === 'halteres') {
    const jourDeLaCharge = (part: number, membre: Membre, blocs: Bloc[]) => {
      const posee = squelette.poser(enPosant(part, membre));
      return jourAvec(squelette, posee, piecesTenues('halteres', posee.mains), blocs);
    };
    const horsDuCorps = (part: number, membre: Membre) =>
      jourDeLaCharge(part, membre, LES_CUISSES) - JUPE_ET_SHORT;
    const auDepart = (ouvert: number): number => {
      const pendu = ouvrirLeBras(ouvert);
      const auDossier =
        dossier && jourAuBordDuDossier(squelette, squelette.poser(enPosant(0, pendu)), dossier);
      return Math.min(horsDuCorps(0, pendu), auDossier ?? Infinity);
    };
    const ouvert = chercher(auDepart, ...BRAS_OUVERT, FINESSE);
    // WHY: le bras pend, tiré par son haltère. Quand la hanche est sur le chemin, ce n'est pas lui qui
    // s'écarte : l'avant-bras la contourne en tournant vers l'extérieur.
    const enContournant = (contourne: number): number => {
      const tourne = ouvrirLeBras(ouvert, contourne);
      return Math.min(...VERS_LA_MI_COURSE.map((part) => horsDuCorps(part, tourne)));
    };
    const membre = ouvrirLeBras(
      ouvert,
      chercher(enContournant, 0, AVANT_BRAS_ECARTE_AU_PLUS, FINESSE),
    );
    // WHY: un biceps épais arrête l'avant-bras un peu plus tôt : la répétition est finie quand l'haltère
    // touche le devant de l'épaule. Il s'y pose, il n'y entre pas.
    const auBout = chercher(
      (part) => -CHAIR_QUI_CEDE - jourDeLaCharge(part, membre, L_EPAULE),
      EN_BUTEE_AU_PLUS_TOT,
      1,
      FINESSE,
    );
    const [depart, fin] = releve.flexion;
    butee = [depart, MathUtils.lerp(depart, fin, auBout)];
    return (part) => enPosant(part, membre);
  }

  // WHY: bras tendu, l'épaule, le coude et la main sont sur une même ligne. C'est l'écart des mains qui ouvre
  // donc le bras, et un coude posé ailleurs ne pourrait jamais se tendre.
  const enLigneAvec = (ecart: number): Membre => {
    if (releve.serre !== undefined) return ouvrirLeBras(-releve.serre);
    const horsDeLaLigne = (ouvert: number) => {
      const membre = ouvrirLeBras(ouvert);
      return membre.bras.x - versLaCharge(tendu, membre, ecart);
    };
    return ouvrirLeBras(chercher(horsDeLaLigne, ...BRAS_EN_LIGNE, FINESSE));
  };
  const tenirA = (part: number, membre: Membre, ecart: number): Pose =>
    enPosant(part, membre, versLaCharge(part, membre, ecart));
  const enCarrures = (largeur: number) =>
    largeur * (squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION);
  const horsDesCuisses = (ecart: number): number => {
    const posee = squelette.poser(tenirA(1, enLigneAvec(ecart), ecart));
    const poings = piecesTenues('leviers', posee.mains);
    return jourAvec(squelette, posee, poings, LES_CUISSES) - JUPE_ET_SHORT;
  };
  const [auDepart, aLaFin] =
    mains.type === 'barreCoudee'
      ? DANS_LES_PENTES_DE_LA_BARRE
      : mains.largeur.map((largeur) =>
          largeur === 'auxCuisses'
            ? chercher(horsDesCuisses, ...LE_LONG_DES_CUISSES, FINESSE)
            : enCarrures(largeur),
        );
  const membre = enLigneAvec(tendu ? aLaFin : auDepart);
  return (part) => tenirA(part, membre, MathUtils.lerp(auDepart, aLaFin, part ** 2));
}
