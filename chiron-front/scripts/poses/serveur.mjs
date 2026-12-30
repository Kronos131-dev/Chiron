import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { build } from 'esbuild';

// WHY: Playwright ne sert qu'ici, à la main. Il n'est pas une dépendance du projet pour ne pas alourdir
// chaque installation du pipeline : `npm install --no-save playwright` avant `npm run poses`.
const { chromium } = createRequire(import.meta.url)('playwright');

const ici = import.meta.dirname;
export const publics = join(ici, '../../public');

async function assembler(entree) {
  const { outputFiles } = await build({
    entryPoints: [join(ici, entree)],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'esnext',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  });
  return outputFiles[0].contents;
}

export async function dresser(entree, statue = 'achille') {
  const studio = await assembler(entree);
  const serveur = createServer(({ url }, reponse) => {
    const chemin = decodeURIComponent(new URL(url, 'http://poses').pathname);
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
  const ouvrir = async () => {
    const navigateur = await chromium.launch({
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    const page = await navigateur.newPage();
    await page.goto(`http://localhost:${serveur.address().port}/?statue=${statue}`);
    await page.waitForFunction(() => window.photographier, null, { timeout: 120_000 });
    return page;
  };

  return { ouvrir, fermer: () => serveur.close() };
}

export async function repartir(file, premier, ouvrir, ouvriers, travailler) {
  const renforts = Array.from({ length: Math.max(0, Math.min(ouvriers, file.length) - 1) }, ouvrir);
  await Promise.all(
    [premier, ...renforts].map(async (ouverture) => {
      const page = await ouverture;
      for (let commande; (commande = file.pop()); ) await travailler(page, commande);
      await page.context().browser().close();
    }),
  );
}
