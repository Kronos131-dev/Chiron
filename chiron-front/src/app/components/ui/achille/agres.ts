import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Material,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import {
  DEMI_POIGNEE,
  HAUTEUR_DE_L_ATTACHE,
  HAUTEUR_DU_TRIANGLE,
  RAYON_DE_LA_POIGNEE,
} from './accessoires';
import { Appui, estUnAppui, RAYON_DE_LA_BARRE, RAYON_DE_LA_BARRE_FIXE } from './contours';
import { HAUTEUR_DE_LA_SELLERIE } from './coussin';
import { Attache, Attelage, Charge, Decor, Geste, Leviers, Lieu, Porte } from './geste';
import { Bras, Cote, CorpsPose, Squelette, Triplet } from './pose';

const A_PORTEE_DU_CORPS = 1.9;
const HAUT = new Vector3(0, 1, 0);
const BAS = new Vector3(0, -1, 0);
const DROITE = new Vector3(1, 0, 0);
const COTES: readonly Cote[] = ['G', 'D'];
const DISQUES_DE_COMPETITION = 0.225;
const DISQUE_OLYMPIQUE_LE_PLUS_LEGER = 10;
const PETITS_DISQUES: Record<number, number> = { 5: 0.6, 2.5: 0.5, 1.25: 0.42 };
const DISQUES_D_HALTERE: Record<number, { rayon: number; epaisseur: number }> = {
  10: { rayon: 0.095, epaisseur: 0.026 },
  5: { rayon: 0.08, epaisseur: 0.022 },
  2: { rayon: 0.066, epaisseur: 0.017 },
  1: { rayon: 0.056, epaisseur: 0.014 },
  0.5: { rayon: 0.048, epaisseur: 0.012 },
  0.25: { rayon: 0.041, epaisseur: 0.01 },
};
const DEMI_MANCHE = 0.0625;
const DEBORD_DU_MANCHE = 0.022;
const ALESAGE_OLYMPIQUE = 0.026;
const ALESAGE_D_HALTERE = 0.0135;
const EPAISSEUR_MAXIMALE = 0.04;
const MANCHON = 0.739;
const LONGUEUR_DU_MANCHON = 0.215;
const JEU_ENTRE_DISQUES = 0.004;
const LISERE = 0.0045;
const VOILE_NAISSANT = 0.86;
const VOILE_COMPLET = 0.97;
const TRANSPARENCE = 0.2;
const HAUTEUR_DES_RAILS = 2.28;
const DEMI_LARGEUR_DES_RAILS = 0.64;
const DEMI_IMAGE = 0.84;
const MAILLONS = 48;
const FILS = 8;
const RAYONS_DE_ROUE = 7;
const DEMI_POIGNEE_DE_CORDE = 0.075;
const ONDES_SUR_LA_CORDE = 9.5;
const BASSIN_DE_NAGE = [1.9, 3];
const RAYON_DU_COUSSIN = 0.036;
const HORS_DU_COUDE = 0.112;
const BRIN_DE_CORDE = 0.31;
const DEBORD_DE_LA_BARRE = 0.1;
const DERRIERE_LA_POULIE = 0.09;
const RAYON_DU_BOUDIN = 0.052;
const BOUDIN_ENFONCE = 0.006;
const SUR_LE_BAS_DES_CUISSES = 0.9;
const DEVANT_LES_GENOUX = 0.95;
const ECART_DES_MONTANTS = 0.1;
const PRESQUE_DROIT = 0.95;
const DERRIERE_LE_DOSSIER = 0.12;
const HAUTEUR_DE_LA_COLONNE = 2.25;

const DEMI_BARRE_EZ: readonly [number, number][] = [
  [0.06, 0],
  [0.165, -0.034],
  [0.315, 0.034],
  [0.37, 0],
  [0.95, 0],
];
const COUDES_DE_LA_BARRE_EZ: readonly (readonly [number, number])[] = [
  ...DEMI_BARRE_EZ.map(([x, y]) => [-x, y] as const).reverse(),
  ...DEMI_BARRE_EZ,
];

const tournerAutourDeX = (degres: number) =>
  new Quaternion().setFromAxisAngle(DROITE, MathUtils.degToRad(degres));

const PLATEAU: Triplet = [0.72, 0.56, 0.045];
const SOUS_LA_VOUTE = 0.06;

// WHY: les pieds s'ouvrent sur le plateau d'une presse, le plateau, lui, reste d'équerre avec le siège.
function sansTravers(rotation: Quaternion): Quaternion {
  const dessus = HAUT.clone().applyQuaternion(rotation).setX(0).normalize();
  return new Quaternion().setFromUnitVectors(HAUT, dessus);
}

interface Enfile {
  rayon: number;
  epaisseur: number;
}

type Suivi = (corps: CorpsPose) => void;
type MainPosee = CorpsPose['mains'][Cote];
type Accessoire = (mains: CorpsPose['mains'], milieu: Vector3, versLAncre: Vector3) => Vector3;

// WHY: une barre tenue d'une seule main n'a pas de seconde prise pour lui donner sa direction : elle
// suit alors l'axe du poing, remis à l'horizontale puisque la charge s'équilibre de part et d'autre.
const CREUX_DES_CLAVICULES = new Vector3(0, 0.2128, 0.1319);

// WHY: barre reçue sur les épaules, ce ne sont plus les mains qui la portent. Les doigts s'ouvrent, les
// coudes passent devant, et elle repose dans le creux des clavicules où qu'aillent les poignets.
function entrainer({ mains: { G, D } }: CorpsPose): Quaternion {
  const poids = (G.poids ?? BAS).clone().add(D.poids ?? BAS);
  return new Quaternion().setFromUnitVectors(BAS, poids.normalize());
}

export function ligneDeLaBarre({
  mains: { G, D },
  os,
  epaulee,
}: Pick<CorpsPose, 'mains' | 'os' | 'epaulee'>): { milieu: Vector3; axe: Vector3 } {
  if (G.tient !== D.tient) {
    const main = G.tient ? G : D;
    return { milieu: main.prise.clone(), axe: main.axe.clone().setY(0).normalize() };
  }
  const milieu = G.prise.clone().add(D.prise).multiplyScalar(0.5);
  const axe = G.prise.clone().sub(D.prise).normalize();
  if (!epaulee) return { milieu, axe };
  const { position, rotation } = os.get('thorax')!;
  const creux = CREUX_DES_CLAVICULES.clone().applyQuaternion(rotation).add(position);
  return { milieu: milieu.lerp(creux, epaulee), axe };
}

// WHY: sur une machine à deux leviers, celui que la main libre ne tient pas attend à sa butée, là où la
// répétition commence. Il ne suit pas une main posée sur la cuisse.
function poigneeAuRepos({ main, prise }: Bras, signe: number) {
  if (!main || !prise) return null;
  const deSonCote = ([x, y, z]: Triplet) => new Vector3(x * signe, y, z);
  return { prise: deSonCote(main), axe: deSonCote(prise).normalize() };
}

const angleAutourDeX = ({ x, w }: Quaternion) => 2 * Math.atan2(x, w);

function tourDeCorde(mains: CorpsPose['mains'], bascule: Quaternion, rayon: number): Vector3[] {
  const versLeVentre = HAUT.clone().applyQuaternion(bascule).multiplyScalar(rayon);
  const [gauche, droite] = COTES.map((cote) =>
    mains[cote].prise.clone().addScaledVector(mains[cote].axe, DEMI_POIGNEE_DE_CORDE),
  );
  return Array.from({ length: MAILLONS + 1 }, (_, maillon) => {
    const part = maillon / MAILLONS;
    const creux = 1 - Math.abs(2 * part - 1) ** 2.8;
    return gauche.clone().lerp(droite, part).addScaledVector(versLeVentre, creux);
  });
}

function corpsDuDisque(
  rayon: number,
  epaisseur: number,
  alesage = ALESAGE_OLYMPIQUE,
): LatheGeometry {
  const demi = epaisseur / 2;
  const creux = demi * 0.62;
  const profil = [
    [alesage, demi],
    [rayon * 0.3, demi],
    [rayon * 0.36, creux],
    [rayon * 0.8, creux],
    [rayon * 0.86, demi],
    [rayon - 0.004, demi],
    [rayon, demi - 0.004],
  ];
  const envers = profil.map(([x, y]) => [x, -y]).reverse();
  return new LatheGeometry(
    [...envers.reverse(), ...profil.reverse()].map(([x, y]) => new Vector2(x, y)),
    56,
  );
}

// WHY: jeter une matière efface son nuanceur de la carte graphique dès que plus rien ne s'en sert. Les
// recréer à chaque geste le recompilait donc à chaque geste, et chaque photo coûtait un arrêt d'image.
export class MatieresDesAgres {
  readonly acier = new MeshStandardMaterial({
    color: 0x9a9fa8,
    metalness: 1,
    roughness: 0.32,
  });
  readonly fonte = new MeshStandardMaterial({
    color: 0x23262d,
    metalness: 0.55,
    roughness: 0.55,
  });
  readonly cuir = new MeshStandardMaterial({
    color: 0x2b1a14,
    metalness: 0,
    roughness: 0.62,
  });
  readonly caoutchouc = new MeshStandardMaterial({
    color: 0xc7662f,
    metalness: 0,
    roughness: 0.6,
  });
  readonly toile = new MeshStandardMaterial({
    color: 0xb9ab86,
    metalness: 0,
    roughness: 0.85,
  });
  readonly bois = new MeshStandardMaterial({
    color: 0x8a6844,
    metalness: 0,
    roughness: 0.8,
  });
  readonly pierre = new MeshStandardMaterial({
    color: 0x6f6a62,
    metalness: 0,
    roughness: 0.95,
  });
  readonly eau = new MeshStandardMaterial({
    color: 0x2c7fa6,
    metalness: 0.1,
    roughness: 0.12,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });

  liberer(): void {
    for (const matiere of Object.values(this) as MeshStandardMaterial[]) matiere.dispose();
  }
}

export class Agres {
  readonly groupe = new Group();
  private readonly suivis: Suivi[] = [];
  private readonly geometries: BufferGeometry[] = [];
  private readonly effaces: ((oeil: Vector3) => void)[] = [];
  private readonly matieresDesDisques: MeshStandardMaterial[] = [];
  private readonly rayonDesDisques: number;
  private readonly gabarit: number;

  constructor(
    geste: Geste,
    charge: Charge,
    private readonly matieres: MatieresDesAgres,
    private readonly squelette: Squelette,
    private readonly disques: number[] | null = null,
    private readonly partDuSol = false,
    private readonly gardeAuSol = Infinity,
  ) {
    this.rayonDesDisques = geste.disques ?? DISQUES_DE_COMPETITION;
    this.gabarit = geste.gabarit ?? 1;
    for (const decor of geste.decor ?? []) this.installer(decor);
    if (geste.porte) this.charger(charge, geste.porte, geste);
  }

  effacerDevant(oeil: Vector3): void {
    for (const effacer of this.effaces) effacer(oeil);
  }

  suivre(corps: CorpsPose): void {
    for (const suivi of this.suivis) suivi(corps);
  }

  // WHY: seuls les objets portés par le corps comptent dans le cadrage. Un portique ou une potence
  // sortent volontiers de l'image ; une charge attachée aux pieds, jamais. Une balle déjà lancée non plus
  // ne compte pas : la suivre jusqu'au partenaire réduirait l'athlète à une silhouette.
  encombrement(decors: Decor[], corps: CorpsPose): Vector3[] {
    return decors.flatMap((decor) => {
      if (decor.type === 'cordeASauter') {
        return [tourDeCorde(corps.mains, corps.bascule, decor.rayon)[MAILLONS / 2]];
      }
      const lieux =
        decor.type === 'tige' ? [decor.de, decor.a] : decor.type === 'boule' ? [decor.lieu] : [];
      const debord = decor.type === 'tige' || decor.type === 'boule' ? decor.rayon : 0;
      return lieux
        .filter((lieu) => !Array.isArray(lieu))
        .map((lieu) => this.lieuDe(lieu, corps))
        .filter((point) => point.distanceTo(corps.os.get('bassin')!.position) < A_PORTEE_DU_CORPS)
        .flatMap((point) =>
          [-debord, debord].flatMap((marge) => [
            point.clone().setY(point.y + marge),
            point.clone().setZ(point.z + marge),
          ]),
        )
        .map((point) => point.setX(MathUtils.clamp(point.x, -DEMI_IMAGE, DEMI_IMAGE)));
    });
  }

  liberer(): void {
    for (const geometrie of this.geometries) geometrie.dispose();
    for (const matiere of this.matieresDesDisques) matiere.dispose();
  }

  private piece(
    geometrie: BufferGeometry,
    matiere: Material,
    parent: Object3D = this.groupe,
  ): Mesh {
    this.geometries.push(geometrie);
    const piece = new Mesh(geometrie, matiere);
    piece.castShadow = true;
    parent.add(piece);
    return piece;
  }

  private tige(rayon: number, matiere: Material): (a: Vector3, b: Vector3) => void {
    const facettes = Math.round(MathUtils.clamp(rayon * 320, 14, 56));
    const tige = this.piece(new CylinderGeometry(rayon, rayon, 1, facettes), matiere);
    return (a, b) => {
      const axe = b.clone().sub(a);
      tige.position.copy(a).addScaledVector(axe, 0.5);
      tige.scale.y = Math.max(axe.length(), 1e-4);
      tige.quaternion.setFromUnitVectors(HAUT, axe.normalize());
    };
  }

  // WHY: une corde qui ondule change de forme à chaque image. Ses anneaux sont donc replacés un à un le
  // long de la courbe, chacun hérité du précédent pour qu'elle ne vrille pas sur elle-même.
  private corde(rayon: number, matiere: Material): (points: Vector3[]) => void {
    const maille = new BufferGeometry();
    const sommets = new Float32BufferAttribute((MAILLONS + 1) * FILS * 3, 3);
    const normales = new Float32BufferAttribute((MAILLONS + 1) * FILS * 3, 3);
    maille.setAttribute('position', sommets).setAttribute('normal', normales);
    maille.setIndex(
      Array.from({ length: MAILLONS * FILS }, (_, rang) => {
        const [anneau, fil] = [Math.floor(rang / FILS) * FILS, rang % FILS];
        const [a, b] = [anneau + fil, anneau + ((fil + 1) % FILS)];
        return [a, b, a + FILS, b, b + FILS, a + FILS];
      }).flat(),
    );
    const corde = this.piece(maille, matiere);
    corde.frustumCulled = false;
    return (points) => {
      const travers = new Vector3(1, 0.01, 0.02);
      points.forEach((point, rang) => {
        const long = points[Math.min(rang + 1, MAILLONS)]
          .clone()
          .sub(points[Math.max(rang - 1, 0)])
          .normalize();
        travers.addScaledVector(long, -travers.dot(long)).normalize();
        const autre = long.cross(travers);
        for (let fil = 0; fil < FILS; fil++) {
          const angle = (2 * Math.PI * fil) / FILS;
          const [x, y, z] = travers
            .clone()
            .multiplyScalar(Math.cos(angle))
            .addScaledVector(autre, Math.sin(angle));
          const lieu = rang * FILS + fil;
          normales.setXYZ(lieu, x, y, z);
          sommets.setXYZ(lieu, point.x + x * rayon, point.y + y * rayon, point.z + z * rayon);
        }
      });
      sommets.needsUpdate = normales.needsUpdate = true;
    };
  }

  private volant(rayon: number, jante: boolean): Group {
    const volant = new Group();
    this.groupe.add(volant);
    if (!jante) {
      this.rouler(this.piece(corpsDuDisque(rayon, 0.05), this.matieres.fonte, volant), 0);
      return volant;
    }
    const cercle = (r: number, section: number, matiere: Material) => {
      const anneau = this.piece(new TorusGeometry(r, section, 10, 64), matiere, volant);
      anneau.rotation.y = Math.PI / 2;
    };
    cercle(rayon - 0.018, 0.018, this.matieres.cuir);
    cercle(rayon - 0.041, 0.008, this.matieres.acier);
    this.rouler(
      this.piece(new CylinderGeometry(0.022, 0.022, 0.09, 18), this.matieres.fonte, volant),
      0,
    );
    for (let rang = 0; rang < RAYONS_DE_ROUE; rang++) {
      const rayonFin = this.piece(
        new CylinderGeometry(0.0022, 0.0022, 2 * (rayon - 0.042), 6),
        this.matieres.acier,
        volant,
      );
      rayonFin.rotation.x = (Math.PI * rang) / RAYONS_DE_ROUE;
    }
    return volant;
  }

  private epauliere(cote: Cote): (corps: CorpsPose, versLeBati: Vector3) => void {
    const coussin = this.piece(new CapsuleGeometry(0.038, 0.12, 8, 18), this.matieres.cuir);
    const bras = this.tige(0.02, this.matieres.fonte);
    const montant = this.tige(0.012, this.matieres.fonte);
    const poignee = this.tige(0.0165, this.matieres.acier);
    const signe = cote === 'G' ? 1 : -1;
    return ({ os, mains }, versLeBati) => {
      const { position, rotation } = os.get('thorax')!;
      const surLeBuste = (y: number, z: number) =>
        new Vector3(signe * 0.165, y, z).applyQuaternion(rotation).add(position);
      coussin.position.copy(surLeBuste(0.29, -0.01));
      coussin.quaternion
        .copy(rotation)
        .multiply(new Quaternion().setFromAxisAngle(DROITE, Math.PI / 2));
      bras(
        coussin.position,
        coussin.position.clone().add(versLeBati.clone().applyQuaternion(rotation)),
      );
      const { prise, axe } = mains[cote];
      const haut = prise.clone().addScaledVector(axe, 0.07);
      poignee(prise.clone().addScaledVector(axe, -0.06), haut);
      montant(haut, surLeBuste(0.29, 0.07));
    };
  }

  private rouler(piece: Mesh, x: number): Mesh {
    piece.rotation.z = Math.PI / 2;
    piece.position.x = x;
    return piece;
  }

  private barre(coudee = false): Group {
    const barre = new Group();
    this.groupe.add(barre);
    if (coudee) this.couderLeFut(barre);
    else {
      this.rouler(
        this.piece(
          new CylinderGeometry(RAYON_DE_LA_BARRE, RAYON_DE_LA_BARRE, 1.9, 16),
          this.matieres.acier,
          barre,
        ),
        0,
      );
    }
    for (const cote of [-1, 1]) {
      this.rouler(
        this.piece(new CylinderGeometry(0.025, 0.025, 0.24, 18), this.matieres.acier, barre),
        cote * 0.84,
      );
      this.enfiler(barre, cote, MANCHON, this.disquesEnfiles());
    }
    return barre;
  }

  private enfiler(
    support: Group,
    cote: number,
    depart: number,
    disques: Enfile[],
    alesage = ALESAGE_OLYMPIQUE,
    epaisseurDuLisere = LISERE,
  ): void {
    let bord = depart;
    const matieres = this.metalDesDisques(support, cote);
    for (const { rayon, epaisseur } of disques) {
      const lieu = cote * (bord + epaisseur / 2);
      const corps = corpsDuDisque(rayon, epaisseur, alesage);
      this.rouler(this.piece(corps, matieres.corps, support), lieu);
      for (const face of [-1, 1]) {
        const lisere = this.piece(
          new TorusGeometry(rayon - epaisseurDuLisere, epaisseurDuLisere, 8, 56),
          matieres.lisere,
          support,
        );
        lisere.rotation.y = Math.PI / 2;
        lisere.position.x = lieu + face * (epaisseur / 2 - epaisseurDuLisere * 0.35);
      }
      bord += epaisseur + JEU_ENTRE_DISQUES;
    }
  }

  private couderLeFut(barre: Group): void {
    COUDES_DE_LA_BARRE_EZ.slice(1).forEach(([x, y], rang) => {
      const [avantX, avantY] = COUDES_DE_LA_BARRE_EZ[rang];
      const longueur = Math.hypot(x - avantX, y - avantY) + 0.006;
      const troncon = this.piece(
        new CylinderGeometry(0.0142, 0.0142, longueur, 16),
        this.matieres.acier,
        barre,
      );
      troncon.position.set((x + avantX) / 2, (y + avantY) / 2, 0);
      troncon.rotation.z = Math.atan2(y - avantY, x - avantX) - Math.PI / 2;
    });
  }

  // WHY: vu de profil, le disque le plus proche cache l'épaule et la nuque, ce qu'on vient justement
  // regarder. Il s'efface quand l'œil s'aligne sur la barre, et reprend corps dès qu'il s'en écarte.
  private metalDesDisques(
    barre: Object3D,
    cote: number,
  ): { corps: MeshStandardMaterial; lisere: MeshStandardMaterial } {
    const corps = this.matieres.fonte.clone();
    const lisere = new MeshStandardMaterial({ color: 0xa96f45, metalness: 1, roughness: 0.34 });
    this.effaces.push((oeil) => {
      const axe = new Vector3(cote, 0, 0).applyQuaternion(barre.quaternion);
      const versLOeil = oeil.clone().sub(barre.position).normalize();
      const voile = MathUtils.smoothstep(axe.dot(versLOeil), VOILE_NAISSANT, VOILE_COMPLET);
      for (const matiere of [corps, lisere]) {
        matiere.opacity = 1 - voile * (1 - TRANSPARENCE);
        matiere.transparent = voile > 0;
        matiere.depthWrite = voile === 0;
      }
    });
    this.matieresDesDisques.push(corps, lisere);
    return { corps, lisere };
  }

  // WHY: les disques de dix kilos et plus ont tous le diamètre olympique. Sous cette charge, un départ
  // au sol se fait sur des disques légers de même taille : la barre part toujours de la même hauteur.
  private disquesEnfiles(): Enfile[] {
    const grand = this.rayonDesDisques;
    if (!this.disques) {
      return [grand, grand, grand * 0.72].map((rayon) => ({ rayon, epaisseur: 0.032 }));
    }
    const calee = this.disques.some((poids) => poids >= DISQUE_OLYMPIQUE_LE_PLUS_LEGER);
    const place = Math.min(1, LONGUEUR_DU_MANCHON / (this.disques.length * EPAISSEUR_MAXIMALE));
    const charges = this.disques.map((poids) => ({
      rayon: grand * (PETITS_DISQUES[poids] ?? 1),
      epaisseur: (poids >= 20 ? EPAISSEUR_MAXIMALE : poids >= 5 ? 0.026 : 0.018) * place,
    }));
    return this.partDuSol && !calee ? [{ rayon: grand, epaisseur: 0.02 }, ...charges] : charges;
  }

  // WHY: les rails d'un cadre guidé ne laissent qu'un axe à la barre, la verticale. Ils se dressent
  // une fois pour toutes là où elle se trouve à la première image ; un geste qui la ferait sortir de
  // cette ligne se verrait aussitôt.
  private guider(barre: Object3D): void {
    const montants = COTES.map(() => this.tige(0.026, this.matieres.fonte));
    const rails = COTES.map(() => this.tige(0.014, this.matieres.acier));
    const semelles = COTES.map(() => this.tige(0.026, this.matieres.fonte));
    const traverse = this.tige(0.026, this.matieres.fonte);
    const chariots = COTES.map(() =>
      this.piece(new CylinderGeometry(0.034, 0.034, 0.13, 20), this.matieres.acier),
    );
    let pose = false;
    this.suivis.push(() => {
      barre.position.x = 0;
      const { z } = barre.position;
      COTES.forEach((_, rang) => {
        const x = (rang ? -1 : 1) * DEMI_LARGEUR_DES_RAILS;
        chariots[rang].position.set(x, barre.position.y, z);
        if (pose) return;
        rails[rang](new Vector3(x, 0.04, z), new Vector3(x, HAUTEUR_DES_RAILS, z));
        montants[rang](new Vector3(x, 0, z - 0.11), new Vector3(x, HAUTEUR_DES_RAILS, z - 0.11));
        semelles[rang](new Vector3(x, 0.026, z - 0.5), new Vector3(x, 0.026, z + 0.5));
      });
      if (!pose) {
        traverse(
          new Vector3(-DEMI_LARGEUR_DES_RAILS, HAUTEUR_DES_RAILS, z - 0.11),
          new Vector3(DEMI_LARGEUR_DES_RAILS, HAUTEUR_DES_RAILS, z - 0.11),
        );
      }
      pose = true;
    });
  }

  // WHY: un haltère posé au sol, sous une pompe ou un rowing, a la main à quelques centimètres du
  // tapis. De grands disques le traverseraient : ils se réduisent à la place qu'il reste. Un haltère qui
  // touche la poitrine garde de même le rayon avec lequel ce contact a été cherché. Et la scène
  // passe d'un exercice à l'autre avant de changer de charge : des disques de barre peuvent y traîner.
  private haltereCharge(disques: number[]): Group {
    const haltere = new Group();
    this.groupe.add(haltere);
    const connus = disques.flatMap((poids) => DISQUES_D_HALTERE[poids] ?? []);
    const plusGrand = Math.max(...connus.map(({ rayon }) => rayon), 0);
    const auPlus = Math.min(this.gardeAuSol, this.rayonDesDisques);
    const reduction = plusGrand ? Math.min(1, auPlus / plusGrand) : 1;
    const enfiles = connus.map(({ rayon, epaisseur }) => ({ rayon: rayon * reduction, epaisseur }));
    const tete = enfiles.reduce(
      (longueur, { epaisseur }) => longueur + epaisseur + JEU_ENTRE_DISQUES,
      0,
    );
    const longueur = 2 * (DEMI_MANCHE + tete + DEBORD_DU_MANCHE);
    this.rouler(
      this.piece(new CylinderGeometry(0.0142, 0.0142, longueur, 14), this.matieres.acier, haltere),
      0,
    );
    for (const cote of [-1, 1]) {
      for (const lieu of [DEMI_MANCHE - 0.006, DEMI_MANCHE + tete + 0.006]) {
        const collier = new CylinderGeometry(0.024, 0.024, 0.01, 24);
        this.rouler(this.piece(collier, this.matieres.acier, haltere), cote * lieu);
      }
      this.enfiler(haltere, cote, DEMI_MANCHE, enfiles, ALESAGE_D_HALTERE, 0.0025);
    }
    return haltere;
  }

  private haltere(): Group {
    if (this.disques) return this.haltereCharge(this.disques);
    const haltere = new Group();
    this.groupe.add(haltere);
    this.rouler(
      this.piece(new CylinderGeometry(0.0142, 0.0142, 0.16, 14), this.matieres.acier, haltere),
      0,
    );
    for (const cote of [-1, 1]) {
      const tete = new CylinderGeometry(0.056, 0.056, 0.075, 6);
      this.rouler(this.piece(tete, this.matieres.fonte, haltere), cote * 0.1);
    }
    return haltere;
  }

  private kettlebell(): Group {
    const kettlebell = new Group();
    this.groupe.add(kettlebell);
    const boule = this.piece(new SphereGeometry(0.092, 28, 20), this.matieres.fonte, kettlebell);
    boule.position.y = -0.135;
    const anse = this.piece(
      new TorusGeometry(0.055, 0.0145, 12, 24, Math.PI),
      this.matieres.fonte,
      kettlebell,
    );
    anse.position.y = -0.055;
    anse.scale.set(1.1, 1, 1);
    return kettlebell;
  }

  private hexagonale(): Group {
    const cadre = new Group();
    this.groupe.add(cadre);
    const sommets = [
      [0.42, 0],
      [0.26, 0.36],
      [-0.26, 0.36],
      [-0.42, 0],
      [-0.26, -0.36],
      [0.26, -0.36],
    ].map(([x, z]) => new Vector3(x, 0, z));
    const relierDeuxPoints = (a: Vector3, b: Vector3) => {
      const longueur = a.distanceTo(b);
      const barre = this.piece(
        new CylinderGeometry(0.0142, 0.0142, longueur, 14),
        this.matieres.acier,
        cadre,
      );
      barre.position.copy(a).add(b).multiplyScalar(0.5);
      barre.quaternion.setFromUnitVectors(HAUT, b.clone().sub(a).normalize());
    };
    sommets.forEach((sommet, rang) => relierDeuxPoints(sommet, sommets[(rang + 1) % 6]));
    for (const cote of [-1, 1]) {
      relierDeuxPoints(new Vector3(cote * 0.3, 0, -0.27), new Vector3(cote * 0.3, 0, 0.27));
      relierDeuxPoints(new Vector3(cote * 0.42, 0, 0), new Vector3(cote * 0.86, 0, 0));
      [0.6, 0.637, 0.674].forEach((x) => {
        this.rouler(
          this.piece(new CylinderGeometry(0.225, 0.225, 0.032, 40), this.matieres.fonte, cadre),
          cote * x,
        );
      });
    }
    return cadre;
  }

  private charger(charge: Charge, porte: Porte, geste: Geste): void {
    if (porte === 'entre') {
      this.tendreEntreLesMains();
      return;
    }
    if (charge === 'hexagonale') {
      const cadre = this.hexagonale();
      this.suivis.push(({ mains }) => {
        cadre.position.copy(mains.G.prise).add(mains.D.prise).multiplyScalar(0.5);
      });
      return;
    }
    if (charge === 'landmine') {
      this.ancrerLaBarre(geste.ancre ?? [0, 0.03, -1.05], geste.barreSousLesMains);
      return;
    }
    if (porte === 'cheville' || porte === 'chevilles') {
      if (charge === 'aucune') return;
      this.attacherLesPieds(charge, porte, geste.ancre ?? [0.1, 2.2, -0.75]);
      return;
    }
    if (porte === 'coudes') {
      this.poserAuxCoudes();
      return;
    }
    if (estUnAppui(porte)) {
      this.poserSurLeCorps(charge, porte);
      return;
    }
    if (
      charge === 'poulie' ||
      charge === 'elastique' ||
      charge === 'sangles' ||
      charge === 'anneaux'
    ) {
      if (charge === 'poulie' && geste.attelage) {
        this.atteler(geste.attelage, geste);
        return;
      }
      this.relier(charge, porte, geste);
      return;
    }
    if (charge === 'levier' && geste.pivot) {
      if (geste.leviers) this.articulerDeCote(geste.pivot, geste.leviers, geste.cles[0].pose.bras);
      else this.articuler(geste.pivot);
      return;
    }
    if (charge === 'barre' || charge === 'levier' || charge === 'guidee') {
      const barre = this.barre(geste.barreCoudee);
      if (geste.barreCoudee) this.tenirLaBarreCoudee(barre);
      else this.tenirADeuxMains(barre, 0);
      if (charge === 'guidee') this.guider(barre);
      return;
    }
    if (charge === 'aucune') return;
    if (porte === 'jointes') {
      this.tenirAuMilieu(charge);
      return;
    }
    if (charge === 'chaines') {
      this.pendreDesChaines();
      return;
    }
    if (charge === 'halteres' || charge === 'haltere')
      this.dansChaqueMain(() => this.haltere(), false);
    else if (charge === 'kettlebells' || charge === 'kettlebell') {
      this.dansChaqueMain(() => this.kettlebell(), true, geste.bouleEnLAir);
    } else if (charge === 'disque' || charge === 'ballon') this.tenirAuMilieu(charge);
  }

  private pendreDesChaines(): void {
    for (const cote of COTES) {
      const poignee = this.tige(RAYON_DE_LA_POIGNEE, this.matieres.fonte);
      const chaine = this.tige(0.016, this.matieres.acier);
      this.suivis.push(({ mains }) => {
        const { prise, axe } = mains[cote];
        poignee(
          prise.clone().addScaledVector(axe, -0.065),
          prise.clone().addScaledVector(axe, 0.065),
        );
        chaine(prise.clone().setY(prise.y - 0.05), prise.clone().setY(0));
      });
    }
  }

  private tendreEntreLesMains(): void {
    const bande = this.tige(0.009, this.matieres.caoutchouc);
    this.suivis.push(({ mains }) => bande(mains.D.prise, mains.G.prise));
  }

  // WHY: sous un coussin de poitrine, la barre ne peut pas passer entre les mains : les poignées remontent de
  // chaque côté du coussin, et les disques se chargent plus loin, au-delà de son bord.
  private ancrerLaBarre([x, y, z]: Triplet, sousLesMains = 0): void {
    const socle = new Vector3(x, y, z);
    const remonter = sousLesMains
      ? COTES.map((cote) => ({
          cote,
          poignee: this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier),
          montant: this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier),
        }))
      : [];
    const barre = this.tige(0.0142, this.matieres.acier);
    const manchon = this.tige(0.025, this.matieres.acier);
    const disques = [0, 1].map(() =>
      this.piece(new CylinderGeometry(0.17, 0.17, 0.035, 40), this.matieres.fonte),
    );
    const hauteurDuPied = y + 0.03;
    const pied = this.piece(new BoxGeometry(0.16, hauteurDuPied, 0.16), this.matieres.fonte);
    pied.position.copy(socle).setY(hauteurDuPied / 2);
    const auDela = sousLesMains ? 0.18 : 0;
    const versLeBout = z < 0 ? 0.16 + auDela : -0.34;
    this.suivis.push(({ mains }) => {
      const tenues = COTES.filter((cote) => mains[cote].tient).map((cote) => mains[cote].prise);
      const main = tenues
        .reduce((somme, prise) => somme.add(prise), new Vector3())
        .divideScalar(tenues.length);
      if (sousLesMains) main.copy(this.descendreSousLesMains(main, socle, sousLesMains));
      remonter.forEach(({ cote, poignee, montant }) => {
        const { prise, axe } = mains[cote];
        const [dedans, dehors] = [-1, 1].map((sens) =>
          prise.clone().addScaledVector(axe, sens * Math.sign(axe.x * prise.x) * DEMI_POIGNEE),
        );
        poignee(dedans, dehors);
        montant(dedans, main);
      });
      const axe = main.clone().sub(socle).normalize();
      const bout = main.clone().addScaledVector(axe, z < 0 ? 0.36 + auDela : 0.05);
      barre(socle, bout);
      manchon(main.clone().addScaledVector(axe, versLeBout - 0.05), bout);
      disques.forEach((disque, rang) => {
        disque.position.copy(main).addScaledVector(axe, versLeBout + rang * 0.04);
        disque.quaternion.setFromUnitVectors(HAUT, axe);
      });
    });
  }

  private descendreSousLesMains(main: Vector3, socle: Vector3, hauteur: number): Vector3 {
    const rayon = main.clone().sub(socle);
    const angle = Math.asin(hauteur / rayon.length());
    return rayon
      .multiplyScalar(Math.cos(angle))
      .applyAxisAngle(DROITE, Math.sign(rayon.z) * angle)
      .add(socle);
  }

  private attacherLesPieds(charge: Charge, porte: Porte, [x, y, z]: Triplet): void {
    const elastique = charge === 'elastique';
    const matiere = elastique
      ? this.matieres.caoutchouc
      : charge === 'sangles'
        ? this.matieres.toile
        : this.matieres.acier;
    for (const cote of porte === 'cheville' ? (['D'] as const) : COTES) {
      const lien = this.tige(charge === 'poulie' ? 0.006 : 0.009, matiere);
      const bride = this.piece(new TorusGeometry(0.05, 0.013, 10, 28), this.matieres.cuir);
      const depart = new Vector3(porte === 'cheville' || cote === 'G' ? x : -x, y, z);
      this.suivis.push(({ os, chevilles }) => {
        lien(depart, chevilles[cote]);
        bride.position.copy(chevilles[cote]);
        const axeDeLaJambe = HAUT.clone().applyQuaternion(os.get(`jambe${cote}`)!.rotation);
        bride.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), axeDeLaJambe);
      });
    }
    if (charge === 'poulie') {
      const recul = 0.09;
      const versLExterieur = new Vector3(x, 0, z).setLength(recul);
      const colonne = new Vector3(x, 0, z).add(versLExterieur);
      this.tige(0.028, this.matieres.fonte)(colonne, colonne.clone().setY(2.25));
    }
  }

  private poserAuxCoudes(): void {
    const barre = this.barre();
    this.suivis.push(({ os }) => {
      const gauche = os.get('avantHautG')!.position;
      const droite = os.get('avantHautD')!.position;
      barre.position.copy(gauche).add(droite).multiplyScalar(0.5);
      barre.position.add(new Vector3(0, 0.055, 0.035));
    });
  }

  private tenirADeuxMains(objet: Object3D, recul: number): void {
    this.suivis.push((corps) => {
      const { milieu, axe } = ligneDeLaBarre(corps);
      objet.position.copy(milieu);
      objet.position.z += recul;
      objet.quaternion.setFromUnitVectors(DROITE, axe);
    });
  }

  // WHY: les poignées d'une barre EZ sont inclinées. Sa rotation n'est donc pas libre : le plan de ses
  // coudes est celui que dessinent les deux pouces.
  private tenirLaBarreCoudee(barre: Group): void {
    const base = new Matrix4();
    this.suivis.push((corps) => {
      const { milieu, axe } = ligneDeLaBarre(corps);
      const pouce = corps.mains.G.axe;
      const dessus = pouce.clone().addScaledVector(axe, -pouce.dot(axe)).normalize();
      base.makeBasis(axe, dessus, new Vector3().crossVectors(axe, dessus));
      barre.position.copy(milieu);
      barre.quaternion.setFromRotationMatrix(base);
    });
  }

  private dansChaqueMain(fabriquer: () => Object3D, pendant: boolean, bouleEnLAir = false): void {
    for (const cote of COTES) {
      const objet = fabriquer();
      objet.scale.setScalar(this.gabarit);
      this.suivis.push(({ mains, os }) => {
        const { prise, axe, tient, poignet, poids } = mains[cote];
        objet.visible = tient;
        objet.position.copy(prise);
        if (!pendant) {
          objet.quaternion.setFromUnitVectors(DROITE, axe);
          return;
        }
        const coude = os.get(`avantHaut${cote}`)!.position;
        const avantBras = poignet.clone().sub(coude).normalize();
        this.laisserPendre(objet, axe, avantBras, cote, bouleEnLAir, poids);
      });
    }
  }

  // WHY: main basse, une kettlebell pend sous la poignée ; avant-bras levé, sa boule bascule et se
  // pose sur le dos de l'avant-bras. Entre les deux, le passage est progressif. Tenue boule en l'air, la
  // poignée est serrée si fort que la boule reste dans l'axe de l'avant-bras du début à la fin.
  private laisserPendre(
    objet: Object3D,
    axe: Vector3,
    avantBras: Vector3,
    cote: Cote,
    bouleEnLAir: boolean,
    poids: Vector3 = BAS,
  ): void {
    const leve = bouleEnLAir ? 0 : MathUtils.smoothstep(avantBras.y, 0.15, 0.6);
    const dos = axe
      .clone()
      .cross(avantBras)
      .multiplyScalar(cote === 'G' ? 1 : -1);
    const pendue = bouleEnLAir ? avantBras.clone() : poids.clone();
    const boule = pendue.lerp(dos.multiplyScalar(0.8).addScaledVector(avantBras, -0.6), leve);
    const haut = boule.normalize().negate();
    const travers = axe.clone().addScaledVector(haut, -axe.dot(haut)).normalize();
    objet.quaternion.setFromRotationMatrix(
      new Matrix4().makeBasis(travers, haut, travers.clone().cross(haut)),
    );
  }

  private tenirAuMilieu(charge: Charge): void {
    let objet: Object3D;
    if (charge === 'ballon') {
      objet = this.piece(new SphereGeometry(0.13, 32, 24), this.matieres.cuir);
    } else if (charge === 'disque') {
      objet = this.piece(new CylinderGeometry(0.17, 0.17, 0.035, 40), this.matieres.fonte);
      objet.rotation.x = Math.PI / 2;
    } else if (charge === 'haltere' || charge === 'halteres') {
      objet = this.haltere();
      objet.rotation.z = Math.PI / 2;
    } else {
      objet = this.kettlebell();
    }
    objet.scale.setScalar(this.gabarit);
    const debout = objet.quaternion.clone();
    this.suivis.push((corps) => {
      objet.position.copy(corps.objet);
      objet.quaternion.copy(corps.bascule).multiply(debout);
      if (charge === 'kettlebell') objet.quaternion.premultiply(entrainer(corps));
    });
  }

  private poserSurLeCorps(charge: Charge, porte: Appui): void {
    const surLesHanches = porte === 'hanches';
    const rayonDeLHaltere = new Vector3(0, 0, charge === 'haltere' ? 0.045 : 0);
    const objet =
      charge === 'barre' || charge === 'levier' || charge === 'guidee'
        ? this.barre()
        : surLesHanches && charge === 'haltere'
          ? this.haltere()
          : null;
    if (!objet) {
      if (charge !== 'aucune') this.charger(charge, 'mains', { cles: [] });
      return;
    }
    this.suivis.push(({ os }) => {
      const { rotation } = os.get(surLesHanches ? 'bassin' : 'thorax')!;
      objet.position
        .copy(rayonDeLHaltere)
        .applyQuaternion(rotation)
        .add(this.squelette.barrePortee(porte, { os }));
      objet.quaternion.setFromUnitVectors(DROITE, DROITE.clone().applyQuaternion(rotation));
    });
    if (charge === 'guidee') this.guider(objet);
  }

  private articuler([x, y, z]: Triplet): void {
    for (const cote of COTES) {
      const signe = cote === 'G' ? 1 : -1;
      const pivot = new Vector3(x * signe, y, z);
      const bras = this.tige(0.022, this.matieres.fonte);
      const poignee = this.tige(0.0165, this.matieres.acier);
      this.tige(0.03, this.matieres.fonte)(pivot, new Vector3(x * signe, 0, z));
      const axe = this.rouler(
        this.piece(new CylinderGeometry(0.05, 0.05, 0.09, 24), this.matieres.acier),
        0,
      );
      axe.position.copy(pivot);
      this.suivis.push(({ mains }) => {
        const { prise, axe: sens } = mains[cote];
        const dehors = new Vector3(signe * 0.075, 0, 0);
        const bout = prise.clone().add(Math.abs(sens.x) > 0.7 ? dehors : dehors.setX(0));
        if (Math.abs(sens.x) <= 0.7) bout.addScaledVector(sens, 0.075);
        bras(pivot, bout);
        poignee(prise.clone().multiplyScalar(2).sub(bout), bout);
      });
    }
    const x2 = Math.abs(x);
    this.tige(0.024, this.matieres.fonte)(new Vector3(-x2, y, z), new Vector3(x2, y, z));
  }

  // WHY: sur une vraie machine, le bras tourne à côté du corps et seule la poignée rentre vers la main.
  // Un bras tiré droit du pivot à la main passerait au travers de l'avant-bras.
  private articulerDeCote([x, y, z]: Triplet, { forme, colonne }: Leviers, auRepos: Bras): void {
    if (forme === 'laterale') this.articulerAuxCoudes([x, y, z]);
    else this.articulerJusquAuxMains([x, y, z], forme, colonne === undefined, auRepos);
    if (colonne === undefined) return;
    this.tige(0.024, this.matieres.fonte)(new Vector3(-x, y, z), new Vector3(x, y, z));
    this.tige(0.024, this.matieres.fonte)(new Vector3(0, y, z), new Vector3(0, y, colonne));
    this.tige(0.034, this.matieres.fonte)(new Vector3(0, y, colonne), new Vector3(0, 0, colonne));
  }

  private articulerJusquAuxMains(
    [x, y, z]: Triplet,
    forme: 'sagittal' | 'potence',
    surMontants: boolean,
    auRepos: Bras,
  ): void {
    for (const cote of COTES) {
      const signe = cote === 'G' ? 1 : -1;
      const lache = poigneeAuRepos(auRepos, signe);
      const pivot = new Vector3(x * signe, y, z);
      const bras = this.tige(0.022, this.matieres.fonte);
      const renvoi = this.tige(0.022, this.matieres.fonte);
      const poignee = this.tige(0.0165, this.matieres.acier);
      const axe = this.piece(new CylinderGeometry(0.05, 0.05, 0.09, 24), this.matieres.acier);
      axe.position.copy(pivot);
      if (forme === 'sagittal') this.rouler(axe, pivot.x);
      if (surMontants) {
        this.tige(0.03, this.matieres.fonte)(pivot, pivot.clone().setY(0));
      }
      this.suivis.push(({ mains }) => {
        const { prise, axe: pouce } = mains[cote].tient ? mains[cote] : (lache ?? mains[cote]);
        const demi = pouce.clone().multiplyScalar(DEMI_POIGNEE);
        if (forme === 'potence') {
          if (demi.y < 0) demi.negate();
          const haut = prise.clone().add(demi);
          const angle = haut.clone().setY(y);
          bras(pivot, angle);
          renvoi(angle, haut);
          poignee(prise.clone().sub(demi), haut);
          return;
        }
        const deTravers = Math.abs(pouce.x) > 0.7;
        if (demi.x * signe < 0) demi.negate();
        const bout = prise.clone().add(demi);
        const angle = bout.clone().setX(pivot.x);
        bras(pivot, angle);
        renvoi(angle, deTravers ? angle : bout);
        poignee(prise.clone().sub(demi), deTravers ? angle : bout);
      });
    }
  }

  // WHY: à la machine à élévations, la charge appuie sur l'extérieur du bras, près du coude. Le levier
  // tourne derrière l'épaule et passe au large ; la main tient une poignée mais ne porte rien.
  private articulerAuxCoudes([x, y, z]: Triplet): void {
    for (const cote of COTES) {
      const signe = cote === 'G' ? 1 : -1;
      const pivot = new Vector3(x * signe, y, z);
      const levier = this.tige(0.022, this.matieres.fonte);
      const axe = this.tige(0.016, this.matieres.fonte);
      const coussin = this.tige(RAYON_DU_COUSSIN, this.matieres.cuir);
      const renvoi = this.tige(0.012, this.matieres.fonte);
      const poignee = this.tige(0.0165, this.matieres.acier);
      this.suivis.push(({ mains, os }) => {
        const coude = os.get(`avantHaut${cote}`)!.position;
        const { x: dx, y: dy } = coude.clone().sub(os.get(`brasHaut${cote}`)!.position);
        const dehors = new Vector3(-dy * signe, dx * signe, 0).normalize();
        const lieu = coude.clone().addScaledVector(dehors, HORS_DU_COUDE);
        const auPivot = lieu.clone().setZ(z);
        const { prise, axe: pouce } = mains[cote];
        const devant = lieu.clone().setZ(prise.z);
        levier(pivot, auPivot);
        axe(auPivot, devant);
        coussin(lieu.clone().setZ(coude.z - 0.03), lieu.clone().setZ(coude.z + 0.15));
        renvoi(devant, prise);
        poignee(
          prise.clone().addScaledVector(pouce, -DEMI_POIGNEE),
          prise.clone().addScaledVector(pouce, DEMI_POIGNEE),
        );
      });
    }
  }

  // WHY: une poulie n'a qu'un câble. Il s'arrête à un mousqueton, et c'est l'accessoire (corde,
  // étrier en V, triangle ou barre) qui rejoint les deux mains.
  // WHY: au tirage assis, la poulie est au-dessus des mains et la colonne derrière les genoux de l'athlète,
  // hors de ses jambes : une potence relie l'une à l'autre.
  private dresserLaColonne(ancre: Vector3, potence = 0): void {
    const pied = ancre
      .clone()
      .setZ(ancre.z + Math.sign(ancre.z || 1) * (DERRIERE_LA_POULIE + potence));
    this.tige(0.028, this.matieres.fonte)(
      pied.clone().setY(0),
      pied.clone().setY(potence ? ancre.y : HAUTEUR_DE_LA_COLONNE),
    );
    if (potence) this.tige(0.028, this.matieres.fonte)(pied.clone().setY(ancre.y), ancre);
  }

  private atteler(attelage: Attelage, geste: Geste): void {
    const ancre = new Vector3(...(geste.ancre ?? [0, 2.1, 0.8]));
    const cable = this.tige(0.006, this.matieres.acier);
    const mousqueton = this.piece(new SphereGeometry(0.014, 14, 10), this.matieres.acier);
    const socle = this.piece(new BoxGeometry(0.1, 0.13, 0.1), this.matieres.fonte);
    socle.position.copy(ancre);
    if (!geste.sansColonne) this.dresserLaColonne(ancre, geste.potence);
    const suivre = {
      corde: () => this.nouerLaCorde(),
      etrier: () => this.poserLEtrier(),
      triangle: () => this.poserLeTriangle(),
      poignees: () => this.suspendreLesPoignees(),
      barre: () => this.poserLaBarreDeTirage(),
    }[attelage]();
    this.suivis.push(({ mains }) => {
      const milieu = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
      const versLAncre = ancre.clone().sub(milieu).normalize();
      const noeud = suivre(mains, milieu, versLAncre);
      mousqueton.position.copy(noeud);
      cable(ancre, noeud);
    });
  }

  private nouerLaCorde(): Accessoire {
    const brins = COTES.map(() => this.tige(0.0125, this.matieres.toile));
    const poignees = COTES.map(() => this.tige(0.0135, this.matieres.toile));
    const boules = COTES.map(() =>
      this.piece(new SphereGeometry(0.024, 20, 14), this.matieres.cuir),
    );
    return (mains, milieu, versLAncre) => {
      const ecart = mains.G.prise.distanceTo(mains.D.prise) / 2;
      const noeud = milieu.addScaledVector(
        versLAncre,
        Math.sqrt(Math.max(0.01, BRIN_DE_CORDE ** 2 - ecart ** 2)),
      );
      COTES.forEach((cote, rang) => {
        const { prise, axe } = mains[cote];
        const demi = axe.clone().multiplyScalar(DEMI_POIGNEE * 0.8);
        if (demi.dot(noeud.clone().sub(prise)) < 0) demi.negate();
        const [dessus, dessous] = [prise.clone().add(demi), prise.clone().sub(demi)];
        brins[rang](noeud, dessus);
        poignees[rang](dessus, dessous);
        boules[rang].position.copy(dessous);
      });
      return noeud;
    };
  }

  private poserLEtrier(): Accessoire {
    const branches = COTES.map(() => this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier));
    return (mains, milieu, versLAncre) => {
      const { prise, axe } = mains.G;
      const montee =
        (Math.abs(prise.x) * Math.hypot(axe.y, axe.z)) / Math.max(0.3, Math.abs(axe.x));
      const noeud = milieu.addScaledVector(versLAncre, montee);
      COTES.forEach((cote, rang) => {
        const versLeBout = mains[cote].prise.clone().sub(noeud).setLength(DEMI_POIGNEE);
        branches[rang](noeud, mains[cote].prise.clone().add(versLeBout));
      });
      return noeud;
    };
  }

  private poserLeTriangle(): Accessoire {
    const poignees = COTES.map(() => this.fabriquerUnePoigneeFermee());
    return (mains, milieu, versLAncre) => {
      const noeud = milieu.addScaledVector(versLAncre, HAUTEUR_DU_TRIANGLE);
      COTES.forEach((cote, rang) => poignees[rang](mains[cote], noeud));
      return noeud;
    };
  }

  // WHY: une barre à prise neutre est un cadre : deux rails, l'un contre la poitrine, l'autre devant, et les
  // poignées entre eux. Un rail placé au-dessus des mains les ferait finir trop bas, coudes derrière le dos.
  private suspendreLesPoignees(): Accessoire {
    const poignees = COTES.map(() => this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier));
    const rails = [1, -1].map(() => this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier));
    const traverse = this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier);
    return (mains, milieu, versLAncre) => {
      const boutDe = (cote: Cote, sens: number) =>
        mains[cote].prise.clone().addScaledVector(mains[cote].axe, sens * DEMI_POIGNEE);
      COTES.forEach((cote, rang) => poignees[rang](boutDe(cote, 1), boutDe(cote, -1)));
      const milieux = [1, -1].map((sens, rang) => {
        rails[rang](boutDe('G', sens), boutDe('D', sens));
        return boutDe('G', sens).add(boutDe('D', sens)).divideScalar(2);
      });
      traverse(milieux[0], milieux[1]);
      return milieu.addScaledVector(versLAncre, HAUTEUR_DE_L_ATTACHE);
    };
  }

  private fabriquerUnePoigneeFermee(): (main: MainPosee, attache: Vector3) => void {
    const poignee = this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier);
    const montants = [1, -1].map(() => this.tige(0.008, this.matieres.acier));
    return ({ prise, axe }, attache) => {
      const bouts = [1, -1].map((sens) => prise.clone().addScaledVector(axe, sens * DEMI_POIGNEE));
      poignee(bouts[0], bouts[1]);
      montants.forEach((montant, rang) => montant(attache, bouts[rang]));
    };
  }

  private poserLaBarreDeTirage(): Accessoire {
    const barre = this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier);
    return ({ G, D }, milieu, versLAncre) => {
      const debord = G.prise.clone().sub(D.prise).setLength(DEBORD_DE_LA_BARRE);
      barre(D.prise.clone().sub(debord), G.prise.clone().add(debord));
      return milieu.addScaledVector(versLAncre, HAUTEUR_DE_L_ATTACHE);
    };
  }

  private relier(charge: Charge, porte: Porte, geste: Geste): void {
    const [x, y, z]: Triplet =
      charge === 'elastique' && geste.sousLesPieds
        ? [0.13, 0.03, 0]
        : (geste.ancre ?? [0, 2.1, 0.8]);
    const unique = geste.ancreUnique ?? false;
    const elastique = charge === 'elastique';
    const parCable = charge === 'poulie';
    const matiere = elastique
      ? this.matieres.caoutchouc
      : parCable
        ? this.matieres.acier
        : this.matieres.toile;
    const liens = COTES.map(() => this.tige(parCable ? 0.006 : 0.009, matiere));
    const anneaux =
      charge === 'anneaux'
        ? COTES.map(() => this.piece(new TorusGeometry(0.105, 0.015, 12, 40), this.matieres.toile))
        : null;
    const poignees = COTES.map(() => this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier));
    const socle = this.piece(new BoxGeometry(0.1, 0.13, 0.1), this.matieres.fonte);
    socle.position.set(0, y, z);
    socle.visible = y > 0.05;
    if (unique) socle.position.x = x;
    else if (Math.abs(x) > 0.3) {
      const second = this.piece(new BoxGeometry(0.1, 0.13, 0.1), this.matieres.fonte);
      socle.position.x = x;
      second.position.set(-x, y, z);
    }
    const colonnes = unique ? [x] : Math.abs(x) > 0.3 ? [x, -x] : [0];
    if (charge === 'poulie' && !geste.sansColonne) {
      for (const colonne of colonnes) {
        this.dresserLaColonne(new Vector3(colonne, y, z), geste.potence);
      }
    }
    const barreCommune =
      porte === 'jointes' ? null : this.tige(RAYON_DE_LA_POIGNEE, this.matieres.acier);
    this.suivis.push(({ mains }) => {
      const ensemble =
        !elastique &&
        Math.abs(x) <= 0.3 &&
        Math.abs(mains.G.axe.x) > 0.7 &&
        !COTES.some((cote) => !mains[cote].tient);
      COTES.forEach((cote, rang) => {
        const { prise, axe, tient } = mains[cote];
        const signe = cote === 'G' ? 1 : -1;
        if (!tient) {
          liens[rang](prise, prise);
          poignees[rang](prise, prise);
          return;
        }
        const depart = new Vector3(unique ? x : x * signe, y, z);
        if (anneaux) {
          const anneau = anneaux[rang];
          anneau.quaternion.setFromUnitVectors(DROITE, axe.clone().setY(0).normalize());
          anneau.position.copy(prise).add(new Vector3(0, 0.105, 0));
          liens[rang](depart, prise.clone().add(new Vector3(0, 0.21, 0)));
          poignees[rang](prise, prise);
          return;
        }
        liens[rang](depart, prise);
        poignees[rang](
          prise.clone().addScaledVector(axe, -0.065),
          prise.clone().addScaledVector(axe, 0.065),
        );
      });
      if (barreCommune) {
        const debord = mains.G.prise.clone().sub(mains.D.prise).setLength(0.06);
        barreCommune(
          ensemble ? mains.D.prise.clone().sub(debord) : mains.D.prise,
          ensemble ? mains.G.prise.clone().add(debord) : mains.D.prise,
        );
      }
    });
  }

  private lieuDe(lieu: Lieu, corps: CorpsPose): Vector3 {
    if (Array.isArray(lieu)) return new Vector3(...lieu);
    const { os, mains, chevilles, objet } = corps;
    const milieu = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5);
    const { os: nom, ecart = [0, 0, 0], tourne, auSol } = lieu;
    const reperes: Record<string, () => Vector3> = {
      mains: () => milieu(mains.G.prise, mains.D.prise),
      mainG: () => mains.G.prise.clone(),
      mainD: () => mains.D.prise.clone(),
      chevilles: () => milieu(chevilles.G, chevilles.D),
      objet: () => objet.clone(),
    };
    const point = reperes[nom]?.() ?? os.get(nom)!.position.clone();
    const decalage = new Vector3(...ecart);
    if (tourne) decalage.applyQuaternion(this.orientationDe(lieu, corps));
    point.add(decalage);
    return auSol ? point.setY(0) : point;
  }

  private orientationDe({ os: nom }: Attache, { os, mains, bascule }: CorpsPose): Quaternion {
    if (nom === 'objet') return bascule;
    if (nom === 'mainG' || nom === 'mainD') return mains[nom === 'mainG' ? 'G' : 'D'].orientation;
    return os.get(nom === 'chevilles' ? 'piedG' : nom)?.rotation ?? new Quaternion();
  }

  private installer(decor: Decor): void {
    switch (decor.type) {
      case 'boule': {
        const boule = this.piece(
          new SphereGeometry(decor.rayon, 36, 26),
          this.matieres[decor.matiere ?? 'caoutchouc'],
        );
        this.suivis.push((corps) => boule.position.copy(this.lieuDe(decor.lieu, corps)));
        break;
      }
      case 'cone': {
        const { hauteur } = decor;
        const [x, , z] = decor.lieu;
        const cone = this.piece(
          new CylinderGeometry(hauteur * 0.09, hauteur * 0.42, hauteur, 32),
          this.matieres.cuir,
        );
        cone.position.set(x, decor.lieu[1] + hauteur / 2, z);
        break;
      }
      case 'tige': {
        const tige = this.tige(decor.rayon, this.matieres[decor.matiere ?? 'acier']);
        this.suivis.push((corps) =>
          tige(this.lieuDe(decor.de, corps), this.lieuDe(decor.a, corps)),
        );
        break;
      }
      case 'boucle':
        this.boucler(decor.autour, decor.hauteur, decor.rayon);
        break;
      case 'banc':
        this.poserUnBanc(decor.de, decor.a, decor.largeur ?? 0.3, decor.dossier ?? false);
        if (decor.contre === 'poitrine') this.porterLeCoussin(decor.de, decor.a);
        if (decor.contre === 'dos') this.porterLeDossier(decor.de, decor.a);
        break;
      case 'barreFixe': {
        const demi = (decor.largeur ?? 1.5) / 2;
        const lieu = (cote: number, y: number) => new Vector3(cote * demi, y, decor.z);
        this.tige(RAYON_DE_LA_BARRE_FIXE, this.matieres.acier)(
          lieu(-1, decor.hauteur),
          lieu(1, decor.hauteur),
        );
        for (const x of decor.poignees ? [-decor.poignees, decor.poignees] : []) {
          this.tige(RAYON_DE_LA_BARRE_FIXE, this.matieres.acier)(
            new Vector3(x, decor.hauteur, decor.z - 0.13),
            new Vector3(x, decor.hauteur, decor.z + 0.13),
          );
        }
        for (const cote of [-1, 1]) {
          this.tige(0.03, this.matieres.fonte)(lieu(cote, 0), lieu(cote, decor.hauteur + 0.05));
        }
        break;
      }
      case 'paralleles':
        for (const cote of [-1, 1]) {
          const x = (cote * decor.ecart) / 2;
          const lieu = (y: number, z: number) => new Vector3(x, y, decor.z + z);
          this.tige(0.018, this.matieres.acier)(
            lieu(decor.hauteur, -0.34),
            lieu(decor.hauteur, 0.34),
          );
          for (const z of [-0.3, 0.3])
            this.tige(0.022, this.matieres.fonte)(lieu(0, z), lieu(decor.hauteur, z));
        }
        break;
      case 'caisson': {
        const { lieu, incline = 0, visibleEntre } = decor;
        const demi = decor.taille[1] / 2;
        const caisson = this.piece(
          new BoxGeometry(...decor.taille),
          this.matieres[decor.matiere ?? 'fonte'],
        );
        const penche = tournerAutourDeX(incline);
        this.suivis.push((corps) => {
          caisson.position.copy(this.lieuDe(lieu, corps));
          caisson.quaternion.copy(penche);
          if (visibleEntre) {
            const { y } = caisson.position;
            caisson.visible = y - demi >= visibleEntre[0] && y + demi <= visibleEntre[1];
          }
          if (!Array.isArray(lieu) && lieu.tourne) {
            caisson.quaternion.premultiply(this.orientationDe(lieu, corps));
          }
        });
        break;
      }
      case 'boudin': {
        const surLesCuisses = decor.membre === 'cuisses';
        const longueur = surLesCuisses ? 0.52 : 0.36;
        const boudin = this.rouler(
          this.piece(new CapsuleGeometry(RAYON_DU_BOUDIN, longueur, 8, 20), this.matieres.cuir),
          0,
        );
        const devant = surLesCuisses ? this.contreLesCuisses() : decor.devant;
        this.suivis.push((corps) => this.caler(boudin, corps, decor.membre, devant));
        if (surLesCuisses) this.porterDevantLesGenoux(() => boudin.position);
        break;
      }
      case 'plateau': {
        const plateau = this.piece(new BoxGeometry(...PLATEAU), this.matieres.fonte);
        plateau.rotation.x = decor.incline;
        this.suivis.push(({ os }) => {
          const pied = os.get('orteilsG')!;
          if (decor.fixe) {
            const versLeDehors = new Vector3(0, -SOUS_LA_VOUTE, PLATEAU[2] / 2).applyQuaternion(
              plateau.quaternion,
            );
            plateau.position.copy(pied.position).add(versLeDehors).setX(0);
            return;
          }
          const droit = sansTravers(pied.rotation);
          const versLaSemelle = new Vector3(0, -PLATEAU[2] / 2, -SOUS_LA_VOUTE).applyQuaternion(
            droit,
          );
          plateau.position.copy(pied.position).add(versLaSemelle).setX(0);
          plateau.quaternion
            .copy(droit)
            .multiply(new Quaternion().setFromAxisAngle(DROITE, Math.PI / 2));
        });
        break;
      }
      case 'chariot': {
        const dossier = this.piece(new BoxGeometry(0.4, 0.8, 0.07), this.matieres.cuir);
        this.suivis.push(({ os }) => {
          const { position, rotation } = os.get('bassin')!;
          dossier.position.set(0, 0.24, -0.2).applyQuaternion(rotation).add(position);
          dossier.quaternion.copy(rotation);
        });
        for (const cote of COTES) {
          const attache = this.epauliere(cote);
          this.suivis.push((corps) => attache(corps, new Vector3(0, 0, -0.2)));
        }
        break;
      }
      case 'epaulieres': {
        const colonne = -0.5;
        for (const cote of COTES) {
          const x = cote === 'G' ? 0.15 : -0.15;
          this.tige(0.028, this.matieres.fonte)(
            new Vector3(x, 0, colonne),
            new Vector3(x, 1.95, colonne),
          );
          const attache = this.epauliere(cote);
          this.suivis.push((corps) => attache(corps, new Vector3(0, 0, colonne)));
        }
        break;
      }
      case 'assistance': {
        const haut = this.tige(0.011, this.matieres.caoutchouc);
        const bas = this.tige(0.011, this.matieres.caoutchouc);
        const barre = new Vector3(0, decor.hauteur, 0.03);
        this.suivis.push(({ os }) => {
          const { position, rotation } = os.get('thorax')!;
          const devant = new Vector3(0, 0.02, 0.2).applyQuaternion(rotation).add(position);
          const genoux = os.get('jambeG')!.position.clone().add(os.get('jambeD')!.position);
          genoux.multiplyScalar(0.5).add(new Vector3(0, -0.06, 0.02));
          haut(barre, devant);
          bas(devant, genoux);
        });
        break;
      }
      case 'volant': {
        const volant = this.volant(decor.rayon, decor.jante ?? false);
        volant.position.set(...decor.lieu);
        this.suivis.push(({ bascule }) => {
          const tour = (decor.rapport ?? 1) * angleAutourDeX(bascule);
          volant.quaternion.setFromAxisAngle(DROITE, tour);
        });
        break;
      }
      case 'vagues':
        this.faireOnduler(new Vector3(...decor.ancre), decor.hauteur);
        break;
      case 'cordeASauter': {
        const corde = this.corde(0.0075, this.matieres.caoutchouc);
        const poignees = COTES.map(() => this.tige(0.0135, this.matieres.cuir));
        this.suivis.push(({ mains, bascule }) => {
          COTES.forEach((cote, rang) => {
            const { prise, axe } = mains[cote];
            const demi = axe.clone().multiplyScalar(DEMI_POIGNEE_DE_CORDE);
            poignees[rang](prise.clone().sub(demi), prise.clone().add(demi));
          });
          corde(tourDeCorde(mains, bascule, decor.rayon));
        });
        break;
      }
      case 'eau': {
        const [large, long] = BASSIN_DE_NAGE;
        const volume = this.piece(new BoxGeometry(large, decor.hauteur, long), this.matieres.eau);
        volume.position.y = decor.hauteur / 2;
        volume.castShadow = false;
        volume.renderOrder = 2;
        break;
      }
      case 'roue': {
        const roue = this.rouler(
          this.piece(new CylinderGeometry(0.095, 0.095, 0.05, 32), this.matieres.fonte),
          0,
        );
        const axe = this.tige(0.014, this.matieres.acier);
        this.suivis.push(({ mains }) => {
          roue.position.copy(mains.G.prise).add(mains.D.prise).multiplyScalar(0.5);
          axe(mains.G.prise, mains.D.prise);
        });
      }
    }
  }

  // WHY: une vague part de la main et court jusqu'à l'ancre en s'éteignant. La main gauche et la droite
  // battent en opposition ; la corde répète, avec retard, ce que chacune vient de faire.
  private faireOnduler(ancre: Vector3, hauteur: number): void {
    const cordes = COTES.map(() => this.corde(0.019, this.matieres.toile));
    this.suivis.push(({ mains, bascule }) => {
      COTES.forEach((cote, rang) => {
        const { prise } = mains[cote];
        const fin = ancre.clone().setX(rang ? -ancre.x : ancre.x);
        const phase = angleAutourDeX(bascule) + (rang ? Math.PI : 0);
        const milieu = prise.y - hauteur * Math.cos(phase);
        cordes[rang](
          Array.from({ length: MAILLONS + 1 }, (_, maillon) => {
            const part = maillon / MAILLONS;
            const vague = Math.cos(phase - ONDES_SUR_LA_CORDE * part);
            const repos = fin.y + (milieu - fin.y) * (1 - part) ** 2.6;
            const point = prise.clone().lerp(fin, part);
            return point.setY(
              Math.max(0.02, repos + hauteur * vague * (1 - part) ** 0.55 * (1 - 0.35 * part)),
            );
          }),
        );
      });
    });
  }

  // WHY: une bande passée autour des deux jambes est une boucle : elle épouse le bord extérieur de
  // chacune et se tend droite entre les deux, devant comme derrière.
  private boucler(membre: 'cuisseBas' | 'jambe', hauteur: number, rayon: number): void {
    const epaisseur = 0.011;
    const arcs = COTES.map(() =>
      this.piece(new TorusGeometry(rayon, epaisseur, 10, 26, Math.PI), this.matieres.caoutchouc),
    );
    const brins = [1, -1].map(() => this.tige(epaisseur, this.matieres.caoutchouc));
    this.suivis.push(({ os }) => {
      const [gauche, droite] = COTES.map((cote) => {
        const { position, rotation } = os.get(`${membre}${cote}`)!;
        const axe = HAUT.clone().applyQuaternion(rotation);
        return { axe, centre: position.clone().addScaledVector(axe, hauteur) };
      });
      const travers = gauche.centre.clone().sub(droite.centre).normalize();
      const long = gauche.axe.clone().add(droite.axe);
      long.addScaledVector(travers, -long.dot(travers)).normalize();
      const avant = travers.clone().cross(long);
      arcs.forEach((arc, rang) => {
        const dehors = travers.clone().multiplyScalar(rang ? -1 : 1);
        const vers = avant.clone().multiplyScalar(rang ? -1 : 1);
        arc.position.copy((rang ? droite : gauche).centre);
        arc.quaternion.setFromRotationMatrix(
          new Matrix4().makeBasis(vers, dehors, vers.clone().cross(dehors)),
        );
      });
      brins.forEach((brin, rang) => {
        const bord = avant.clone().multiplyScalar(rang ? -rayon : rayon);
        brin(gauche.centre.clone().add(bord), droite.centre.clone().add(bord));
      });
    });
  }

  // WHY: le boudin bloque les cuisses, il ne flotte pas au-dessus. Deux statues n'ont pas la même épaisseur de
  // cuisse : il se règle sur le relief de chacune.
  private contreLesCuisses(): number {
    const { bas, pas, z } = this.squelette.contours!.cuisse;
    const lieu = SUR_LE_BAS_DES_CUISSES * this.squelette.longueur('hanche', 'genou');
    return z[Math.round((lieu - bas) / pas)] + RAYON_DU_BOUDIN - BOUDIN_ENFONCE;
  }

  private caler(boudin: Mesh, corps: CorpsPose, membre: string, devant: number): void {
    const [haut, bas, part] = {
      chevilles: ['jambeG', 'piedG', 0.9],
      cuisses: ['cuisseHautG', 'jambeG', SUR_LE_BAS_DES_CUISSES],
      genoux: ['cuisseBasG', 'jambeG', 0.95],
    }[membre] as [string, string, number];
    const a = corps.os.get(haut)!;
    const b = corps.os.get(bas)!;
    boudin.position
      .copy(a.position)
      .lerp(b.position, part)
      .add(new Vector3(0, 0, devant).applyQuaternion(a.rotation))
      .setX(0);
  }

  // WHY: un coussin de poitrine droit est porté par un mât, devant les genoux de l'athlète assis. Penché, il
  // l'est par deux montants : la barre passe entre eux.
  private porterLeCoussin(de: Triplet, a: Triplet): void {
    const [bas, haut] = [new Vector3(...de), new Vector3(...a)];
    if (haut.clone().sub(bas).normalize().y > PRESQUE_DROIT) {
      const milieu = bas.lerp(haut, 0.5);
      this.porterDevantLesGenoux(() => milieu);
      return;
    }
    for (const x of [-ECART_DES_MONTANTS, ECART_DES_MONTANTS]) {
      const tete = bas.clone().setX(x);
      this.tige(0.02, this.matieres.fonte)(tete, tete.clone().setY(0));
    }
  }

  private porterLeDossier(de: Triplet, a: Triplet): void {
    const milieu = new Vector3(...de).lerp(new Vector3(...a), 0.5);
    const tete = milieu.clone().setZ(milieu.z - DERRIERE_LE_DOSSIER);
    this.tige(0.02, this.matieres.fonte)(milieu, tete);
    this.tige(0.028, this.matieres.fonte)(tete, tete.clone().setY(0));
  }

  private porterDevantLesGenoux(piece: (corps: CorpsPose) => Vector3): void {
    const bras = this.tige(0.02, this.matieres.fonte);
    const mat = this.tige(0.028, this.matieres.fonte);
    this.suivis.push((corps) => {
      const lieu = piece(corps);
      const tete = lieu.clone().setZ(DEVANT_LES_GENOUX);
      bras(lieu, tete);
      mat(tete, tete.clone().setY(0));
    });
  }

  private poserUnBanc(de: Triplet, a: Triplet, largeur: number, dossier: boolean): void {
    const debut = new Vector3(...de);
    const axe = new Vector3(...a).sub(debut);
    const longueur = axe.length();
    const assise = this.piece(
      new BoxGeometry(largeur, HAUTEUR_DE_LA_SELLERIE, longueur),
      this.matieres.cuir,
    );
    assise.position.copy(debut).addScaledVector(axe, 0.5);
    assise.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), axe.clone().normalize());
    if (dossier) return;
    const travers = new Vector3(axe.z, 0, -axe.x).setLength(largeur / 1.6);
    for (const part of [0.12, 0.88]) {
      const haut = debut.clone().addScaledVector(axe, part);
      this.tige(0.026, this.matieres.fonte)(haut, haut.clone().setY(0));
      const pied = haut.clone().setY(0.022);
      this.tige(0.022, this.matieres.fonte)(pied.clone().sub(travers), pied.clone().add(travers));
    }
  }
}
