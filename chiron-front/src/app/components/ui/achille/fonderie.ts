import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PCFShadowMap,
  PMREMGenerator,
  SRGBColorSpace,
  Scene,
  Texture,
  TextureLoader,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { NIVEAUX_DE_CHALEUR, paletteDuMetal } from '../../../util/incandescence';
import { textureDesCorrectifs } from './chair';
import { Corps, chargerLeCorps } from './corps';
import { FICHIER_DU_RELIEF } from './fichiers';

function textureDuMetal(): DataTexture {
  const texture = new DataTexture(paletteDuMetal(), NIVEAUX_DE_CHALEUR, 1);
  texture.colorSpace = NoColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function reflets(rendu: WebGLRenderer): WebGLRenderTarget {
  const studio = new Scene();
  studio.background = new Color(0x0b0c10);
  const panneau = (couleur: number, force: number, lieu: number[], taille: number[]) => {
    const matiere = new MeshBasicMaterial({ color: new Color(couleur).multiplyScalar(force) });
    const mur = new Mesh(new BoxGeometry(taille[0], taille[1], 0.1), matiere);
    mur.position.set(lieu[0], lieu[1], lieu[2]);
    mur.lookAt(0, 0, 0);
    studio.add(mur);
  };
  panneau(0xfff0e2, 8, [-4, 3.2, 3.5], [2.6, 4]);
  panneau(0xffdcbc, 4.5, [4.6, 1.4, 1.5], [1.1, 5]);
  panneau(0xdfe6f5, 5, [2.6, 2.6, -4.6], [2.2, 4]);
  panneau(0xffcfa4, 3.5, [-4.4, 0.6, -3], [1.2, 4]);
  panneau(0xfff4ea, 2.6, [0, 5.4, 0.5], [3.4, 3.4]);
  const generateur = new PMREMGenerator(rendu);
  const cible = generateur.fromScene(studio, 0.035);
  generateur.dispose();
  studio.traverse((objet) => {
    if (!(objet instanceof Mesh)) return;
    objet.geometry.dispose();
    (objet.material as MeshBasicMaterial).dispose();
  });
  return cible;
}

async function lireLeRelief(): Promise<Texture> {
  const relief = await new TextureLoader().loadAsync(FICHIER_DU_RELIEF);
  relief.flipY = true;
  relief.colorSpace = NoColorSpace;
  relief.anisotropy = 4;
  return relief;
}

// WHY: lire le corps, envoyer son relief à la carte graphique et compiler les nuanceurs prend plus d'une
// seconde et des dizaines de mégaoctets sur un téléphone. Tout ce qui ne dépend ni du geste ni de l'écran
// vit donc ici, en un seul exemplaire que les ateliers se partagent.
export class Fonderie {
  readonly metal = textureDuMetal();
  readonly correctifs: DataTexture;
  readonly environnement: WebGLRenderTarget;

  private constructor(
    readonly toile: HTMLCanvasElement,
    readonly rendu: WebGLRenderer,
    readonly corps: Corps,
    readonly relief: Texture,
  ) {
    rendu.outputColorSpace = SRGBColorSpace;
    rendu.toneMapping = ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1.12;
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = PCFShadowMap;
    this.correctifs = textureDesCorrectifs(corps.chair);
    this.environnement = reflets(rendu);
  }

  static async ouvrir(toile = document.createElement('canvas')): Promise<Fonderie> {
    const [corps, relief] = await Promise.all([chargerLeCorps(), lireLeRelief()]);
    const rendu = new WebGLRenderer({
      canvas: toile,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    return new Fonderie(toile, rendu, corps, relief);
  }

  fermer(): void {
    const { peau, poing, plat } = this.corps;
    [peau, poing, plat, this.relief, this.correctifs, this.metal, this.environnement].forEach(
      (objet) => objet.dispose(),
    );
    this.rendu.dispose();
    this.rendu.forceContextLoss();
  }
}
