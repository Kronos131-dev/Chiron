// Supprime le compte local rempli par remplir.mjs, pour repartir d'un état neuf. Ne vise que l'API locale.
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { API, TRAVAIL } from '../commun.mjs';
import { FICHIER_COMPTE } from './donnees.mjs';

async function supprimer({ nom, motDePasse }) {
  const { token } = await (await fetch(`${API}/auth/authenticate`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: nom, password: motDePasse }),
  })).json();
  const { status } = await fetch(`${API}/profile/${encodeURIComponent(nom)}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } });
  console.log(nom, status);
}

const fichier = join(TRAVAIL, FICHIER_COMPTE);
if (existsSync(fichier)) {
  const { cible, figurants, ...principal } = JSON.parse(readFileSync(fichier, 'utf8'));
  if (cible !== API) throw new Error(`Ce compte vit sur ${cible}, il se supprime depuis l'application.`);
  await Promise.all([principal, ...figurants].map(supprimer));
  rmSync(fichier);
}
