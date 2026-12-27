// node demo/montage/importer.mjs <enregistrement.mp4> <nom>
// Range un enregistrement d'écran filmé au téléphone parmi les rushes, pour que plan.mjs puisse le citer par son nom.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TRAVAIL } from '../commun.mjs';

const [film, nom] = process.argv.slice(2);
if (!film || !nom) throw new Error('Usage : importer.mjs <enregistrement.mp4> <nom>');
const IMAGES_PAR_SECONDE = 30;
const ECRAN = { width: 390, height: 800 };
const dossier = join(TRAVAIL, 'rushes', nom);
mkdirSync(dossier, { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', film, '-an', '-vf',
  `fps=${IMAGES_PAR_SECONDE},scale=878:1800:force_original_aspect_ratio=increase:flags=lanczos,unsharp=5:5:0.6:5:5:0,crop=878:1800`, '-q:v', '2', join(dossier, '%05d.jpg')], { stdio: 'inherit' });
const images = readdirSync(dossier).filter((fichier) => fichier.endsWith('.jpg')).sort().map((fichier, rang) => ({ fichier, t: rang / IMAGES_PAR_SECONDE }));
writeFileSync(join(dossier, 'prise.json'), JSON.stringify({ scene: nom, format: 'mobile', viewport: ECRAN, duree: images.at(-1).t, images, gestes: [] }));
console.log(`${nom} : ${images.at(-1).t.toFixed(1)} s, à citer dans plan.mjs avec « scene: '${nom}' »`);
