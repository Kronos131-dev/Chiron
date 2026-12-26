import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const ici = import.meta.dirname;
const [sortie, ...demandes] = process.argv.slice(2);
if (!sortie) {
  console.error('node scripts/poses/mesurer.mjs <releves.json> ["<exercice en anglais>" …]');
  process.exit(1);
}

const atelier = await mkdtemp(join(tmpdir(), 'mesures-'));
const programme = join(atelier, 'mesurer.mjs');
await build({
  entryPoints: [join(ici, 'mesurer.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: programme,
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
});
const ouvriers = availableParallelism();
const releves = await Promise.all(
  Array.from({ length: ouvriers }, async (_, rang) => {
    const partiel = join(atelier, `${rang}.json`);
    const arguments_ = [programme, join(ici, '../..'), partiel, `${rang}/${ouvriers}`, ...demandes];
    const ouvrier = spawn(process.execPath, arguments_, { stdio: 'inherit' });
    const code = await new Promise((finir) => ouvrier.on('close', finir));
    if (code) throw new Error(`Mesure interrompue (code ${code})`);
    return JSON.parse(await readFile(partiel, 'utf8'));
  }),
).finally(() => rm(atelier, { recursive: true }));
const ensemble = Object.assign({}, ...releves);
await writeFile(resolve(sortie), JSON.stringify(ensemble, null, 1));
console.log(`${Object.keys(ensemble).length} gestes mesurés`);
