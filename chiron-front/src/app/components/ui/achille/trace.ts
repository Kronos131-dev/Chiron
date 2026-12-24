import {
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

const COULEUR = 0xffb779;
const RAYON = 0.0065;
const RAYON_DU_REPERE = 0.02;
const PAS = 0.02;
const PLUS_PROCHE = 0.014;

function semer(passages: Vector3[]): Vector3[] {
  const grains: Vector3[] = [];
  let reste = 0;
  passages.forEach((depart, rang) => {
    const arrivee = passages[(rang + 1) % passages.length];
    const longueur = depart.distanceTo(arrivee);
    for (let lieu = reste; lieu < longueur; lieu += PAS) {
      const grain = depart.clone().lerp(arrivee, lieu / longueur);
      if (grains.every((autre) => autre.distanceTo(grain) > PLUS_PROCHE)) grains.push(grain);
    }
    reste = (((reste - longueur) % PAS) + PAS) % PAS;
  });
  return grains;
}

export class Trace {
  readonly groupe = new Group();
  private readonly matiere: MeshBasicMaterial;
  private readonly reperes: Mesh[];

  constructor(passages: Vector3[][], enTransparence: boolean) {
    this.matiere = new MeshBasicMaterial({
      color: COULEUR,
      depthTest: !enTransparence,
      toneMapped: false,
    });
    this.reperes = passages[0].map((_, rang) => {
      const grains = semer(passages.map((points) => points[rang]));
      const chemin = new InstancedMesh(
        new SphereGeometry(RAYON, 10, 8),
        this.matiere,
        grains.length,
      );
      grains.forEach((grain, i) => chemin.setMatrixAt(i, new Matrix4().setPosition(grain)));
      chemin.frustumCulled = false;
      const repere = new Mesh(new SphereGeometry(RAYON_DU_REPERE, 20, 16), this.matiere);
      chemin.renderOrder = repere.renderOrder = 1;
      this.groupe.add(chemin, repere);
      return repere;
    });
  }

  suivre(points: Vector3[]): void {
    this.reperes.forEach((repere, rang) => repere.position.copy(points[rang]));
  }

  liberer(): void {
    this.groupe.children.forEach((enfant) => {
      if (enfant instanceof InstancedMesh) enfant.dispose();
      (enfant as Mesh).geometry.dispose();
    });
    this.matiere.dispose();
  }
}
