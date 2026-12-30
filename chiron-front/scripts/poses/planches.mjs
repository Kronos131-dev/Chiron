import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { dresser, repartir } from './serveur.mjs';

const COTE = 300;
const OUVRIERS = 4;

const parametres = process.argv.slice(2);
const reglage = (nom) =>
  parametres.find((parametre) => parametre.startsWith(`--${nom}=`))?.slice(nom.length + 3);
const instants = reglage('instants')?.split(',').map(Number);
const [dossier, ...demandes] = parametres.filter((parametre) => !parametre.startsWith('--'));
if (!dossier || !demandes.length) {
  console.error(
    'node scripts/poses/planches.mjs [--statue=atalante] [--instants=0,1.5,…] <dossier> "<exercice en anglais>" …',
  );
  process.exit(1);
}

const catalogue = JSON.parse(await readFile(join(import.meta.dirname, 'catalogue.json'), 'utf8'));
const file = demandes.map((nom) => {
  const exercice = catalogue.find(({ nomEn }) => nomEn === nom);
  if (!exercice) throw new Error(`Exercice absent du catalogue : ${nom}`);
  return exercice;
});

const sortie = resolve(dossier);
await mkdir(sortie, { recursive: true });
const { ouvrir, fermer } = await dresser('planches.ts', reglage('statue'));
await repartir(file, await ouvrir(), ouvrir, OUVRIERS, async (page, exercice) => {
  const adresse = await page.evaluate(
    ([modele, cote, moments]) => window.photographier(modele, cote, moments),
    [exercice, COTE, instants],
  );
  const nom = exercice.nomEn.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  await writeFile(join(sortie, `${nom}.webp`), Buffer.from(adresse.split(',')[1], 'base64'));
  console.log(nom);
});
fermer();
