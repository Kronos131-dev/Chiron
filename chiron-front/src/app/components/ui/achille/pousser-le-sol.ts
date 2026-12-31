import { MathUtils, Vector3 } from 'three';
import type { AuFilDuGeste } from './developper';
import { regarderA } from './lever-les-bras';
import type { Bloc } from './peau-d-appui';
import type { Bras, Jambe, Pose, Squelette, Triplet } from './pose';
import { coudeDe, epauleDe } from './reperes';
import { chercher } from './sur-le-banc';

type DeBasEnHaut = [enBas: number, enHaut: number];

// WHY: tout est lu dans les sources, en degrés et en largeurs d'épaules. Les coudes se comptent depuis le buste,
// vus de dessus.
export interface ReleveDeLaPompe {
  priseEnCarrures: number;
  coudesOuverts: number;
  flexionEnHaut: number;
  omoplates: DeBasEnHaut;
  poitrineOuverte: DeBasEnHaut;
  teteRelevee: number;
}

const REPRISES = 14;
const COU_AU_PLUS: [number, number] = [-25, 10];
const CHEVILLE_AU_PLUS: [number, number] = [0, 25];
const REPRISES_DU_COUDE = 6;
const AMORTI = 0.8;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const PAUME_AU_DESSUS_DU_SOL = 0.045;
const MAINS_EN_Z = 0.47;
const EPAULES_BASSES = -4;
const GENOU_VERROUILLE = 4;
const PIEDS_JOINTS = 0.06;
const POITRINE_EFFLEURE = 0.002;
const BANDEAU = 0.006;
const PENTE_AU_PLUS: [number, number] = [0, 35];
const COUDE_LEVE_AU_PLUS: [number, number] = [-60, 80];
const PRESQUE_VERTICAL = Math.tan(MathUtils.degToRad(5));
const LA_POITRINE: Bloc[] = ['poitrine', 'haut', 'flancs'];
const EN_DEGRES = 180 / Math.PI;

type Gaine = Omit<Pose, 'bras'>;

const plusLoin = ([x, y, z]: Triplet, avance: number): Triplet => [x, y, z + avance];
const avancer = (pose: Pose, avance: number): Pose => ({
  ...pose,
  bassin: plusLoin(pose.bassin, avance),
  bras: { ...pose.bras, main: plusLoin(pose.bras.main!, avance) },
  jambe: { ...pose.jambe, pied: plusLoin(pose.jambe.pied!, avance) },
});

// WHY: le corps est une planche : talons, bassin et épaules restent alignés et tout pivote autour des orteils. Le
// pied garde son angle droit avec la jambe, si bien que la planche avance à peine en descendant.
export function pousserLeSol(releve: ReleveDeLaPompe, squelette: Squelette): AuFilDuGeste {
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  let large = releve.priseEnCarrures * carrure;
  const [cuisse, tibia] = [
    squelette.longueur('hanche', 'genou'),
    squelette.longueur('genou', 'cheville'),
  ];
  const plie = Math.cos(MathUtils.degToRad(GENOU_VERROUILLE));
  const jambeTendue = Math.sqrt(cuisse ** 2 + tibia ** 2 + 2 * cuisse * tibia * plie);
  const [bras, avantBras] = [
    squelette.longueur('epaule', 'coude'),
    squelette.longueur('coude', 'poignet'),
  ];
  const verrou = Math.cos(MathUtils.degToRad(releve.flexionEnHaut));
  const brasTendu = Math.sqrt(bras ** 2 + avantBras ** 2 + 2 * bras * avantBras * verrou);
  const EN_ATTENTE: Bras = { bras: [0.7, -0.7, 0], avant: [0, -1, 0], fixe: true };

  const surLesOrteils = (pente: number, cheville: number): Jambe => ({
    pied: [PIEDS_JOINTS, 0, 0],
    talon: 90 - pente - cheville,
    genou: [0, -1, 0.2],
  });

  const gainer = (pente: number, part: number, recul: number): Gaine => {
    const angle = MathUtils.degToRad(pente);
    const jambe = surLesOrteils(pente, recul * part);
    const omoplates = MathUtils.lerp(...releve.omoplates, part);
    let corps: Gaine = {
      bassin: [0, 0.4, 0.8],
      penche: 90 - pente,
      haussement: EPAULES_BASSES,
      omoplates,
      dos: -MathUtils.lerp(...releve.poitrineOuverte, part),
      jambe,
    };
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const posee = squelette.poser({ ...corps, bras: EN_ATTENTE });
      const hanche = posee.os.get('cuisseHautG')!.position;
      const cheville = posee.chevilles.G;
      const voulue = {
        y: cheville.y + jambeTendue * Math.sin(angle),
        z: cheville.z + jambeTendue * Math.cos(angle),
      };
      const epaule = epauleDe(posee);
      const lue = Math.atan2(epaule.y - hanche.y, epaule.z - hanche.z) * EN_DEGRES;
      const [, y, z] = corps.bassin;
      corps = {
        ...corps,
        bassin: [0, y + voulue.y - hanche.y, z + voulue.z - hanche.z],
        penche: corps.penche! + AMORTI * (lue - pente),
      };
    }
    return corps;
  };

  const auSol = (corps: Gaine): number => {
    const posee = squelette.poser({ ...corps, bras: EN_ATTENTE });
    let plusBas = Infinity;
    for (const bloc of LA_POITRINE) {
      squelette.parcourirLaPeau(posee, bloc, ({ y }) => (plusBas = Math.min(plusBas, y)));
    }
    return plusBas - BANDEAU + POITRINE_EFFLEURE;
  };
  const enBas = chercher((pente) => auSol(gainer(pente, 0, 0)), ...PENTE_AU_PLUS, 9);

  const appuyer = (corps: Gaine, z: number, coude: Vector3): Pose => ({
    ...corps,
    bras: {
      main: [large, PAUME_AU_DESSUS_DU_SOL, z],
      coude: coude.toArray() as Triplet,
      paume: [0, 0, 1],
      fixe: true,
    },
  });
  // WHY: en bas, l'avant-bras est vertical : la main se pose sous le coude, donc un peu plus loin du corps quand le
  // bras est long pour la carrure. Elle ne bouge plus ensuite, et
  // c'est encore elle que l'épaule retrouve au-dessus d'elle, bras tendus.
  const auPlusBas = gainer(enBas, 0, 0);
  const ouverts = MathUtils.degToRad(releve.coudesOuverts);
  const versLeCoude = (leve: number): Vector3 => {
    const angle = MathUtils.degToRad(leve);
    return new Vector3(
      Math.sin(ouverts) * Math.cos(angle),
      Math.sin(angle),
      -Math.cos(ouverts) * Math.cos(angle),
    );
  };
  let main = epauleDe(squelette.poser({ ...auPlusBas, bras: EN_ATTENTE })).z - bras / 2;
  let coude = versLeCoude(0);
  for (let reprise = 0; reprise < REPRISES_DU_COUDE; reprise++) {
    const ouverture = (leve: number): number => {
      const posee = squelette.poser(appuyer(auPlusBas, main, versLeCoude(leve)));
      const os = coudeDe(posee).clone().sub(epauleDe(posee));
      return Math.atan2(os.x, -os.z) - ouverts;
    };
    coude = versLeCoude(chercher(ouverture, ...COUDE_LEVE_AU_PLUS, 9));
    const pli = coudeDe(squelette.poser(appuyer(auPlusBas, main, coude)));
    main = pli.z;
    large = Math.max(large, pli.x - PRESQUE_VERTICAL * (pli.y - PAUME_AU_DESSUS_DU_SOL));
  }

  // WHY: hors de portée, la main posée tire l'épaule vers elle et le bras paraît toujours tendu. On mesure donc la
  // distance avec un bras qui vise la main sans la tenir.
  const paume = new Vector3(large, PAUME_AU_DESSUS_DU_SOL, main);
  const versLaMain = (pente: number, recul: number): Vector3 => {
    const corps = gainer(pente, 1, recul);
    let vise = EN_ATTENTE;
    let ligne = new Vector3();
    for (let reprise = 0; reprise < REPRISES_DU_COUDE; reprise++) {
      ligne = paume.clone().sub(epauleDe(squelette.poser({ ...corps, bras: vise })));
      const axe = ligne.clone().normalize().toArray() as Triplet;
      vise = { bras: axe, avant: axe, fixe: true };
    }
    return ligne;
  };
  const brasTendus = (recul: number) =>
    chercher((pente) => versLaMain(pente, recul).length() - brasTendu, enBas, PENTE_AU_PLUS[1], 11);
  // WHY: en remontant, la planche recule sur les orteils : c'est la cheville qui ramène les épaules au-dessus des
  // mains, puisque le corps, lui, ne plie pas.
  const surplomb = (recul: number): number => {
    const { y, z } = versLaMain(brasTendus(recul), recul);
    return z / -y + PRESQUE_VERTICAL;
  };
  const recul = surplomb(0) >= 0 ? 0 : chercher(surplomb, ...CHEVILLE_AU_PLUS, 7);
  const enHaut = brasTendus(recul);
  const [bas, haut] = [enBas, enHaut].map((pente) => Math.sin(MathUtils.degToRad(pente)));

  return (part) => {
    const pente = Math.asin(MathUtils.lerp(bas, haut, part)) * EN_DEGRES;
    const corps = gainer(pente, part, recul);
    const { tete } = regarderA(pente - 90 + releve.teteRelevee, corps, squelette);
    const sousLaLigne = (menton: number): number => {
      const { os } = squelette.poser(appuyer({ ...corps, tete, menton }, main, coude));
      const lieu = (nom: string) => os.get(nom)!.position.clone().setX(0);
      const [hanche, nuque] = [lieu('cuisseHautG'), lieu('cou')];
      const [corpsDroit, cou] = [nuque.clone().sub(hanche), lieu('tete').sub(nuque)];
      return corpsDroit.cross(cou).x;
    };
    const menton = chercher(sousLaLigne, ...COU_AU_PLUS, 8);
    return avancer(appuyer({ ...corps, tete, menton }, main, coude), MAINS_EN_Z - main);
  };
}
