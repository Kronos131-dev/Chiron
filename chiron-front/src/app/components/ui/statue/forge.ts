import { CADRES, Cadre } from '../../../shared/statue';
import { NIVEAUX_DE_CHALEUR, paletteDuMetal } from '../../../util/incandescence';
import {
  ENVOLER_LES_ETINCELLES,
  ETINCELLES,
  FAIRE_ROUGEOYER,
  FONDRE_LES_MUSCLES,
  PEINDRE_UNE_ETINCELLE,
  PLEIN_CADRE,
} from './nuanceurs';

export interface Braise {
  chaleur: number;
  montee: number;
}

const UNITE_MUSCLES = 0;
const UNITE_CHALEUR = 1;
const UNITE_METAL = 2;
const TAILLE_DES_ETINCELLES = 1 / 190;

async function decouperLaPlanche(cadre: Cadre): Promise<ImageBitmap[]> {
  const { largeur, hauteur, muscles } = CADRES[cadre];
  const planche = new Image();
  planche.src = `/images/statue/${cadre}-chaleur.webp`;
  await planche.decode();
  return Promise.all(
    muscles.map((_, rang) => createImageBitmap(planche, 0, rang * hauteur, largeur, hauteur)),
  );
}

function compiler(gl: WebGL2RenderingContext, sommets: string, fragments: string): WebGLProgram {
  const programme = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, sommets],
    [gl.FRAGMENT_SHADER, fragments],
  ] as const) {
    const nuanceur = gl.createShader(type)!;
    gl.shaderSource(nuanceur, source);
    gl.compileShader(nuanceur);
    gl.attachShader(programme, nuanceur);
  }
  gl.linkProgram(programme);
  gl.useProgram(programme);
  return programme;
}

function creerTexture(
  gl: WebGL2RenderingContext,
  unite: number,
  cible: number,
  reduction: number,
): WebGLTexture {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unite);
  gl.bindTexture(cible, texture);
  gl.texParameteri(cible, gl.TEXTURE_MIN_FILTER, reduction);
  gl.texParameteri(cible, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(cible, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

export class Forge {
  private readonly largeur: number;
  private readonly hauteur: number;
  private readonly fondre: WebGLProgram;
  private readonly rougeoyer: WebGLProgram;
  private readonly etinceler: WebGLProgram;
  private readonly creuset: WebGLFramebuffer;
  private readonly reglages = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  private constructor(
    private readonly gl: WebGL2RenderingContext,
    couches: ImageBitmap[],
  ) {
    this.largeur = couches[0].width;
    this.hauteur = couches[0].height;
    this.fondre = this.preparerLaFonte(couches.length);
    this.rougeoyer = this.preparerLeRougeoiement();
    this.etinceler = this.preparerLesEtincelles();
    this.chargerLesMuscles(couches);
    this.chargerLeMetal();
    this.creuset = this.creerLeCreuset();
  }

  static async allumer(toile: HTMLCanvasElement, cadre: Cadre): Promise<Forge | null> {
    const gl = toile.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const couches = await decouperLaPlanche(cadre).catch(() => []);
    return couches.length && !gl.isContextLost() ? new Forge(gl, couches) : null;
  }

  // WHY: demander l'adresse d'un réglage au pilote est un aller-retour synchrone avec le processeur
  // graphique. Une fois par programme suffit, pas six fois par image.
  private reglage(programme: WebGLProgram, nom: string): WebGLUniformLocation | null {
    const connus = this.reglages.get(programme) ?? new Map<string, WebGLUniformLocation | null>();
    this.reglages.set(programme, connus);
    if (!connus.has(nom)) connus.set(nom, this.gl.getUniformLocation(programme, nom));
    return connus.get(nom)!;
  }

  chauffer(braises: readonly Braise[]): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.creuset);
    gl.viewport(0, 0, this.largeur, this.hauteur);
    gl.disable(gl.BLEND);
    gl.useProgram(this.fondre);
    gl.uniform2fv(
      this.reglage(this.fondre, 'braises'),
      braises.flatMap(({ chaleur, montee }) => [chaleur, montee]),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0 + UNITE_CHALEUR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  peindre(instant: number, vivante: boolean): void {
    const { gl } = this;
    const { width, height } = gl.canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.rougeoyer);
    gl.uniform1f(this.reglage(this.rougeoyer, 'instant'), instant);
    gl.uniform1f(this.reglage(this.rougeoyer, 'vivacite'), vivante ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vivante) this.envolerLesEtincelles(instant, width);
  }

  eteindre(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private envolerLesEtincelles(instant: number, largeur: number): void {
    const { gl } = this;
    gl.useProgram(this.etinceler);
    gl.uniform1f(this.reglage(this.etinceler, 'instant'), instant);
    gl.uniform1f(this.reglage(this.etinceler, 'grain'), largeur * TAILLE_DES_ETINCELLES);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, ETINCELLES);
  }

  private preparerLaFonte(muscles: number): WebGLProgram {
    const { gl } = this;
    const programme = compiler(gl, PLEIN_CADRE, FONDRE_LES_MUSCLES);
    gl.uniform1f(gl.getUniformLocation(programme, 'sens'), 1);
    gl.uniform1i(gl.getUniformLocation(programme, 'muscles'), UNITE_MUSCLES);
    gl.uniform1i(gl.getUniformLocation(programme, 'nombre'), muscles);
    return programme;
  }

  private preparerLeRougeoiement(): WebGLProgram {
    const { gl } = this;
    const programme = compiler(gl, PLEIN_CADRE, FAIRE_ROUGEOYER);
    gl.uniform1f(gl.getUniformLocation(programme, 'sens'), -1);
    gl.uniform1i(gl.getUniformLocation(programme, 'chaleur'), UNITE_CHALEUR);
    gl.uniform1i(gl.getUniformLocation(programme, 'metal'), UNITE_METAL);
    gl.uniform2f(gl.getUniformLocation(programme, 'taille'), this.largeur, this.hauteur);
    return programme;
  }

  private preparerLesEtincelles(): WebGLProgram {
    const { gl } = this;
    const programme = compiler(gl, ENVOLER_LES_ETINCELLES, PEINDRE_UNE_ETINCELLE);
    gl.uniform1i(gl.getUniformLocation(programme, 'chaleur'), UNITE_CHALEUR);
    return programme;
  }

  private chargerLesMuscles(couches: ImageBitmap[]): void {
    const { gl, largeur, hauteur } = this;
    const cible = gl.TEXTURE_2D_ARRAY;
    creerTexture(gl, UNITE_MUSCLES, cible, gl.LINEAR);
    gl.texStorage3D(cible, 1, gl.R8, largeur, hauteur, couches.length);
    couches.forEach((couche, rang) => {
      gl.texSubImage3D(cible, 0, 0, 0, rang, largeur, hauteur, 1, gl.RED, gl.UNSIGNED_BYTE, couche);
      couche.close();
    });
  }

  private chargerLeMetal(): void {
    const { gl } = this;
    creerTexture(gl, UNITE_METAL, gl.TEXTURE_2D, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, NIVEAUX_DE_CHALEUR, 1);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      NIVEAUX_DE_CHALEUR,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      paletteDuMetal(),
    );
  }

  private creerLeCreuset(): WebGLFramebuffer {
    const { gl, largeur, hauteur } = this;
    const chaleur = creerTexture(gl, UNITE_CHALEUR, gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR);
    const reductions = Math.floor(Math.log2(Math.max(largeur, hauteur))) + 1;
    gl.texStorage2D(gl.TEXTURE_2D, reductions, gl.R8, largeur, hauteur);
    const creuset = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, creuset);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, chaleur, 0);
    return creuset;
  }
}
