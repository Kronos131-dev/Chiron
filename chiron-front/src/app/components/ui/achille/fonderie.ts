import { isDevMode } from '@angular/core';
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
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { horsDefilement } from '../../../util/defilement';
import { NIVEAUX_DE_CHALEUR, paletteDuMetal } from '../../../util/incandescence';
import { textureDesCorrectifs } from './chair';
import { Corps, chargerLeCorps } from './corps';
import type { Statue } from '../../../shared/statue';
import { FICHIER_DU_RELIEF } from './fichiers';

function textureDuMetal(): DataTexture {
  const texture = new DataTexture(paletteDuMetal(), NIVEAUX_DE_CHALEUR, 1);
  texture.colorSpace = NoColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// WHY: relire le journal d'un nuanceur attend la fin de sa compilation, sur le fil principal. Utile pour
// en mettre un au point, ce contrôle fige l'écran d'un téléphone à chaque nouvelle matière.
function allumer(toile: HTMLCanvasElement): WebGLRenderer {
  const rendu = new WebGLRenderer({
    canvas: toile,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  rendu.debug.checkShaderErrors = isDevMode();
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.toneMapping = ACESFilmicToneMapping;
  rendu.toneMappingExposure = 1.12;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFShadowMap;
  return rendu;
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

// WHY: une balise <img> n'est décodée qu'au moment de son envoi à la carte graphique, sur le fil principal.
// Un ImageBitmap l'est d'avance et à part, mais il faut alors le retourner dès sa création.
async function lireLeRelief(): Promise<Texture> {
  const reponse = await fetch(FICHIER_DU_RELIEF);
  if (!reponse.ok) throw new Error(`${FICHIER_DU_RELIEF} : ${reponse.status}`);
  const relief = new Texture(
    await createImageBitmap(await reponse.blob(), {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    }),
  );
  relief.flipY = false;
  relief.colorSpace = NoColorSpace;
  relief.anisotropy = 4;
  relief.needsUpdate = true;
  return relief;
}

// WHY: lire le corps, envoyer son relief à la carte graphique et compiler les nuanceurs prend plus d'une
// seconde et des dizaines de mégaoctets sur un téléphone. Tout ce qui ne dépend ni du geste ni de l'écran
// vit donc ici, en un seul exemplaire que les ateliers se partagent.
export class Fonderie {
  readonly metal = textureDuMetal();

  private constructor(
    readonly statue: Statue,
    readonly toile: HTMLCanvasElement,
    readonly rendu: WebGLRenderer,
    readonly corps: Corps,
    readonly relief: Texture | null,
    readonly correctifs: DataTexture,
    readonly environnement: WebGLRenderTarget,
  ) {}

  static async ouvrir(
    statue: Statue = 'achille',
    toile = document.createElement('canvas'),
  ): Promise<Fonderie> {
    const [corps, relief] = await Promise.all([
      chargerLeCorps(statue),
      statue === 'achille' ? lireLeRelief() : null,
    ]);
    await horsDefilement();
    const rendu = allumer(toile);
    const correctifs = textureDesCorrectifs(corps.chair);
    for (const texture of [relief, correctifs]) {
      if (!texture) continue;
      await horsDefilement();
      rendu.initTexture(texture);
    }
    await horsDefilement();
    return new Fonderie(statue, toile, rendu, corps, relief, correctifs, reflets(rendu));
  }

  fermer(): void {
    const { peau, main, parures } = this.corps;
    [
      peau,
      main,
      ...parures.map(({ geometrie }) => geometrie),
      this.relief,
      this.correctifs,
      this.metal,
      this.environnement,
    ].forEach((objet) => objet?.dispose());
    this.rendu.dispose();
    this.rendu.forceContextLoss();
  }
}
