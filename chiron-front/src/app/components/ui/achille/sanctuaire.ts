import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Fog,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Scene,
  Sprite,
  SpriteMaterial,
  Texture,
  Vector3,
} from 'three';

const NUIT = 0x05070d;
const RAYON_DE_L_ESTRADE = 2.35;
const MARCHE = 0.16;
const RAYON_DE_LA_SALLE = 7.4;
const COLONNES = 12;
const HAUTEUR_DES_COLONNES = 7.5;
const CANNELURES = 20;
const FACES_PAR_CANNELURE = 6;
const DEFINITION_DU_SOL = 1024;
const BRAISES = 70;
const PLAFOND_DES_BRAISES = 3.6;
const VASQUES = 4;
const RAYON_LIBRE = 4.5;
const BRUME_NAISSANTE = 1.4;
const BRUME_PLEINE = 10.5;
const ETOILES = 420;
const VOUTE = 34;
const MATRICE = new Matrix4();

interface Ronde {
  cercle: InstancedMesh;
  lieux: Vector3[];
}

function peindre(
  cote: number,
  dessiner: (pinceau: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const toile = document.createElement('canvas');
  toile.width = toile.height = cote;
  dessiner(toile.getContext('2d')!);
  const texture = new CanvasTexture(toile);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function tracerLaGrecque(pinceau: CanvasRenderingContext2D, rayon: number, haut: number): void {
  const motifs = 40;
  const pas = (2 * Math.PI) / motifs;
  const meandre = [
    [0, 0],
    [0, 1],
    [0.8, 1],
    [0.8, 0.28],
    [0.36, 0.28],
    [0.36, 0.62],
    [0.56, 0.62],
  ];
  const lieu = (angle: number, hauteur: number) =>
    [
      Math.cos(angle) * (rayon + hauteur * haut),
      Math.sin(angle) * (rayon + hauteur * haut),
    ] as const;
  for (let motif = 0; motif < motifs; motif++) {
    pinceau.beginPath();
    meandre.forEach(([part, hauteur], rang) => {
      const [x, y] = lieu((motif + part) * pas, hauteur);
      if (rang) pinceau.lineTo(x, y);
      else pinceau.moveTo(x, y);
    });
    pinceau.stroke();
    pinceau.beginPath();
    pinceau.arc(0, 0, rayon, (motif + 0.8) * pas, (motif + 1) * pas);
    pinceau.stroke();
  }
}

function marbrer(pinceau: CanvasRenderingContext2D): void {
  const au = () => Math.random() * DEFINITION_DU_SOL;
  for (let nuage = 0; nuage < 90; nuage++) {
    const [x, y, rayon] = [au(), au(), 40 + Math.random() * 130];
    const tache = pinceau.createRadialGradient(x, y, 0, x, y, rayon);
    const teinte = Math.random() < 0.5 ? '255 232 205' : '0 0 0';
    tache.addColorStop(0, `rgb(${teinte} / 0.055)`);
    tache.addColorStop(1, `rgb(${teinte} / 0)`);
    pinceau.fillStyle = tache;
    pinceau.fillRect(x - rayon, y - rayon, 2 * rayon, 2 * rayon);
  }
  for (let veine = 0; veine < 46; veine++) {
    let [x, y, cap] = [au(), au(), Math.random() * 7];
    pinceau.strokeStyle = `rgb(255 226 190 / ${0.02 + Math.random() * 0.06})`;
    pinceau.lineWidth = 0.6 + Math.random() * 1.3;
    pinceau.beginPath();
    pinceau.moveTo(x, y);
    for (let pas = 0; pas < 26; pas++) {
      cap += (Math.random() - 0.5) * 0.7;
      x += Math.cos(cap) * 14;
      y += Math.sin(cap) * 14;
      pinceau.lineTo(x, y);
    }
    pinceau.stroke();
  }
}

function dallage(): CanvasTexture {
  return peindre(DEFINITION_DU_SOL, (pinceau) => {
    const demi = DEFINITION_DU_SOL / 2;
    const lumiere = pinceau.createRadialGradient(demi, demi, 0, demi, demi, demi);
    lumiere.addColorStop(0, '#8a7a6a');
    lumiere.addColorStop(0.5, '#5a4e44');
    lumiere.addColorStop(1, '#2e2723');
    pinceau.fillStyle = lumiere;
    pinceau.fillRect(0, 0, DEFINITION_DU_SOL, DEFINITION_DU_SOL);
    marbrer(pinceau);
    pinceau.translate(demi, demi);
    pinceau.strokeStyle = 'rgb(0 0 0 / 0.55)';
    pinceau.lineWidth = 3;
    for (let dalle = 0; dalle < 16; dalle++) {
      const angle = (dalle * Math.PI) / 8;
      pinceau.beginPath();
      pinceau.moveTo(Math.cos(angle) * demi * 0.44, Math.sin(angle) * demi * 0.44);
      pinceau.lineTo(Math.cos(angle) * demi * 0.76, Math.sin(angle) * demi * 0.76);
      pinceau.stroke();
    }
    pinceau.strokeStyle = '#a8703f';
    for (const [rayon, largeur] of [
      [0.44, 3],
      [0.76, 4],
      [0.9, 4],
      [0.965, 7],
    ]) {
      pinceau.lineWidth = largeur;
      pinceau.beginPath();
      pinceau.arc(0, 0, demi * rayon, 0, 7);
      pinceau.stroke();
    }
    pinceau.lineWidth = 5.5;
    tracerLaGrecque(pinceau, demi * 0.785, demi * 0.09);
  });
}

function halo(): CanvasTexture {
  return peindre(128, (pinceau) => {
    const feu = pinceau.createRadialGradient(64, 64, 0, 64, 64, 64);
    feu.addColorStop(0, 'rgb(255 236 200 / 1)');
    feu.addColorStop(0.18, 'rgb(255 170 90 / 0.75)');
    feu.addColorStop(0.5, 'rgb(255 110 40 / 0.18)');
    feu.addColorStop(1, 'rgb(255 90 20 / 0)');
    pinceau.fillStyle = feu;
    pinceau.fillRect(0, 0, 128, 128);
  });
}

function flamme(): CanvasTexture {
  return peindre(128, (pinceau) => {
    const langues = [
      { large: 34, haute: 112, couleur: '255 92 24', force: 0.5 },
      { large: 24, haute: 88, couleur: '255 150 60', force: 0.75 },
      { large: 13, haute: 58, couleur: '255 232 178', force: 1 },
    ];
    pinceau.filter = 'blur(5px)';
    for (const { large, haute, couleur, force } of langues) {
      const pied = 122;
      pinceau.fillStyle = `rgb(${couleur} / ${force})`;
      pinceau.beginPath();
      pinceau.moveTo(64, pied - haute);
      pinceau.bezierCurveTo(
        64 + large * 0.4,
        pied - haute * 0.62,
        64 + large,
        pied - haute * 0.4,
        64 + large * 0.7,
        pied - 8,
      );
      pinceau.quadraticCurveTo(64, pied + 6, 64 - large * 0.7, pied - 8);
      pinceau.bezierCurveTo(
        64 - large,
        pied - haute * 0.36,
        64 - large * 0.3,
        pied - haute * 0.55,
        64,
        pied - haute,
      );
      pinceau.fill();
    }
  });
}

function colonneCannelee(): CylinderGeometry {
  const colonne = new CylinderGeometry(
    0.4,
    0.5,
    HAUTEUR_DES_COLONNES,
    CANNELURES * FACES_PAR_CANNELURE,
    1,
    true,
  );
  const lieux = colonne.getAttribute('position');
  for (let rang = 0; rang < lieux.count; rang++) {
    const [x, z] = [lieux.getX(rang), lieux.getZ(rang)];
    const creux = 1 - 0.07 * Math.abs(Math.cos((Math.atan2(z, x) * CANNELURES) / 2));
    lieux.setXYZ(rang, x * creux, lieux.getY(rang), z * creux);
  }
  colonne.computeVertexNormals();
  return colonne;
}

// WHY: tourner autour d'un corps posé dans le vide ne se sent pas : rien ne dit si c'est lui ou l'œil
// qui bouge. Le dallage et les colonnes donnent ce repère, et la nuit garde le regard sur le geste.
export class Sanctuaire {
  readonly groupe = new Group();
  private readonly brume = new Fog(NUIT);
  private readonly rondes: Ronde[] = [];
  private readonly aLiberer: { dispose(): void }[] = [];
  private readonly flammes: { flamme: Sprite; halo: Sprite; phase: number }[] = [];
  private readonly braises: BufferGeometry;
  private readonly vitesses: number[] = [];
  private temps = 0;

  constructor(scene: Scene) {
    scene.background = new Color(NUIT);
    scene.fog = this.brume;
    this.paver();
    this.dresserLesColonnes();
    this.allumerLesVasques();
    this.piquerLesEtoiles();
    this.braises = this.semerLesBraises();
    scene.add(this.groupe);
  }

  // WHY: en portrait, l'œil recule parfois au-delà des colonnes, et celles qui le séparent d'Achille
  // boucheraient la vue. Seule la moitié du cercle qui lui fait face est debout ; l'autre est hors
  // champ quand elle ne gêne pas, si bien que rien n'apparaît ni ne disparaît à l'image.
  suivreLOeil(oeil: Vector3): void {
    const recul = Math.hypot(oeil.x, oeil.z);
    const distance = oeil.length();
    this.brume.near = distance + BRUME_NAISSANTE;
    this.brume.far = distance + BRUME_PLEINE;
    const devant = ({ x, z }: Vector3) => (x * oeil.x + z * oeil.z) / (recul || 1) > 0;
    for (const { cercle, lieux } of this.rondes) {
      lieux.forEach((lieu, rang) => {
        const taille = devant(lieu) && recul > RAYON_LIBRE ? 0 : 1;
        cercle.setMatrixAt(rang, MATRICE.makeScale(taille, taille, taille).setPosition(lieu));
      });
      cercle.instanceMatrix.needsUpdate = true;
    }
    for (const { flamme, halo } of this.flammes) {
      flamme.visible = halo.visible = !(devant(halo.position) && recul > RAYON_LIBRE);
    }
  }

  vivre(secondes: number): void {
    this.temps += secondes;
    for (const { flamme, halo, phase } of this.flammes) {
      const vacille =
        Math.sin(this.temps * 7 + phase) * 0.07 +
        Math.sin(this.temps * 13.7 + phase * 2) * 0.05 +
        Math.sin(this.temps * 29 + phase) * 0.03;
      flamme.scale.set(0.62 * (1 - vacille * 0.5), 0.78 * (1 + vacille), 1);
      halo.scale.setScalar(2.1 * (1 + vacille * 0.4));
    }
    const lieux = this.braises.getAttribute('position');
    this.vitesses.forEach((vitesse, rang) => {
      const y = lieux.getY(rang) + vitesse * secondes;
      const derive = Math.sin(this.temps * 0.7 + rang) * 0.05 * secondes;
      lieux.setXYZ(
        rang,
        lieux.getX(rang) + derive,
        y > PLAFOND_DES_BRAISES ? 0 : y,
        lieux.getZ(rang),
      );
    });
    lieux.needsUpdate = true;
  }

  liberer(): void {
    for (const objet of this.aLiberer) objet.dispose();
  }

  private garder<T extends { dispose(): void }>(objet: T): T {
    this.aLiberer.push(objet);
    return objet;
  }

  private pierre(couleur: number, carte: Texture | null = null): MeshLambertMaterial {
    return this.garder(new MeshLambertMaterial({ color: couleur, map: carte }));
  }

  private lumineuse(carte: Texture, opacite: number): SpriteMaterial {
    return this.garder(
      new SpriteMaterial({
        map: carte,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
        opacity: opacite,
      }),
    );
  }

  private poser(geometrie: BufferGeometry, matiere: Material): Mesh {
    const piece = new Mesh(this.garder(geometrie), matiere);
    piece.receiveShadow = true;
    this.groupe.add(piece);
    return piece;
  }

  private paver(): void {
    const estrade = this.poser(
      new CircleGeometry(RAYON_DE_L_ESTRADE, 96),
      this.pierre(0xffffff, this.garder(dallage())),
    );
    estrade.rotation.x = -Math.PI / 2;
    const bord = this.poser(
      new CylinderGeometry(RAYON_DE_L_ESTRADE, RAYON_DE_L_ESTRADE + 0.03, MARCHE, 96, 1, true),
      this.pierre(0x6a5e53),
    );
    bord.position.y = -MARCHE / 2 - 0.001;
    const parterre = this.poser(new CircleGeometry(16, 64), this.pierre(0x4a4038));
    parterre.rotation.x = -Math.PI / 2;
    parterre.position.y = -MARCHE;
  }

  private rangerEnCercle(
    geometrie: BufferGeometry,
    matiere: Material,
    nombre: number,
    rayon: number,
    hauteur: number,
    decalage = 0,
  ): void {
    const cercle = this.garder(new InstancedMesh(this.garder(geometrie), matiere, nombre));
    const lieux = Array.from({ length: nombre }, (_, rang) => {
      const angle = ((rang + decalage) * 2 * Math.PI) / nombre;
      return new Vector3(Math.sin(angle) * rayon, hauteur, Math.cos(angle) * rayon);
    });
    lieux.forEach((lieu, rang) => cercle.setMatrixAt(rang, MATRICE.setPosition(lieu)));
    this.rondes.push({ cercle, lieux });
    cercle.frustumCulled = false;
    this.groupe.add(cercle);
  }

  private dresserLesColonnes(): void {
    const marbre = this.pierre(0x8f8071);
    const milieu = HAUTEUR_DES_COLONNES / 2 + 0.16;
    this.rangerEnCercle(colonneCannelee(), marbre, COLONNES, RAYON_DE_LA_SALLE, milieu, 0.5);
    const base = new CylinderGeometry(0.6, 0.66, 0.34, 40);
    this.rangerEnCercle(base, marbre, COLONNES, RAYON_DE_LA_SALLE, 0.01, 0.5);
  }

  private allumerLesVasques(): void {
    const bronze = this.garder(
      new MeshStandardMaterial({ color: 0x5a3a22, metalness: 0.9, roughness: 0.42 }),
    );
    const rayon = RAYON_DE_LA_SALLE - 1.6;
    this.rangerEnCercle(new CylinderGeometry(0.3, 0.1, 0.2, 28), bronze, VASQUES, rayon, 1.02, 0.5);
    this.rangerEnCercle(
      new CylinderGeometry(0.035, 0.06, 1.1, 14),
      bronze,
      VASQUES,
      rayon,
      0.4,
      0.5,
    );
    const lueur = this.garder(halo());
    const [feu, aura] = [this.lumineuse(this.garder(flamme()), 0.95), this.lumineuse(lueur, 0.34)];
    const reflet = this.garder(
      new MeshBasicMaterial({
        map: lueur,
        transparent: true,
        opacity: 0.3,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    for (let rang = 0; rang < VASQUES; rang++) {
      const angle = ((rang + 0.5) * 2 * Math.PI) / VASQUES;
      const [x, z] = [Math.sin(angle) * rayon, Math.cos(angle) * rayon];
      const [langue, halo] = [new Sprite(feu), new Sprite(aura)];
      langue.center.set(0.5, 0.06);
      langue.position.set(x, 1.08, z);
      halo.position.set(x, 1.36, z);
      this.groupe.add(halo, langue);
      this.flammes.push({ flamme: langue, halo, phase: rang * 1.7 });
      const tapis = this.poser(new CircleGeometry(2, 32), reflet);
      tapis.receiveShadow = false;
      tapis.rotation.x = -Math.PI / 2;
      tapis.position.set(x, -MARCHE + 0.01, z);
    }
  }

  private piquerLesEtoiles(): void {
    const lieux = Array.from({ length: ETOILES }, () => {
      const [angle, hauteur] = [Math.random() * 2 * Math.PI, 0.06 + Math.random() * 0.94];
      const rayon = Math.sqrt(1 - hauteur * hauteur);
      return [Math.sin(angle) * rayon, hauteur, Math.cos(angle) * rayon].map((axe) => axe * VOUTE);
    }).flat();
    const geometrie = this.garder(new BufferGeometry());
    geometrie.setAttribute('position', new BufferAttribute(new Float32Array(lieux), 3));
    const matiere = this.garder(
      new PointsMaterial({
        color: 0xc9d4ea,
        size: 1.6,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        fog: false,
      }),
    );
    this.groupe.add(new Points(geometrie, matiere));
  }

  private semerLesBraises(): BufferGeometry {
    const lieux = Array.from({ length: BRAISES }, () => {
      const [angle, rayon] = [Math.random() * 2 * Math.PI, 1.1 + Math.random() * 3.2];
      this.vitesses.push(0.08 + Math.random() * 0.22);
      return [
        Math.sin(angle) * rayon,
        Math.random() * PLAFOND_DES_BRAISES,
        Math.cos(angle) * rayon,
      ];
    }).flat();
    const geometrie = this.garder(new BufferGeometry());
    geometrie.setAttribute('position', new BufferAttribute(new Float32Array(lieux), 3));
    const matiere = this.garder(
      new PointsMaterial({
        color: 0xffa25a,
        map: this.garder(halo()),
        size: 0.05,
        transparent: true,
        opacity: 0.75,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    const nuee = new Points(geometrie, matiere);
    nuee.frustumCulled = false;
    this.groupe.add(nuee);
    return geometrie;
  }
}
