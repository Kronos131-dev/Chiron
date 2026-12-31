import { Bone, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { type Ceinture, passerSousLaCeinture, tenueDeLaCeinture } from './ceinture';
import type { Etoffe } from './corps';
import type { CorpsPose, Cote, Squelette } from './pose';
import { DEMI_EPAISSEUR, Plan } from './sellerie';
import { dresserLesVolumes, Obstacle, enfoncement, repousser } from './volumes';

const PAS = 1 / 120;
const PAS_MAXIMUM = 60;
const PESANTEUR = 9.81;
const REPRISES = 3;
const AU_DESSUS_DU_SOL = 0.012;
const TAILLE_REELLE = new Vector3(1, 1, 1);

type Etendue = [serre: number, ouvert: number];

interface Souplesse {
  raideurs: number[];
  epaisseurs: [racine: number, pointe: number];
  frottement: number;
  plis: number;
  ecartement?: Etendue;
  suitLesCuisses?: boolean;
  debattement?: number;
  balancement?: [racine: number, pointe: number];
  adherence?: number;
  surLaNuque?: boolean;
}

// WHY: tête en bas ou buste penché, un pan libre retomberait vers le buste et la jupe se retournerait. Son
// débattement, en radians, le garde sur les hanches et les cuisses qu'il couvre.
// WHY: sans borne, la queue-de-cheval se dressait au premier épaulé et tournait autour de la tête. Une vraie
// chevelure se balance de part et d'autre de la ligne où elle pendrait : le balancement borne cet écart.
// Une raideur est en inverse de seconde au carré : la pesanteur divisée par elle donne, en mètres,
// l'affaissement d'un maillon. L'élastique tient donc la base de la queue-de-cheval, et la pointe tombe.
const SOUPLESSES: { quand: RegExp; souplesse: Souplesse }[] = [
  {
    quand: /^queue/,
    souplesse: {
      raideurs: [9000, 2600, 700, 260, 170, 130],
      epaisseurs: [0.019, 0.008],
      frottement: 0.06,
      plis: 0.95,
      balancement: [0.12, 0.5],
      adherence: 0.6,
      surLaNuque: true,
    },
  },
  {
    quand: /^meche/,
    souplesse: {
      raideurs: [1600, 420, 200, 120],
      epaisseurs: [0.004, 0.003],
      frottement: 0.07,
      plis: 0.95,
      balancement: [0.15, 0.4],
      adherence: 0.6,
    },
  },
  {
    quand: /^pan/,
    souplesse: {
      raideurs: [800, 220, 100, 70],
      epaisseurs: [0.008, 0.008],
      frottement: 0.06,
      plis: 0.4,
      ecartement: [0.35, 2.1],
      suitLesCuisses: true,
      debattement: 0.6,
    },
  },
];

export interface Barriere {
  point: Vector3;
  versLeDehors: Vector3;
}

interface Chaine {
  souplesse: Souplesse;
  repos: Vector3[];
  longueurs: number[];
  lieux: Vector3[];
  anciens: Vector3[];
  tenues: Vector3[];
  pendantes: Vector3[];
  sorties: Vector3[];
  os: Bone[];
  versLeDehors: Vector3;
  parts: Record<Cote, number>;
  derriere: number;
  pendLibre: number;
  etirement: number;
  couchee: boolean;
  jeux: number[][];
  serrage: number;
}

interface Repere {
  position: Vector3;
  rotation: Quaternion;
}

interface Porteur extends Repere {
  cuisses: Record<Cote, Quaternion>;
}

const ecart = new Vector3();
const voulu = new Vector3();
const vitesse = new Vector3();
const axe = new Vector3();
const TOLERANCE_DE_LA_BARRE = 2.5;
const COTES: Cote[] = ['G', 'D'];
const NEGLIGEABLE = 1e-6;
const ENTRE_LES_CUISSES = 0.35;
const SUIVI = { fuite: 0.12, premierMaillon: 0.65, tendu: 0.85, relache: 0.64 };
const DRAPE = { retombe: [0.1, 0.65], etirement: 0.42, renfort: 0.75, auPlus: 1.9 };
const TETE_EN_BAS: Etendue = [-0.6, 0];
const POIDS_TETE_EN_BAS = 0.12;
const DERRIERE: Etendue = [-0.15, 0.45];
const PENDANTE = new Vector3(0, -1, 0);
const ASSEZ_A_PLAT = 0.8;
const TETE_POSEE = 0.14;
const ANGLE_DU_DOSSIER = 0.05;
const SOUS_LE_DOSSIER = 0.14;
const penchee = new Quaternion();
const vue = new Vector3();
const LATERAL = new Vector3(1, 0, 0);
const avantContact = new Vector3();

function retenir(point: Vector3, { point: barre, versLeDehors }: Barriere): void {
  ecart.copy(point).sub(barre);
  ecart.x = 0;
  const depasse = ecart.dot(versLeDehors);
  const loin = ecart.addScaledVector(versLeDehors, -depasse).length();
  const trop = depasse - TOLERANCE_DE_LA_BARRE * loin * loin;
  if (trop > 0 && loin < 0.12) point.addScaledVector(versLeDehors, -trop);
}

interface Assise {
  siege: Plan;
  versLeCorps: number;
  debord: number;
}

const versLeSiege = ({ origine, axe: long, travers, normale }: Plan, point: Vector3) => {
  ecart.copy(point).sub(origine);
  return {
    lieu: ecart.dot(long),
    cote: Math.abs(ecart.dot(travers)),
    hauteur: ecart.dot(normale),
  };
};

const surLeSiege = (siege: Plan, point: Vector3, debord = 0): boolean => {
  const { lieu, cote } = versLeSiege(siege, point);
  return lieu > -debord && lieu < siege.longueur + debord && cote < siege.demiLargeur;
};

// WHY: assis contre un dossier, l'étoffe est pincée entre les fesses et la mousse. Elle reste donc sur
// l'assise, même là où le dossier la recouvre, au lieu de tomber derrière.
function prolongerSousLeDossier(siege: Plan, sieges: Plan[]): Plan {
  const bout = siege.origine.clone().addScaledVector(siege.axe, siege.longueur);
  const adosse = sieges.some(
    (voisin) => voisin !== siege && voisin.origine.distanceTo(bout) < ANGLE_DU_DOSSIER,
  );
  return adosse ? { ...siege, longueur: siege.longueur + SOUS_LE_DOSSIER } : siege;
}

// WHY: l'étoffe d'un corps assis s'étale sur le siège et pend au bord. Un maillon qui quitte le dessus ne
// peut pas revenir par-dessous : il glisse au ras du bord au lieu de traverser l'assise.
function etalerSur(
  { siege, versLeCorps, debord }: Assise,
  amont: Vector3,
  point: Vector3,
  jeu: number,
) {
  const tenuParLeSiege = surLeSiege(siege, amont);
  if (!surLeSiege(siege, point, tenuParLeSiege ? debord : 0)) return;
  const { lieu, hauteur } = versLeSiege(siege, point);
  const manque = DEMI_EPAISSEUR + jeu - hauteur * versLeCorps;
  if (manque <= 0) return;
  if (tenuParLeSiege) {
    point.addScaledVector(siege.normale, manque * versLeCorps);
    return;
  }
  const venuDe = versLeSiege(siege, amont);
  if (venuDe.cote >= siege.demiLargeur) {
    const flanc = Math.sign(ecart.dot(siege.travers)) * (siege.demiLargeur + jeu);
    point.addScaledVector(
      siege.travers,
      flanc - ecart.copy(point).sub(siege.origine).dot(siege.travers),
    );
    return;
  }
  const bout = venuDe.lieu > siege.longueur / 2 ? siege.longueur + jeu : -jeu;
  point.addScaledVector(siege.axe, bout - lieu);
}

function brider(maillon: Vector3, tenue: Vector3, debattement: number): void {
  const angle = maillon.angleTo(tenue);
  if (angle <= debattement) return;
  axe.crossVectors(maillon, tenue);
  if (axe.lengthSq() < NEGLIGEABLE ** 2) return;
  maillon.applyAxisAngle(axe.normalize(), angle - debattement);
}

const epaisseurAuMaillon = ({ epaisseurs: [racine, pointe] }: Souplesse, part: number): number =>
  MathUtils.lerp(racine, pointe, part);

function ecarter(a: Vector3, b: Vector3, auRepos: number, [serre, ouvert]: Etendue): void {
  ecart.copy(b).sub(a);
  const distance = ecart.length();
  const juste = Math.min(auRepos * ouvert, Math.max(auRepos * serre, distance));
  if (juste === distance || distance === 0) return;
  ecart.multiplyScalar(((juste - distance) / distance) * 0.5);
  a.sub(ecart);
  b.add(ecart);
}

// WHY: une cuisse qui monte pousse devant elle le pan qu'elle rencontre et laisse pendre celui qu'elle fuit.
// Un pan qui ne connaîtrait que le bassin resterait dans la cuisse, et l'étoffe s'y froisserait en boule.
function suiviDeLaCuisse(cuisse: Quaternion, bassin: Quaternion, versLeDehors: Vector3): number {
  vue
    .set(0, -1, 0)
    .applyQuaternion(cuisse)
    .applyQuaternion(penchee.copy(bassin).invert())
    .setY(0)
    .normalize();
  const rencontre = MathUtils.smoothstep(vue.dot(versLeDehors), -0.45, 0.35);
  return MathUtils.lerp(SUIVI.fuite, 1, rencontre);
}

// WHY: buste penché, la jupe suivrait le bassin et se dresserait derrière. Une vraie étoffe épouse les
// fesses puis retombe : son pan tourne avec la cuisse, sans jamais dépasser l'aplomb. Couché sur le dos ou
// hanches tendues, il n'y a rien à draper.
function drape(cuisse: Quaternion, bassin: Quaternion): number {
  const versLAvant = (direction: Vector3) => {
    const { y, z } = direction.applyQuaternion(penchee.copy(bassin).invert());
    return Math.atan2(z, -y);
  };
  const flexion = versLAvant(vue.set(0, -1, 0).applyQuaternion(cuisse));
  const aplomb = versLAvant(vue.set(0, -1, 0));
  return MathUtils.clamp(Math.min(flexion, aplomb), 0, DRAPE.auPlus);
}

// WHY: des cheveux et une jupe qui tournent d'un bloc avec le corps trahissent la statue au premier saut.
// Chaque mèche, chaque pan est donc une chaînette : il pèse, il traîne, il glisse sur la peau.
export class Parure {
  readonly os: Bone[];
  readonly inverses: Matrix4[];
  private readonly attache: Bone;
  private readonly chaines: Chaine[];
  private readonly pivot: Vector3;
  private readonly ancre: string;
  private readonly volumes: Etoffe['volumes'];
  private dernier: Porteur | null = null;
  private derniersObstacles: Obstacle[] = [];
  private reliquat = 0;
  private sieges: Plan[] = [];

  constructor(
    { os, chaines, ancre, volumes }: Etoffe,
    private readonly squelette: Squelette,
    private readonly ceinture: Ceinture | null = null,
  ) {
    this.ancre = ancre;
    this.volumes = volumes;
    this.pivot = squelette.pivot(ancre);
    this.os = os.map((nom) => {
      const brin = new Bone();
      brin.name = nom;
      brin.matrixAutoUpdate = false;
      brin.matrixWorldAutoUpdate = false;
      return brin;
    });
    this.attache = this.os[os.indexOf(ancre)];
    const carrure = Math.max(...Object.values(chaines).map(([[x]]) => Math.abs(x)), NEGLIGEABLE);
    this.chaines = Object.entries(chaines).map(([nom, points]) => {
      const repos = points.map((point) => new Vector3(...point));
      return {
        souplesse: SOUPLESSES.find(({ quand }) => quand.test(nom))!.souplesse,
        repos,
        longueurs: repos.slice(1).map((point, i) => point.distanceTo(repos[i])),
        lieux: repos.map((point) => point.clone()),
        anciens: repos.map((point) => point.clone()),
        tenues: repos.map(() => new Vector3()),
        pendantes: repos.map(() => new Vector3()),
        sorties: repos.map(() => new Vector3()),
        os: repos.slice(1).map((_, i) => this.os[os.indexOf(`${nom}${i}`)]),
        versLeDehors: repos[0].clone().sub(this.pivot).setY(0).normalize(),
        parts: this.partager(repos[0].x / carrure),
        derriere: MathUtils.smoothstep(
          this.pivot.z - repos[0].z,
          DERRIERE[0] * carrure,
          DERRIERE[1] * carrure,
        ),
        pendLibre: 0,
        etirement: 1,
        couchee: false,
        jeux: repos.map(() => []),
        serrage: 0,
      };
    });
    this.releverLesJeux();
    const pivots = new Map(
      this.chaines.flatMap(({ os: brins, repos }) =>
        brins.map((brin, i) => [brin, repos[i]] as const),
      ),
    );
    this.inverses = this.os.map((brin) =>
      new Matrix4().makeTranslation((pivots.get(brin) ?? this.pivot).clone().negate()),
    );
  }

  // WHY: les volumes sont un peu plus gros que la chair pour qu'une cuisse pliée ne perce pas l'étoffe.
  // Debout, ils gonfleraient la jupe : là où elle est cousue plus près du corps, ils s'effacent d'autant.
  private releverLesJeux(): void {
    const volumes = this.volumes.map(({ de, a, rayons }) => ({
      de: new Vector3(...de),
      a: new Vector3(...a),
      rayons,
    }));
    for (const chaine of this.chaines) {
      if (!chaine.souplesse.suitLesCuisses) continue;
      const dernier = chaine.repos.length - 1;
      chaine.jeux = chaine.repos.map((point, i) =>
        volumes.map((volume) =>
          enfoncement(point, volume, epaisseurAuMaillon(chaine.souplesse, i / dernier)),
        ),
      );
    }
  }

  asseoirSur(sieges: Plan[]): void {
    this.sieges = sieges.map((siege) => prolongerSousLeDossier(siege, sieges));
  }

  // WHY: une photo, ou la première image d'un geste, n'a pas de passé. On rejoue donc un peu du mouvement
  // qui y mène pour que l'étoffe y arrive déjà posée ou déjà lancée.
  installer(
    poses: CorpsPose[],
    intervalle: number,
    barrieres: (Barriere | null)[],
    charges: Obstacle[][] = [],
  ): void {
    this.dernier = null;
    this.derniersObstacles = [];
    this.reliquat = 0;
    const depart = poses[0].os.get(this.ancre)!;
    for (const chaine of this.chaines) {
      const { repos, longueurs, lieux, anciens } = chaine;
      this.suivreLeCorps(repos[0], depart, lieux[0]);
      chaine.couchee = this.estCouchee(chaine);
      vue.set(0, 1, 0).applyQuaternion(depart.rotation);
      repos.forEach((point, i) => {
        if (chaine.couchee && i) {
          lieux[i].copy(lieux[i - 1]).addScaledVector(vue, longueurs[i - 1]);
        } else this.suivreLeCorps(point, depart, lieux[i]);
        anciens[i].copy(lieux[i]);
      });
    }
    poses.forEach((pose, rang) => this.suivre(pose, intervalle, barrieres[rang], charges[rang]));
  }

  suivre(
    pose: CorpsPose,
    secondes: number,
    barriere: Barriere | null = null,
    charges: Obstacle[] = [],
  ): void {
    const arrivee = this.porter(pose);
    const depart = this.dernier ?? arrivee;
    const obstacles = dresserLesVolumes(this.volumes, pose.os, (nom) => this.squelette.pivot(nom));
    const avant = this.derniersObstacles.length ? this.derniersObstacles : obstacles;
    this.reliquat += Math.max(0, secondes);
    const pas = Math.min(PAS_MAXIMUM, Math.floor(this.reliquat / PAS));
    this.reliquat = Math.min(PAS, this.reliquat - pas * PAS);
    for (let i = 1; i <= pas; i++) {
      const part = i / pas;
      const corps = {
        position: depart.position.clone().lerp(arrivee.position, part),
        rotation: depart.rotation.clone().slerp(arrivee.rotation, part),
        cuisses: {
          G: depart.cuisses.G.clone().slerp(arrivee.cuisses.G, part),
          D: depart.cuisses.D.clone().slerp(arrivee.cuisses.D, part),
        },
      };
      const dresses = obstacles.map(({ de, a, rayons }, rang) => ({
        de: avant[rang].de.clone().lerp(de, part),
        a: avant[rang].a.clone().lerp(a, part),
        rayons,
      }));
      this.balancer(corps, dresses, barriere, charges);
    }
    if (pas || !this.dernier) {
      this.dernier = arrivee;
      this.derniersObstacles = obstacles;
    }
    this.placerLesOs(arrivee);
  }

  private partager(ecartement: number): Record<Cote, number> {
    const gauche = MathUtils.smoothstep(ecartement, -ENTRE_LES_CUISSES, ENTRE_LES_CUISSES);
    return { G: gauche, D: 1 - gauche };
  }

  private porter({ os }: CorpsPose): Porteur {
    const { position, rotation } = os.get(this.ancre)!;
    return {
      position: position.clone(),
      rotation: rotation.clone(),
      cuisses: {
        G: os.get('cuisseBasG')!.rotation.clone(),
        D: os.get('cuisseBasD')!.rotation.clone(),
      },
    };
  }

  private orienter(
    { repos, souplesse, versLeDehors, parts, derriere }: Chaine,
    corps: Porteur,
  ): { orientations: Quaternion[]; pendLibre: number; etirement: number } {
    if (!souplesse.suitLesCuisses) {
      return { orientations: repos.map(() => corps.rotation), pendLibre: 1, etirement: 1 };
    }
    const { ouverture, relache } = this.ouvrir(corps);
    const auMilieu = 4 * parts.G * parts.D;
    const pendLibre = auMilieu * MathUtils.smoothstep(ouverture, 0.3, 0.8);
    const suivi = MathUtils.lerp(SUIVI.tendu, SUIVI.relache, relache);
    const tenue = MathUtils.lerp(pendLibre, MathUtils.smoothstep(auMilieu, 0, 0.6), relache);
    const suivis = COTES.map((cote) =>
      MathUtils.lerp(
        suiviDeLaCuisse(corps.cuisses[cote], corps.rotation, versLeDehors),
        suivi,
        tenue,
      ),
    );
    const orientations = repos.map((_, i) => {
      const part = i === 1 ? SUIVI.premierMaillon : 1;
      const [gauche, droite] = COTES.map((cote, rang) =>
        corps.rotation.clone().slerp(corps.cuisses[cote], suivis[rang] * part),
      );
      return gauche.slerp(droite, parts.D);
    });
    const [gauche, droite] = COTES.map((cote) => drape(corps.cuisses[cote], corps.rotation));
    const retombee = MathUtils.lerp(gauche, droite, parts.D);
    orientations.forEach((orientation, i) => {
      const part = MathUtils.smoothstep(i / (repos.length - 1), DRAPE.retombe[0], DRAPE.retombe[1]);
      const bascule = penchee.setFromAxisAngle(LATERAL, -retombee * part);
      orientation.slerp(bascule.premultiply(corps.rotation), derriere * Math.min(1, retombee * 4));
    });
    return { orientations, pendLibre, etirement: 1 + derriere * this.detendre(corps, retombee) };
  }

  // WHY: hanches pliées ou corps à plat ventre, l'étoffe fait le tour des fesses et ce détour lui prend de la
  // longueur : l'ourlet remonterait et découvrirait le short. Ses plis se déplient d'autant.
  private detendre({ rotation }: Porteur, retombee: number): number {
    const dosAuCiel = vue.set(0, 0, -1).applyQuaternion(rotation).y;
    const pliee = MathUtils.smoothstep(retombee, 0.2, 0.9);
    const repliee = MathUtils.smoothstep(retombee, 0.8, 1.5);
    return (
      DRAPE.etirement * Math.max(pliee, MathUtils.smoothstep(dosAuCiel, 0.3, 0.9)) +
      DRAPE.renfort * repliee
    );
  }

  // WHY: tête en bas, une jupe retomberait sur le ventre. Elle garde sa place, comme cousue au short.
  private peser({ suitLesCuisses }: Souplesse, { rotation }: Repere): number {
    if (!suitLesCuisses) return PESANTEUR;
    const debout = MathUtils.smoothstep(
      vue.set(0, 1, 0).applyQuaternion(rotation).y,
      ...TETE_EN_BAS,
    );
    return PESANTEUR * MathUtils.lerp(POIDS_TETE_EN_BAS, 1, debout);
  }

  // WHY: jambes ouvertes, le pan du milieu n'a plus de cuisse sous lui. Au squat les genoux passent plus haut
  // que les hanches et l'étoffe reste tendue de l'un à l'autre ; assis, elle retombe et ferme la jupe.
  private ouvrir({ cuisses }: Porteur): { ouverture: number; relache: number } {
    const [gauche, droite] = COTES.map((cote) =>
      new Vector3(0, -1, 0).applyQuaternion(cuisses[cote]),
    );
    const ouverture = gauche.angleTo(droite);
    const genouxHauts = MathUtils.smoothstep((gauche.y + droite.y) / 2, 0.08, 0.3);
    return { ouverture, relache: MathUtils.smoothstep(ouverture, 1, 1.25) * (1 - genouxHauts) };
  }

  private serrer({ parts }: Chaine, { cuisses, rotation }: Porteur): number {
    const pli = parts.G * cuisses.G.angleTo(rotation) + parts.D * cuisses.D.angleTo(rotation);
    return MathUtils.smoothstep(pli, 0.4, 1.2);
  }

  private suivreLeCorps(point: Vector3, { position, rotation }: Repere, but: Vector3): Vector3 {
    return but.copy(point).sub(this.pivot).applyQuaternion(rotation).add(position);
  }

  private balancer(
    corps: Porteur,
    obstacles: Obstacle[],
    barriere: Barriere | null,
    charges: Obstacle[],
  ): void {
    const versLeCorps = charges.map(({ de, a }) =>
      corps.position.clone().sub(de).add(corps.position).sub(a).setY(0).normalize(),
    );
    for (const chaine of this.chaines) {
      const { souplesse, repos, lieux, anciens, tenues, pendantes } = chaine;
      const { sorties, versLeDehors, longueurs } = chaine;
      const { raideurs, frottement } = souplesse;
      const pesanteur = this.peser(souplesse, corps);
      const { orientations, pendLibre, etirement } = this.orienter(chaine, corps);
      chaine.pendLibre = pendLibre;
      chaine.etirement = etirement;
      chaine.serrage = this.serrer(chaine, corps);
      this.suivreLeCorps(repos[0], corps, lieux[0]);
      chaine.couchee = this.estCouchee(chaine);
      const auDessusDeLaTete = vue.set(0, 1, 0).applyQuaternion(corps.rotation);
      for (let i = 1; i < lieux.length; i++) {
        vitesse
          .copy(lieux[i])
          .sub(anciens[i])
          .multiplyScalar(1 - frottement);
        anciens[i].copy(lieux[i]);
        tenues[i]
          .copy(repos[i])
          .sub(repos[i - 1])
          .multiplyScalar(etirement)
          .applyQuaternion(orientations[i]);
        if (chaine.couchee) {
          const surLeBanc = this.sieges.some((siege) => surLeSiege(siege, lieux[i - 1]));
          tenues[i].copy(surLeBanc ? auDessusDeLaTete : PENDANTE).setLength(longueurs[i - 1]);
        }
        sorties[i].copy(versLeDehors).applyQuaternion(orientations[i]);
        voulu.copy(tenues[i]).add(lieux[i - 1]);
        const raideur = raideurs[Math.min(i, raideurs.length) - 1];
        pendantes[i].copy(tenues[i]);
        pendantes[i].y -= pesanteur / raideur;
        lieux[i].lerp(voulu, Math.min(1, raideur * PAS * PAS)).add(vitesse);
        lieux[i].y -= pesanteur * PAS * PAS;
      }
    }
    const tenue = tenueDeLaCeinture([corps.cuisses.G, corps.cuisses.D], corps.rotation);
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      this.garderLesPansVoisins(reprise % 2 ? -1 : 1);
      for (const chaine of this.chaines) {
        const { souplesse, lieux, longueurs, tenues, pendantes } = chaine;
        const { anciens, sorties, pendLibre, etirement, jeux, serrage } = chaine;
        const { plis, debattement, balancement, adherence, surLaNuque } = souplesse;
        const assises = this.sieges.map((siege) => ({
          siege,
          versLeCorps: versLeSiege(siege, lieux[0]).hauteur < 0 ? -1 : 1,
          debord: chaine.couchee ? longueurs[0] : 0,
        }));
        for (let i = 1; i < lieux.length; i++) {
          const epaisseur = epaisseurAuMaillon(souplesse, i / (lieux.length - 1));
          const longueur = longueurs[i - 1] * etirement;
          lieux[i].sub(lieux[i - 1]).clampLength(longueur * plis, longueur);
          if (debattement) brider(lieux[i], tenues[i], debattement);
          if (balancement && !chaine.couchee) {
            const [racine, pointe] = balancement;
            const part = (i - 1) / Math.max(1, lieux.length - 2);
            brider(lieux[i], pendantes[i], MathUtils.lerp(racine, pointe, part));
          }
          lieux[i].add(lieux[i - 1]);
          const parLaNuque = surLaNuque && !chaine.couchee;
          const sortie = parLaNuque || pendLibre < 0.5 ? sorties[i] : undefined;
          avantContact.copy(lieux[i]);
          obstacles.forEach((obstacle, rang) => {
            const jeu = (jeux[i][rang] ?? 0) * (1 - serrage);
            repousser(lieux[i], obstacle, epaisseur - jeu, sortie);
          });
          assises.forEach((assise) => etalerSur(assise, lieux[i - 1], lieux[i], epaisseur));
          if (adherence && !avantContact.equals(lieux[i])) {
            anciens[i].lerp(lieux[i], adherence);
          }
          if (barriere) retenir(lieux[i], barriere);
          if (souplesse.suitLesCuisses) {
            charges.forEach((charge, rang) =>
              repousser(lieux[i], charge, epaisseur, versLeCorps[rang]),
            );
          }
          if (this.ceinture && souplesse.suitLesCuisses) {
            passerSousLaCeinture(lieux[i], this.ceinture, corps, this.pivot, tenue);
          }
          lieux[i].y = Math.max(lieux[i].y, AU_DESSUS_DU_SOL + epaisseur);
        }
      }
    }
  }

  // WHY: allongée, on rejette sa queue-de-cheval au-delà de la tête : dessous, on ne poserait pas la nuque.
  private estCouchee({ souplesse, lieux: [racine] }: Chaine): boolean {
    if (!souplesse.surLaNuque) return false;
    return this.sieges.some(
      (siege) =>
        siege.normale.y > ASSEZ_A_PLAT &&
        surLeSiege(siege, racine) &&
        versLeSiege(siege, racine).hauteur < TETE_POSEE,
    );
  }

  private garderLesPansVoisins(sens: number): void {
    const pans = this.chaines.length;
    for (let k = 0; k < pans; k++) {
      const rang = sens > 0 ? k : pans - 1 - k;
      const { souplesse, repos, lieux } = this.chaines[rang];
      if (!souplesse.ecartement) return;
      const voisine = this.chaines[(rang + 1) % pans];
      for (let i = 1; i < lieux.length; i++) {
        const auRepos = repos[i].distanceTo(voisine.repos[i]);
        ecarter(lieux[i], voisine.lieux[i], auRepos, souplesse.ecartement);
      }
    }
  }

  private placerLesOs(corps: Repere): void {
    this.attache.matrixWorld.compose(corps.position, corps.rotation, TAILLE_REELLE);
    for (const { os, repos, lieux } of this.chaines) {
      os.forEach((brin, i) => {
        const auRepos = repos[i + 1]
          .clone()
          .sub(repos[i])
          .applyQuaternion(corps.rotation)
          .normalize();
        const actuel = lieux[i + 1].clone().sub(lieux[i]).normalize();
        const rotation = new Quaternion()
          .setFromUnitVectors(auRepos, actuel)
          .multiply(corps.rotation);
        brin.matrixWorld.compose(lieux[i], rotation, TAILLE_REELLE);
      });
    }
  }
}
