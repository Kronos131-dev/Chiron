import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { build } from 'esbuild';

// WHY: Playwright ne sert qu'ici, à la main. Il n'est pas une dépendance du projet pour ne pas alourdir
// chaque installation du pipeline : `npm install --no-save playwright` avant `npm run poses`.
const { chromium } = createRequire(import.meta.url)('playwright');

const COTE = 416;
const QUALITE = 0.55;
const BUDGET_MO = 12;
const OUVRIERS = 4;

const ici = import.meta.dirname;
const publics = join(ici, '../../public');
const sortie = join(publics, 'images/poses');
const tout = process.argv.includes('--tout');

const catalogue = JSON.parse(await readFile(join(ici, 'catalogue.json'), 'utf8'));
const [{ contents: studio }] = (
  await build({
    entryPoints: [join(ici, 'studio.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'esnext',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  })
).outputFiles;

const serveur = createServer(({ url }, reponse) => {
  const chemin = new URL(url, 'http://poses').pathname;
  if (chemin === '/') {
    reponse.setHeader('content-type', 'text/html');
    return reponse.end('<!doctype html><script type="module" src="/studio.js"></script>');
  }
  if (chemin === '/studio.js') {
    reponse.setHeader('content-type', 'text/javascript');
    return reponse.end(studio);
  }
  const fichier = join(publics, chemin);
  if (existsSync(fichier)) return createReadStream(fichier).pipe(reponse);
  reponse.writeHead(404).end();
}).listen(0);

// WHY: les pages d'un même navigateur partagent une seule carte graphique simulée, donc un seul cœur.
async function ouvrirUnStudio() {
  const navigateur = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await navigateur.newPage();
  await page.goto(`http://localhost:${serveur.address().port}`);
  await page.waitForFunction(() => window.photographier, null, { timeout: 120_000 });
  return page;
}

await mkdir(sortie, { recursive: true });
const premier = await ouvrirUnStudio();
const noms = await premier.evaluate((liste) => liste.map(window.nomDeLaPose), catalogue);
const poses = new Map();
noms.forEach((nom, rang) => nom && !poses.has(nom) && poses.set(nom, catalogue[rang]));

for (const fichier of await readdir(sortie)) {
  if (!poses.has(fichier.replace(/\.webp$/, ''))) await rm(join(sortie, fichier));
}
const file = [...poses].filter(([nom]) => tout || !existsSync(join(sortie, `${nom}.webp`)));
console.log(`${file.length} images à dessiner sur ${poses.size}`);

const renforts = Array.from({ length: OUVRIERS - 1 }, ouvrirUnStudio);
await Promise.all(
  [premier, ...renforts].map(async (ouverture) => {
    const page = await ouverture;
    for (let commande; (commande = file.pop()); ) {
      const [nom, exercice] = commande;
      const adresse = await page.evaluate(
        ([modele, cote, qualite]) => window.photographier(modele, cote, qualite),
        [exercice, COTE, QUALITE],
      );
      await writeFile(join(sortie, `${nom}.webp`), Buffer.from(adresse.split(',')[1], 'base64'));
    }
    await page.context().browser().close();
  }),
);
serveur.close();

const tailles = await Promise.all(
  (await readdir(sortie)).map(async (fichier) => (await stat(join(sortie, fichier))).size),
);
const poids = tailles.reduce((somme, taille) => somme + taille, 0) / 1e6;
console.log(`${tailles.length} images, ${poids.toFixed(1)} Mo`);
if (poids > BUDGET_MO) {
  console.error(`Au-delà des ${BUDGET_MO} Mo prévus : baisser COTE ou QUALITE.`);
  process.exitCode = 1;
}
