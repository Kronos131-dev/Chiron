// Sert le front construit en local, avec le repli sur index.html qu'attend le routeur Angular.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const racine = process.argv[2];
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon',
};

createServer((requete, reponse) => {
  const chemin = normalize(decodeURIComponent(new URL(requete.url, 'http://x').pathname));
  let fichier = join(racine, chemin);
  if (!existsSync(fichier) || statSync(fichier).isDirectory()) fichier = join(racine, 'index.html');
  reponse.writeHead(200, { 'content-type': TYPES[extname(fichier)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' });
  createReadStream(fichier).pipe(reponse);
}).listen(4200, '127.0.0.1', () => console.log('Front sur 4200'));
