// node demo/montage/monter.mjs [--vertical] [--musique fichier.mp3] [--morceaux 0,2] [--son] [--apercu 3,12.5,40] [--sortie fichier.mp4]
// Quatre navigateurs dessinent chacun un quart des images, ffmpeg assemble et pose la musique.
// --vertical compose la vidéo en 1080 × 1920, à côté de l'autre : rien n'est recadré, la page est redessinée.
// --morceaux ne redessine que ces quarts de la vidéo, --son aucun : le reste vient du rendu précédent.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { TRAVAIL } from '../commun.mjs';
import { derouler } from './deroule.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const IMAGES_PAR_SECONDE = 30;
const EQUIPES = 4;
const VOLUME_VISE = -14;
const DEPOT = join(import.meta.dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const option = (nom) => (process.argv.includes(nom) ? process.argv[process.argv.indexOf(nom) + 1] : null);

const vertical = process.argv.includes('--vertical');
const format = vertical ? 'vertical' : 'horizontal';
const ecran = vertical ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
const suffixe = vertical ? '-vertical' : '';
const fichierDuDeroule = join(TRAVAIL, `deroule${suffixe}.json`);
const deroule = derouler(format);
console.log(`Durée : ${deroule.duree.toFixed(1)} s`);
writeFileSync(fichierDuDeroule, JSON.stringify(deroule));

const serveur = createServer((requete, reponse) => {
  const chemin = normalize(decodeURIComponent(new URL(requete.url, 'http://x').pathname));
  const fichier = chemin.startsWith('/depot/') ? join(DEPOT, chemin.slice(7))
    : chemin.startsWith('/travail/') ? join(TRAVAIL, chemin.slice(9))
      : chemin === '/deroule.json' ? fichierDuDeroule : join(import.meta.dirname, chemin);
  if (!existsSync(fichier) || !statSync(fichier).isFile()) return reponse.writeHead(404).end();
  reponse.writeHead(200, { 'content-type': TYPES[extname(fichier)] ?? 'application/octet-stream', 'cache-control': 'max-age=60' });
  return createReadStream(fichier).pipe(reponse);
}).listen(0, '127.0.0.1');
await once(serveur, 'listening');
const site = `http://127.0.0.1:${serveur.address().port}/scene.html?format=${format}`;

async function ouvrir() {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: ecran });
  page.on('pageerror', (erreur) => console.error('page :', erreur.message));
  await page.goto(site);
  await page.waitForFunction(() => window.prete, null, { timeout: 60_000 });
  const cdp = await page.context().newCDPSession(page);
  const photographier = async (t) => {
    await page.evaluate((instant) => window.rendre(instant), t);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
    return Buffer.from(data, 'base64');
  };
  return { photographier, fermer: () => navigateur.close() };
}

// Un seul gain pour tout le morceau : une normalisation dynamique effacerait la montée d'un chapitre à l'autre.
function gainPour(musique) {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', musique, '-vn', '-t', String(deroule.duree), '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' });
  return VOLUME_VISE - Number(stderr.match(/I:\s+(-?[\d.]+) LUFS/g).at(-1).match(/-?[\d.]+/)[0]);
}

const apercu = option('--apercu');
if (apercu) {
  const dossier = join(TRAVAIL, `apercus${suffixe}`);
  mkdirSync(dossier, { recursive: true });
  const { photographier, fermer } = await ouvrir();
  for (const t of apercu.split(',').map(Number)) writeFileSync(join(dossier, `${t.toFixed(2).padStart(7, '0')}.jpg`), await photographier(t));
  await fermer();
} else {
  const musique = option('--musique') ?? join(TRAVAIL, `musique${suffixe}.wav`);
  if (!option('--musique')) execFileSync('python3', [join(import.meta.dirname, 'musique.py'), fichierDuDeroule, musique], { stdio: 'inherit' });
  const total = Math.round(deroule.duree * IMAGES_PAR_SECONDE);
  const choisis = process.argv.includes('--son') ? '' : option('--morceaux') ?? '0,1,2,3';
  const aDessiner = choisis.split(',').filter(Boolean).map(Number);
  const morceaux = await Promise.all(Array.from({ length: EQUIPES }, async (_, equipe) => {
    if (!aDessiner.includes(equipe)) return join(TRAVAIL, `morceau${suffixe}-${equipe}.mp4`);
    const [de, vers] = [equipe, equipe + 1].map((n) => Math.round((n * total) / EQUIPES));
    const fichier = join(TRAVAIL, `morceau${suffixe}-${equipe}.mp4`);
    const { photographier, fermer } = await ouvrir();
    const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(IMAGES_PAR_SECONDE), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', fichier], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let rang = de; rang < vers; rang++) {
      if (!film.stdin.write(await photographier(rang / IMAGES_PAR_SECONDE))) await once(film.stdin, 'drain');
      if ((rang - de) % 150 === 0) console.log(`équipe ${equipe} : ${rang - de}/${vers - de}`);
    }
    film.stdin.end();
    const [code] = await once(film, 'close');
    if (code) throw new Error(`ffmpeg a rendu ${code}`);
    await fermer();
    return fichier;
  }));
  const liste = join(TRAVAIL, `morceaux${suffixe}.txt`);
  writeFileSync(liste, morceaux.map((fichier) => `file '${fichier}'`).join('\n'));
  const sortie = option('--sortie') ?? join(TRAVAIL, `chiron-demo${suffixe}.mp4`);
  const fondu = deroule.duree - 1.6;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', liste, '-i', musique, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-af', `apad,afade=t=out:st=${fondu}:d=1.6,volume=${gainPour(musique).toFixed(2)}dB,alimiter=limit=0.84:level=disabled,aresample=48000`, '-c:a', 'aac', '-b:a', '256k', '-t', String(deroule.duree), '-movflags', '+faststart', sortie], { stdio: 'inherit' });
  console.log(sortie);
}
serveur.close();
