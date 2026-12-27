// Fabrique ce que « voit » la caméra pendant la scène du code-barres : le pot entre dans le champ, puis la main
// se stabilise. Le mouvement est écrit « ralenti » fois plus lent, comme le reste de la prise.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TRAVAIL } from '../commun.mjs';
import { CODE_BARRES } from '../simulateurs/produits.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const SECONDES = 30;
const ENTREE = 0.55;

export async function filmDuProduit(ralenti) {
  const film = join(TRAVAIL, `camera-${ralenti}.mjpeg`);
  if (existsSync(film)) return film;
  const image = join(TRAVAIL, 'produit.png');
  const navigateur = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await navigateur.newPage({ viewport: { width: 2000, height: 1500 } });
  await page.goto(`file://${join(import.meta.dirname, 'images', 'produit.html')}?code=${CODE_BARRES}`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: image });
  await navigateur.close();
  const entree = ENTREE * ralenti;
  const reste = `max(0,1-t/${entree})`;
  const x = `320+620*pow(${reste},2)+9*sin(t*1.9/${ralenti}*3)`;
  const y = `300-260*pow(${reste},2)+7*cos(t*1.4/${ralenti}*3)`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '20', '-t', String(SECONDES), '-i', image,
    '-vf', `crop=1360:1020:x='min(640,${x})':y='max(0,${y})',scale=1280:960,gblur=sigma=9:enable='lt(t,${entree * 0.8})',format=yuvj420p`,
    '-c:v', 'mjpeg', '-q:v', '3', '-f', 'mjpeg', film]);
  return film;
}
