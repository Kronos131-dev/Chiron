import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dresser, publics, repartir } from './serveur.mjs';

const COTE = 416;
const QUALITE = 0.52;
const BUDGET_MO = 12;
const OUVRIERS = 4;

const STATUES = { achille: 'images/poses', atalante: 'images/poses-atalante' };
const CHOIX = '--statue=';
const statue =
  process.argv.find((parametre) => parametre.startsWith(CHOIX))?.slice(CHOIX.length) ?? 'achille';
if (!STATUES[statue]) throw new Error(`Statue inconnue : ${statue}`);
const sortie = join(publics, STATUES[statue]);
const tout = process.argv.includes('--tout');

const catalogue = JSON.parse(await readFile(join(import.meta.dirname, 'catalogue.json'), 'utf8'));
const { ouvrir, fermer } = await dresser('studio.ts', statue);

await mkdir(sortie, { recursive: true });
const premier = await ouvrir();
const noms = await premier.evaluate((liste) => liste.map(window.nomDeLaPose), catalogue);
const poses = new Map();
noms.forEach((nom, rang) => nom && !poses.has(nom) && poses.set(nom, catalogue[rang]));

for (const fichier of await readdir(sortie)) {
  if (!poses.has(fichier.replace(/\.webp$/, ''))) await rm(join(sortie, fichier));
}
const file = [...poses].filter(([nom]) => tout || !existsSync(join(sortie, `${nom}.webp`)));
console.log(`${file.length} images à dessiner sur ${poses.size}`);

await repartir(file, premier, ouvrir, OUVRIERS, async (page, [nom, exercice]) => {
  const adresse = await page.evaluate(
    ([modele, cote, qualite]) => window.photographier(modele, cote, qualite),
    [exercice, COTE, QUALITE],
  );
  await writeFile(join(sortie, `${nom}.webp`), Buffer.from(adresse.split(',')[1], 'base64'));
});
fermer();

const tailles = await Promise.all(
  (await readdir(sortie)).map(async (fichier) => (await stat(join(sortie, fichier))).size),
);
const poids = tailles.reduce((somme, taille) => somme + taille, 0) / 1e6;
console.log(`${tailles.length} images, ${poids.toFixed(1)} Mo`);
if (poids > BUDGET_MO) {
  console.error(`Au-delà des ${BUDGET_MO} Mo prévus : baisser COTE ou QUALITE.`);
  process.exitCode = 1;
}
