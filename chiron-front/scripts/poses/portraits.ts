import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector2,
  Vector3,
  WebGLProgramParametersWithUniforms,
} from 'three';
import { Atelier } from '../../src/app/components/ui/achille/atelier';
import { Fonderie } from '../../src/app/components/ui/achille/fonderie';
import { Geste } from '../../src/app/components/ui/achille/geste';
import { Pose } from '../../src/app/components/ui/achille/pose';
import {
  MAIN_SUR_LA_HANCHE,
  debout,
} from '../../src/app/components/ui/achille/mouvements/postures';
import { CADRES, Cadre, Muscle } from '../../src/app/shared/statue';

const FINESSE = 2;
const CHAMP = 16;
const SOCLE = { largeur: 0.66, hauteur: 0.11, profondeur: 0.5, tour: 20 };
const LANCE = { rayon: 0.0115, haut: 2.5, pointe: 0.27 };

const CONTRAPPOSTO: Pose = debout({
  bassin: [-0.07, 0.9, 0],
  roulis: -7,
  flanc: 12,
  lacet: -6,
  torsion: 10,
  dos: -7,
  regard: -24,
  oreille: 4,
  tete: -3,
  jambe: { pied: [0.1, 0, -0.17], talon: 38, genou: [0.3, 0, 1] },
  jambeDroite: { pied: [0.085, 0, 0.03], ouverture: 16 },
  bras: {
    main: [0.4, 1.81, 0.14],
    coude: [1, -0.35, 0],
    prise: [0, 1, 0],
    saisie: 1,
    haussement: 10,
  },
  brasDroit: { ...MAIN_SUR_LA_HANCHE, main: [0.285, 1.0, 0.085], avecLeBuste: false },
});
const IMMOBILE: Geste = {
  cles: [
    { pose: CONTRAPPOSTO, duree: 1 },
    { pose: CONTRAPPOSTO, duree: 1 },
  ],
};

interface Prise {
  azimut: number;
  centre: [number, number];
  champ: number;
}

const DE_FACE = 0;
const DE_DOS = 180;
const PRISES: Record<Cadre, Prise> = {
  pied: { azimut: DE_FACE, centre: [0.05, 1.42], champ: 1.36 },
  'pied-large': { azimut: DE_FACE, centre: [0, 1.22], champ: 2.68 },
  buste: { azimut: DE_FACE, centre: [0.05, 1.42], champ: 1.36 },
  'buste-large': { azimut: DE_FACE, centre: [-0.27, 1.44], champ: 1.14 },
  dos: { azimut: DE_DOS, centre: [0.05, 1.42], champ: 1.36 },
  'dos-large': { azimut: DE_DOS, centre: [-0.2, 1.44], champ: 1.14 },
  jambes: { azimut: DE_FACE, centre: [0.05, 0.52], champ: 1.14 },
  'jambes-large': { azimut: DE_FACE, centre: [-0.2, 0.6], champ: 1.14 },
  face: { azimut: DE_FACE, centre: [0.0, 0.98], champ: 2.02 },
  verso: { azimut: DE_DOS, centre: [0.0, 0.98], champ: 2.02 },
};

const fonderie = await Fonderie.ouvrir('atalante');
const atelier = new Atelier(fonderie);
const { rendu, toile, corps } = fonderie;
const { scene, camera, sol, soleil, chaleurs } = atelier as any;
const masque = { value: 0 };

for (const matiere of ['matiere', 'matiereDesEtoffes', 'chair'].map(
  (nom) => (atelier as any)[nom],
)) {
  const sculpter = matiere.onBeforeCompile;
  matiere.customProgramCacheKey = () => `portrait-${matiere === (atelier as any).chair}`;
  matiere.onBeforeCompile = (nuanceur: WebGLProgramParametersWithUniforms) => {
    sculpter(nuanceur);
    nuanceur.uniforms['masque'] = masque;
    nuanceur.fragmentShader = nuanceur.fragmentShader
      .replace('void main() {', 'uniform float masque;\nvoid main() {')
      .replace(
        /}\s*$/,
        `if (int(vMatiere + .5) == 6 && vAuRepos.y > .8) discard;
if (masque > .5) gl_FragColor = vec4(vec3(vChaleur * mix(.5, 1., creux) * (.74 + .4 * nuage)), 1.);\n}`,
      );
  };
}

const dorure = new MeshStandardMaterial({
  color: new Color(0.69, 0.38, 0.11),
  metalness: 1,
  roughness: 0.34,
});

function enMarbre(forme: BufferGeometry): Mesh {
  const nombre = forme.getAttribute('position').count;
  const remplir = (taille: number, valeur: number) =>
    new BufferAttribute(new Float32Array(nombre * taille).fill(valeur), taille);
  forme.setAttribute('muscles', remplir(2, 0));
  forme.setAttribute('forces', remplir(2, 0));
  forme.setAttribute('matiere', remplir(1, 0));
  forme.setAttribute('ombre', remplir(1, 0.85));
  return new Mesh(forme, (atelier as any).matiere);
}

function dresserLeSocle(): Mesh {
  const { largeur, hauteur, profondeur, tour } = SOCLE;
  const socle = enMarbre(new BoxGeometry(largeur, hauteur, profondeur));
  socle.position.set(0.08, -hauteur / 2, -0.02);
  socle.rotation.y = MathUtils.degToRad(tour);
  return socle;
}

function forgerLaLance(prise: Vector3): Group {
  const { rayon, haut, pointe } = LANCE;
  const hampe = new Mesh(new CylinderGeometry(rayon, rayon, haut - pointe, 24), dorure);
  hampe.position.y = (haut - pointe) / 2;
  const feuille = new Mesh(
    new LatheGeometry(
      [
        [0, 1],
        [0.012, 0.86],
        [0.024, 0.55],
        [0.027, 0.42],
        [0.02, 0.3],
        [0.011, 0.24],
        [0.017, 0.2],
        [0.017, 0.12],
        [0.0135, 0],
      ].map(([r, y]) => new Vector2(r, y * pointe)),
      32,
    ),
    dorure,
  );
  feuille.scale.z = 0.45;
  feuille.position.y = haut - pointe;
  const lance = new Group().add(hampe, feuille);
  lance.position.set(prise.x, 0, prise.z);
  return lance;
}

atelier.composerLaPhoto(IMMOBILE, 'aucune', {}, 800);
const pose = (atelier as any).poseCourante();
const accessoires = [dresserLeSocle(), forgerLaLance(pose.mains.G.prise)];
for (const accessoire of accessoires) {
  accessoire.traverse((objet: Object3D) => {
    objet.castShadow = objet.receiveShadow = true;
  });
  scene.add(accessoire);
}
sol.visible = false;
soleil.shadow.mapSize.set(2048, 2048);
const cote = soleil.shadow.camera;
Object.assign(cote, { left: -1.5, right: 1.5, top: 1.8, bottom: -1.5 });
cote.updateProjectionMatrix();
const ciel = scene.children.find((objet: Object3D) => objet instanceof HemisphereLight);

const lisere = new DirectionalLight(0xffb27a, 0);
const contre = new DirectionalLight(0xc9d8ff, 0);
scene.add(lisere, lisere.target, contre, contre.target);

function eclairer(azimut: number, aContreJour: boolean): void {
  const autour = (lumiere: DirectionalLight, degres: number, hauteur: number) => {
    const angle = MathUtils.degToRad(azimut + degres);
    lumiere.target.position.set(0, 1, 0);
    lumiere.position.set(Math.sin(angle) * 3, 1 + hauteur, Math.cos(angle) * 3);
  };
  autour(soleil, -58, 2.3);
  autour(lisere, 128, 1.2);
  autour(contre, -138, 1.6);
  soleil.intensity = aContreJour ? 0 : 2.3;
  lisere.intensity = aContreJour ? 2.2 : 1.7;
  contre.intensity = aContreJour ? 0.7 : 0.8;
  ciel.intensity = aContreJour ? 0 : 0.04;
  scene.environmentIntensity = aContreJour ? 0.012 : 0.16;
  scene.environmentRotation.y = MathUtils.degToRad(azimut);
}

function viser({ azimut, centre: [x, y], champ }: Prise, proportions: number): void {
  const angle = MathUtils.degToRad(azimut);
  const recul = champ / 2 / Math.tan(MathUtils.degToRad(CHAMP / 2));
  const versLaDroite = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
  const cible = versLaDroite.multiplyScalar(azimut === DE_DOS ? -x : x).setY(y);
  camera.fov = CHAMP;
  camera.aspect = proportions;
  camera.position.set(Math.sin(angle) * recul, 0, Math.cos(angle) * recul).add(cible);
  camera.lookAt(cible);
  camera.updateProjectionMatrix();
}

function tirer(largeur: number, hauteur: number, finesse: number): HTMLCanvasElement {
  rendu.setDrawingBufferSize(largeur * finesse, hauteur * finesse, 1);
  rendu.render(scene, camera);
  const photo = document.createElement('canvas');
  [photo.width, photo.height] = [largeur, hauteur];
  const pinceau = photo.getContext('2d')!;
  pinceau.imageSmoothingQuality = 'high';
  pinceau.drawImage(toile, 0, 0, largeur, hauteur);
  return photo;
}

function masquer(muscles: readonly Muscle[], largeur: number, hauteur: number): HTMLCanvasElement {
  const noir = new MeshBasicMaterial({ color: 0 });
  const planche = document.createElement('canvas');
  [planche.width, planche.height] = [largeur, hauteur * muscles.length];
  const pinceau = planche.getContext('2d')!;
  accessoires[1].traverse((objet) => objet instanceof Mesh && (objet.material = noir));
  masque.value = 1;
  rendu.setClearColor(0, 1);
  muscles.forEach((muscle, rang) => {
    corps.muscles.forEach((nom, i) => (chaleurs.value[i] = nom === muscle ? 1 : 0));
    pinceau.drawImage(tirer(largeur, hauteur, FINESSE), 0, rang * hauteur);
  });
  chaleurs.value.fill(0);
  masque.value = 0;
  rendu.setClearColor(0, 0);
  accessoires[1].traverse((objet) => objet instanceof Mesh && (objet.material = dorure));
  return planche;
}

interface Tirage {
  largeur: number;
  hauteur: number;
  qualite: number;
}

function photographier(cadre: Cadre, { largeur, hauteur, qualite }: Tirage): string[] {
  const prise = PRISES[cadre];
  const { muscles, ...planche } = CADRES[cadre];
  viser(prise, largeur / hauteur);
  eclairer(prise.azimut, false);
  const lumiere = tirer(largeur, hauteur, FINESSE);
  eclairer(prise.azimut, true);
  const contreJour = tirer(largeur / 2, hauteur / 2, FINESSE);
  viser(prise, planche.largeur / planche.hauteur);
  const chaleur = masquer(muscles, planche.largeur, planche.hauteur);
  return [lumiere, contreJour, chaleur].map((image) => image.toDataURL('image/webp', qualite));
}

await atelier.compiler();
Object.assign(window, { photographier });
