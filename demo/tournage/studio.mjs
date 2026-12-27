// Plateau de tournage : un navigateur connecté au compte de démo, une caméra, des gestes lisibles.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API, JOUR, SITE, TRAVAIL } from '../commun.mjs';
import { FICHIER_COMPTE } from '../compte/donnees.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const RALENTI = Number(process.env.DEMO_RALENTI ?? 6);
const RUSHES = join(TRAVAIL, 'rushes');
const DANS_LA_PAGE = readFileSync(join(import.meta.dirname, 'dans-la-page.js'), 'utf8');
// La densité passe par le navigateur entier et non par l'émulation : une page émulée se filme à 390 pixels de large.
const FORMATS = {
  mobile: { viewport: { width: 390, height: 800 }, densite: 2.25, tactile: true },
  ordinateur: { viewport: { width: 1440, height: 900 }, densite: 1.35, tactile: false },
  // Un écran étroit et dense : dans un carré du générique, le texte de l'app garde la taille qu'il a sur le téléphone.
  carre: { viewport: { width: 320, height: 640 }, densite: 3, tactile: true },
};

export async function seConnecter() {
  const { nom, motDePasse } = JSON.parse(readFileSync(join(TRAVAIL, FICHIER_COMPTE), 'utf8'));
  const reponse = await fetch(`${API}/auth/authenticate`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: nom, password: motDePasse }),
  });
  return { nom, jeton: (await reponse.json()).token };
}

export async function appelerLApi(methode, chemin, corps) {
  const { jeton } = await seConnecter();
  const reponse = await fetch(API + chemin, {
    method: methode, headers: { authorization: `Bearer ${jeton}`, 'content-type': 'application/json' }, body: corps && JSON.stringify(corps),
  });
  const texte = await reponse.text();
  if (!reponse.ok) throw new Error(`${methode} ${chemin} : ${reponse.status} ${texte.slice(0, 200)}`);
  return texte ? JSON.parse(texte) : null;
}

export async function ouvrirLePlateau({ format = 'mobile', camera = null, ralenti = RALENTI, heure = '18:30:00', stockage = {} } = {}) {
  process.env.CHROMIUM_WEBGL_RENDERER ??= 'swiftshader-llvm-fast';
  const { viewport, densite, tactile } = FORMATS[format];
  const navigateur = await chromium.launch({
    args: [
      `--force-device-scale-factor=${densite}`, `--window-size=${viewport.width},${viewport.height}`, '--hide-scrollbars',
      '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
      ...(camera ? [`--use-file-for-fake-video-capture=${camera}`] : []),
    ],
  });
  const contexte = await navigateur.newContext({
    viewport: null, hasTouch: tactile, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: 'dark', permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'], serviceWorkers: 'block',
  });
  const { nom, jeton } = await seConnecter();
  const depart = +new Date(`${JOUR}T${heure}+01:00`);
  await contexte.addInitScript(`(${DANS_LA_PAGE.replace(/^\/\/.*\n/gm, '').replace(/;\s*$/, '')})(${JSON.stringify({ ralenti, depart })})`);
  await contexte.addInitScript((valeurs) => {
    for (const [cle, valeur] of Object.entries(valeurs)) if (localStorage.getItem(cle) === null) localStorage.setItem(cle, valeur);
  }, { chiron_jwt: jeton, chiron_lang: 'fr', ...stockage });
  const page = await contexte.newPage();
  page.on('pageerror', (erreur) => console.error('  page :', erreur.message.split('\n')[0]));
  const cdp = await contexte.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / ralenti });
  return new Plateau({ navigateur, contexte, page, cdp, ralenti, format, nom });
}

class Plateau {
  constructor(outils) {
    Object.assign(this, outils);
    this.images = [];
    this.gestes = [];
    this.tourne = false;
    this.paliers = [{ reel: performance.now(), joue: 0, ralenti: this.ralenti }];
  }

  // Le temps de la scène, une fois rendue sa vitesse à chaque passage.
  joue(instant) {
    const { reel, joue, ralenti } = this.paliers.findLast((palier) => palier.reel <= instant) ?? this.paliers[0];
    return joue + (instant - reel) / ralenti;
  }

  async ralentir(ralenti) {
    if (this.essai) return;
    const reel = performance.now();
    this.paliers.push({ reel, joue: this.joue(reel), ralenti });
    this.ralenti = ralenti;
    await Promise.all([
      this.page.evaluate((valeur) => window.changerLeRalenti(valeur), ralenti),
      this.cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / ralenti }),
    ]);
  }

  attendre = (ms) => new Promise((suite) => setTimeout(suite, ms * this.ralenti));

  async aller(chemin) {
    await this.page.goto(SITE + chemin, { waitUntil: 'networkidle' });
  }

  // Navigation interne à l'application, sans recharger la page : ce qui a été chargé reste en mémoire.
  async allerDedans(chemin) {
    await this.page.evaluate((adresse) => {
      history.pushState({}, '', adresse);
      dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }, chemin);
    await this.page.waitForLoadState('networkidle');
    await this.attendre(500);
  }

  async prechauffer(...chemins) {
    for (const chemin of chemins) await this.allerDedans(chemin);
  }

  noter(nature, details = {}) {
    if (this.tourne) this.gestes.push({ a: performance.now(), nature, ...details });
  }

  // Le fil d'Ariane affiché à côté du téléphone : le chemin qui mène à la page.
  chemin(...etapes) {
    this.noter('chemin', { etapes });
  }

  repere(nom) {
    this.noter('repere', { nom });
  }

  async tourner() {
    this.dossier = null;
    this.tourne = true;
    this.debut = performance.now();
    this.cdp.on('Page.screencastFrame', this.recevoir);
    await this.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 4000, maxHeight: 4000, everyNthFrame: 1 });
  }

  recevoir = ({ data, sessionId, metadata }) => {
    this.images.push({ data, a: metadata.timestamp * 1000 - performance.timeOrigin });
    this.cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  };

  async couper(scene) {
    const fin = performance.now();
    await this.cdp.send('Page.stopScreencast');
    this.cdp.off('Page.screencastFrame', this.recevoir);
    this.tourne = false;
    const dossier = join(RUSHES, scene);
    rmSync(dossier, { recursive: true, force: true });
    mkdirSync(dossier, { recursive: true });
    const seconde = (instant) => (this.joue(instant) - this.joue(this.debut)) / 1000;
    const images = this.images.map(({ data, a }, rang) => {
      const fichier = `${String(rang).padStart(5, '0')}.jpg`;
      writeFileSync(join(dossier, fichier), Buffer.from(data, 'base64'));
      return { t: Math.max(0, seconde(a)), fichier };
    });
    const gestes = this.gestes.map(({ a, ...geste }) => ({ t: seconde(a), ...geste }));
    writeFileSync(join(dossier, 'prise.json'), JSON.stringify({ scene, format: this.format, duree: seconde(fin), viewport: FORMATS[this.format].viewport, images, gestes }, null, 1));
    console.log(`${scene} : ${seconde(fin).toFixed(1)} s, ${images.length} images (${(images.length / seconde(fin)).toFixed(0)} par seconde)`);
    this.images = [];
    this.gestes = [];
  }

  async toucher(cible, { attente = 380, appui = 110 } = {}) {
    const element = typeof cible === 'string' ? this.page.locator(cible).first() : cible;
    await element.waitFor({ state: 'visible' });
    const { x, y, width, height } = await element.boundingBox();
    await this.toucherA(x + width / 2, y + height / 2, { attente, appui });
  }

  async toucherA(x, y, { attente = 380, appui = 110 } = {}) {
    this.noter('touche', { x, y });
    await this.attendre(140);
    if (FORMATS[this.format].tactile) {
      await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await this.attendre(appui);
      await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await this.page.mouse.click(x, y);
    }
    await this.attendre(attente);
  }

  // Défilement animé dans la page : le doigt simulé par Playwright avance par à-coups.
  async defiler(distance, ms = 700, selecteur = null) {
    this.noter('defile', { distance, ms });
    await this.page.evaluate(async ({ distance, ms, selecteur }) => {
      const zone = selecteur ? document.querySelector(selecteur) : document.scrollingElement;
      const depart = zone.scrollTop;
      const debut = performance.now();
      const style = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      await new Promise((suite) => {
        const avancer = () => {
          const t = Math.min(1, (performance.now() - debut) / ms);
          zone.scrollTop = depart + distance * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
          if (t < 1) requestAnimationFrame(avancer);
          else suite();
        };
        avancer();
      });
      document.documentElement.style.scrollBehavior = style;
    }, { distance, ms, selecteur });
  }

  // Amène un élément au milieu de l'écran, même quand la page est très longue.
  async defilerVers(selecteur, ms = 600) {
    const ecart = await this.page.locator(selecteur).first().evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      return top + height / 2 - innerHeight / 2;
    });
    await this.defiler(ecart, ms);
    await this.attendre(120);
  }

  async glisser(x1, y1, x2, y2, ms) {
    this.noter('glisse', { x: x1, y: y1, x2, y2, ms });
    const toucher = (type, points) => this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    await toucher('touchStart', [{ x: x1, y: y1 }]);
    const depart = performance.now();
    for (let part = 0; part < 1;) {
      await new Promise((suite) => setTimeout(suite, 200));
      part = Math.min(1, (performance.now() - depart) / (ms * this.ralenti));
      const doux = part < 0.5 ? 2 * part ** 2 : 1 - (-2 * part + 2) ** 2 / 2;
      await toucher('touchMove', [{ x: x1 + (x2 - x1) * doux, y: y1 + (y2 - y1) * doux }]);
    }
    await toucher('touchEnd', []);
  }

  async saisir(champ, valeur) {
    await this.toucher(champ, { attente: 120 });
    await champ.fill(valeur);
  }

  async ecrire(texte, parLettre = 48) {
    for (const lettre of texte) {
      await this.page.keyboard.insertText(lettre);
      await this.attendre(parLettre);
    }
  }

  async faireDire(...phrases) {
    await this.page.evaluate((liste) => window.phrasesDuMicro.push(...liste), phrases.map((p) => (typeof p === 'string' ? { phrase: p } : p)));
  }

  photo = (nom) => this.page.screenshot({ path: join(TRAVAIL, 'reperage', `${nom}.png`) });

  fermer = () => this.navigateur.close();
}
