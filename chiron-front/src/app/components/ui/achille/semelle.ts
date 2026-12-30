const TRANCHE = 0.0008;
const COTE_MAX = 0.009;
const PAS_DE_LA_PENTE = 0.0015;
const PLAGE_UNIE_DE_LA_CARTE = 262;
const RAYON_DU_LISSAGE = 0.009;
const ATTACHES_PAR_POINT = 4;
const OCTETS_PAR_CORRECTIF = 6;

const BOMBE = { hauteur: 0.0045, bord: 0.009 };
const VOUTE = { hauteur: 0.015, z: 0.004, longueur: 0.042, bord: 0.012, largeur: 0.05 };
const COU_DE_PIED = {
  pied: [0.025, 0.1],
  tibia: [0.055, 0.2],
  pente: 0.33,
  zDeLaCheville: -0.027,
};
const GENOU = { bas: 0.3, haut: 0.46 };
const ARRONDI = { hauteur: 0.022, talon: 0.011, avant: 0.004, zDuTalon: -0.03, zDeLAvant: 0.05 };
const COUSSINET = { hauteur: 0.002, z: 0.095, longueur: 0.022 };

export interface Moitie {
  position: Float32Array;
  normale: Int8Array;
  carte: Uint16Array;
  os: Uint8Array;
  poids: Uint8Array;
  muscles: Uint8Array;
  forces: Uint8Array;
  matiere: Uint8Array;
  ombre: Uint8Array;
  region: Uint8Array;
  faces: Uint16Array;
  champs: Int8Array;
}

export interface OsDuPied {
  pied: number;
  orteils: number;
  cheville: number;
  tibia: number;
  zDesOrteils: number;
}

interface Point {
  x: number;
  z: number;
}
type Segment = [Point, Point];

const cle = ({ x, z }: Point) => `${Math.round(x * 1e5)},${Math.round(z * 1e5)}`;
const cleDuSegment = (a: Point, b: Point) => [cle(a), cle(b)].sort().join('|');
const cloche = (ecart: number) => Math.exp(-ecart * ecart);

function ecartAuSegment({ x, z }: Point, [a, b]: Segment): number {
  const [ux, uz] = [b.x - a.x, b.z - a.z];
  const carre = ux * ux + uz * uz;
  const part = carre ? ((x - a.x) * ux + (z - a.z) * uz) / carre : 0;
  const t = Math.min(1, Math.max(0, part));
  return Math.hypot(x - a.x - ux * t, z - a.z - uz * t);
}

class Maille {
  readonly points: Point[] = [];
  readonly faces: number[] = [];
  readonly contour: Segment[];
  private readonly rangs = new Map<string, number>();

  constructor(triangles: Point[][]) {
    const aretes = new Map<string, { arete: Segment; vues: number }>();
    for (const triangle of triangles) {
      triangle.forEach((a, i) => {
        const b = triangle[(i + 1) % 3];
        const connue = aretes.get(cleDuSegment(a, b));
        if (connue) connue.vues++;
        else aretes.set(cleDuSegment(a, b), { arete: [a, b], vues: 1 });
      });
    }
    this.contour = [...aretes.values()].filter(({ vues }) => vues === 1).map(({ arete }) => arete);
    triangles.forEach(([a, b, c]) => this.decouper(a, b, c));
  }

  // WHY: un triangle ne se coupe que sur son plus long côté, et seulement si ce côté dépasse la limite.
  // Son voisin, qui partage ce côté, le coupe donc au même milieu : la maille reste sans fente.
  private decouper(a: Point, b: Point, c: Point): void {
    const longueurs = [
      [a, b],
      [b, c],
      [c, a],
    ].map(([p, q]) => Math.hypot(p.x - q.x, p.z - q.z));
    const plusLong = Math.max(...longueurs);
    if (plusLong <= COTE_MAX) {
      this.faces.push(this.rang(a), this.rang(b), this.rang(c));
      return;
    }
    const debut = longueurs.indexOf(plusLong);
    const [p, q, r] = [a, b, c, a, b].slice(debut, debut + 3);
    const milieu = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
    this.decouper(p, milieu, r);
    this.decouper(milieu, q, r);
  }

  private rang(point: Point): number {
    const nom = cle(point);
    const connu = this.rangs.get(nom);
    if (connu !== undefined) return connu;
    this.rangs.set(nom, this.points.length);
    return this.points.push(point) - 1;
  }
}

function relief(point: Point, contour: Segment[], bordInterieur: number): number {
  const bord = Math.min(...contour.map((segment) => ecartAuSegment(point, segment)));
  const dansLeBord = Math.min(1, bord / BOMBE.bord);
  const bombe = BOMBE.hauteur * Math.sqrt(1 - (1 - dansLeBord) ** 2);
  const voute =
    VOUTE.hauteur *
    cloche((point.z - VOUTE.z) / VOUTE.longueur) *
    cloche((Math.abs(point.x) - bordInterieur) / VOUTE.largeur) *
    Math.min(1, bord / VOUTE.bord);
  const coussinet =
    COUSSINET.hauteur * cloche((point.z - COUSSINET.z) / COUSSINET.longueur) * dansLeBord;
  return voute - bombe - coussinet;
}

const adouci = (bas: number, haut: number, valeur: number) => {
  const t = Math.min(1, Math.max(0, (valeur - bas) / (haut - bas)));
  return t * t * (3 - 2 * t);
};

// WHY: un pied ne plie qu'à la cheville et à la base des orteils. Le corps d'origine partageait le talon
// et le mollet entre le tibia et la cheville, puis rattrapait l'écart, jusqu'à cinq centimètres, par des
// corrections arrondies : la semelle en sortait froissée. Sous la cheville, la peau suit donc le pied ;
// au-dessus, elle suit le tibia ; entre les deux, l'os intermédiaire qui ne tourne que de moitié.
export function solidifierLePied(
  moitie: Moitie,
  { pied, orteils, cheville, tibia, zDesOrteils }: OsDuPied,
) {
  const { position, os, poids, champs } = moitie;
  const sommets = moitie.region.length;
  const composantes = champs.length / (sommets * OCTETS_PAR_CORRECTIF);
  for (let sommet = 0; sommet < sommets; sommet++) {
    const [, y, z] = position.subarray(sommet * 3, sommet * 3 + 3);
    if (y > GENOU.haut) continue;

    const hauteur = y - COU_DE_PIED.pente * (z - COU_DE_PIED.zDeLaCheville);
    const auPied = 1 - adouci(COU_DE_PIED.pied[0], COU_DE_PIED.pied[1], hauteur);
    const auTibia = adouci(COU_DE_PIED.tibia[0], COU_DE_PIED.tibia[1], hauteur);
    const auxOrteils = adouci(zDesOrteils - 0.015, zDesOrteils + 0.02, z);
    const parts = new Map([
      [pied, auPied * (1 - auxOrteils)],
      [orteils, auPied * auxOrteils],
      [cheville, Math.max(0, 1 - auPied - auTibia)],
    ]);
    const debut = sommet * ATTACHES_PAR_POINT;
    for (let k = debut; k < debut + ATTACHES_PAR_POINT; k++) {
      const attache = [pied, orteils, cheville].includes(os[k]) ? tibia : os[k];
      parts.set(attache, (parts.get(attache) ?? 0) + auTibia * (poids[k] / 255));
    }
    const fortes = [...parts].sort(([, a], [, b]) => b - a).slice(0, ATTACHES_PAR_POINT);
    const total = fortes.reduce((somme, [, part]) => somme + part, 0);
    fortes.forEach(([rang, part], k) => {
      os[debut + k] = rang;
      poids[debut + k] = Math.round((part / total) * 255);
    });

    const reste = adouci(GENOU.bas, GENOU.haut, y);
    for (let k = 0; k < composantes; k++) {
      const correctif = (k * sommets + sommet) * OCTETS_PAR_CORRECTIF;
      for (let i = correctif; i < correctif + OCTETS_PAR_CORRECTIF; i++) champs[i] *= reste;
    }
  }
}

function agrandir<T extends Int8Array | Uint8Array | Uint16Array | Float32Array>(
  source: T,
  sommets: number,
  ajout: number,
  valeur = 0,
): T {
  const largeur = source.length / sommets;
  const Type = source.constructor as new (taille: number) => T;
  const resultat = new Type(source.length + ajout * largeur);
  resultat.set(source);
  resultat.fill(valeur, source.length);
  return resultat;
}

function prolonger(moitie: Moitie, ajout: number): Moitie {
  const sommets = moitie.region.length;
  const { champs } = moitie;
  const parComposante = sommets * OCTETS_PAR_CORRECTIF;
  const composantes = champs.length / parComposante;
  const parComposanteAgrandie = (sommets + ajout) * OCTETS_PAR_CORRECTIF;
  const champsAgrandis = new Int8Array(composantes * parComposanteAgrandie);
  for (let k = 0; k < composantes; k++) {
    champsAgrandis.set(
      champs.subarray(k * parComposante, (k + 1) * parComposante),
      k * parComposanteAgrandie,
    );
  }
  const REGION_DU_BAS = 2;
  return {
    position: agrandir(moitie.position, sommets, ajout),
    normale: agrandir(moitie.normale, sommets, ajout),
    carte: agrandir(moitie.carte, sommets, ajout, PLAGE_UNIE_DE_LA_CARTE),
    os: agrandir(moitie.os, sommets, ajout),
    poids: agrandir(moitie.poids, sommets, ajout),
    muscles: agrandir(moitie.muscles, sommets, ajout),
    forces: agrandir(moitie.forces, sommets, ajout),
    matiere: agrandir(moitie.matiere, sommets, ajout),
    ombre: agrandir(moitie.ombre, sommets, ajout, 255),
    region: agrandir(moitie.region, sommets, ajout, REGION_DU_BAS),
    faces: moitie.faces,
    champs: champsAgrandis,
  };
}

// WHY: la coupe a laissé une arête vive tout autour du pied, très visible au talon quand la pointe est
// tendue. Le bas des flancs rentre donc un peu, comme la chair d'un vrai talon.
function arrondirLesBords({ position, normale }: Moitie, sol: number): void {
  const flanc: { x: number; z: number; dehors: [number, number] }[] = [];
  const aRentrer: number[] = [];
  for (let sommet = 0; sommet * 3 < position.length; sommet++) {
    const hauteur = position[sommet * 3 + 1] - sol;
    if (hauteur > ARRONDI.hauteur) continue;
    aRentrer.push(sommet);
    const [nx, nz] = [normale[sommet * 3], normale[sommet * 3 + 2]];
    const plat = Math.hypot(nx, nz);
    if (plat > 95) {
      flanc.push({
        x: position[sommet * 3],
        z: position[sommet * 3 + 2],
        dehors: [nx / plat, nz / plat],
      });
    }
  }
  const poses = aRentrer.map((sommet) => {
    const [x, y, z] = position.subarray(sommet * 3, sommet * 3 + 3);
    const dehors = [0, 0];
    for (const voisin of flanc) {
      const part = cloche(Math.hypot(voisin.x - x, voisin.z - z) / RAYON_DU_LISSAGE);
      dehors[0] += voisin.dehors[0] * part;
      dehors[1] += voisin.dehors[1] * part;
    }
    const longueur = Math.hypot(dehors[0], dehors[1]) || 1;
    const descente = 1 - (y - sol) / ARRONDI.hauteur;
    const retrait =
      ARRONDI.talon +
      (ARRONDI.avant - ARRONDI.talon) * adouci(ARRONDI.zDuTalon, ARRONDI.zDeLAvant, z);
    return {
      sommet,
      dehors: dehors.map((valeur) => valeur / longueur),
      retrait: retrait * (1 - Math.sqrt(1 - Math.min(1, descente) ** 2)),
      penche: descente ** 2 * 0.9,
    };
  });
  for (const { sommet, dehors, retrait, penche } of poses) {
    position[sommet * 3] -= dehors[0] * retrait;
    position[sommet * 3 + 2] -= dehors[1] * retrait;
    const [nx, ny, nz] = normale.subarray(sommet * 3, sommet * 3 + 3);
    const cible = [dehors[0] * Math.cos(penche), -Math.sin(penche), dehors[1] * Math.cos(penche)];
    const melange = [nx, ny, nz].map((n, axe) => (n / 127) * (1 - penche) + cible[axe] * penche);
    const unite = 127 / (Math.hypot(...melange) || 1);
    normale.set(
      melange.map((valeur) => valeur * unite),
      sommet * 3,
    );
  }
}

function separerLaTranche({ position, faces }: Moitie, sol: number) {
  const gardees: number[] = [];
  const tranche: Point[][] = [];
  for (let i = 0; i < faces.length; i += 3) {
    const triangle = Array.from(faces.subarray(i, i + 3));
    if (triangle.some((sommet) => position[sommet * 3 + 1] > sol + TRANCHE)) {
      gardees.push(...triangle);
    } else {
      tranche.push(
        triangle.map((sommet) => ({ x: position[sommet * 3], z: position[sommet * 3 + 2] })),
      );
    }
  }
  return { gardees, tranche };
}

function modeler(moitie: Moitie, { points, contour }: Maille, premier: number, sol: number): void {
  const bordInterieur = Math.min(...points.map(({ x }) => Math.abs(x)));
  const pas = PAS_DE_LA_PENTE;
  points.forEach(({ x, z }, rang) => {
    const hauteur = (dx: number, dz: number) =>
      relief({ x: x + dx, z: z + dz }, contour, bordInterieur);
    const penteX = (hauteur(pas, 0) - hauteur(-pas, 0)) / (2 * pas);
    const penteZ = (hauteur(0, pas) - hauteur(0, -pas)) / (2 * pas);
    const unite = 127 / Math.hypot(penteX, 1, penteZ);
    moitie.position.set([x, sol + hauteur(0, 0), z], (premier + rang) * 3);
    moitie.normale.set([penteX * unite, -unite, penteZ * unite], (premier + rang) * 3);
  });
}

// WHY: le corps a été coupé à plat sous le pied, sans un seul point au milieu. Dès qu'un pied quittait
// le sol, on voyait cette tranche se plisser en éventail. Elle laisse la place au dessous d'un vrai
// pied : talon et avant bombés, voûte creusée du côté intérieur.
export function mettreUneSemelle(moitie: Moitie, sol: number, osDuPied: OsDuPied): Moitie {
  const premier = moitie.region.length;
  arrondirLesBords(moitie, sol);
  const { gardees, tranche } = separerLaTranche(moitie, sol);
  const maille = new Maille(tranche);
  const chaussee = prolonger(moitie, maille.points.length);
  modeler(chaussee, maille, premier, sol);
  solidifierLePied(chaussee, osDuPied);
  const dessous = maille.faces.map((rang) => premier + rang);
  return { ...chaussee, faces: Uint16Array.from([...gardees, ...dessous]) };
}
