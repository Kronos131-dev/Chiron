import { MathUtils, Vector3 } from 'three';
import { centreDeMasse } from './a-la-barre';
import type { AuFilDuGeste } from './developper';
import { regarderA } from './lever-les-bras';
import type { Bloc } from './peau-d-appui';
import type { Jambe, Pose, Squelette, Triplet } from './pose';
import { coudeDe, enArriere, epauleDe } from './reperes';

type DeBasEnHaut = [enBas: number, enHaut: number];

// WHY: tout est lu dans les sources, en degrés, en mètres et en largeurs d'épaules. Le buste se compte depuis la
// verticale, vers l'avant ; les coudes, depuis l'arrière, vus de dessus.
export interface ReleveDuDip {
  buste: DeBasEnHaut;
  epauleSousLeCoude: number;
  coudesOuverts: number;
  flexionEnHaut: number;
  priseEnCarrures: number;
  appuiVersLAvant: DeBasEnHaut;
  jambes: 'pliees' | 'dansLAxeDuCorps';
}

const REPRISES = 12;
const AMORTI = 0.8;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const EPAULES_BASSES = -4;
const REGARD_VERS_LE_BAS = 0.5;
const EN_ROUTE = [0, 0.25, 0.5, 0.75, 1];
const RAYON_DES_BARRES = 0.018;
const DEMI_LONGUEUR_DES_BARRES = 0.34;
const JUPE_QUI_DESCEND = 0.025;
const AU_LARGE_DU_CORPS: Bloc[] = ['bassin', 'reins', 'flancs', 'jambes'];
const JAMBES_CROISEES_DERRIERE: Jambe = {
  cuisse: [0.02, -1, 0.02],
  tibia: [0, -0.55, -0.85],
  pointe: [0, -0.8, -0.4],
};

const jambesDansLAxe = (buste: number): Jambe => {
  const angle = MathUtils.degToRad(buste);
  const axe: Triplet = [0, -Math.cos(angle), -Math.sin(angle)];
  return { cuisse: axe, tibia: axe, pointe: [0, -1, 0.15] };
};

const JAMBES: Record<ReleveDuDip['jambes'], (buste: number) => Jambe> = {
  pliees: () => JAMBES_CROISEES_DERRIERE,
  dansLAxeDuCorps: jambesDansLAxe,
};

type Corps = Omit<Pose, 'bras' | 'bassin'>;

// WHY: aux dips, rien ne retient le corps que les mains. Il ne tient en place que si son centre de masse est à
// l'aplomb de l'appui : c'est ce qui avance les épaules devant les mains, et pas un réglage. Une main couvre neuf
// centimètres de barre : l'appui peut donc glisser de quatre centimètres vers l'index, jamais davantage.
export function seHisser(
  releve: ReleveDuDip,
  hauteur: number,
  squelette: Squelette,
): { poser: AuFilDuGeste; ecart: number } {
  const ouverts = MathUtils.degToRad(releve.coudesOuverts);
  const coude: Triplet = [Math.sin(ouverts), 0, -Math.cos(ouverts)];
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const portee = (() => {
    const [bras, avantBras] = [
      squelette.longueur('epaule', 'coude'),
      squelette.longueur('coude', 'poignet'),
    ];
    const verrou = Math.cos(MathUtils.degToRad(releve.flexionEnHaut));
    return Math.sqrt(bras ** 2 + avantBras ** 2 + 2 * bras * avantBras * verrou);
  })();

  const tenir = (corps: Corps, bassin: Triplet, prise: number): Pose => ({
    ...corps,
    bassin,
    bras: { main: [prise, hauteur, 0], coude, prise: [0, 0, 1], fixe: true },
  });

  const pencher = (part: number): Corps => {
    const buste = MathUtils.lerp(...releve.buste, part);
    const jambe = JAMBES[releve.jambes](buste);
    const droit = { bassin: [0, 0, 0] as Triplet, haussement: EPAULES_BASSES };
    const redresse = enArriere(squelette.poser(tenir({ ...droit, jambe }, droit.bassin, carrure)));
    const { tete, menton } = regarderA(
      -buste * REGARD_VERS_LE_BAS,
      { ...droit, penche: buste + redresse },
      squelette,
    );
    return { ...droit, penche: buste + redresse, tete, menton, jambe };
  };

  const equilibrer = (
    part: number,
    prise: number,
    monter: (epaule: Vector3, coude: Vector3, poignet: Vector3) => number,
  ) => {
    const corps = pencher(part);
    const appui = MathUtils.lerp(...releve.appuiVersLAvant, part);
    let bassin: Triplet = [0, hauteur - 0.1, 0];
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      const posee = squelette.poser(tenir(corps, bassin, prise));
      const montee = monter(epauleDe(posee), coudeDe(posee), posee.mains.G.poignet);
      const [, y, z] = bassin;
      bassin = [0, y + AMORTI * montee, z + AMORTI * (appui - centreDeMasse(posee).z)];
    }
    return tenir(corps, bassin, prise);
  };

  const brasTendus = (epaule: Vector3, _coude: Vector3, poignet: Vector3) =>
    poignet.y +
    Math.sqrt(portee ** 2 - (epaule.x - poignet.x) ** 2 - (epaule.z - poignet.z) ** 2) -
    epaule.y;
  const enBas = (epaule: Vector3, coudePlie: Vector3) =>
    coudePlie.y - releve.epauleSousLeCoude - epaule.y;

  // WHY: les barres d'une station sont fixes, mais un bassin plus large que les épaules ne passe pas entre elles :
  // on prend alors la station juste assez large pour descendre sans frotter.
  const aCote = (pose: Pose): number => {
    let large = 0;
    const posee = squelette.poser(pose);
    for (const bloc of AU_LARGE_DU_CORPS) {
      squelette.parcourirLaPeau(posee, bloc, ({ x, y, z }) => {
        if (Math.abs(y - hauteur) > RAYON_DES_BARRES) return;
        if (Math.abs(z) < DEMI_LONGUEUR_DES_BARRES) large = Math.max(large, Math.abs(x));
      });
    }
    return large + RAYON_DES_BARRES + JUPE_QUI_DESCEND;
  };
  const descendre = (prise: number): AuFilDuGeste => {
    const [bas, haut] = [equilibrer(0, prise, enBas), equilibrer(1, prise, brasTendus)].map(
      (pose) => epauleDe(squelette.poser(pose)).y,
    );
    return (part) => {
      const voulu = MathUtils.lerp(bas, haut, part);
      return equilibrer(part, prise, (epaule) => voulu - epaule.y);
    };
  };
  const voulue = releve.priseEnCarrures * carrure;
  const prise = Math.max(voulue, ...EN_ROUTE.map((part) => aCote(descendre(voulue)(part))));
  return { poser: descendre(prise), ecart: 2 * prise };
}
