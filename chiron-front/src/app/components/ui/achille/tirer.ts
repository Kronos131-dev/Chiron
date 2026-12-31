import { MathUtils, Vector3 } from 'three';
import { type Accessoire, jourAutourDe, piecesTenues } from './accessoires';
import type { AuFilDuGeste } from './developper';
import { type Endroit, niveauDe } from './developper-la-barre';
import type { Bloc } from './peau-d-appui';
import type { Installer } from './installer';
import type { CorpsPose, Pose, Squelette, Triplet } from './pose';
import { TASSEMENT } from './sellerie';
import { type Tronc, chercher, enPose, serrerLesOmoplates } from './sur-le-banc';

type DuDebutALaFin = [auDepart: number, aLaFin: number];

export type Arrivee =
  | { type: 'contact'; endroit: Endroit }
  | { type: 'coudeDerriere'; endroit: Endroit; recul: number }
  | { type: 'surLArc'; recul: number }
  | { type: 'contreLesCotes'; recul: number }
  | { type: 'presDeLEpaule'; plusBas: number; devant: number };

// WHY: tout est lu dans les sources, en degrés et en mètres : l'inclinaison du buste, la direction du bras
// tendu, l'endroit du corps où la charge arrive, l'ouverture des coudes. Le reste se calcule sur la statue.
export interface ReleveDuTirage {
  buste: number;
  poitrineOuverte: number;
  regardVersLeHaut: DuDebutALaFin;
  avanceeDesEpaules: number;
  reculDesEpaules: number;
  brasAuDepart: number | 'versLaPoulie';
  flexionAuDepart: number;
  prise: { largeur: { carrures: number } | { ecart: number }; pouce: Triplet };
  accessoire: Accessoire;
  arrivee: Arrivee;
  coudes: number | 'sousLaCharge';
  pliAuDepart: number;
}

export type Trajet =
  | { type: 'cable' | 'levier' | 'barreAncree'; centre: Triplet }
  | { type: 'libre' };

export interface Tirage {
  poser: AuFilDuGeste;
  centre: Triplet;
}

interface Fin {
  main: Vector3;
  sens: number;
}

const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const REPRISES = 5;
const OMOPLATES_D_ABORD = 0.6;
const OUVERT_AU_PLUS_CONTRE_LES_COTES = 60;
const MI_COURSE = 0.5;
const PREMIER_PAS = 0.02;
const CENTIMETRE = 0.01;
const MILLIMETRE = 0.001;
const PORTEE_LA_PLUS_COURTE = 0.97;
const LOIN_DU_CORPS = 0.35;
const DANS_LE_CORPS = -0.12;
const AUTOUR_DU_NIVEAU = 0.018;
const DEMI_STERNUM = 0.12;
const GARDE_DU_VISAGE = 0.02;
const DETOUR_AU_PLUS = 0.18;
const BRAS_ENCORE_TENDUS = [0.03, 0.06, 0.1, 0.15, 0.2];
const PASSAGES = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9];
const OUVERTURE_AU_PLUS = 120;
const COUDE_LE_LONG_DU_CORPS = 12;
const REFUS_PAR_DEGRE = 0.05;
const EPAULES_BASSES = -4;
const MONTEE_DE_L_EPAULE = 24;
const DEVANT_DU_CORPS: Bloc[] = ['poitrine', 'haut', 'reins', 'bassin', 'flancs'];
const VISAGE: Bloc[] = ['tete', 'nuque'];
const DE_COTE = new Vector3(1, 0, 0);
const DEVANT = new Vector3(0, 0, 1);
const VERS_LE_SOL = new Vector3(0, -1, 0);
const DU_NOMBRIL_AUX_CLAVICULES: DuDebutALaFin = [0, 1];

const ligneDuBuste = ({ os }: CorpsPose): Vector3 =>
  os.get('cou')!.position.clone().sub(os.get('bassin')!.position).normalize();

const enArriere = (posee: CorpsPose): number => {
  const { y, z } = ligneDuBuste(posee);
  return MathUtils.radToDeg(Math.atan2(-z, y));
};

const epauleDe = ({ os }: CorpsPose) => os.get('brasHautG')!.position;
const coudeDe = ({ os }: CorpsPose) => os.get('avantHautG')!.position;

const horsDe = (vecteur: Vector3, axe: Vector3) =>
  vecteur.clone().addScaledVector(axe, -vecteur.dot(axe));

const pliDuCoude = (posee: CorpsPose): number =>
  MathUtils.radToDeg(
    coudeDe(posee)
      .clone()
      .sub(epauleDe(posee))
      .angleTo(posee.mains.G.poignet.clone().sub(coudeDe(posee))),
  );

const ouverture = (posee: CorpsPose): number => {
  const bras = coudeDe(posee).clone().sub(epauleDe(posee));
  return MathUtils.radToDeg(Math.atan2(bras.x, -bras.dot(ligneDuBuste(posee))));
};

// WHY: l'omoplate suit le bras : elle ne bouge presque pas coude au corps, et monte de 24° quand le bras est
// au zénith (Ludewig 2009). Bras tendus vers la charge, on la laisse donc filer avec lui.
const monteeNaturelle = (elevation: number) =>
  MONTEE_DE_L_EPAULE * MathUtils.clamp((elevation + 0.35) / 1.3, 0, 1);

export function jourEntre(
  squelette: Squelette,
  posee: CorpsPose,
  accessoire: Accessoire,
  blocs: Bloc[],
  ancre?: Vector3,
): number {
  const jours = piecesTenues(accessoire, posee.mains, ancre).map(jourAutourDe);
  let jour = Infinity;
  for (const bloc of blocs) {
    squelette.parcourirLaPeau(posee, bloc, (lieu) => {
      for (const jourDe of jours) jour = Math.min(jour, jourDe(lieu));
    });
  }
  return jour;
}

// WHY: la machine se règle à la taille de chacun. Le levier garde sa longueur du début à la fin de la
// répétition : son axe est donc à égale distance des deux mains, au plus près de l'endroit dessiné.
function aEgaleDistance(centre: Vector3, depart: Vector3, fin: Vector3): Vector3 {
  const corde = fin.clone().sub(depart).setX(0).normalize();
  const milieu = depart.clone().add(fin).divideScalar(2);
  return centre.clone().addScaledVector(corde, milieu.sub(centre).dot(corde));
}

const surLArc = (centre: Vector3, depart: Vector3, fin: Vector3, part: number): Vector3 => {
  const [a, b] = [depart, fin].map((lieu) => lieu.clone().sub(centre).setX(0));
  const angle = a.angleTo(b) * Math.sign(a.clone().cross(b).x || 1);
  const x = MathUtils.lerp(depart.x, fin.x, part);
  return a
    .applyAxisAngle(DE_COTE, angle * part)
    .add(centre)
    .setX(x);
};

function auMoindreCout(cout: (essai: number) => number, bas: number, haut: number): number {
  let [retenu, pas] = [bas, (haut - bas) / 12];
  let moindre = Infinity;
  for (let essai = bas; essai <= haut; essai += pas) {
    if (cout(essai) >= moindre) continue;
    moindre = cout(essai);
    retenu = essai;
  }
  for (pas /= 2; pas > 0.4; pas /= 2) {
    const [voisin] = [retenu - pas, retenu, retenu + pas].sort((a, b) => cout(a) - cout(b));
    retenu = voisin;
  }
  return retenu;
}

export function devantDuBuste(squelette: Squelette, posee: CorpsPose, endroit: Endroit): Vector3 {
  const vise = niveauDe(squelette.contours!.jalons, endroit);
  const axe = ligneDuBuste(posee);
  const dehors = new Vector3(0, -axe.z, axe.y);
  let lieu = new Vector3();
  let auPlus = -Infinity;
  for (const bloc of DEVANT_DU_CORPS) {
    squelette.parcourirLaPeau(posee, bloc, (point, auRepos) => {
      const enFace = Math.abs(auRepos.x) < DEMI_STERNUM && auRepos.z > 0;
      const avancee = point.dot(dehors);
      if (!enFace || Math.abs(auRepos.y - vise) > AUTOUR_DU_NIVEAU || avancee < auPlus) return;
      auPlus = avancee;
      lieu = point.clone();
    });
  }
  return lieu;
}

export function tirer(
  releve: ReleveDuTirage,
  installer: Installer,
  trajet: Trajet,
  squelette: Squelette,
): Tirage {
  const { arrivee, accessoire, coudes } = releve;
  const { largeur, pouce } = releve.prise;
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const ecart = 'carrures' in largeur ? largeur.carrures * carrure : largeur.ecart;
  const centre = trajet.type === 'libre' ? new Vector3() : new Vector3(...trajet.centre);
  const ancre = trajet.type === 'cable' ? centre : undefined;
  const avancees = serrerLesOmoplates(-releve.avanceeDesEpaules, squelette);
  const serrees = serrerLesOmoplates(releve.reculDesEpaules, squelette);
  let etirees = 0;
  let elan = 1;

  const dresser = (penche: number, part: number): Tronc => {
    const poitrine = -releve.poitrineOuverte * MathUtils.smoothstep(part, 0, 1);
    const tirees = 1 - (1 - Math.min(1, part / OMOPLATES_D_ABORD)) ** elan;
    return {
      bassin: [0, 0, 0],
      penche,
      poitrine,
      omoplates: MathUtils.lerp(avancees, serrees, tirees),
      haussement: MathUtils.lerp(etirees, EPAULES_BASSES, tirees),
      omoplatesCalees: true,
      tete: -MathUtils.lerp(...releve.regardVersLeHaut, part) - penche - poitrine,
    };
  };
  const penche = enArriere(squelette.poser(enPose(dresser(0, MI_COURSE)))) - releve.buste;
  const { bassin, jambe } = installer(dresser(penche, MI_COURSE), squelette);
  const enPlace = (part: number, main: Vector3, coude: Vector3): Pose => ({
    ...dresser(penche, part),
    bassin,
    jambe,
    bras: {
      main: main.toArray() as Triplet,
      coude: coude.toArray() as Triplet,
      prise: pouce,
    },
  });
  const sansLesBras = (part: number) =>
    squelette.poser(enPose({ ...dresser(penche, part), bassin }, jambe));

  const versLaCharge = (depuis: Vector3): Vector3 => {
    if (ancre) return ancre.clone().sub(depuis).setX(0).normalize();
    if (trajet.type === 'libre') return VERS_LE_SOL.clone();
    const levier = depuis.clone().sub(centre).setX(0).normalize();
    const tangente = new Vector3(0, -levier.z, levier.y);
    const sens = trajet.type === 'barreAncree' ? VERS_LE_SOL : DEVANT;
    return tangente.multiplyScalar(Math.sign(tangente.dot(sens)) || 1);
  };

  const viserLeCoude = (part: number, main: Vector3, sens: number): Vector3 => {
    const posee = sansLesBras(part);
    const ligne = main.clone().sub(epauleDe(posee)).normalize();
    const versLeBas = horsDe(ligneDuBuste(posee).negate(), ligne).normalize();
    const versLeDehors = horsDe(horsDe(DE_COTE, versLeBas), ligne).normalize();
    const angle = MathUtils.degToRad(sens);
    return versLeBas.multiplyScalar(Math.cos(angle)).addScaledVector(versLeDehors, Math.sin(angle));
  };
  const poserLaMain = (part: number, main: Vector3, sens: number) =>
    enPlace(part, main, viserLeCoude(part, main, sens));

  const auDepart = (): Vector3 => {
    const portee = squelette.portee({ prise: pouce });
    let main = new Vector3();
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const posee = sansLesBras(0);
      const epaule = epauleDe(posee);
      const angle = MathUtils.degToRad(Number(releve.brasAuDepart));
      const direction =
        releve.brasAuDepart === 'versLaPoulie'
          ? versLaCharge(epaule)
          : new Vector3(0, Math.sin(angle), Math.cos(angle));
      const a = (distance: number) =>
        epaule
          .clone()
          .addScaledVector(direction, Math.sqrt(distance ** 2 - (ecart - epaule.x) ** 2))
          .setX(ecart);
      const distance = chercher(
        (essai) =>
          pliDuCoude(squelette.poser(poserLaMain(0, a(essai), releve.pliAuDepart))) -
          releve.flexionAuDepart,
        portee * PORTEE_LA_PLUS_COURTE,
        portee,
        9,
      );
      main = a(distance);
      const haut = new Vector3(0, 1, 0).applyQuaternion(posee.os.get('thorax')!.rotation);
      etirees = monteeNaturelle(main.clone().sub(epaule).normalize().dot(haut));
    }
    return main;
  };

  // WHY: une charge ne tire que dans son axe. L'avant-bras la prolonge donc autant que les os le permettent :
  // le coude passe sous la main, dans la ligne du câble, et c'est le dos qui tire à la place du biceps. Il
  // reste seulement en dehors des côtes, où un bras ne peut pas entrer.
  const sousLaMain = (main: Vector3): number => {
    const charge = versLaCharge(main);
    const cout = (sens: number) => {
      const posee = squelette.poser(poserLaMain(1, main, sens));
      const avantBras = posee.mains.G.prise.clone().sub(coudeDe(posee));
      return (
        horsDe(avantBras, charge).length() +
        Math.max(0, COUDE_LE_LONG_DU_CORPS - ouverture(posee)) * REFUS_PAR_DEGRE
      );
    };
    return auMoindreCout(cout, 0, OUVERTURE_AU_PLUS);
  };
  const ouvrirLesCoudes = (main: Vector3): number =>
    coudes === 'sousLaCharge'
      ? sousLaMain(main)
      : chercher(
          (sens) => ouverture(squelette.poser(poserLaMain(1, main, sens))) - coudes,
          0,
          OUVERTURE_AU_PLUS,
          9,
        );

  const tenue = sansLesBras(1);
  const buste = ligneDuBuste(tenue);
  const versLAvant = new Vector3(0, -buste.z, buste.y);
  const derriereLEpaule = (posee: CorpsPose) =>
    epauleDe(posee).clone().sub(coudeDe(posee)).dot(versLAvant);

  const devantLeCorps = (endroit: Endroit, recul?: number): Fin => {
    let sens = typeof coudes === 'number' ? coudes : 0;
    const lieu = devantDuBuste(squelette, tenue, endroit);
    const a = (jour: number) => lieu.clone().addScaledVector(versLAvant, jour).setX(ecart);
    const reste = (jour: number): number => {
      const essai = squelette.poser(poserLaMain(1, a(jour), sens));
      return recul === undefined
        ? jourEntre(squelette, essai, accessoire, DEVANT_DU_CORPS, ancre) + TASSEMENT.poitrine
        : recul - derriereLEpaule(essai);
    };
    let main = new Vector3();
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      main = a(chercher(reste, DANS_LE_CORPS, LOIN_DU_CORPS));
      sens = ouvrirLesCoudes(main);
    }
    return { main, sens };
  };

  // WHY: une barre ancrée au sol garde sa longueur : la main finit sur l'arc parti des bras tendus, et c'est
  // lui qui dit à quelle hauteur du buste elle arrive.
  const surLArcDeLaBarre = (recul: number, depart: Vector3): Fin => {
    const a = (part: number) => devantLeCorps({ du: 'nombril', vers: 'clavicules', part }, recul);
    const longueur = (main: Vector3) => main.clone().sub(centre).setX(0).length();
    const part = chercher(
      (essai) => longueur(a(essai).main) - longueur(depart),
      ...DU_NOMBRIL_AUX_CLAVICULES,
      8,
    );
    return a(part);
  };

  // WHY: un haltère pend sous le coude. On monte donc le coude au-dessus du dos, on laisse tomber
  // l'avant-bras, et l'on rapproche le bras du corps jusqu'à ce que l'haltère touche les côtes.
  const contreLesCotes = (recul: number): Fin => {
    const l1 = squelette.longueur('epaule', 'coude');
    const l2 = squelette.longueur('coude', 'poignet');
    const epaule = epauleDe(tenue);
    const pendre = (ouvert: number): { main: Vector3; pose: Pose } => {
      const angle = MathUtils.degToRad(ouvert);
      const long = Math.sqrt(l1 ** 2 - recul ** 2);
      const coude = epaule
        .clone()
        .addScaledVector(versLAvant, -recul)
        .addScaledVector(buste, -long * Math.cos(angle))
        .addScaledVector(DE_COTE, long * Math.sin(angle));
      let versLaPrise = new Vector3();
      let main = coude.clone();
      let pose: Pose = enPose(dresser(penche, 1));
      for (let reprise = 0; reprise < REPRISES; reprise++) {
        main = coude.clone().addScaledVector(VERS_LE_SOL, l2).add(versLaPrise);
        const milieu = epaule.clone().add(main).divideScalar(2);
        pose = enPlace(1, main, coude.clone().sub(milieu).normalize());
        const { prise, poignet } = squelette.poser(pose).mains.G;
        versLaPrise = prise.clone().sub(poignet);
      }
      return { main, pose };
    };
    const jour = (ouvert: number) =>
      jourEntre(squelette, squelette.poser(pendre(ouvert).pose), accessoire, DEVANT_DU_CORPS) +
      TASSEMENT.flancs;
    const { main } = pendre(chercher(jour, 0, OUVERT_AU_PLUS_CONTRE_LES_COTES));
    return { main, sens: sousLaMain(main) };
  };

  const aLaFin = (depart: Vector3): Fin => {
    switch (arrivee.type) {
      case 'contact':
        return devantLeCorps(arrivee.endroit);
      case 'coudeDerriere':
        return devantLeCorps(arrivee.endroit, arrivee.recul);
      case 'surLArc':
        return surLArcDeLaBarre(arrivee.recul, depart);
      case 'contreLesCotes':
        return contreLesCotes(arrivee.recul);
      case 'presDeLEpaule': {
        const main = epauleDe(tenue)
          .clone()
          .addScaledVector(buste, -arrivee.plusBas)
          .addScaledVector(versLAvant, arrivee.devant)
          .setX(ecart);
        return { main, sens: ouvrirLesCoudes(main) };
      }
    }
  };

  const depart = auDepart();
  const { main: fin, sens } = aLaFin(depart);
  const axeDuLevier = trajet.type === 'levier' ? aEgaleDistance(centre, depart, fin) : centre;
  const enLigneDroite = ancre || trajet.type === 'libre';
  let detour = 0;
  const mainA = (part: number): Vector3 =>
    enLigneDroite
      ? depart
          .clone()
          .lerp(fin, part)
          .addScaledVector(DEVANT, detour * Math.sin(Math.PI * part))
      : surLArc(axeDuLevier, depart, fin, part);
  // WHY: « serre les omoplates, puis tire les coudes ». Au départ, l'épaule recule aussi vite que la main :
  // le bras reste tendu, et le coude ne prend le relais qu'à mesure que l'omoplate arrive au bout.
  const versLaFin = mainA(PREMIER_PAS).sub(depart).divideScalar(PREMIER_PAS);
  const course = epauleDe(sansLesBras(1))
    .clone()
    .sub(epauleDe(sansLesBras(0)));
  const avancee = course.dot(versLaFin.clone().normalize());
  elan = Math.max(1, (OMOPLATES_D_ABORD * versLaFin.length()) / Math.max(avancee, CENTIMETRE));
  const poser = (part: number): Pose =>
    poserLaMain(part, mainA(part), MathUtils.lerp(releve.pliAuDepart, sens, part));
  const horsDePortee = (): boolean =>
    BRAS_ENCORE_TENDUS.some((part) => {
      const { prise } = squelette.poser(poser(part)).mains.G;
      return prise.distanceTo(mainA(part)) > MILLIMETRE;
    });
  while (elan > 1 && horsDePortee()) elan = Math.max(1, elan - 0.1);
  const garde = () =>
    Math.min(
      ...PASSAGES.map((part) =>
        jourEntre(squelette, squelette.poser(poser(part)), accessoire, VISAGE, ancre),
      ),
    ) - GARDE_DU_VISAGE;
  if (ancre && garde() < 0) {
    detour = chercher(
      (essai) => {
        detour = essai;
        return garde();
      },
      0,
      DETOUR_AU_PLUS,
      8,
    );
  }
  return { poser, centre: axeDuLevier.toArray() as Triplet };
}
