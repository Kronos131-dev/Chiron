import { Decor } from '../geste';
import { Bras, Pose, Triplet, viseeDepuis } from '../pose';
import {
  EN_DEGRES,
  EPAULE,
  MILIEU_DU_PIED,
  Sagittal,
  leGenou,
  melanger,
  resoudre,
  selon,
  surLeThorax,
} from './appuis';

const AVANT_BRAS_ET_POIGNET = 0.3375;
const BRAS_ENTIER = 0.5935;
export const BRAS_JUSQU_A_LA_PAUME = 0.511;
const BRAS_SEUL = 0.254;
const RACINE_DE_LA_CLAVICULE = 0.03;
const CLAVICULE = 0.233;
const MONTEE_QUAND_LE_BRAS_SE_LEVE = 24;
const OMOPLATES_D_ABORD = 1.4;

// WHY: la barre passe dans la paume, à presque quatre centimètres devant le poignet. Poignet droit, elle
// pèserait en avant de l'avant-bras ; cassé d'une vingtaine de degrés, elle revient à l'aplomb de l'os.
export const POIGNET_SOUS_LA_CHARGE = -22;

export const VERROUILLE: Pick<Bras, 'verrou'> = { verrou: 6 };

export const PRONATION: Triplet = [-1, 0, 0];
export const SUPINATION: Triplet = [1, 0, 0];
export const PAUMES_FACE_A_FACE: Triplet = [0, 0, -1];
export const POUCES_DEVANT: Triplet = [0, 0, 1];
export const POUCES_EN_HAUT: Triplet = [0, 1, 0];

// WHY: en prise neutre, le pouce suit l'avant-bras : devant quand le bras pend, en l'air quand il est
// horizontal, vers l'arrière quand la main arrive à l'épaule. Le faire passer ailleurs retourne la main.
export const pouceEnPriseNeutre = (degres: number): Triplet => [
  0,
  Math.sin(degres / EN_DEGRES),
  Math.cos(degres / EN_DEGRES),
];

// WHY: une main à plat se lit par la direction de ses doigts, pouce vers le corps. Doigts tournés
// vers l'arrière, cette règle la retourne paume au plafond : le pouce doit alors pointer dehors.
export const paumeAuSol = ([dehors, devant]: [number, number]): Pick<Bras, 'paume' | 'pouce'> => ({
  paume: [dehors, 0, devant],
  pouce: [-devant, 0, dehors],
});

const normer = (vecteur: Triplet): Triplet => {
  const norme = Math.hypot(...vecteur) || 1;
  return vecteur.map((axe) => axe / norme) as Triplet;
};

const produit = (a: Triplet, b: Triplet) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const pencherAvec = ([x, y, z]: Triplet, degres: number): Triplet => {
  const angle = degres / EN_DEGRES;
  return [x, y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
};

export function flechir(bras: Triplet, flexion: number, vers: Triplet): Triplet {
  const axe = normer(bras);
  const ecart = produit(vers, axe);
  const cote = normer(vers.map((valeur, rang) => valeur - ecart * axe[rang]) as Triplet);
  const angle = flexion / EN_DEGRES;
  return axe.map(
    (valeur, rang) => valeur * Math.cos(angle) + cote[rang] * Math.sin(angle),
  ) as Triplet;
}

export const replier = (
  bras: Triplet,
  flexion: number,
  prise: Triplet,
  vers: Triplet = [0, 0, 1],
): Bras => ({
  bras,
  avant: flechir(bras, flexion, vers),
  coude: vers.map((axe) => -axe) as Triplet,
  prise,
});

export interface Arc {
  elevation: number;
  plan?: number;
  flexion?: number;
  pli?: Triplet;
  prise?: Triplet;
  buste?: number;
}

// WHY: l'avant-bras se replie vers l'avant quand le bras pend, vers le haut quand il pointe devant, vers la
// nuque quand il est au zénith. Le même côté tout du long obligerait le coude à faire demi-tour en route.
export const pliNaturel = ([x, y, z]: Triplet): Triplet => {
  const deCote = 0.35 + 0.9 * x * x;
  return [-0.3 * deCote, z + 0.5 * deCote, 0.85 * deCote - y];
};

export function enArc({
  elevation,
  plan = 90,
  flexion = 0,
  pli,
  prise = PRONATION,
  buste = 0,
}: Arc): Bras {
  const [leve, tourne] = [elevation / EN_DEGRES, plan / EN_DEGRES];
  const bras: Triplet = [
    Math.sin(leve) * Math.sin(tourne),
    -Math.cos(leve),
    Math.sin(leve) * Math.cos(tourne),
  ];
  const vers = pli ?? pliNaturel(bras);
  return {
    bras: pencherAvec(bras, buste),
    avant: pencherAvec(flechir(bras, flexion, vers), buste),
    coude: pencherAvec(vers.map((axe) => -axe) as Triplet, buste),
    prise: pencherAvec(prise, buste),
  };
}

type Tronc = Pick<Pose, 'bassin' | 'penche' | 'dos' | 'torsion' | 'omoplates' | 'haussement'>;

export function lEpaule(pose: Tronc, elevation = -1): Triplet {
  const retraction = (pose.omoplates ?? 0) / EN_DEGRES;
  const torsion = (pose.torsion ?? 0) / EN_DEGRES;
  const suivi = Math.max(0, Math.min(1, (elevation + 0.35) / 1.3));
  const montee = ((pose.haussement ?? 0) + suivi * MONTEE_QUAND_LE_BRAS_SE_LEVE) / EN_DEGRES;
  const [haut, devant] = EPAULE;
  const large = RACINE_DE_LA_CLAVICULE + CLAVICULE * Math.cos(montee) * Math.cos(retraction);
  const profond = devant - CLAVICULE * Math.cos(montee) * Math.sin(retraction);
  const lieu = surLeThorax(pose, [
    haut + CLAVICULE * Math.sin(montee),
    profond * Math.cos(torsion) - large * Math.sin(torsion),
  ]);
  return [large * Math.cos(torsion) + profond * Math.sin(torsion), ...lieu];
}

export function coudeSous(main: Triplet, epaule: Triplet, avantBras: Triplet): Triplet {
  const sens = normer(avantBras);
  return viseeDepuis(
    main.map(
      (axe, rang) => axe - AVANT_BRAS_ET_POIGNET * sens[rang] - (epaule[rang] + axe) / 2,
    ) as Triplet,
    main.map((axe, rang) => axe - epaule[rang]) as Triplet,
  );
}

export function brasTendu(epaule: Triplet, direction: Triplet, portee = BRAS_ENTIER): Triplet {
  const sens = normer(direction);
  return epaule.map((axe, rang) => axe + portee * sens[rang]) as Triplet;
}

export function epauleTournee(pose: Tronc & Pick<Pose, 'lacet'>, sens: 1 | -1): Triplet {
  const lacet = (sens * (pose.lacet ?? 0)) / EN_DEGRES;
  const [x, y, z] = pose.bassin;
  const [large, haut, devant] = lEpaule({
    ...pose,
    bassin: [0, 0, 0],
    torsion: sens * (pose.torsion ?? 0),
  });
  return [
    sens * x + large * Math.cos(lacet) + devant * Math.sin(lacet),
    y + haut,
    z + devant * Math.cos(lacet) - large * Math.sin(lacet),
  ];
}

export const brasVers = (epaule: Triplet, vise: Triplet): Triplet =>
  brasTendu(epaule, vise.map((axe, rang) => axe - epaule[rang]) as Triplet);

// WHY: le bras tendu a une longueur, la barre une position. Donner la largeur de prise et le plan où
// se tient la barre laisse une seule hauteur possible, et c'est la vraie.
export function hauteurBrasTendus(epaule: Triplet, ecart: number, devant: number): number {
  const reste = BRAS_ENTIER ** 2 - (ecart - epaule[0]) ** 2 - (devant - epaule[2]) ** 2;
  return epaule[1] + Math.sqrt(Math.max(0, reste));
}

const enSagittal = (epaule: Triplet, ecart: number, longueur = BRAS_ENTIER): number =>
  Math.sqrt(Math.max(0, longueur ** 2 - (ecart - epaule[0]) ** 2));

// WHY: l'angle se compte depuis la verticale basse, vers l'avant : 0 pend, 90 pointe devant, 180 est
// au zénith. Un bras tendu qui balance garde sa longueur ; seules sa main et son épaule bougent.
export function balancier(
  pose: Tronc,
  ecart: number,
  angle: number,
  longueur = BRAS_ENTIER,
): Triplet {
  const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
  const epaule = lEpaule(pose, -Math.cos((angle + buste) / EN_DEGRES));
  const portee = enSagittal(epaule, ecart, longueur);
  return [
    ecart,
    epaule[1] - portee * Math.cos(angle / EN_DEGRES),
    epaule[2] + portee * Math.sin(angle / EN_DEGRES),
  ];
}

export function brasPendants(pose: Tronc, ecart: number, devant?: number): Triplet {
  const epaule = lEpaule(pose);
  const z = devant ?? epaule[2];
  const portee = enSagittal(epaule, ecart);
  return [ecart, epaule[1] - Math.sqrt(Math.max(0, portee ** 2 - (z - epaule[2]) ** 2)), z];
}

export function brasVersLAncre(pose: Tronc, ecart: number, ancre: Triplet): Triplet {
  const [, y, z] = lEpaule(pose);
  return balancier(pose, ecart, Math.atan2(ancre[2] - z, y - ancre[1]) * EN_DEGRES);
}

const PLEIN_DE_LA_CUISSE = 0.183;
const MINCEUR_AU_GENOU = 0.083;
const DEBUT_DU_VASTE = 0.45;

// WHY: une barre tenue bras pendants repose sur la chair, pas sur l'os. La cuisse mesure seize
// centimètres d'épaisseur devant la hanche et s'affine vers le genou ; la barre la suit.
export function contreLesCuisses(pose: Pick<Pose, 'bassin' | 'jambe'>, haut: number): number {
  const { bassin } = pose;
  const genou = leGenou(pose);
  const descente = Math.max(0, Math.min(1, (bassin[1] - haut) / (bassin[1] - genou[1])));
  const minceur =
    MINCEUR_AU_GENOU * Math.max(0, (descente - DEBUT_DU_VASTE) / (1 - DEBUT_DU_VASTE));
  return melanger(bassin[2], genou[2], descente) + PLEIN_DE_LA_CUISSE - minceur;
}

const elevationVers = (pose: Tronc, main: Triplet): number => {
  const [, y, z] = lEpaule(pose);
  const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
  return produit(normer([0, main[1] - y, main[2] - z]), pencherAvec([0, 1, 0], buste));
};

// WHY: au soulevé, les bras sont des câbles. La barre et les jambes fixent tout le reste : le dos
// prend la seule inclinaison qui laisse les bras tendus entre l'épaule et la barre.
export function saisirLaBarre(
  appui: Omit<Pose, 'bras'>,
  main: Triplet,
  portee = BRAS_ENTIER,
): Omit<Pose, 'bras'> {
  const penche = resoudre(
    (degres) => {
      const pose = { ...appui, penche: degres };
      const epaule = lEpaule(pose, elevationVers(pose, main));
      return Math.hypot(...epaule.map((axe, rang) => axe - main[rang])) - portee;
    },
    -8,
    100,
  );
  return { ...appui, penche };
}

export interface Tirage {
  tronc: (part: number) => Omit<Pose, 'bras'>;
  depart: (pose: Omit<Pose, 'bras'>) => Triplet;
  arrivee: Sagittal | ((pose: Omit<Pose, 'bras'>) => Triplet);
  ecart?: number | [number, number];
  charge?: (main: Triplet) => Triplet;
  prise?: Triplet;
  priseEnFin?: Triplet;
  coudes?: Triplet;
  omoplates?: [number, number];
  haussement?: [number, number];
  detour?: Triplet;
}

// WHY: une charge libre tire vers le sol. En haut d'un rowing, l'avant-bras pend donc à la verticale
// sous le coude ; l'orientation du bras, prise dans le repère du buste, suffit à placer la main.
export const avantBrasPendant =
  (bras: Triplet) =>
  (pose: Tronc): Triplet => {
    const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
    const sens = pencherAvec(normer(bras), buste);
    const epaule = lEpaule(pose);
    return epaule.map(
      (axe, rang) => axe + BRAS_SEUL * sens[rang] - (rang === 1 ? AVANT_BRAS_ET_POIGNET : 0),
    ) as Triplet;
  };

export const VERS_LE_SOL = (): Triplet => [0, -1, 0];
export const VERS_LE_HAUT = (): Triplet => [0, 1, 0];
export const versLaPoulie =
  (ancre: Triplet) =>
  ([, y, z]: Triplet): Triplet => [0, ancre[1] - y, ancre[2] - z];

// WHY: quand la main passe à l'aplomb de l'épaule, l'avant-bras vertical ne laisse plus de côté au coude,
// et le calcul l'envoie devant aussi bien que derrière. Un tirage, lui, garde le coude du côté où il va.
const RESTE_DU_COTE = 0.3;
const duMemeCote = (coudes: Triplet, visee: Triplet): Triplet => {
  const cote = normer(coudes);
  const manque = Math.max(0, RESTE_DU_COTE - produit(visee, cote));
  return visee.map((axe, rang) => axe + manque * cote[rang]) as Triplet;
};

// WHY: un tirage commence par les omoplates et finit par les coudes. L'avant-bras reste dans l'axe
// de la charge, sinon c'est le biceps qui tire à la place du dos.
export function tirerVers({
  tronc,
  depart,
  arrivee,
  ecart = 0.3,
  charge = VERS_LE_SOL,
  prise = PRONATION,
  priseEnFin = prise,
  coudes = [0.6, 0.2, -1],
  omoplates = [-8, 14],
  haussement = [0, 0],
  detour = [0, 0, 0],
}: Tirage): (part: number) => Pose {
  const enPlace = (part: number) => {
    const avance = Math.min(1, part * OMOPLATES_D_ABORD);
    return {
      ...tronc(part),
      omoplates: melanger(omoplates[0], omoplates[1], avance),
      haussement: melanger(haussement[0], haussement[1], avance),
    };
  };
  const debut = depart(enPlace(0));
  const finale = enPlace(1);
  const fin: Triplet =
    typeof arrivee === 'function'
      ? arrivee(finale)
      : [Array.isArray(ecart) ? ecart[1] : ecart, ...surLeThorax(finale, arrivee)];
  return (part) => {
    const pose = enPlace(part);
    const main = melangerLesAxes(debut, fin, part).map(
      (axe, rang) => axe + detour[rang] * Math.sin(Math.PI * part),
    ) as Triplet;
    const sousLaCharge = coudeSous(main, lEpaule(pose), charge(main));
    return {
      ...pose,
      bras: {
        main,
        coude: melangerLesAxes(coudes, duMemeCote(coudes, sousLaCharge), Math.min(1, part * 1.8)),
        prise: melangerLesAxes(prise, priseEnFin, part),
        ...(part === 0 && VERROUILLE),
      },
    };
  };
}

// WHY: tirer d'un bras n'emmène qu'une omoplate. L'autre épaule reste où elle est, et le buste ne
// tourne que de quelques degrés pour accompagner la charge.
export const dUnBras =
  (chemin: (part: number) => Pose, enAttente: Bras): ((part: number) => Pose) =>
  (part) => {
    const { bras, omoplates = 0, haussement = 0, ...tronc } = chemin(part);
    return {
      ...tronc,
      bras: { ...bras, omoplates, haussement },
      brasDroit: { ...enAttente, omoplates: 0, haussement: 0 },
    };
  };

export const enTournant =
  (tronc: (part: number) => Omit<Pose, 'bras'>, de: number, a: number) =>
  (part: number): Omit<Pose, 'bras'> => ({ ...tronc(part), torsion: melanger(de, a, part) });

export const BRAS_AU_ZENITH = 1;

// WHY: au-dessus de la tête, la charge ne tient que bras verrouillés et à l'aplomb du milieu du pied.
// Écrite dans le repère du buste, elle avancerait avec lui et les coudes plieraient à la descente.
export const verrouillerAuZenith =
  (ecart: number, coude: Triplet, prise: Triplet = PRONATION) =>
  (pose: Pose): Pose => {
    const epaule = lEpaule(pose, BRAS_AU_ZENITH);
    const main: Triplet = [ecart, hauteurBrasTendus(epaule, ecart, MILIEU_DU_PIED), MILIEU_DU_PIED];
    return { ...pose, bras: { main, coude, prise } };
  };
export const HAUTEUR_DE_LA_BARRE = 2.32;
export const BARRE_EN_Z = 0.02;
export const BARRE_FIXE: Decor = {
  type: 'barreFixe',
  hauteur: HAUTEUR_DE_LA_BARRE,
  z: BARRE_EN_Z,
};
export const COUDES_VERS_L_EXTERIEUR: Triplet = [1, -0.3, 0.2];

// WHY: suspendu bras tendus, le corps est un pendule. Lever les jambes devant soi fait donc reculer
// les épaules derrière la barre ; la longueur des bras donne la hauteur du bassin.
export function pendreA(tronc: Omit<Pose, 'bras' | 'bassin'>, ecart: number, recul: number): Pose {
  const corps = { ...tronc, bassin: [0, 0, 0] as Triplet };
  const [large, haut, devant] = lEpaule(corps, BRAS_AU_ZENITH);
  const chute = Math.sqrt(BRAS_ENTIER ** 2 - (ecart - large) ** 2 - recul ** 2);
  return {
    ...corps,
    bassin: [0, HAUTEUR_DE_LA_BARRE - chute - haut, BARRE_EN_Z - recul - devant],
    bras: {
      main: [ecart, HAUTEUR_DE_LA_BARRE, BARRE_EN_Z],
      coude: COUDES_VERS_L_EXTERIEUR,
      prise: PRONATION,
    },
  };
}

export interface Charniere {
  bras: Triplet;
  flexion: number;
  vers?: Triplet;
  ecart?: number;
  prise?: Triplet;
}

// WHY: deux mains sur une même barre ne changent pas d'écart. Le coude tourne autour de l'épaule,
// la main autour du coude, et c'est l'avant-bras qui absorbe la différence de largeur.
const PRESQUE_TENDU = 45;

// WHY: les mains sur une barre ont une largeur imposée. Un bras tendu y va en ligne droite ; si l'humérus
// garde son écart propre, le coude reste cassé de quinze degrés au moment où il devrait se verrouiller.
function alignerSurLaPrise(sens: Triplet, lateral: number, flexion: number): Triplet {
  const part = Math.max(0, 1 - flexion / PRESQUE_TENDU);
  const vise = lateral / BRAS_ENTIER;
  const reste = Math.sqrt(Math.max(0, 1 - vise ** 2)) / (Math.hypot(sens[1], sens[2]) || 1);
  return normer(melangerLesAxes(sens, [vise, sens[1] * reste, sens[2] * reste], part));
}

export function plierLeCoude(
  pose: Omit<Pose, 'bras'>,
  { bras, flexion, vers = [0, 0, 1], ecart, prise = SUPINATION }: Charniere,
): Bras {
  const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
  const libre = normer(bras);
  const epaule = lEpaule(pose, produit(libre, pencherAvec([0, 1, 0], buste)));
  const sens = ecart === undefined ? libre : alignerSurLaPrise(libre, ecart - epaule[0], flexion);
  const coude = epaule.map((axe, rang) => axe + BRAS_SEUL * sens[rang]) as Triplet;
  const avant = flechir(sens, flexion, vers);
  if (ecart !== undefined) {
    const lateral = (ecart - coude[0]) / AVANT_BRAS_ET_POIGNET;
    const reste = Math.sqrt(Math.max(0, 1 - lateral ** 2)) / (Math.hypot(avant[1], avant[2]) || 1);
    avant.splice(0, 3, lateral, avant[1] * reste, avant[2] * reste);
  }
  const main = coude.map((axe, rang) => axe + AVANT_BRAS_ET_POIGNET * avant[rang]) as Triplet;
  const ligne = normer(main.map((axe, rang) => axe - epaule[rang]) as Triplet);
  const pli = coude.map(
    (axe, rang) => axe - (epaule[rang] + main[rang]) / 2 - 0.02 * vers[rang],
  ) as Triplet;
  const auLongDuBras = produit(pli, ligne);
  return {
    main,
    coude: normer(pli.map((axe, rang) => axe - auLongDuBras * ligne[rang]) as Triplet),
    prise,
  };
}

export const melangerLesAxes = (a: Triplet, b: Triplet, part: number): Triplet =>
  a.map((axe, rang) => axe + (b[rang] - axe) * part) as Triplet;

export const selonLesAxes = (part: number, ...valeurs: Triplet[]): Triplet =>
  [0, 1, 2].map((axe) => selon(part, ...valeurs.map((valeur) => valeur[axe]))) as Triplet;

export const surLeThoraxEn3D = (
  pose: Pick<Pose, 'bassin' | 'penche' | 'dos'>,
  x: number,
  point: Sagittal,
): Triplet => [x, ...surLeThorax(pose, point)];
