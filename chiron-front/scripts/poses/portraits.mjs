import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { dresser, publics, repartir } from './serveur.mjs';

const OUVRIERS = 4;
const QUALITE = 0.82;
const PORTRAIT = { largeur: 1200, hauteur: 1600, qualite: QUALITE };
const PANORAMA = { largeur: 2000, hauteur: 1240, qualite: QUALITE };
const EN_PIED = { largeur: 640, hauteur: 1536, qualite: QUALITE };
const TIRAGES = {
  buste: PORTRAIT,
  dos: PORTRAIT,
  jambes: PORTRAIT,
  'buste-large': PANORAMA,
  'dos-large': PANORAMA,
  'jambes-large': PANORAMA,
  pied: PORTRAIT,
  'pied-large': { largeur: 1760, hauteur: 2200, qualite: QUALITE },
  face: EN_PIED,
  verso: EN_PIED,
};

const [dossier, ...demandes] = process.argv.slice(2);
const sortie = dossier ? resolve(dossier) : join(publics, 'images/statue-atalante');
await mkdir(sortie, { recursive: true });
const file = Object.entries(TIRAGES).filter(
  ([cadre]) => !demandes.length || demandes.includes(cadre),
);

const { ouvrir, fermer } = await dresser('portraits.ts', 'atalante');
await repartir(file, await ouvrir(), ouvrir, OUVRIERS, async (page, [cadre, tirage]) => {
  const images = await page.evaluate(
    ([nom, format]) => window.photographier(nom, format),
    [cadre, tirage],
  );
  await Promise.all(
    ['', '-contre', '-chaleur'].map((suffixe, rang) =>
      writeFile(
        join(sortie, `${cadre}${suffixe}.webp`),
        Buffer.from(images[rang].split(',')[1], 'base64'),
      ),
    ),
  );
  console.log(cadre);
});
fermer();
