import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

export type Vue = 'conseillee' | 'face' | 'profil' | 'dos' | 'dessus';

const HAUTEUR_DU_REGARD = 0.2;
const PLONGEE_MAXIMALE = 1.42;
const CONTRE_PLONGEE_MAXIMALE = -0.3;
const OEIL_AU_PLUS_BAS = 0.14;
const ZOOM_MINIMAL = 0.8;
const ZOOM_MAXIMAL = 3.6;
const MARGE = 0.93;
const PASSES_DE_CADRAGE = 4;
const EPAISSEUR_DU_CORPS = 0.085;
const MAILLE = 0.05;
const DUREE_DU_REGARD = 0.7;
const DUREE_DE_L_ENTREE = 2.2;
const FREINAGE = 3.4;
const VITESSE_NEGLIGEABLE = 0.03;
const VITESSE_DU_TOUR = 0.42;
const JEU_LATERAL = 1.15;

const POINTS_DE_VUE: Record<Exclude<Vue, 'conseillee'>, { azimut: number; elevation: number }> = {
  face: { azimut: 0, elevation: 0.1 },
  profil: { azimut: 90, elevation: 0.1 },
  dos: { azimut: 180, elevation: 0.16 },
  dessus: { azimut: 0, elevation: PLONGEE_MAXIMALE },
};

interface Cap {
  azimut: number;
  elevation: number;
  zoom: number;
  x: number;
  y: number;
}

interface Trajet {
  depart: Cap;
  arrivee: Cap;
  part: number;
  duree: number;
}

export interface Marges {
  haut: number;
  bas: number;
}

export class Orbite {
  private cap: Cap = { azimut: 0.6, elevation: HAUTEUR_DU_REGARD, zoom: 1, x: 0, y: 0 };
  private conseille = 0.6;
  private trajet: Trajet | null = null;
  private elan = { azimut: 0, elevation: 0 };
  private enTour = false;
  private cible = new Vector3(0, 0.9, 0);
  private filature = new Vector3();
  private encombrement: Vector3[] = [];
  private auPlusPres = 0;
  private distance = 4;
  private libre = 1;

  constructor(private readonly camera: PerspectiveCamera) {}

  get azimut(): number {
    return this.cap.azimut;
  }

  get centre(): Vector3 {
    return this.cible.clone().add(this.filature);
  }

  get enMouvement(): boolean {
    const { azimut, elevation } = this.elan;
    return this.enTour || !!this.trajet || Math.hypot(azimut, elevation) > VITESSE_NEGLIGEABLE;
  }

  viser(azimut: number): void {
    this.conseille = azimut;
    this.arreter();
    this.cap = { azimut, elevation: HAUTEUR_DU_REGARD, zoom: 1, x: 0, y: 0 };
  }

  encadrer(cible: Vector3, points: Vector3[], auPlusPres: number): void {
    this.cible = cible;
    this.auPlusPres = auPlusPres;
    const mailles = new Map(
      points.map((point) => {
        const maille = [point.x, point.y, point.z].map((axe) => Math.round(axe / MAILLE));
        return [maille.join(), point.clone().sub(cible)];
      }),
    );
    this.encombrement = [...mailles.values()];
  }

  accompagner(chemin: Vector3): void {
    this.filature.copy(chemin);
  }

  // WHY: titre et commandes recouvrent le haut et le bas de l'image. On décale le centre optique plutôt
  // que la cible : le corps reste au milieu de la partie libre, quel que soit l'angle.
  ajuster(largeur: number, hauteur: number, { haut, bas }: Marges): void {
    this.camera.aspect = largeur / Math.max(1, hauteur);
    this.libre = Math.max(0.3, (hauteur - haut - bas) / Math.max(1, hauteur));
    if (haut || bas)
      this.camera.setViewOffset(largeur, hauteur, 0, (bas - haut) / 2, largeur, hauteur);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  regarderDepuis(vue: Vue): void {
    const point =
      vue === 'conseillee'
        ? { azimut: this.conseille, elevation: HAUTEUR_DU_REGARD }
        : {
            azimut: MathUtils.degToRad(POINTS_DE_VUE[vue].azimut),
            elevation: POINTS_DE_VUE[vue].elevation,
          };
    this.allerVers({ ...point, zoom: 1, x: 0, y: 0 }, DUREE_DU_REGARD);
  }

  entrer(): void {
    const arrivee = { ...this.cap };
    this.cap = { ...arrivee, azimut: arrivee.azimut - 1.5, elevation: 0.62, zoom: 0.7 };
    this.allerVers(arrivee, DUREE_DE_L_ENTREE);
  }

  faireLeTour(enTour: boolean): void {
    this.arreter();
    this.enTour = enTour;
  }

  tourner(azimut: number, elevation: number): void {
    this.arreter();
    this.cap.azimut += azimut;
    this.cap.elevation = this.borner(this.cap.elevation + elevation);
  }

  lancer(azimut: number, elevation: number): void {
    this.elan = { azimut, elevation };
  }

  arreter(): void {
    this.trajet = null;
    this.enTour = false;
    this.elan = { azimut: 0, elevation: 0 };
  }

  zoomer(facteur: number, x = 0, y = 0): void {
    this.trajet = null;
    const avant = this.demiChamp();
    this.cap.zoom = MathUtils.clamp(this.cap.zoom * facteur, ZOOM_MINIMAL, ZOOM_MAXIMAL);
    const apres = this.demiChamp();
    this.glisser(x * (avant.x - apres.x), y * (avant.y - apres.y));
  }

  deplacer(x: number, y: number): void {
    const champ = this.demiChamp();
    this.glisser(-x * champ.x, -y * champ.y);
  }

  suivre(secondes: number): void {
    if (this.trajet) this.poursuivre(this.trajet, secondes);
    if (this.enTour) this.cap.azimut += VITESSE_DU_TOUR * secondes;
    const { elan, cap } = this;
    cap.azimut += elan.azimut * secondes;
    cap.elevation = this.borner(cap.elevation + elan.elevation * secondes);
    const frein = Math.exp(-FREINAGE * secondes);
    this.elan = { azimut: elan.azimut * frein, elevation: elan.elevation * frein };
  }

  placer(): void {
    const { azimut, elevation, zoom, x, y } = this.cap;
    const regard = new Vector3(
      Math.sin(azimut) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimut) * Math.cos(elevation),
    );
    const travers = new Vector3(Math.cos(azimut), 0, -Math.sin(azimut));
    const haut = regard.clone().cross(travers);
    const cadrage = this.cadrer(regard, travers, haut);
    this.distance = cadrage.distance;
    const centre = this.centre
      .addScaledVector(travers, cadrage.x + x)
      .addScaledVector(haut, cadrage.y + y);
    this.camera.position
      .copy(regard)
      .multiplyScalar(cadrage.distance / zoom)
      .add(centre);
    this.camera.position.y = Math.max(OEIL_AU_PLUS_BAS, this.camera.position.y);
    this.camera.lookAt(centre);
  }

  private allerVers(cap: Cap, duree: number): void {
    const tour = 2 * Math.PI;
    const ecart = ((((cap.azimut - this.cap.azimut) % tour) + tour * 1.5) % tour) - Math.PI;
    this.arreter();
    this.trajet = {
      depart: { ...this.cap },
      arrivee: { ...cap, azimut: this.cap.azimut + ecart },
      part: 0,
      duree,
    };
  }

  private poursuivre(trajet: Trajet, secondes: number): void {
    trajet.part = Math.min(1, trajet.part + secondes / trajet.duree);
    const part = MathUtils.smootherstep(trajet.part, 0, 1);
    for (const axe of ['azimut', 'elevation', 'zoom', 'x', 'y'] as const) {
      this.cap[axe] = MathUtils.lerp(trajet.depart[axe], trajet.arrivee[axe], part);
    }
    if (trajet.part >= 1) this.trajet = null;
  }

  private borner(elevation: number): number {
    return MathUtils.clamp(elevation, CONTRE_PLONGEE_MAXIMALE, PLONGEE_MAXIMALE);
  }

  private demiChamp(): { x: number; y: number } {
    const y = (Math.tan(MathUtils.degToRad(this.camera.fov / 2)) * this.distance) / this.cap.zoom;
    return { x: y * this.camera.aspect, y };
  }

  private glisser(x: number, y: number): void {
    const jeu = JEU_LATERAL * Math.max(0, 1 - 1 / this.cap.zoom);
    this.cap.x = MathUtils.clamp(this.cap.x + x, -jeu, jeu);
    this.cap.y = MathUtils.clamp(this.cap.y + y, -jeu, jeu);
  }

  private cadrer(
    regard: Vector3,
    travers: Vector3,
    haut: Vector3,
  ): { x: number; y: number; distance: number } {
    const demiHauteur = Math.tan(MathUtils.degToRad(this.camera.fov / 2)) * MARGE;
    const demiLargeur = demiHauteur * this.camera.aspect;
    const points = this.encombrement.map((point) => ({
      x: point.dot(travers),
      y: point.dot(haut),
      z: point.dot(regard),
    }));
    let [x, y, distance] = [0, 0, this.auPlusPres];
    for (let passe = 0; passe < PASSES_DE_CADRAGE; passe++) {
      let [gauche, droite, bas, sommet] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const point of points) {
        const profondeur = Math.max(0.5, distance - point.z);
        gauche = Math.min(gauche, (point.x - x - EPAISSEUR_DU_CORPS) / profondeur);
        droite = Math.max(droite, (point.x - x + EPAISSEUR_DU_CORPS) / profondeur);
        bas = Math.min(bas, (point.y - y - EPAISSEUR_DU_CORPS) / profondeur);
        sommet = Math.max(sommet, (point.y - y + EPAISSEUR_DU_CORPS) / profondeur);
      }
      x += ((gauche + droite) / 2) * distance;
      y += ((bas + sommet) / 2) * distance;
      const debord = Math.max(
        (droite - gauche) / 2 / demiLargeur,
        (sommet - bas) / 2 / (demiHauteur * this.libre),
      );
      distance = Math.max(this.auPlusPres, distance * debord);
    }
    return { x, y, distance };
  }
}
