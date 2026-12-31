import { MathUtils, Vector3 } from 'three';
import { RAYON_DE_LA_BARRE_FIXE } from './contours';
import type { CorpsPose, Cote, Jambe, Pose, Squelette, Triplet } from './pose';

// WHY: angles lus tous les dixièmes de montée sur onze hommes entraînés (Prinold et Bull 2016). Le bras est
// repéré dans le buste : plan 0 sur le côté, 90 devant, négatif derrière. L'omoplate l'est sur la cage.
export interface ReleveDeLaTraction {
  elevation: number[];
  plan: number[];
  omoplateVersLeHaut: number[];
  omoplateVersLAvant: number[];
  buste: [enBas: number, enHaut: number];
  bassin: [enBas: number, enHaut: number];
  regardVersLeHaut: [enBas: number, enHaut: number];
  couVersLAvantEnHaut: number;
  priseEnCarrures: number;
  flexionSuspendu: number;
}

const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const REPRISES = 14;
// WHY: monter le corps change la direction du bras, qui change la hauteur à atteindre. Pris en entier, ce pas
// fait osciller le coude de quelques degrés sans jamais se poser.
const AMORTI = 0.7;
const DOS_D_ESSAI = 20;
const DOUCEUR_DU_RECUL = 3;
const GARDE_DU_VISAGE = 0.015;
const PAS_DU_VISAGE = 0.5;
const DE_LA_BARRE_AU_BASSIN = 1.05;
const INFIME = 1e-6;
const OMOPLATE_AU_REPOS = { versLeHaut: 5.4, versLAvant: 41.1 };
const OMOPLATE_BRAS_AU_ZENITH = 60;
const HAUSSEMENT_BRAS_AU_ZENITH = 24;
const DE_L_OMOPLATE_A_L_EPAULE = 2 / 3;
const FERMETURE_AU_PLUS = 0.12;
const MOLLETS_TASSES = 0.002;
const POINTE_VERS_LE_BAS = 0.15;
// WHY: en dixièmes de montée. La tête part en arrière pour laisser passer la barre devant le visage, et ce
// n'est qu'une fois la barre franchie que le cou avance et jette le menton par-dessus elle.
const TETE_ENVOYEE: [depuis: number, jusque: number] = [2, 8];
const MENTON_JETE: [depuis: number, jusque: number] = [4, 9];

// WHY: parts de la masse du corps, segment par segment (de Leva 1996). Un corps suspendu sans élan a son
// centre de masse à l'aplomb de la barre : c'est ce qui place le buste derrière elle, et pas un réglage.
const MASSES: [part: number, de: string, a: string, lieu: number][] = [
  [0.0694, 'tete', 'tete', 0],
  [0.4346, 'cou', 'bassin', 0.45],
  [0.0271, 'brasHaut', 'avantHaut', 0.58],
  [0.0162, 'avantHaut', 'main', 0.46],
  [0.0061, 'main', 'main', 0],
  [0.1416, 'cuisseHaut', 'jambe', 0.41],
  [0.0433, 'jambe', 'pied', 0.44],
  [0.0137, 'pied', 'pied', 0],
];

const COTES: Cote[] = ['G', 'D'];

export function centreDeMasse({ os, mains }: CorpsPose): Vector3 {
  const somme = new Vector3();
  let total = 0;
  for (const cote of COTES) {
    const lieuDe = (nom: string) =>
      nom === 'main' ? mains[cote].prise : (os.get(nom) ?? os.get(nom + cote))!.position;
    for (const [part, de, a, lieu] of MASSES) {
      const poids = os.has(de) ? part / 2 : part;
      somme.addScaledVector(lieuDe(de).clone().lerp(lieuDe(a), lieu), poids);
      total += poids;
    }
  }
  return somme.divideScalar(total);
}

const lire = (courbe: number[], instant: number): number => {
  const rang = MathUtils.clamp(Math.floor(instant), 0, courbe.length - 2);
  return MathUtils.lerp(courbe[rang], courbe[rang + 1], instant - rang);
};

type Suspendu = Omit<Pose, 'bras'>;

// WHY: l'étude commence bras déjà lancés. Avant elle, le corps pend : le bras prolonge le corps et
// l'omoplate continue de monter avec lui, au même pas que sur les premiers dixièmes.
const avantLElan = (courbe: number[], elevations: number[], elevation: number) => {
  const pente = (courbe[0] - courbe[2]) / (elevations[0] - elevations[2]);
  return courbe[0] + pente * (elevation - elevations[0]);
};

// WHY: ni pliées ni balancées, les jambes prolongent le bassin.
const jambesDansLAxe = (bassinEnArriere: number, fermeture: number): Jambe => {
  const angle = MathUtils.degToRad(bassinEnArriere);
  const axe: Triplet = [-fermeture, -Math.cos(angle), Math.sin(angle)];
  return { cuisse: axe, tibia: axe, pointe: [0, -1, POINTE_VERS_LE_BAS] };
};

// WHY: serrées veut dire qu'elles se touchent, et chaque statue a ses mollets.
function serrerLesJambes(squelette: Squelette): number {
  let [ouvertes, fermees] = [0, FERMETURE_AU_PLUS];
  for (let essai = 0; essai < REPRISES; essai++) {
    const milieu = (ouvertes + fermees) / 2;
    const posee = squelette.poser({
      bassin: [0, 0, 0],
      jambe: jambesDansLAxe(0, milieu),
      bras: { bras: [0, 1, 0], avant: [0, 1, 0] },
    });
    let dedans = Infinity;
    squelette.parcourirLaPeau(posee, 'jambes', ({ x }, auRepos) => {
      if (auRepos.x > 0) dedans = Math.min(dedans, x);
    });
    if (dedans > -MOLLETS_TASSES) ouvertes = milieu;
    else fermees = milieu;
  }
  return ouvertes;
}

interface Carrure {
  couAuRepos: number;
  souplesse: number;
  fermeture: number;
}

function pendre(
  releve: ReleveDeLaTraction,
  instant: number,
  elevation: number,
  { couAuRepos, souplesse, fermeture }: Carrure,
): Suspendu {
  const { omoplateVersLeHaut, omoplateVersLAvant, elevation: elevations, buste } = releve;
  const lireLOmoplate = (courbe: number[]) =>
    instant < 0 ? avantLElan(courbe, elevations, elevation) : lire(courbe, instant);
  const versLeHaut = Math.min(OMOPLATE_BRAS_AU_ZENITH, lireLOmoplate(omoplateVersLeHaut));
  const versLAvant = lireLOmoplate(omoplateVersLAvant);
  const montee = Math.max(0, instant) / (elevations.length - 1);
  const enArriere = MathUtils.lerp(...releve.bassin, montee);
  const dos = (MathUtils.lerp(...buste, montee) - enArriere) / souplesse;
  const envoyee = MathUtils.smoothstep(instant, ...TETE_ENVOYEE);
  const tete = enArriere + dos - MathUtils.lerp(...releve.regardVersLeHaut, envoyee);
  const avanceeDuCou = releve.couVersLAvantEnHaut - couAuRepos + enArriere + dos - tete / 2;
  return {
    bassin: [0, 0, 0],
    penche: -enArriere,
    dos: -dos,
    omoplates: (OMOPLATE_AU_REPOS.versLAvant - versLAvant) * DE_L_OMOPLATE_A_L_EPAULE,
    haussement:
      (HAUSSEMENT_BRAS_AU_ZENITH * (versLeHaut - OMOPLATE_AU_REPOS.versLeHaut)) /
      (OMOPLATE_BRAS_AU_ZENITH - OMOPLATE_AU_REPOS.versLeHaut),
    omoplatesCalees: true,
    tete,
    menton: Math.max(0, avanceeDuCou) * MathUtils.smoothstep(instant, ...MENTON_JETE),
    jambe: jambesDansLAxe(enArriere, fermeture),
  };
}

const brasDansLeBuste = (elevation: number, plan: number): Vector3 => {
  const [leve, tourne] = [elevation, plan].map(MathUtils.degToRad);
  return new Vector3(
    Math.sin(leve) * Math.cos(tourne),
    -Math.cos(leve),
    Math.sin(leve) * Math.sin(tourne),
  );
};

export interface Barre {
  hauteur: number;
  z: number;
}

// WHY: le visage ne gêne qu'un moment, mais un corps ne se décale pas par saccades : le recul le plus grand
// se prend et se rend en douceur autour de ce moment.
function reculerPourLeVisage(
  genes: [instant: number, gene: number][],
): (instant: number) => number {
  const auPlus = Math.max(...genes.map(([, gene]) => gene));
  if (!auPlus) return () => 0;
  const genants = genes.filter(([, gene]) => gene > 0).map(([instant]) => instant);
  const [debut, fin] = [Math.min(...genants), Math.max(...genants)];
  return (instant) =>
    auPlus *
    MathUtils.smoothstep(instant, debut - DOUCEUR_DU_RECUL, debut) *
    (1 - MathUtils.smoothstep(instant, fin, fin + DOUCEUR_DU_RECUL));
}

interface Station {
  instant: number;
  pose: Pose;
  hauteur: number;
}

export function seSuspendre(releve: ReleveDeLaTraction, barre: Barre, squelette: Squelette) {
  const l1 = squelette.longueur('epaule', 'coude');
  const l2 = squelette.longueur('coude', 'poignet');
  const prise =
    releve.priseEnCarrures * (squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION);
  const main: Triplet = [prise, barre.hauteur, barre.z];
  const enSuspension = (instant: number, elevation: number) =>
    pendre(releve, instant, elevation, { couAuRepos, souplesse, fermeture });
  const fermeture = serrerLesJambes(squelette);
  const [nuque, crane] = [squelette.auRepos('cou'), squelette.auRepos('tete')];
  const couAuRepos = MathUtils.radToDeg(Math.atan2(crane.z - nuque.z, crane.y - nuque.y));

  // WHY: le buste se lit sur la ligne qui va du bassin à la nuque. Le dos se cambre par étages : un degré de
  // dos n'incline cette ligne que d'une part de degré, propre à chaque statue.
  const souplesse = (() => {
    const pencher = (dos: number) => {
      const { os } = squelette.poser({
        ...pendre(releve, 0, releve.elevation[0], { couAuRepos, souplesse: 1, fermeture }),
        penche: 0,
        dos: -dos,
        bras: { bras: [0, 1, 0], avant: [0, 1, 0] },
      });
      const ligne = os.get('cou')!.position.clone().sub(os.get('bassin')!.position);
      return MathUtils.radToDeg(Math.atan2(-ligne.z, ligne.y));
    };
    return (pencher(DOS_D_ESSAI) - pencher(0)) / DOS_D_ESSAI;
  })();
  // WHY: à mi-montée, la barre passe à un cheveu du visage. S'il le faut, le corps recule d'un rien derrière
  // elle, comme le fait un athlète, plutôt que de la traverser.
  let recul = (_instant: number) => 0;
  const gene = (pose: Pose): number => {
    const posee = squelette.poser(pose);
    let garde = Infinity;
    squelette.parcourirLaPeau(posee, 'tete', ({ y, z }, auRepos) => {
      if (auRepos.z > 0) garde = Math.min(garde, Math.hypot(y - barre.hauteur, z - barre.z));
    });
    return Math.max(0, RAYON_DE_LA_BARRE_FIXE + GARDE_DU_VISAGE - garde);
  };

  const accrocher = (
    instant: number,
    corps: (posee: CorpsPose) => Suspendu,
    placer: (
      epaule: Vector3,
      poignet: Vector3,
      posee: CorpsPose,
    ) => [monter: number, coude: Vector3],
  ): Station => {
    let pose: Pose = {
      ...enSuspension(0, releve.elevation[0]),
      bassin: [0, barre.hauteur - DE_LA_BARRE_AU_BASSIN, barre.z],
      bras: { main, coude: [0.4, 0, 1], prise: [-1, 0, 0] },
    };
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const posee = squelette.poser(pose);
      const epaule = posee.os.get('brasHautG')!.position;
      const versLaMain = posee.mains.G.poignet.clone().sub(epaule);
      const [monter, coude] = placer(epaule, posee.mains.G.poignet, posee);
      const [, y, z] = pose.bassin;
      const pli = coude.addScaledVector(versLaMain, -coude.dot(versLaMain) / versLaMain.lengthSq());
      pose = {
        ...corps(posee),
        bassin: [0, y + AMORTI * monter, z + barre.z - recul(instant) - centreDeMasse(posee).z],
        bras: { ...pose.bras, coude: pli.normalize().toArray() as Triplet },
      };
    }
    const { position } = squelette.poser(pose).os.get('brasHautG')!;
    return { instant, pose, hauteur: position.y };
  };

  const versLeCoude = (instant: number, { os }: CorpsPose) =>
    brasDansLeBuste(lire(releve.elevation, instant), lire(releve.plan, instant))
      .applyQuaternion(os.get('thorax')!.rotation)
      .multiplyScalar(l1);

  const monterAvec = (instant: number): Station =>
    accrocher(
      instant,
      () => enSuspension(instant, lire(releve.elevation, instant)),
      (epaule, poignet, posee) => {
        const coude = versLeCoude(instant, posee);
        const reste = poignet.clone().sub(epaule).sub(coude);
        const montee = Math.sqrt(Math.max(0, l2 ** 2 - reste.x ** 2 - reste.z ** 2));
        return [reste.y - montee, coude];
      },
    );

  const flexion = ({ pose }: Station) => {
    const { os, mains } = squelette.poser(pose);
    const coude = os.get('avantHautG')!.position;
    const bras = coude.clone().sub(os.get('brasHautG')!.position);
    return bras.angleTo(mains.G.poignet.clone().sub(coude));
  };

  const lancee = monterAvec(0);
  const flexionALancee = flexion(lancee);

  const pendreBrasTendus = (instant: number): Station => {
    const verrou = MathUtils.degToRad(releve.flexionSuspendu);
    const angle = MathUtils.lerp(flexionALancee, verrou, -instant);
    const portee = Math.sqrt(l1 ** 2 + l2 ** 2 + 2 * l1 * l2 * Math.cos(angle));
    return accrocher(
      instant,
      ({ os }) => {
        const bras = os.get('avantHautG')!.position.clone().sub(os.get('brasHautG')!.position);
        const { y } = bras.normalize().applyQuaternion(os.get('thorax')!.rotation.clone().invert());
        return enSuspension(instant, MathUtils.radToDeg(Math.acos(-y)));
      },
      (epaule, poignet, posee) => {
        const reste = poignet.clone().sub(epaule);
        const montee = Math.sqrt(portee ** 2 - reste.x ** 2 - reste.z ** 2);
        return [reste.y - montee, versLeCoude(0, posee)];
      },
    );
  };

  const alInstant = (instant: number) =>
    instant < 0 ? pendreBrasTendus(instant) : monterAvec(instant);
  const instants = [-1, -0.5, ...releve.elevation.keys()];
  const passages = Array.from(
    { length: (releve.elevation.length - 1) / PAS_DU_VISAGE + 1 },
    (_, rang) => rang * PAS_DU_VISAGE,
  );
  recul = reculerPourLeVisage(passages.map((instant) => [instant, gene(alInstant(instant).pose)]));
  const stations = instants.map(alInstant);

  // WHY: les stations du relevé sont espacées dans le temps. Le geste, lui, avance d'autant de hauteur que
  // sa part : le corps monte ainsi sans à-coup, et c'est l'allure du geste qui dit la vitesse.
  return (part: number): Pose => {
    const [bas, haut] = [stations[0], stations.at(-1)!];
    const voulue = MathUtils.lerp(bas.hauteur, haut.hauteur, MathUtils.clamp(part, 0, 1));
    const rang = Math.max(
      1,
      stations.findIndex(({ hauteur }) => hauteur >= voulue - INFIME),
    );
    const [avant, apres] = [stations[rang - 1], stations[rang]];
    const lieu = (voulue - avant.hauteur) / (apres.hauteur - avant.hauteur);
    return alInstant(MathUtils.lerp(avant.instant, apres.instant, lieu)).pose;
  };
}
