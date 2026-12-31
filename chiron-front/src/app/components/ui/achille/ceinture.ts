import { type BufferGeometry, MathUtils, Quaternion, Vector3 } from 'three';

export interface Ceinture {
  bas: number;
  demiLargeur: number;
  demiProfondeur: number;
}

const OR = 2;
const A_LA_TAILLE = { bas: 0.88, haut: 0.99, demiLargeur: 0.3 };
const PENTE_DU_PLI = 0.9;
const CUISSE_QUI_REMONTE = [4, 14];
const LE_SHORT_DESSOUS = 0.012;
const PRES_DE_L_AINE = [0.55, 0.72];
const enLieu = new Vector3();
const versLeBassin = new Quaternion();

// WHY: assis, la cuisse part à l'horizontale et la ceinture la retient. Au fond d'un squat, elle remonte
// contre le ventre et passe devant la ceinture : la retenir la ferait ressortir de la jupe.
export function tenueDeLaCeinture(cuisses: Quaternion[], bassin: Quaternion): number {
  versLeBassin.copy(bassin).invert();
  const montees = cuisses.map((cuisse) => {
    const { y } = enLieu.set(0, -1, 0).applyQuaternion(cuisse).applyQuaternion(versLeBassin);
    return MathUtils.radToDeg(Math.asin(MathUtils.clamp(y, -1, 1)));
  });
  const [debut, fin] = CUISSE_QUI_REMONTE;
  return 1 - MathUtils.smoothstep(Math.max(...montees), debut, fin);
}

interface Bassin {
  position: Vector3;
  rotation: Quaternion;
}

export function mesurerLaCeinture(peau: BufferGeometry): Ceinture | null {
  const { position, matiere } = peau.attributes;
  if (!matiere) return null;
  const ceinture = { bas: Infinity, demiLargeur: 0, demiProfondeur: 0 };
  for (let sommet = 0; sommet < position.count; sommet++) {
    const [x, y, z] = [position.getX(sommet), position.getY(sommet), position.getZ(sommet)];
    const aLaTaille = y > A_LA_TAILLE.bas && y < A_LA_TAILLE.haut;
    if (!aLaTaille || z < 0 || Math.abs(x) > A_LA_TAILLE.demiLargeur) continue;
    if (Math.round(matiere.getX(sommet)) !== OR) continue;
    ceinture.bas = Math.min(ceinture.bas, y);
    ceinture.demiLargeur = Math.max(ceinture.demiLargeur, Math.abs(x));
    ceinture.demiProfondeur = Math.max(ceinture.demiProfondeur, z);
  }
  return ceinture.demiLargeur ? ceinture : null;
}

export function plafondSousLaCeinture(
  { bas, demiLargeur, demiProfondeur }: Ceinture,
  x: number,
  z: number,
): number {
  const autour = Math.hypot(x / demiLargeur, z / demiProfondeur) - 1;
  return bas + PENTE_DU_PLI * Math.max(0, autour) * Math.min(demiLargeur, demiProfondeur);
}

// WHY: assis, une grosse cuisse remonte plus haut que la ceinture. Sur un corps vivant, la chair s'écrase
// dans le pli de l'aine et la ceinture reste dessus. Ni la jupe, ni le short, ni la cuisse ne montent
// donc au-dessus d'un entonnoir qui part du bas de la ceinture et s'ouvre vers les genoux.
export function passerSousLaCeinture(
  point: Vector3,
  ceinture: Ceinture,
  { position, rotation }: Bassin,
  pivot: Vector3,
  tenue: number,
): void {
  versLeBassin.copy(rotation).invert();
  enLieu.copy(point).sub(position).applyQuaternion(versLeBassin).add(pivot);
  const plafond = plafondSousLaCeinture(ceinture, enLieu.x, enLieu.z);
  if (enLieu.y <= plafond) return;
  enLieu.y += (plafond - enLieu.y) * tenue;
  point.copy(enLieu.sub(pivot).applyQuaternion(rotation).add(position));
}

const enGlsl = (valeur: number) => valeur.toFixed(4);

// WHY: jumeau de la fonction ci-dessus, sommet par sommet. Ce qui est cousu sous la ceinture y reste : un
// sommet garde toujours au moins sa hauteur au repos. Loin de l'aine, la cuisse garde sa forme.
export function nuanceurDeLaCeinture(ceinture: Ceinture | null): string {
  if (!ceinture) return 'void passerSousLaCeinture(inout vec3 lieu, float auRepos) {}';
  const { bas, demiLargeur, demiProfondeur } = ceinture;
  return `
uniform mat4 auBassin;
uniform float tenue;
void passerSousLaCeinture(inout vec3 lieu, float auRepos) {
  vec3 pose = (auBassin * vec4(lieu, 1.)).xyz;
  float autour = length(pose.xz / vec2(${enGlsl(demiLargeur)}, ${enGlsl(demiProfondeur)})) - 1.;
  float plafond = ${enGlsl(bas - LE_SHORT_DESSOUS)} + ${enGlsl(PENTE_DU_PLI * Math.min(demiLargeur, demiProfondeur))} * max(0., autour);
  plafond = max(plafond, auRepos);
  if (pose.y <= plafond) return;
  float presDeLAine = smoothstep(${enGlsl(PRES_DE_L_AINE[0])}, ${enGlsl(PRES_DE_L_AINE[1])}, auRepos);
  lieu -= transpose(mat3(auBassin)) * vec3(0., (pose.y - plafond) * presDeLAine * tenue, 0.);
}`;
}
