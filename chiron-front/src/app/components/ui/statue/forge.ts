import { CADRES, Cadre } from '../../../shared/statue';
import { horsDefilement } from '../../../util/defilement';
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
const PATIENCE_MS = 10;

// WHY: découper une balise <img> la décode en entier à chaque morceau, sur le fil principal : une planche
// de quatorze muscles figeait un téléphone deux secondes. Lue en fichier, elle se décode une fois, à part.
async function lireLaPlanche(cadre: Cadre): Promise<ImageBitmap | null> {
  const reponse = await fetch(`/images/statue/${cadre}-chaleur.webp`);
  return reponse.ok ? createImageBitmap(await reponse.blob()) : null;
}

interface Nuanceurs {
  fondre: WebGLProgram;
  rougeoyer: WebGLProgram;
  etinceler: WebGLProgram;
}

function lancerLaCompilation(
  gl: WebGL2RenderingContext,
  sommets: string,
  fragments: string,
): WebGLProgram {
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
  return programme;
}

// WHY: poser une question à un nuanceur attend la fin de sa compilation, sur le fil principal. L'extension
// dit s'il est prêt sans attendre ; sans elle, on garde l'arrêt, faute de mieux.
async function compiler(gl: WebGL2RenderingContext): Promise<Nuanceurs> {
  const enParallele = gl.getExtension('KHR_parallel_shader_compile');
  const nuanceurs = {
    fondre: lancerLaCompilation(gl, PLEIN_CADRE, FONDRE_LES_MUSCLES),
    rougeoyer: lancerLaCompilation(gl, PLEIN_CADRE, FAIRE_ROUGEOYER),
    etinceler: lancerLaCompilation(gl, ENVOLER_LES_ETINCELLES, PEINDRE_UNE_ETINCELLE),
  };
  const enCours = (programme: WebGLProgram) =>
    enParallele && !gl.getProgramParameter(programme, enParallele.COMPLETION_STATUS_KHR);
  while (!gl.isContextLost() && Object.values(nuanceurs).some(enCours)) {
    await new Promise((suite) => setTimeout(suite, PATIENCE_MS));
  }
  return nuanceurs;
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
    { fondre, rougeoyer, etinceler }: Nuanceurs,
    { largeur, hauteur, muscles }: (typeof CADRES)[Cadre],
  ) {
    this.largeur = largeur;
    this.hauteur = hauteur;
    this.fondre = this.preparerLaFonte(fondre, muscles.length);
    this.rougeoyer = this.preparerLeRougeoiement(rougeoyer);
    this.etinceler = this.preparerLesEtincelles(etinceler);
    this.reserverLesMuscles(muscles.length);
    this.chargerLeMetal();
    this.creuset = this.creerLeCreuset();
  }

  static async allumer(toile: HTMLCanvasElement, cadre: Cadre): Promise<Forge | null> {
    const gl = toile.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const [nuanceurs, planche] = await Promise.all([
      compiler(gl),
      lireLaPlanche(cadre).catch(() => null),
    ]);
    await horsDefilement();
    if (!planche || gl.isContextLost()) return null;
    const forge = new Forge(gl, nuanceurs, CADRES[cadre]);
    for (const rang of CADRES[cadre].muscles.keys()) {
      await horsDefilement();
      forge.chargerLeMuscle(planche, rang);
    }
    planche.close();
    return forge;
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

  peindre(instant: number, vivacite: number): void {
    const { gl } = this;
    const { width, height } = gl.canvas;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.rougeoyer);
    gl.uniform1f(this.reglage(this.rougeoyer, 'instant'), instant);
    gl.uniform1f(this.reglage(this.rougeoyer, 'vivacite'), vivacite);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (vivacite) this.envolerLesEtincelles(instant, vivacite, width);
  }

  eteindre(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private envolerLesEtincelles(instant: number, vivacite: number, largeur: number): void {
    const { gl } = this;
    gl.useProgram(this.etinceler);
    gl.uniform1f(this.reglage(this.etinceler, 'instant'), instant);
    gl.uniform1f(this.reglage(this.etinceler, 'vivacite'), vivacite);
    gl.uniform1f(this.reglage(this.etinceler, 'grain'), largeur * TAILLE_DES_ETINCELLES);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, ETINCELLES);
  }

  private preparerLaFonte(programme: WebGLProgram, muscles: number): WebGLProgram {
    const { gl } = this;
    gl.useProgram(programme);
    gl.uniform1f(gl.getUniformLocation(programme, 'sens'), 1);
    gl.uniform1i(gl.getUniformLocation(programme, 'muscles'), UNITE_MUSCLES);
    gl.uniform1i(gl.getUniformLocation(programme, 'nombre'), muscles);
    return programme;
  }

  private preparerLeRougeoiement(programme: WebGLProgram): WebGLProgram {
    const { gl } = this;
    gl.useProgram(programme);
    gl.uniform1f(gl.getUniformLocation(programme, 'sens'), -1);
    gl.uniform1i(gl.getUniformLocation(programme, 'chaleur'), UNITE_CHALEUR);
    gl.uniform1i(gl.getUniformLocation(programme, 'metal'), UNITE_METAL);
    gl.uniform2f(gl.getUniformLocation(programme, 'taille'), this.largeur, this.hauteur);
    return programme;
  }

  private preparerLesEtincelles(programme: WebGLProgram): WebGLProgram {
    const { gl } = this;
    gl.useProgram(programme);
    gl.uniform1i(gl.getUniformLocation(programme, 'chaleur'), UNITE_CHALEUR);
    return programme;
  }

  private reserverLesMuscles(nombre: number): void {
    const { gl, largeur, hauteur } = this;
    creerTexture(gl, UNITE_MUSCLES, gl.TEXTURE_2D_ARRAY, gl.LINEAR);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, largeur, hauteur, nombre);
  }

  private chargerLeMuscle(planche: ImageBitmap, rang: number): void {
    const { gl, largeur, hauteur } = this;
    const cible = gl.TEXTURE_2D_ARRAY;
    gl.activeTexture(gl.TEXTURE0 + UNITE_MUSCLES);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, rang * hauteur);
    gl.texSubImage3D(cible, 0, 0, 0, rang, largeur, hauteur, 1, gl.RED, gl.UNSIGNED_BYTE, planche);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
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
