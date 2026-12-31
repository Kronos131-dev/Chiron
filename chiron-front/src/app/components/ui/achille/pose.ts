import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import {
  Appui,
  APPUIS_DU_MODELE,
  Contours,
  MENTON_DU_MODELE,
  placerLaBarre,
  poserContre,
} from './contours';
import { calculerLesCoefficients, Chair, corrigerUnPoint } from './chair';
import type { Bloc, PeauDAppui } from './peau-d-appui';
import { dresserLesVolumes, Obstacle, sortirDuCorps, Volume } from './volumes';

export type Triplet = [number, number, number];

export interface Bras {
  main?: Triplet;
  avecLeBuste?: boolean;
  avecLaTete?: boolean;
  coude?: Triplet;
  bras?: Triplet;
  avant?: Triplet;
  prise?: Triplet;
  pronation?: number;
  paume?: Triplet;
  pouce?: Triplet;
  vide?: boolean;
  tendue?: boolean;
  auPoignet?: boolean;
  fixe?: boolean;
  poignet?: number;
  verrou?: number;
  haussement?: number;
  omoplates?: number;
  saisie?: number;
  souplesse?: number;
}

export interface Jambe {
  pied?: Triplet;
  genou?: Triplet;
  cuisse?: Triplet;
  tibia?: Triplet;
  talon?: number;
  ouverture?: number;
  pointe?: Triplet;
  versant?: number;
  orteils?: number;
  avecLeBassin?: boolean;
}

export interface Pose {
  bassin: Triplet;
  penche?: number;
  roulis?: number;
  lacet?: number;
  roule?: number;
  dos?: number;
  torsion?: number;
  flanc?: number;
  tete?: number;
  regard?: number;
  oreille?: number;
  menton?: number;
  poitrine?: number;
  haussement?: number;
  omoplates?: number;
  omoplatesCalees?: boolean;
  bras: Bras;
  brasDroit?: Bras;
  jambe: Jambe;
  jambeDroite?: Jambe;
  objet?: Triplet;
  vol?: number;
  cloche?: number;
  bascule?: number;
  epaulee?: number;
}

export interface Repos {
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  volumes?: Volume[];
  contours?: Contours;
  os?: string[];
  peauDAppui?: PeauDAppui;
  chair?: Chair;
}

export type Cote = 'G' | 'D';

export interface MainPosee {
  poignet: Vector3;
  prise: Vector3;
  axe: Vector3;
  orientation: Quaternion;
  aPlat: boolean;
  tient: boolean;
  poing: number;
  souple: number;
  poids?: Vector3;
}

type Paume = Omit<MainPosee, 'poing' | 'souple'>;

export interface CorpsPose {
  os: Map<string, { position: Vector3; rotation: Quaternion }>;
  mains: Record<Cote, MainPosee>;
  chevilles: Record<Cote, Vector3>;
  articulations: Vector3[];
  objet: Vector3;
  bascule: Quaternion;
  epaulee: number;
}

export const RACINE_DE_LA_CLAVICULE: Triplet = [0.03, 1.44, 0.01];
export const DU_POIGNET_A_LA_PRISE = 0.0815;
const PAUME_VERS_LES_DOIGTS = 0.037;

// WHY: la charge repose dans le creux de la paume, pas dans l'axe des doigts. Poignet cassé, ce creux passe
// dans l'axe de l'avant-bras et la charge s'éloigne de l'épaule de quelques millimètres.
export const duPoignetALaCharge = (poignet = 0): { long: number; enTravers: number } => {
  const angle = MathUtils.degToRad(poignet);
  return {
    long: DU_POIGNET_A_LA_PRISE * Math.cos(angle) - PAUME_VERS_LES_DOIGTS * Math.sin(angle),
    enTravers: PAUME_VERS_LES_DOIGTS * Math.cos(angle) + DU_POIGNET_A_LA_PRISE * Math.sin(angle),
  };
};
const ARRIERE_PIED = MathUtils.degToRad(22);
const SUPINATION_COMPLETE = -10;
const PRONATION_COMPLETE = 190;
const TORSION_EN_SUPINATION = -42;
const TORSION_EN_PRONATION = 70;
const INCLINAISON_RADIALE = 20;
const INCLINAISON_CUBITALE = 32;
const PRONATION_AISEE = { min: -5, max: 185 };
const HORS_DE_PORTEE = { debut: 55, fin: 82 };
const DEVERS_DU_COUDE = 0.11;
const ECART_MINIMAL = 0.05;
const PART_DE_TORSION_EN_HAUT = 0.45;
// WHY: le haut d'un membre ne prend qu'une part de sa torsion, comptée depuis le tronc. À un demi-tour,
// « par la gauche » et « par la droite » se valent, et la moitié de l'un n'est pas la moitié de l'autre :
// l'épaule se retournait. On compte donc autour de la torsion ordinaire de l'articulation, loin de
// laquelle aucun geste ne va.
const TORSION_USUELLE = { bras: MathUtils.degToRad(45), cuisse: MathUtils.degToRad(-50) };
const MONTEE_DE_L_EPAULE = 24;
const TENDU = 0.05;
const VRAIMENT_PLIE = 0.3;
const VISEE_FRANCHE = 0.5;
const PLI_FRANC = 0.06;
const POIDS_DU_NATUREL = 0.35;
const GLISSEMENT_DE_L_OMOPLATE = 0.34;
const PASSES_DE_L_EPAULE = 6;
const JAMBE_TENDUE = 0.9994;
const REPRISES_DU_BASSIN = 4;
const REPRISES_DE_L_OMOPLATE = 3;
const JEU_DE_LA_PAUME = 0.012;
const JEU_DU_POING = 0.032;
const JEU_DE_LA_CHARGE = 0.045;
const RAYON_DE_L_AVANT_BRAS = 0.022;
const DEGAGEMENT_DU_COUDE = MathUtils.degToRad(28);
const ECART_HORS_DU_BUSTE = 0.028;
const MAIN_AU_SOL = 0.08;
const ARTICULATIONS = [
  ['epaule', 'clavicule', 'brasHaut'],
  ['coude', 'brasBas', 'avantHaut'],
  ['hanche', 'bassin', 'cuisseHaut'],
  ['genou', 'cuisseBas', 'jambe'],
  ['cheville', 'jambe', 'pied'],
] as const;
const AVANT = new Vector3(0, 0, 1);
const HAUT = new Vector3(0, 1, 0);
const DROITE = new Vector3(1, 0, 0);

const versVecteur = ([x, y, z]: Triplet, cote = 1) => new Vector3(x * cote, y, z);

function repere(axe: Vector3, devant: Vector3): Quaternion {
  const y = axe.clone().normalize();
  const x = y.clone().cross(devant);
  if (x.lengthSq() < 1e-8) x.copy(Math.abs(y.x) < 0.9 ? DROITE : AVANT).cross(y);
  x.normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
}

function tourner(axe: Vector3, degres = 0): Quaternion {
  return new Quaternion().setFromAxisAngle(axe, MathUtils.degToRad(degres));
}

function perpendiculaire(vecteur: Vector3, axe: Vector3, secours: Vector3): Vector3 {
  const resultat = vecteur.clone().addScaledVector(axe, -vecteur.dot(axe));
  if (resultat.lengthSq() < 1e-6) resultat.copy(secours).addScaledVector(axe, -secours.dot(axe));
  return resultat.normalize();
}

// WHY: presque tendu, un membre s'écarte à peine de sa ligne, et cet écart ne dit plus où regarde
// l'articulation. La longueur de la visée porte ce doute : un écart infime vise à peine.
export function viseeDepuis(ecart: Triplet, ligne: Triplet): Triplet {
  const axe = versVecteur(ligne).normalize();
  const vise = versVecteur(ecart);
  vise.addScaledVector(axe, -vise.dot(axe));
  const nettete = Math.min(1, vise.length() / PLI_FRANC);
  return vise.setLength(nettete).toArray() as Triplet;
}

// WHY: le coude regarde derrière quand le bras pend, vers le bas quand il pointe devant, vers l'avant
// quand il monte au zénith : il tourne avec le bras. Un côté fixe dans la pièce croiserait le bras en
// chemin, et le coude ferait demi-tour au milieu d'un simple lever de bras.
function coudeNaturel(bras: Vector3, buste: Quaternion, signe: number): Vector3 {
  const { x, y, z } = bras.clone().applyQuaternion(buste.clone().invert()).normalize();
  const deCote = 0.35 + 0.9 * x * x;
  return new Vector3(0.3 * signe * deCote, -z - 0.5 * deCote, y - 0.85 * deCote)
    .normalize()
    .applyQuaternion(buste);
}

// WHY: viser le long de l'os ne désigne plus aucun côté, et une visée qui passe d'un sens à son opposé
// s'annule en chemin. De part et d'autre, le membre sauterait d'un demi-tour. Le corps, lui, passe alors
// par sa position naturelle : elle prend le relais en douceur dès que la visée faiblit.
function viser(vers: Vector3, axe: Vector3, naturel: Vector3): Vector3 {
  const vise = vers.clone().clampLength(0, 1);
  vise.addScaledVector(axe, -vise.dot(axe));
  const flou = 1 - MathUtils.smoothstep(vise.length(), 0, VISEE_FRANCHE);
  if (flou) vise.addScaledVector(perpendiculaire(naturel, axe, HAUT), flou * POIDS_DU_NATUREL);
  return perpendiculaire(vise, axe, HAUT);
}

function plier(depart: Vector3, but: Vector3, l1: number, l2: number, cote: Vector3): Vector3 {
  const axe = but.clone().sub(depart);
  const distance = MathUtils.clamp(axe.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.0005);
  axe.normalize();
  const cosinus = (l1 * l1 + distance * distance - l2 * l2) / (2 * l1 * distance);
  return depart
    .clone()
    .addScaledVector(axe, l1 * cosinus)
    .addScaledVector(cote, l1 * Math.sqrt(Math.max(0, 1 - cosinus * cosinus)));
}

// WHY: presque tendu, un membre n'a plus de pli pour dire où regarde sa charnière, et le moindre
// tremblement la retournerait. La visée du geste prend alors le relais, peu à peu, et le garde plus
// longtemps quand le pli part à l'envers : un genou ou un coude ne se plie que d'un côté.
function charniere(axe: Vector3, pli: Vector3, visee: Vector3, flexion: number): Vector3 {
  const ecart = Math.atan2(visee.clone().cross(pli).dot(axe), visee.dot(pli));
  const mefiance = 1 + 1.5 * MathUtils.smoothstep(Math.abs(ecart), Math.PI / 3, (2 * Math.PI) / 3);
  const part = MathUtils.smoothstep(flexion, TENDU * mefiance, VRAIMENT_PLIE * mefiance);
  return visee.clone().applyAxisAngle(axe, ecart * part);
}

function plierLeCoude(u: Vector3, f: Vector3, versLeCoude: Vector3): Vector3 {
  const visee = versLeCoude.clone().negate();
  return charniere(u, perpendiculaire(f, u, visee), visee, u.angleTo(f));
}

const suivreLePli = (devant: Vector3, amont: Vector3, aval: Vector3): Vector3 =>
  devant.clone().applyQuaternion(new Quaternion().setFromUnitVectors(amont, aval));

// WHY: pied à plat, le dessus du pied regarde le genou. Pointe tendue, le pied prolonge la jambe et cette
// règle ne dit plus rien : le dessus regarde alors devant le tibia, et il y arrive peu à peu.
function dessusDuPied(orteils: Vector3, jambe: Vector3, devantTibia: Vector3): Vector3 {
  const aPlat = 0.15 + Math.abs(orteils.dot(devantTibia));
  const tendu = orteils.dot(jambe);
  const dessus = devantTibia.clone().multiplyScalar(tendu).addScaledVector(jambe, -aPlat);
  return perpendiculaire(dessus, orteils, HAUT);
}

// WHY: jambes écartées, le tibia penche mais la semelle reste à plat : c'est l'arrière-pied qui rattrape,
// d'une vingtaine de degrés au plus. Au-delà, le bord du pied se décolle. Dressé sur la pointe, le pied
// n'a plus de semelle à poser : il ne suit que la jambe.
function poserLaSemelle(selonLeTibia: Vector3, orteils: Vector3): Vector3 {
  const aPlat = perpendiculaire(HAUT, orteils, selonLeTibia);
  const angle = selonLeTibia.angleTo(aPlat);
  const surLaPointe = MathUtils.smoothstep(Math.abs(orteils.y), 0.72, 0.96);
  const rattrape = Math.min(angle, ARRIERE_PIED) * (1 - surLaPointe);
  if (rattrape < 1e-4) return selonLeTibia;
  const tour = new Quaternion().setFromUnitVectors(selonLeTibia, aPlat);
  return selonLeTibia.applyQuaternion(new Quaternion().slerp(tour, rattrape / angle));
}

// WHY: la paume tourne d'environ 200° autour de l'avant-bras, de la supination à la pronation, et la peau
// suit. Au-delà, aucune main ne va : la torsion revient à son départ sans à-coup, au lieu de claquer.
function tordreLAvantBras(rotation: number): number {
  const angle =
    MathUtils.euclideanModulo(rotation - SUPINATION_COMPLETE, 360) + SUPINATION_COMPLETE;
  const [debut, fin, de, a] =
    angle <= PRONATION_COMPLETE
      ? [SUPINATION_COMPLETE, PRONATION_COMPLETE, TORSION_EN_SUPINATION, TORSION_EN_PRONATION]
      : [
          PRONATION_COMPLETE,
          SUPINATION_COMPLETE + 360,
          TORSION_EN_PRONATION,
          TORSION_EN_SUPINATION,
        ];
  return MathUtils.mapLinear(angle, debut, fin, de, a);
}

// WHY: en bout de pronation ou de supination, l'avant-bras s'arrête et c'est le coude qui cède, porté par
// la rotation de l'épaule. Une main donnée à l'envers n'a pas de bon côté où aller : on la laisse.
function rotationEnTrop(rotation: number): number {
  const angle = MathUtils.euclideanModulo(rotation + 90, 360) - 90;
  const trop = angle - MathUtils.clamp(angle, PRONATION_AISEE.min, PRONATION_AISEE.max);
  return (
    trop * (1 - MathUtils.smoothstep(Math.abs(trop), HORS_DE_PORTEE.debut, HORS_DE_PORTEE.fin))
  );
}

const PRISE_A_L_ENVERS = 25;
const auDelaDuPoignet = (rotation: number): number => {
  const angle = MathUtils.euclideanModulo(rotation + 90, 360) - 90;
  return Math.max(0, SUPINATION_COMPLETE - 15 - angle, angle - PRONATION_COMPLETE - 15);
};

// WHY: couché sur le flanc ou à quatre pattes, « devant » ne veut plus rien dire dans l'espace de la
// pièce. Un membre peut donc se décrire vu du corps ; il est ramené au monde au moment d'être posé.
function versLeMonde<Membre extends Bras | Jambe>(
  membre: Membre,
  axes: (keyof Membre)[],
  rotation: Quaternion,
  cote: Cote,
): Membre {
  const signe = cote === 'G' ? 1 : -1;
  const tournes = axes
    .filter((axe) => membre[axe])
    .map((axe) => {
      const { x, y, z } = versVecteur(membre[axe] as Triplet, signe).applyQuaternion(rotation);
      return [axe, [x * signe, y, z]];
    });
  return { ...membre, ...Object.fromEntries(tournes) };
}

const POUCE_VERS_LE_CORPS: Triplet = [-1, 0, 0];
const estOuverte = ({ paume, tendue }: Bras): boolean => !!paume || !!tendue;
// WHY: une barre se loge dans le creux des doigts, pas dans l'épaisseur de la paume. Viser le milieu de
// la main la ferait ressortir par le dos de la main.
const versLeCreuxDeLaMain = (pouce: Vector3, doigts: Vector3, signe: number): Vector3 =>
  pouce.clone().multiplyScalar(signe).cross(doigts).multiplyScalar(-PAUME_VERS_LES_DOIGTS);

const fermete = (bras: Bras) => bras.saisie ?? (estOuverte(bras) ? 0 : 1);

// WHY: d'une clé à l'autre, une main passe du sol à la barre. Chaque clé ne décrit que la sienne : pour
// fondre l'une dans l'autre, il faut que toutes les deux soient connues d'un bout à l'autre du chemin.
function accorderLesMains(bras: Bras[]): Bras[] {
  const changent = [estOuverte, ({ vide }: Bras) => !!vide].some(
    (etat) => new Set(bras.map(etat)).size > 1,
  );
  if (!changent) return bras;
  const laPlusProche = <Cle extends 'paume' | 'pouce' | 'prise'>(rang: number, cle: Cle) => {
    const ecart = (autre: number) => {
      const pas = Math.abs(autre - rang);
      return Math.min(pas, bras.length - pas);
    };
    const connues = bras.map((_, autre) => autre).filter((autre) => bras[autre][cle]);
    return bras[connues.sort((a, b) => ecart(a) - ecart(b))[0]]?.[cle];
  };
  return bras.map((etat, rang) => ({
    ...etat,
    saisie: estOuverte(etat) ? 0 : 1,
    souplesse: etat.vide ? 1 : 0,
    ...(!etat.tendue && {
      paume: etat.paume ?? laPlusProche(rang, 'paume'),
      pouce: etat.paume ? etat.pouce : laPlusProche(rang, 'pouce'),
    }),
    prise: etat.prise ?? laPlusProche(rang, 'prise'),
  }));
}

const VISAGE_PLUS_MENU = 0.86;
const REPERE_DE_CHAQUE_OS: Record<string, string> = {
  cotes: 'thorax',
  epaule: 'epaule',
  coude: 'coude',
  hanche: 'hanche',
  genou: 'genou',
  cheville: 'cheville',
  brasHaut: 'epaule',
  brasBas: 'epaule',
  avantHaut: 'coude',
  avantBas: 'coude',
  cuisseHaut: 'hanche',
  cuisseBas: 'hanche',
  jambe: 'genou',
  pied: 'cheville',
  orteils: 'orteils',
};

function vriller(
  libre: Quaternion,
  tordu: Quaternion,
  axe: Vector3,
  usuelle: number,
  part: number,
): Quaternion {
  const { x, y, z, w } = tordu.clone().multiply(libre.clone().invert());
  const brute = 2 * Math.atan2(new Vector3(x, y, z).dot(axe), w);
  const torsion = usuelle + tourPres(brute - usuelle);
  return tourner(axe, MathUtils.radToDeg(torsion * part)).multiply(libre);
}

const tourPres = (angle: number) =>
  MathUtils.euclideanModulo(angle + Math.PI, 2 * Math.PI) - Math.PI;

export class Squelette {
  private readonly r: Record<string, Vector3>;

  private squeletteDuModele?: Squelette;

  private pivots?: Vector3[];
  private readonly points = new Map<Bloc, number[]>();
  private readonly coefficients = new WeakMap<CorpsPose['os'], number[]>();

  constructor(private readonly repos: Repos) {
    this.r = Object.fromEntries(
      Object.entries(repos.reperes).map(([nom, lieu]) => [nom, versVecteur(lieu)]),
    );
  }

  auRepos(nom: string, cote: Cote | '' = ''): Vector3 {
    const lieu = this.r[nom].clone();
    if (cote === 'G') lieu.x *= -1;
    return lieu;
  }

  pivot(nom: string): Vector3 {
    const cote = nom.endsWith('G') ? 'G' : nom.endsWith('D') ? 'D' : '';
    if (nom.startsWith('clavicule'))
      return versVecteur(RACINE_DE_LA_CLAVICULE, cote === 'G' ? 1 : -1);
    const os = cote ? nom.slice(0, -1) : nom;
    return this.auRepos(REPERE_DE_CHAQUE_OS[os] ?? os, cote);
  }

  longueur(de: string, a: string): number {
    return this.r[de].distanceTo(this.r[a]);
  }

  // WHY: une main au front ou à la nuque est écrite sur le visage d'Achille. Les visages ne sont ni à la
  // même place autour de l'articulation, ni de la même taille : tout se compte donc depuis le menton.
  private surMonVisage(lieu: Vector3): Vector3 {
    if (!this.modele) return lieu;
    const [haut, devant] = this.repos.contours?.menton ?? MENTON_DU_MODELE;
    return lieu
      .clone()
      .sub(new Vector3(0, ...MENTON_DU_MODELE))
      .multiplyScalar(VISAGE_PLUS_MENU)
      .add(new Vector3(0, haut, devant));
  }

  get volumes(): readonly Volume[] {
    return this.repos.volumes ?? [];
  }

  get contours(): Contours | undefined {
    return this.repos.contours;
  }

  get aUnePeau(): boolean {
    return !!this.repos.peauDAppui && !!this.repos.os;
  }

  parcourirLaPeau(
    { os }: Pick<CorpsPose, 'os'>,
    bloc: Bloc,
    lire: (lieu: Vector3, auRepos: Vector3) => void,
  ): void {
    const { peauDAppui, os: noms, chair } = this.repos;
    if (!peauDAppui || !noms) return;
    const { lieux, os: osDesPoints, poids, sommets, regions } = peauDAppui;
    const pivots = (this.pivots ??= noms.map((nom) => this.pivot(nom)));
    const coefficients = this.coefficientsDe(os);
    const places = noms.map((nom) => os.get(nom));
    const [auRepos, point, lieu, part] = Array.from({ length: 4 }, () => new Vector3());
    for (const rang of this.pointsDe(bloc, peauDAppui.blocs)) {
      lieu.set(0, 0, 0);
      point.copy(auRepos.fromArray(lieux, rang * 3));
      if (chair) {
        const place = { sommet: sommets[rang], region: regions[rang] };
        corrigerUnPoint(chair, coefficients, place, point);
      }
      for (let i = rang * 4; i < rang * 4 + 4; i++) {
        const place = places[osDesPoints[i]];
        if (!poids[i] || !place) continue;
        part.copy(point).sub(pivots[osDesPoints[i]]).applyQuaternion(place.rotation);
        lieu.addScaledVector(part.add(place.position), poids[i]);
      }
      lire(lieu, auRepos);
    }
  }

  private pointsDe(bloc: Bloc, blocs: Bloc[]): number[] {
    let points = this.points.get(bloc);
    if (!points) {
      points = blocs.flatMap((leSien, rang) => (leSien === bloc ? [rang] : []));
      this.points.set(bloc, points);
    }
    return points;
  }

  // WHY: les contacts lisent plusieurs blocs d'une même pose à la suite. La chair n'y est calculée qu'une fois.
  private coefficientsDe(os: CorpsPose['os']): number[] {
    const { chair } = this.repos;
    let coefficients = this.coefficients.get(os);
    if (!coefficients) {
      coefficients = new Array<number>((chair?.composantes ?? 0) * 4).fill(0);
      if (chair) calculerLesCoefficients(chair, { os }, coefficients);
      this.coefficients.set(os, coefficients);
    }
    return coefficients;
  }

  get modele(): Squelette | undefined {
    const repos = this.repos.contours?.modele?.repos;
    return repos && (this.squeletteDuModele ??= new Squelette(repos));
  }

  appuiDeLaBarre(porte: Appui): [hauteur: number, devant: number] {
    if (!this.repos.contours) return APPUIS_DU_MODELE[porte];
    return placerLaBarre(this.repos.contours, porte, (nom) => this.r[nom].y);
  }

  barrePortee(porte: Appui, { os }: Pick<CorpsPose, 'os'>): Vector3 {
    const support = porte === 'hanches' ? 'bassin' : 'thorax';
    const { position, rotation } = os.get(support)!;
    const barre = new Vector3(0, ...this.appuiDeLaBarre(porte))
      .sub(this.pivot(support))
      .applyQuaternion(rotation)
      .add(position);
    return porte === 'hanches' ? this.roulerDansLePli(barre, os) : barre;
  }

  // WHY: hanche pliée, la cuisse remonte et chasse la barre du bassin. Elle roule alors dans le pli et
  // n'en ressort qu'à l'extension. Sans ce calcul, elle traverse les quadriceps en bas du hip thrust.
  private roulerDansLePli(barre: Vector3, os: CorpsPose['os']): Vector3 {
    const cuisse = this.repos.contours?.cuisse;
    if (!cuisse) return barre;
    const chasses = (['G', 'D'] as Cote[]).map((cote) => {
      const hanche = os.get(`cuisseHaut${cote}`)!.position;
      const versLeGenou = os.get(`jambe${cote}`)!.position.clone().sub(hanche).setX(0).normalize();
      const dehors = DROITE.clone().cross(versLeGenou).negate();
      const lieu = barre.clone().sub(hanche).setX(0);
      const contre = poserContre(cuisse, lieu.dot(versLeGenou), 1);
      return dehors.setLength(Math.max(0, contre - lieu.dot(dehors)));
    });
    const [gauche, droite] = chasses;
    return barre.add(gauche.lengthSq() > droite.lengthSq() ? gauche : droite);
  }

  portee(bras: Bras): number {
    const os = this.longueur('epaule', 'coude') + this.longueur('coude', 'poignet');
    if (bras.auPoignet) return os;
    const { long, enTravers } = duPoignetALaCharge(bras.poignet);
    return Math.hypot(os + long * fermete(bras), enTravers * fermete(bras));
  }

  poser(pose: Pose): CorpsPose {
    const os: CorpsPose['os'] = new Map();
    const qBassin = tourner(HAUT, pose.lacet)
      .multiply(tourner(DROITE, pose.penche))
      .multiply(tourner(AVANT, pose.roulis))
      .multiply(tourner(HAUT, pose.roule));
    const bassin = this.aPorteeDesPieds(pose, qBassin);
    os.set('bassin', { position: bassin, rotation: qBassin });

    const demi = tourner(HAUT, (pose.torsion ?? 0) / 2)
      .multiply(tourner(AVANT, (pose.flanc ?? 0) / 2))
      .multiply(tourner(DROITE, (pose.dos ?? 0) / 2));
    const lombes = this.suivre(bassin, qBassin, 'bassin', 'lombes');
    const qLombes = qBassin.clone().multiply(demi);
    os.set('lombes', { position: lombes, rotation: qLombes });
    const cotes = this.suivre(lombes, qLombes, 'lombes', 'thorax');
    const qCotes = qLombes.clone().multiply(demi);
    os.set('cotes', { position: cotes, rotation: qCotes });
    const dorsales = this.suivre(cotes, qCotes, 'thorax', 'dorsales');
    const qThorax = qCotes.clone().multiply(tourner(DROITE, pose.poitrine ?? 0));
    const thorax = this.suivre(dorsales, qThorax, 'dorsales', 'thorax');
    os.set('thorax', { position: thorax, rotation: qThorax });
    const cou = this.suivre(thorax, qThorax, 'thorax', 'cou');
    const demiTete = tourner(HAUT, (pose.regard ?? 0) / 2)
      .multiply(tourner(AVANT, (pose.oreille ?? 0) / 2))
      .multiply(tourner(DROITE, (pose.tete ?? 0) / 2));
    const avancee = tourner(DROITE, pose.menton ?? 0);
    const qCou = qThorax.clone().multiply(demiTete).multiply(avancee);
    os.set('cou', { position: cou, rotation: qCou });
    const tete = this.suivre(cou, qCou, 'cou', 'tete');
    const qTete = qCou.clone().multiply(avancee.clone().invert()).multiply(demiTete);
    os.set('tete', { position: tete, rotation: qTete });
    const sommet = this.suivre(tete, qTete, 'tete', 'sommet');
    os.set('sommet', { position: sommet, rotation: qTete });

    const articulations = [bassin, thorax, tete, sommet];
    const mains = {} as CorpsPose['mains'];
    const chevilles = {} as CorpsPose['chevilles'];
    chevilles.G = this.poserLaJambe(os, bassin, qBassin, pose.jambe, 'G');
    chevilles.D = this.poserLaJambe(os, bassin, qBassin, pose.jambeDroite ?? pose.jambe, 'D');
    const corps = this.corpsDe(os);
    for (const cote of ['G', 'D'] as const) {
      const bras = cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras;
      mains[cote] = this.poserLeBras(os, corps, bras, cote, pose);
      this.assouplir(os, cote);
      articulations.push(
        mains[cote].prise,
        chevilles[cote],
        os.get(`avantHaut${cote}`)!.position,
        os.get(`jambe${cote}`)!.position,
        os.get(`orteils${cote}`)!.position,
      );
    }
    return {
      os,
      mains,
      chevilles,
      articulations,
      objet: this.objetEnMains(mains, pose),
      bascule: tourner(DROITE, pose.bascule),
      epaulee: MathUtils.clamp(pose.epaulee ?? 0, 0, 1),
    };
  }

  // WHY: une balle lancée quitte les mains d'où qu'elles soient. Son vol se compte donc de la main au
  // but, avec sa cloche ; donner ses positions en dur la ferait sauter au moment du lâcher.
  private objetEnMains(
    mains: CorpsPose['mains'],
    { objet, vol = 0, cloche = 0 }: Pick<Pose, 'objet' | 'vol' | 'cloche'>,
  ): Vector3 {
    const enMains = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
    if (!objet) return enMains;
    const part = MathUtils.clamp(vol, 0, 1);
    enMains.lerp(versVecteur(objet), part);
    enMains.y += 4 * cloche * part * (1 - part);
    return enMains;
  }

  // WHY: une main posée au sol se donne en coordonnées du monde, une main levée en direction, une
  // barre aux épaules dans le repère du buste. Interpoler entre deux de ces écritures envoie le bras
  // n'importe où ; un geste qui les mélange est donc réécrit dans une seule avant d'être joué.
  harmoniser(poses: Pose[]): Pose[] {
    const melange = (ecritures: string[]) => new Set(ecritures).size > 1;
    const unSeulBras = poses.every(({ brasDroit }) => !brasDroit);
    const uneSeuleJambe = poses.every(({ jambeDroite }) => !jambeDroite);
    const bras = (cote: Cote) => (pose: Pose) =>
      cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras;
    const jambe = (cote: Cote) => (pose: Pose) =>
      cote === 'D' ? (pose.jambeDroite ?? pose.jambe) : pose.jambe;
    const [brasG, brasD] = (['G', 'D'] as const).map((cote) =>
      melange(
        poses
          .map(bras(cote))
          .map(({ main, avecLeBuste, avecLaTete, auPoignet }) =>
            [main, avecLeBuste, avecLaTete, auPoignet].map(Boolean).join(),
          ),
      ),
    );
    const [jambeG, jambeD] = (['G', 'D'] as const).map((cote) =>
      melange(
        poses.map(jambe(cote)).map(({ pied, avecLeBassin }) => `${!!pied} ${!!avecLeBassin}`),
      ),
    );
    const accorder = (accordees: Pose[]): Pose[] => {
      const gauches = accorderLesMains(accordees.map(bras('G')));
      const droites = accorderLesMains(accordees.map(bras('D')));
      return accordees.map((pose, rang) => ({
        ...pose,
        bras: gauches[rang],
        ...(pose.brasDroit && { brasDroit: droites[rang] }),
      }));
    };
    poses = this.accorderLesPronations(this.retournerLesPrises(this.fixerLesAppuis(poses)));
    if (!brasG && !brasD && !jambeG && !jambeD) return accorder(poses);
    return accorder(
      poses.map((pose) => {
        const posee = this.poser(pose);
        return {
          ...pose,
          ...(!unSeulBras && { brasDroit: bras('D')(pose) }),
          ...(!uneSeuleJambe && { jambeDroite: jambe('D')(pose) }),
          ...(brasG && { bras: this.brasVuDuBuste(posee, pose.bras, 'G') }),
          ...(brasD && { brasDroit: this.brasVuDuBuste(posee, bras('D')(pose), 'D') }),
          ...(jambeG && { jambe: this.jambeEnDirections(posee, pose.jambe, 'G') }),
          ...(jambeD && { jambeDroite: this.jambeEnDirections(posee, jambe('D')(pose), 'D') }),
        };
      }),
    );
  }

  // WHY: une main qui garde la même place dans la pièce d'un bout à l'autre du geste tient un appui, des
  // barres parallèles ou une barre de traction : elle ne cède rien au corps qui passe à côté. Posée à
  // plat sur le corps, elle en sort une fois pour toutes, sans glisser quand il bouge.
  private fixerLesAppuis(poses: Pose[]): Pose[] {
    if (poses.length < 2) return poses;
    const fixer = (cote: Cote, lire: (pose: Pose) => Bras): Bras | null => {
      const bras = poses.map(lire);
      const buts = bras.map(({ main, avecLeBuste, avecLaTete, auPoignet }) =>
        main && !avecLeBuste && !avecLaTete && !auPoignet ? main.join() : '',
      );
      if (!buts[0] || new Set(buts).size > 1) return null;
      const appui: Bras = { ...bras[0], fixe: true };
      if (!bras.every(estOuverte)) return appui;
      const ecarts = poses.map((pose) => {
        const { x, y, z } = this.ecartDeLaMain(pose, lire(pose), cote);
        return new Vector3(cote === 'G' ? x : -x, y, z);
      });
      const ecart = ecarts.reduce((a, b) => (b.lengthSq() > a.lengthSq() ? b : a));
      const [x, y, z] = appui.main!;
      return { ...appui, main: [x + ecart.x, y + ecart.y, z + ecart.z] };
    };
    const gauche = fixer('G', ({ bras }) => bras);
    const droite = fixer('D', ({ bras, brasDroit }) => brasDroit ?? bras);
    if (!gauche && !droite) return poses;
    return poses.map((pose) => ({
      ...pose,
      ...(gauche && { bras: { ...pose.bras, main: gauche.main, fixe: true } }),
      ...(pose.brasDroit &&
        droite && { brasDroit: { ...pose.brasDroit, main: droite.main, fixe: true } }),
    }));
  }

  private ecartDeLaMain(pose: Pose, bras: Bras, cote: Cote): Vector3 {
    const { os } = this.poser(pose);
    const signe = cote === 'G' ? 1 : -1;
    return this.sortirLaMain(this.corpsDe(os), bras, versVecteur(bras.main!, signe), signe);
  }

  private corpsDe(os: CorpsPose['os']): Obstacle[] {
    return dresserLesVolumes(this.volumes, os, (nom) => this.pivot(nom));
  }

  // WHY: une barre se saisit par un côté ou par l'autre, mais l'avant-bras n'en permet souvent qu'un seul.
  // Quand le geste donne l'autre, la main se retourne d'un bloc, pour tout le geste : la barre, elle, n'a
  // pas bougé, et le bras cesse de se tordre de plus d'un demi-tour.
  private retournerLesPrises(poses: Pose[]): Pose[] {
    const seTient = ({ prise, paume, pronation }: Bras) =>
      !!prise && !paume && pronation === undefined;
    const retourner = (bras: Bras): Bras =>
      seTient(bras) ? { ...bras, prise: bras.prise!.map((axe) => -axe) as Triplet } : bras;
    if (!poses.some(({ bras, brasDroit }) => seTient(bras) || (brasDroit && seTient(brasDroit)))) {
      return poses;
    }
    const posees = poses.map((pose) => this.poser(pose));
    const seRetourne = (cote: Cote): boolean => {
      const angles = poses
        .map(
          (pose, rang) => [cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras, rang] as const,
        )
        .filter(([bras]) => seTient(bras))
        .map(([, rang]) => this.pronationDe(posees[rang], cote));
      const deTrop = (demiTour: number) =>
        angles.reduce((somme, angle) => somme + auDelaDuPoignet(angle + demiTour), 0) /
        Math.max(1, angles.length);
      return deTrop(0) > PRISE_A_L_ENVERS && deTrop(180) < deTrop(0) / 3;
    };
    const chacunLeSien = poses.every(({ brasDroit }) => !!brasDroit);
    const gauche = seRetourne('G');
    const droite = chacunLeSien ? seRetourne('D') : gauche;
    if (!gauche && !droite) return poses;
    return poses.map((pose) => ({
      ...pose,
      bras: gauche ? retourner(pose.bras) : pose.bras,
      ...(pose.brasDroit && { brasDroit: droite ? retourner(pose.brasDroit) : pose.brasDroit }),
    }));
  }

  // WHY: une paume posée au sol se donne par ses doigts, une main libre par la rotation de son avant-bras.
  // Un geste qui passe de l'une à l'autre a besoin que chaque clé connaisse les deux.
  private accorderLesPronations(poses: Pose[]): Pose[] {
    const tenues = poses.flatMap(({ bras, brasDroit }) => (brasDroit ? [bras, brasDroit] : [bras]));
    const tournees = tenues.filter(({ pronation }) => pronation !== undefined).length;
    if (!tournees || tournees === tenues.length) return poses;
    const avecPaume = tenues.some(({ paume }) => paume);
    return poses.map((pose) => {
      const posee = this.poser(pose);
      const dire = (bras: Bras, cote: Cote): Bras => ({
        ...bras,
        pronation: bras.pronation ?? this.pronationDe(posee, cote),
        ...(avecPaume && estOuverte(bras) && !bras.paume && this.paumeDe(posee, cote)),
      });
      return {
        ...pose,
        bras: dire(pose.bras, 'G'),
        ...(pose.brasDroit && { brasDroit: dire(pose.brasDroit, 'D') }),
      };
    });
  }

  private paumeDe({ mains }: CorpsPose, cote: Cote): Pick<Bras, 'paume' | 'pouce'> {
    const signe = cote === 'G' ? 1 : -1;
    const [doigts, pouce] = [new Vector3(0, 1, 0), new Vector3(signe, 0, 0)].map((axe) => {
      const { x, y, z } = axe.applyQuaternion(mains[cote].orientation);
      return [x * signe, y, z] as Triplet;
    });
    return { paume: doigts, pouce };
  }

  private pronationDe({ os, mains }: CorpsPose, cote: Cote): number {
    const signe = cote === 'G' ? 1 : -1;
    const { position, rotation } = os.get(`avantHaut${cote}`)!;
    const { poignet, orientation } = mains[cote];
    const f = poignet.clone().sub(position).normalize();
    const pli = perpendiculaire(
      versVecteur(this.repos.pli, signe).applyQuaternion(rotation),
      f,
      HAUT,
    );
    const angle = this.rotationDeLAvantBras(orientation, f, pli, signe);
    return MathUtils.euclideanModulo(angle + 90, 360) - 90;
  }

  brasVuDuBuste({ os, mains }: CorpsPose, ecrit: Bras, cote: Cote): Bras {
    const signe = cote === 'G' ? 1 : -1;
    const bras = ecrit.avecLaTete ? mainDansLeMonde(ecrit, os.get('tete')!.rotation, cote) : ecrit;
    const { position, rotation } = os.get('thorax')!;
    const versLeBuste = rotation.clone().invert();
    const epaule = os.get(`brasHaut${cote}`)!.position;
    const coude = os.get(`avantHaut${cote}`)!.position;
    const { poignet } = mains[cote];
    const main = poignet.clone().sub(position).applyQuaternion(versLeBuste);
    main.add(this.auRepos('thorax'));
    const [pli, ligne] = [
      coude.clone().sub(epaule.clone().add(poignet).multiplyScalar(0.5)),
      poignet.clone().sub(epaule),
    ].map((vecteur) => {
      const { x, y, z } = vecteur.applyQuaternion(versLeBuste);
      return [x * signe, y, z] as Triplet;
    });
    return {
      main: [main.x * signe, main.y, main.z],
      coude: this.viseeDuCoude(ecrit, viseeDepuis(pli, ligne), versLeBuste, signe),
      avecLeBuste: true,
      auPoignet: true,
      ...(bras.poignet !== undefined && { poignet: bras.poignet }),
      ...(bras.haussement !== undefined && { haussement: bras.haussement }),
      ...(bras.omoplates !== undefined && { omoplates: bras.omoplates }),
      ...(bras.vide && { vide: true }),
      ...(bras.tendue && { tendue: true }),
      ...(bras.pouce && { pouce: bras.pouce }),
      ...(bras.pronation !== undefined && { pronation: bras.pronation }),
      ...(bras.paume ? { paume: bras.paume } : { prise: bras.prise ?? [-1, 0, 0] }),
    };
  }

  // WHY: presque tendu, un bras ne montre plus où regarde son coude, mais le geste, lui, le dit. Ce qu'il
  // dit prend le relais de ce qui se mesure, faute de quoi le coude cherche son côté en se pliant.
  private viseeDuCoude(
    { main, avecLeBuste, coude }: Bras,
    mesuree: Triplet,
    versLeBuste: Quaternion,
    signe: number,
  ): Triplet {
    if (!coude) return mesuree;
    const dite = versVecteur(coude, signe).clampLength(0, 1);
    if (!(main && avecLeBuste)) dite.applyQuaternion(versLeBuste);
    const { x, y, z } = dite;
    if (main) return [x * signe, y, z];
    const doute = 1 - Math.hypot(...mesuree);
    return mesuree.map((axe, rang) => axe + doute * [x * signe, y, z][rang]) as Triplet;
  }

  private jambeEnDirections({ os, chevilles }: CorpsPose, jambe: Jambe, cote: Cote): Jambe {
    const signe = cote === 'G' ? 1 : -1;
    const hanche = os.get(`cuisseHaut${cote}`)!.position;
    const genou = os.get(`jambe${cote}`)!.position;
    const direction = (vecteur: Vector3): Triplet => [vecteur.x * signe, vecteur.y, vecteur.z];
    const pointe = AVANT.clone().applyQuaternion(os.get(`pied${cote}`)!.rotation);
    return {
      cuisse: direction(genou.clone().sub(hanche)),
      tibia: direction(chevilles[cote].clone().sub(genou)),
      pointe: direction(pointe),
      orteils: jambe.orteils ?? (jambe.pied ? Math.max(0, jambe.talon ?? 0) : 0),
      ...(jambe.genou && { genou: jambe.genou }),
    };
  }

  private assouplir(os: CorpsPose['os'], cote: Cote): void {
    for (const [nom, avant, apres] of ARTICULATIONS) {
      const amont = os.get(avant === 'bassin' ? avant : `${avant}${cote}`)!;
      const aval = os.get(`${apres}${cote}`)!;
      os.set(`${nom}${cote}`, {
        position: aval.position,
        rotation: amont.rotation.clone().slerp(aval.rotation, 0.5),
      });
    }
  }

  private suivre(
    lieu: Vector3,
    rotation: Quaternion,
    de: string,
    a: string,
    cote: Cote | '' = '',
  ): Vector3 {
    return this.auRepos(a, cote)
      .sub(this.auRepos(de, de === 'thorax' || de === 'bassin' ? '' : cote))
      .applyQuaternion(rotation)
      .add(lieu);
  }

  // WHY: l'omoplate glisse sur les côtes de quelques centimètres pour prolonger un bras tendu. Sans ce
  // glissement, une main posée au bout de sa portée flotterait juste devant son appui.
  private allonger(
    allonge: Quaternion,
    epaule: Vector3,
    racine: Vector3,
    but: Vector3,
    portee: number,
  ): void {
    const versLeBut = but.clone().sub(epaule);
    const manque = versLeBut.length() - portee;
    if (manque <= 0) return;
    const levier = epaule.clone().sub(racine);
    const tire = levier
      .clone()
      .add(versLeBut.setLength(manque * 1.2))
      .normalize();
    allonge.premultiply(new Quaternion().setFromUnitVectors(levier.normalize(), tire));
    const angle = 2 * Math.acos(Math.min(1, Math.abs(allonge.w)));
    if (angle > GLISSEMENT_DE_L_OMOPLATE) {
      allonge.slerp(new Quaternion(), 1 - GLISSEMENT_DE_L_OMOPLATE / angle);
    }
  }

  private poserLeBras(
    os: CorpsPose['os'],
    corps: Obstacle[],
    vuDuCorps: Bras,
    cote: Cote,
    tronc: Pick<Pose, 'haussement' | 'omoplates' | 'omoplatesCalees'>,
  ): MainPosee {
    const tete = os.get('tete')!;
    const { position: thorax, rotation: qThorax } = os.get('thorax')!;
    const bras = brasDansLeMonde(vuDuCorps, qThorax, tete.rotation, cote);
    const haussement = bras.haussement ?? tronc.haussement ?? 0;
    const omoplates = bras.omoplates ?? tronc.omoplates ?? 0;
    const signe = cote === 'G' ? 1 : -1;
    const racine = versVecteur(RACINE_DE_LA_CLAVICULE, signe);
    const lieuDeRacine = racine
      .clone()
      .sub(this.auRepos('thorax'))
      .applyQuaternion(qThorax)
      .add(thorax);
    const l1 = this.longueur('epaule', 'coude');
    const l2 = this.longueur('coude', 'poignet');
    const saisie = fermete(bras);
    const portee = bras.auPoignet ? 0 : DU_POIGNET_A_LA_PRISE * saisie;
    const haut = HAUT.clone().applyQuaternion(qThorax);
    const but = bras.main && versVecteur(bras.main, signe);
    if (but && bras.avecLaTete) {
      but
        .copy(this.surMonVisage(but))
        .sub(this.auRepos('tete'))
        .applyQuaternion(tete.rotation)
        .add(tete.position);
    } else if (but && bras.avecLeBuste) {
      but.sub(this.auRepos('thorax')).applyQuaternion(qThorax).add(thorax);
    }
    const dit = bras.coude && versVecteur(bras.coude, signe);
    if (dit && bras.main && bras.avecLeBuste) dit.applyQuaternion(qThorax);
    const naturel = (axe: Vector3) => coudeNaturel(axe, qThorax, signe);

    if (but) but.add(this.sortirLaMain(corps, bras, but, signe));
    const reprisesDeLOmoplate = tronc.omoplatesCalees ? 0 : REPRISES_DE_L_OMOPLATE;
    let montee = haussement;
    let rotation = qThorax;
    let epaule = new Vector3();
    let coude = new Vector3();
    let poignet = new Vector3();
    const allonge = new Quaternion();
    const vise = but?.clone();
    let versLePli = dit ?? new Vector3();
    for (let passe = 0; passe < PASSES_DE_L_EPAULE; passe++) {
      const levee = qThorax
        .clone()
        .multiply(tourner(HAUT, omoplates * signe))
        .multiply(tourner(AVANT, montee * signe));
      const situer = () => {
        rotation = allonge.clone().multiply(levee);
        epaule = this.auRepos('epaule', cote)
          .sub(racine)
          .applyQuaternion(rotation)
          .add(lieuDeRacine);
      };
      allonge.identity();
      situer();
      if (but && vise) {
        for (let reprise = 0; reprise < reprisesDeLOmoplate; reprise++) {
          this.allonger(allonge, epaule, lieuDeRacine, vise, l1 + l2 + portee);
          situer();
        }
        const versLeBut = vise.clone().sub(epaule).normalize();
        versLePli = viser(dit ?? naturel(versLeBut), versLeBut, naturel(versLeBut));
        const plierVers = () => {
          coude = plier(epaule, vise, l1, l2 + portee, versLePli);
          return vise.clone().sub(coude).normalize();
        };
        let avantBras = plierVers();
        const degagement = this.degagerLeCoude(corps, epaule, coude, avantBras, versLeBut);
        if (degagement) {
          versLePli.applyAxisAngle(versLeBut, degagement);
          avantBras = plierVers();
        }
        const trop = this.rotationEnTropDuBras(bras, epaule, coude, avantBras, versLePli, signe);
        if (trop) {
          const butee = DEVERS_DU_COUDE / this.ecartALaLigne(coude, epaule, versLeBut);
          const devers = trop / Math.max(0.5, avantBras.dot(versLeBut));
          versLePli.applyAxisAngle(versLeBut, MathUtils.clamp(devers, -butee, butee) * signe);
          avantBras = plierVers();
        }
        poignet = avantBras.clone().multiplyScalar(l2).add(coude);
        if (portee) {
          const pli = this.pliDeLAvantBras(epaule, coude, poignet, versLePli, naturel);
          const { ecart } = this.casserLePoignet(bras, avantBras, pli, signe);
          vise.copy(but).addScaledVector(ecart, -saisie);
        }
      } else {
        const versLeBas = versVecteur(bras.bras!, signe);
        versLePli = dit ?? naturel(versLeBas);
        coude = versLeBas.setLength(l1).add(epaule);
        poignet = versVecteur(bras.avant!, signe).setLength(l2).add(coude);
        if (!bras.fixe) this.ecarterDuCorps(corps, { epaule, coude, poignet }, bras);
      }
      const elevation = coude.clone().sub(epaule).normalize().dot(haut);
      const suivi = tronc.omoplatesCalees ? 0 : MathUtils.clamp((elevation + 0.35) / 1.3, 0, 1);
      montee = haussement + suivi * MONTEE_DE_L_EPAULE;
    }

    const u = coude.clone().sub(epaule).normalize();
    const f = poignet.clone().sub(coude).normalize();
    const pli = plierLeCoude(u, f, viser(versLePli, u, naturel(u)));
    if (!but) {
      const trop = this.rotationEnTropDuBras(bras, epaule, coude, f, versLePli, signe);
      const libre = 1 - MathUtils.smoothstep(u.angleTo(f), TENDU, VRAIMENT_PLIE);
      pli.applyAxisAngle(u, trop * signe * libre);
    }
    const pliAuRepos = versVecteur(this.repos.pli, signe);
    const uRepos = this.auRepos('coude', cote).sub(this.auRepos('epaule', cote)).normalize();
    const fRepos = this.auRepos('poignet', cote).sub(this.auRepos('coude', cote)).normalize();

    const qBas = repere(u, pli).multiply(repere(uRepos, pliAuRepos).invert());
    const uSuivi = uRepos.clone().applyQuaternion(rotation);
    const qLibre = new Quaternion().setFromUnitVectors(uSuivi, u).multiply(rotation);
    os.set(`clavicule${cote}`, { position: lieuDeRacine, rotation });
    os.set(`brasHaut${cote}`, {
      position: epaule,
      rotation: vriller(qLibre, qBas, u, TORSION_USUELLE.bras * signe, PART_DE_TORSION_EN_HAUT),
    });
    os.set(`brasBas${cote}`, { position: epaule, rotation: qBas });

    const pliAvant = suivreLePli(pli, u, f);
    const qAvant = repere(f, pliAvant).multiply(repere(fRepos, pliAuRepos).invert());
    os.set(`avantHaut${cote}`, { position: coude, rotation: qAvant });

    const main = this.orienterLaMain(bras, f, poignet, pliAvant, signe);
    const torsion = tordreLAvantBras(
      this.rotationDeLAvantBras(main.orientation, f, pliAvant, signe),
    );
    os.set(`avantBas${cote}`, {
      position: coude,
      rotation: tourner(f, torsion * signe).multiply(qAvant),
    });
    return main;
  }

  // WHY: une main se pose sur une hanche, un ventre ou une cuisse, elle n'y entre pas. Les gestes sont
  // écrits pour une carrure ; sur une autre, le même but tomberait sous la peau. Une main qui s'appuie
  // sur un support fixe ne bouge pas : c'est au geste de placer le corps.
  private sortirLaMain(corps: Obstacle[], bras: Bras, but: Vector3, signe: number): Vector3 {
    const surLeCorps = !!bras.avecLeBuste || estOuverte(bras);
    const auSol = !bras.avecLeBuste && estOuverte(bras) && but.y < MAIN_AU_SOL;
    if (bras.fixe || bras.avecLaTete || auSol) return new Vector3();
    const centre = but.clone();
    if (bras.paume) {
      const doigts = versVecteur(bras.paume, signe).normalize();
      centre.addScaledVector(doigts, DU_POIGNET_A_LA_PRISE);
    }
    const ecart = sortirDuCorps(centre, corps, this.jeuDeLaMain(bras));
    return surLeCorps ? ecart : ecart.clampLength(0, ECART_HORS_DU_BUSTE);
  }

  private jeuDeLaMain(bras: Bras): number {
    if (estOuverte(bras)) return JEU_DE_LA_PAUME;
    return bras.vide ? JEU_DU_POING : JEU_DE_LA_CHARGE;
  }

  // WHY: un bras qui pend se donne en direction. Le même angle, sur des épaules plus étroites ou des
  // hanches plus larges, ferait entrer la main dans la cuisse : le bras s'ouvre juste ce qu'il faut.
  private ecarterDuCorps(
    corps: Obstacle[],
    { epaule, coude, poignet }: Record<'epaule' | 'coude' | 'poignet', Vector3>,
    bras: Bras,
  ): void {
    const auxDoigts = 1 + DU_POIGNET_A_LA_PRISE / this.longueur('coude', 'poignet');
    for (const part of [auxDoigts, 1, auxDoigts]) {
      const lieu = coude.clone().lerp(poignet, part);
      const ecart = sortirDuCorps(lieu, corps, this.jeuDeLaMain(bras));
      if (!ecart.lengthSq()) continue;
      const avant = lieu.clone().sub(epaule).normalize();
      const apres = lieu.add(ecart).sub(epaule).normalize();
      const ouvrir = new Quaternion().setFromUnitVectors(avant, apres);
      for (const point of [coude, poignet]) {
        point.sub(epaule).applyQuaternion(ouvrir).add(epaule);
      }
    }
  }

  // WHY: la main cherche son creux d'après le pli du coude. Le viser d'un côté pour l'orienter ensuite de
  // l'autre poserait la charge à sept centimètres des doigts.
  private pliDeLAvantBras(
    epaule: Vector3,
    coude: Vector3,
    poignet: Vector3,
    versLePli: Vector3,
    naturel: (axe: Vector3) => Vector3,
  ): Vector3 {
    const u = coude.clone().sub(epaule).normalize();
    const f = poignet.clone().sub(coude).normalize();
    return suivreLePli(plierLeCoude(u, f, viser(versLePli, u, naturel(u))), u, f);
  }

  // WHY: main et épaule en place, le coude garde une liberté : tourner autour de la ligne qui les joint.
  // C'est elle qui sort l'avant-bras des côtes.
  private degagerLeCoude(
    corps: Obstacle[],
    epaule: Vector3,
    coude: Vector3,
    avantBras: Vector3,
    ligne: Vector3,
  ): number {
    let tour = 0;
    for (const part of [0, 0.35, 0.7]) {
      const lieu = coude
        .clone()
        .addScaledVector(avantBras, part * this.longueur('coude', 'poignet'));
      const ecart = sortirDuCorps(lieu, corps, RAYON_DE_L_AVANT_BRAS);
      if (!ecart.lengthSq()) continue;
      const rayon = lieu.sub(epaule).addScaledVector(ligne, -lieu.dot(ligne));
      const angle =
        rayon.clone().cross(ecart).dot(ligne) / Math.max(ECART_MINIMAL ** 2, rayon.lengthSq());
      if (Math.abs(angle) > Math.abs(tour)) tour = angle;
    }
    return MathUtils.clamp(tour, -DEGAGEMENT_DU_COUDE, DEGAGEMENT_DU_COUDE);
  }

  private rotationEnTropDuBras(
    bras: Bras,
    epaule: Vector3,
    coude: Vector3,
    f: Vector3,
    versLePli: Vector3,
    signe: number,
  ): number {
    const u = coude.clone().sub(epaule).normalize();
    const pli = suivreLePli(plierLeCoude(u, f, viser(versLePli, u, versLePli)), u, f);
    const { orientation } = this.orienterLaMain(bras, f, coude, pli, signe);
    return MathUtils.degToRad(
      rotationEnTrop(this.rotationDeLAvantBras(orientation, f, pli, signe)),
    );
  }

  private ecartALaLigne(point: Vector3, origine: Vector3, axe: Vector3): number {
    const ecart = point.clone().sub(origine);
    return Math.max(ECART_MINIMAL, ecart.addScaledVector(axe, -ecart.dot(axe)).length());
  }

  // WHY: main à plat sous un avant-bras vertical, la paume regarde dans l'axe de l'os et ne dit plus rien
  // de sa rotation. Le côté du pouce, lui, reste en travers de l'avant-bras à tout degré de poignet.
  // Zéro : paume vers l'épaule, coude plié. Quatre-vingt-dix : pouce en l'air. Cent quatre-vingts : prone.
  private rotationDeLAvantBras(main: Quaternion, f: Vector3, pli: Vector3, signe: number): number {
    const enTravers = f.clone().cross(pli);
    const pouce = perpendiculaire(DROITE.clone().applyQuaternion(main), f, enTravers);
    const paume = f.clone().cross(pouce);
    return MathUtils.radToDeg(Math.atan2(paume.dot(enTravers), paume.dot(pli))) * signe;
  }

  // WHY: une main qui ne tient rien de fixe se décrit par la rotation de l'avant-bras, et non par un sens
  // dans la pièce : quel que soit le coude, elle reste alors une main que le corps peut faire. Zéro en
  // supination, quatre-vingt-dix pouce en l'air, cent quatre-vingts en pronation.
  private pouceVise(bras: Bras, f: Vector3, pli: Vector3, signe: number): Vector3 {
    if (bras.pronation === undefined) {
      return versVecteur(bras.prise ?? POUCE_VERS_LE_CORPS, signe).clampLength(0, 1);
    }
    return pli
      .clone()
      .applyAxisAngle(f, MathUtils.degToRad(bras.pronation) * signe)
      .cross(f)
      .setLength(signe);
  }

  // WHY: une main qui se pose, puis reprend sa barre, tourne et se ferme en chemin. Sauter d'une écriture
  // à l'autre la retournait d'un coup ; ses deux orientations se fondent donc, comme le poing se referme.
  private orienterLaMain(
    bras: Bras,
    f: Vector3,
    poignet: Vector3,
    pli: Vector3,
    signe: number,
  ): MainPosee {
    const saisie = bras.saisie ?? (estOuverte(bras) ? 0 : 1);
    const souplesse = bras.souplesse ?? (bras.vide ? 1 : 0);
    const forme = { poing: saisie * (1 - souplesse), souple: saisie * souplesse };
    if (saisie <= 0) return { ...this.ouvrirLaMain(bras, f, poignet, pli, signe), ...forme };
    const fermee = this.fermerLaMain(bras, f, poignet, pli, signe);
    if (saisie >= 1) return { ...fermee, ...forme };
    const ouverte = this.ouvrirLaMain(bras, f, poignet, pli, signe);
    const part = MathUtils.smoothstep(saisie, 0, 1);
    return {
      poignet,
      prise: ouverte.prise.lerp(fermee.prise, part),
      axe: ouverte.axe.lerp(fermee.axe, part).normalize(),
      orientation: ouverte.orientation.slerp(fermee.orientation, part),
      aPlat: part < 0.5,
      tient: fermee.tient && part >= 0.5,
      ...forme,
    };
  }

  private ouvrirLaMain(
    bras: Bras,
    f: Vector3,
    poignet: Vector3,
    pli: Vector3,
    signe: number,
  ): Paume {
    const doigts = bras.paume ? versVecteur(bras.paume, signe).normalize() : f.clone();
    const pouce = bras.paume
      ? perpendiculaire(versVecteur(bras.pouce ?? POUCE_VERS_LE_CORPS, signe), doigts, AVANT)
      : viser(this.pouceVise(bras, f, pli, signe), f, pli);
    const x = pouce.clone().multiplyScalar(signe);
    const orientation = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(x.clone(), doigts, x.clone().cross(doigts)),
    );
    const axe = bras.paume ? x : pouce;
    return { poignet, prise: poignet.clone(), axe, orientation, aPlat: true, tient: false };
  }

  private fermerLaMain(
    bras: Bras,
    f: Vector3,
    poignet: Vector3,
    pli: Vector3,
    signe: number,
  ): Paume {
    const { pouce, doigts } = this.casserLePoignet(bras, f, pli, signe);
    const x = pouce.clone().multiplyScalar(signe);
    const orientation = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(x, doigts, x.clone().cross(doigts)),
    );
    const prise = poignet
      .clone()
      .addScaledVector(doigts, DU_POIGNET_A_LA_PRISE)
      .add(versLeCreuxDeLaMain(pouce, doigts, signe));
    return { poignet, prise, axe: pouce, orientation, aPlat: false, tient: !bras.vide };
  }

  // WHY: une barre tenue large ne croise pas l'avant-bras à angle droit. La main s'incline alors vers le
  // pouce ou vers le petit doigt, dans la limite du poignet, pour que les doigts la ferment d'aplomb.
  private casserLePoignet(
    bras: Bras,
    f: Vector3,
    pli: Vector3,
    signe: number,
  ): { pouce: Vector3; doigts: Vector3; ecart: Vector3 } {
    const barre = this.pouceVise(bras, f, pli, signe);
    const droit = viser(barre, f, pli);
    const doigts = f
      .clone()
      .applyQuaternion(tourner(droit.clone().multiplyScalar(signe), -(bras.poignet ?? 0)));
    const biais = MathUtils.clamp(barre.dot(f), -1, 1);
    const enTravers = Math.sqrt(Math.max(0, barre.lengthSq() - biais * biais));
    const franche = MathUtils.smoothstep(enTravers, 0.25, 0.65);
    const inclinaison =
      franche *
      MathUtils.clamp(
        Math.asin(biais),
        -MathUtils.degToRad(INCLINAISON_RADIALE),
        MathUtils.degToRad(INCLINAISON_CUBITALE),
      );
    const [cosinus, sinus] = [Math.cos(inclinaison), Math.sin(inclinaison)];
    const inclines = doigts.clone().multiplyScalar(cosinus).addScaledVector(droit, -sinus);
    const pouce = droit.multiplyScalar(cosinus).addScaledVector(doigts, sinus);
    return {
      pouce,
      doigts: inclines,
      ecart: inclines
        .clone()
        .sub(f)
        .multiplyScalar(DU_POIGNET_A_LA_PRISE)
        .add(versLeCreuxDeLaMain(pouce, inclines, signe)),
    };
  }

  // WHY: un pied posé ne bouge pas et un tibia ne s'allonge pas. Quand un geste demande un bassin plus loin
  // que la jambe n'est longue, c'est donc le bassin qui s'approche.
  private aPorteeDesPieds(pose: Pose, qBassin: Quaternion): Vector3 {
    const bassin = versVecteur(pose.bassin);
    const longueur =
      (this.longueur('hanche', 'genou') + this.longueur('genou', 'cheville')) * JAMBE_TENDUE;
    const appuis = (['G', 'D'] as const).flatMap((cote) => {
      const jambe = cote === 'D' ? (pose.jambeDroite ?? pose.jambe) : pose.jambe;
      return jambe.pied ? [{ cote, cheville: this.chevilleAuDessusDuPied(jambe, cote).lieu }] : [];
    });
    for (let reprise = 0; reprise < REPRISES_DU_BASSIN; reprise++) {
      for (const { cote, cheville } of appuis) {
        const vers = cheville.clone().sub(this.suivre(bassin, qBassin, 'bassin', 'hanche', cote));
        const manque = vers.length() - longueur;
        if (manque > 0) bassin.add(vers.setX(0).setLength(manque));
      }
    }
    return bassin;
  }

  private chevilleAuDessusDuPied(jambe: Jambe, cote: Cote): { lieu: Vector3; orteils: Vector3 } {
    const signe = cote === 'G' ? 1 : -1;
    const hauteur = this.r['cheville'].y - this.repos.sol;
    const talonAuxOrteils = this.r['orteils'].z - this.r['cheville'].z;
    const orteils = AVANT.clone().applyQuaternion(tourner(HAUT, (jambe.ouverture ?? 0) * signe));
    const talon = MathUtils.degToRad(jambe.talon ?? 0);
    const lieu = versVecteur(jambe.pied!, signe).addScaledVector(orteils, talonAuxOrteils);
    lieu.addScaledVector(orteils, hauteur * Math.sin(talon) - talonAuxOrteils * Math.cos(talon));
    lieu.y += hauteur * Math.cos(talon) + talonAuxOrteils * Math.sin(talon);
    orteils.multiplyScalar(Math.cos(talon)).addScaledVector(HAUT, -Math.sin(talon));
    return { lieu, orteils };
  }

  private poserLaJambe(
    os: CorpsPose['os'],
    bassin: Vector3,
    qBassin: Quaternion,
    vueDuCorps: Jambe,
    cote: Cote,
  ): Vector3 {
    const jambe = vueDuCorps.avecLeBassin
      ? versLeMonde(vueDuCorps, ['cuisse', 'tibia', 'genou', 'pointe'], qBassin, cote)
      : vueDuCorps;
    const signe = cote === 'G' ? 1 : -1;
    const hanche = this.suivre(bassin, qBassin, 'bassin', 'hanche', cote);
    const l1 = this.longueur('hanche', 'genou');
    const l2 = this.longueur('genou', 'cheville');
    const versLeGenou = versVecteur(jambe.genou ?? [0.25, 0, 1], signe);
    const uRepos = this.auRepos('genou', cote).sub(this.auRepos('hanche', cote));
    const laisserSuivre = (u: Vector3) =>
      new Quaternion()
        .setFromUnitVectors(uRepos.clone().normalize().applyQuaternion(qBassin), u)
        .multiply(qBassin);
    const devantDeLaCuisse = (auGenou: Vector3) =>
      AVANT.clone().applyQuaternion(laisserSuivre(auGenou.clone().sub(hanche).normalize()));
    let genou: Vector3;
    let cheville: Vector3;
    let orteils = AVANT.clone();

    if (jambe.pied) {
      ({ lieu: cheville, orteils } = this.chevilleAuDessusDuPied(jambe, cote));
      const versLeSol = cheville.clone().sub(hanche).normalize();
      const naturel = AVANT.clone().applyQuaternion(laisserSuivre(versLeSol)).add(orteils);
      genou = plier(hanche, cheville, l1, l2, viser(versLeGenou, versLeSol, naturel));
    } else {
      genou = versVecteur(jambe.cuisse!, signe).setLength(l1).add(hanche);
      if (!jambe.genou) versLeGenou.copy(devantDeLaCuisse(genou));
      cheville = versVecteur(jambe.tibia!, signe).setLength(l2).add(genou);
    }

    const u = genou.clone().sub(hanche).normalize();
    const f = cheville.clone().sub(genou).normalize();
    const flexion = u.angleTo(f);
    const visee = viser(versLeGenou, u, AVANT.clone().applyQuaternion(laisserSuivre(u)));
    const devant = charniere(u, perpendiculaire(u.clone().sub(f), u, visee), visee, flexion);
    const devantTibia = suivreLePli(devant, u, f);
    if (jambe.pointe) orteils = versVecteur(jambe.pointe, signe).normalize();
    else if (!jambe.pied) orteils = devantTibia.clone().addScaledVector(f, 0.45).normalize();

    const fRepos = this.auRepos('cheville', cote).sub(this.auRepos('genou', cote));
    const qBas = repere(u, devant).multiply(repere(uRepos, AVANT).invert());
    const qLibre = laisserSuivre(u);
    os.set(`cuisseHaut${cote}`, {
      position: hanche,
      rotation: vriller(qLibre, qBas, u, TORSION_USUELLE.cuisse * signe, 0.5),
    });
    os.set(`cuisseBas${cote}`, { position: hanche, rotation: qBas });
    os.set(`jambe${cote}`, {
      position: genou,
      rotation: repere(f, devantTibia).multiply(repere(fRepos, AVANT).invert()),
    });
    const selonLeTibia = dessusDuPied(orteils, f, devantTibia);
    const dessus =
      jambe.pied && !jambe.pointe ? poserLaSemelle(selonLeTibia, orteils) : selonLeTibia;
    const qPied = tourner(orteils, (jambe.versant ?? 0) * signe)
      .multiply(repere(orteils, dessus))
      .multiply(repere(AVANT, HAUT).invert());
    os.set(`pied${cote}`, { position: cheville, rotation: qPied });
    const pliDesOrteils = jambe.orteils ?? (jambe.pied ? Math.max(0, jambe.talon ?? 0) : 0);
    const pli = tourner(DROITE, -pliDesOrteils);
    os.set(`orteils${cote}`, {
      position: this.suivre(cheville, qPied, 'cheville', 'orteils', cote),
      rotation: qPied.clone().multiply(pli),
    });
    return cheville;
  }
}

const mainDansLeMonde = (bras: Bras, tete: Quaternion, cote: Cote): Bras =>
  versLeMonde(bras, ['prise', 'paume', 'pouce'], tete, cote);

// WHY: une main croisée derrière la nuque suit le crâne, pas les épaules : dès que le menton descend,
// une main donnée dans le repère du buste reste en l'air. Le coude, lui, se donne toujours au buste.
function brasDansLeMonde(bras: Bras, buste: Quaternion, tete: Quaternion, cote: Cote): Bras {
  if (bras.avecLaTete) return mainDansLeMonde(bras, tete, cote);
  if (!bras.avecLeBuste || bras.main) return bras;
  return versLeMonde(bras, ['bras', 'avant', 'coude', 'prise', 'paume', 'pouce'], buste, cote);
}

// WHY: un genou ou un coude se vise par une direction, dont la longueur ne veut rien dire. Fondue axe
// par axe entre un repère long d'un mètre et un autre de quatre centimètres, elle passait par zéro et
// ressortait à l'envers : la cuisse faisait un demi-tour en une image.
const DIRECTIONS = new Set([
  'bras',
  'avant',
  'cuisse',
  'tibia',
  'pointe',
  'prise',
  'paume',
  'pouce',
  'genou',
  'coude',
]);

// WHY: ces trois-là visent un côté sans l'atteindre. Leur longueur, d'une clé à l'autre, dit à quel
// point la visée est nette : nulle quand elle bascule d'un sens à l'autre.
const VISEES = new Set(['prise', 'genou', 'coude']);

type Valeur = number | boolean | Triplet | Bras | Jambe | undefined;

interface Troncon {
  avant: number;
  apres: number;
  longueur: number;
  part: number;
}

function pivoter(a: Triplet, b: Triplet, part: number): Triplet {
  const depart = versVecteur(a).normalize();
  const rotation = new Quaternion().setFromUnitVectors(depart, versVecteur(b).normalize());
  return depart.applyQuaternion(new Quaternion().slerp(rotation, part)).toArray() as Triplet;
}

const unitaire = (triplet: Triplet) => versVecteur(triplet).normalize().toArray() as Triplet;
const borner = (triplet: Triplet) => versVecteur(triplet).clampLength(0, 1).toArray() as Triplet;
const bouts = (a: Triplet, b: Triplet): [number, number] => [
  Math.min(1, Math.hypot(...a)),
  Math.min(1, Math.hypot(...b)),
];
const produitDesDirections = (a: Triplet, b: Triplet): number =>
  versVecteur(a).normalize().dot(versVecteur(b).normalize());

// WHY: une courbe lisse déborde de ses points de passage. Pour un pied posé, déborder veut dire
// s'enfoncer dans le sol ou glisser dessus : sa pente s'annule là où il s'arrête ou rebrousse chemin.
const sansDeborder = (pente: number, voisine: number, corde: number): number => {
  if (voisine * corde <= 0) return 0;
  return (
    Math.sign(corde) * Math.min(Math.abs(pente), 3 * Math.min(Math.abs(voisine), Math.abs(corde)))
  );
};

function courber(
  [veille, a, b, lendemain]: [number, number, number, number],
  { avant, apres, longueur, part }: Troncon,
  ancre = false,
): number {
  const pente = (de: number, vers: number, duree: number) => (duree ? (vers - de) / duree : 0);
  const corde = pente(a, b, longueur);
  const tangente = (autre: number, voisine: number) => {
    const lisse = voisine ? (autre * longueur + corde * voisine) / (longueur + voisine) : corde;
    return ancre && voisine ? sansDeborder(lisse, autre, corde) : lisse;
  };
  const depart = tangente(pente(veille, a, avant), avant) * longueur;
  const arrivee = tangente(pente(b, lendemain, apres), apres) * longueur;
  const [carre, cube] = [part * part, part * part * part];
  return (
    a * (2 * cube - 3 * carre + 1) +
    depart * (cube - 2 * carre + part) +
    b * (3 * carre - 2 * cube) +
    arrivee * (cube - carre)
  );
}

function entreDeux(cle: string, valeurs: Valeur[], troncon: Troncon): Valeur {
  if (cle === 'pouce') valeurs = valeurs.map((valeur) => valeur ?? POUCE_VERS_LE_CORPS);
  const [veille, a, b, lendemain] = valeurs;
  if (valeurs.some((valeur) => typeof valeur === 'number')) {
    const nombres = valeurs.map((valeur) => (valeur as number) ?? 0);
    return courber(nombres as [number, number, number, number], troncon);
  }
  if (cle === 'paume' && (!a || !b)) return troncon.part < 0.5 ? a : b;
  if (a === undefined || b === undefined || typeof a === 'boolean') return a ?? b;
  if (Array.isArray(a) && Array.isArray(b)) {
    const direction = DIRECTIONS.has(cle);
    const visee = VISEES.has(cle);
    const opposes = visee && produitDesDirections(a, b) < 0;
    if (direction && !opposes && !troncon.avant && !troncon.apres) {
      const nettete = visee ? MathUtils.lerp(...bouts(a, b), troncon.part) : 1;
      return pivoter(a, b, troncon.part).map((axe) => axe * nettete) as Triplet;
    }
    const points = [veille ?? a, a, b, lendemain ?? b] as Triplet[];
    const lieux = visee ? points.map(borner) : direction ? points.map(unitaire) : points;
    const lieu = [0, 1, 2].map((axe) =>
      courber(
        lieux.map((point) => point[axe]) as [number, number, number, number],
        troncon,
        cle === 'pied',
      ),
    ) as Triplet;
    return direction && !visee ? unitaire(lieu) : lieu;
  }
  return fondre([veille ?? a, a, b, lendemain ?? b] as Bras[], troncon);
}

function fondre<T extends object>(etats: T[], troncon: Troncon): T {
  const cles = [...new Set(etats.slice(1, 3).flatMap(Object.keys))] as (keyof T & string)[];
  return Object.fromEntries(
    cles.map((cle) => [
      cle,
      entreDeux(
        cle,
        etats.map((etat) => etat[cle] as Valeur),
        troncon,
      ),
    ]),
  ) as T;
}

function completer(poses: Pose[]): Pose[] {
  const deuxBras = poses.some(({ brasDroit }) => brasDroit);
  const deuxJambes = poses.some(({ jambeDroite }) => jambeDroite);
  return poses.map((pose) => ({
    ...pose,
    ...(deuxBras && { brasDroit: pose.brasDroit ?? pose.bras }),
    ...(deuxJambes && { jambeDroite: pose.jambeDroite ?? pose.jambe }),
  }));
}

export interface Jalon {
  part: number;
  pose: Pose;
}

export function parcourir(jalons: Jalon[], part: number): Pose {
  const dernier = jalons.length - 1;
  const suivant = jalons.findIndex((jalon) => jalon.part > part);
  const depuis = suivant < 0 ? dernier - 1 : Math.max(0, suivant - 1);
  const [veille, a, b, lendemain] = [-1, 0, 1, 2].map(
    (pas) => jalons[Math.max(0, Math.min(dernier, depuis + pas))],
  );
  const longueur = b.part - a.part;
  return fondre(completer([veille.pose, a.pose, b.pose, lendemain.pose]), {
    avant: a.part - veille.part,
    apres: lendemain.part - b.part,
    longueur,
    part: (part - a.part) / longueur,
  });
}

export const interpoler = (a: Pose, b: Pose, part: number): Pose =>
  parcourir(
    [
      { part: 0, pose: a },
      { part: 1, pose: b },
    ],
    part,
  );
