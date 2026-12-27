// node demo/tournage/tourner.mjs [--essai] <scène…>   (--essai : vitesse réelle et une photo, sans rush)
import { ouvrirLePlateau, RALENTI, seConnecter } from './studio.mjs';
import { SCENES } from './scenes.mjs';

const demandes = process.argv.slice(2);
const essai = demandes.includes('--essai');
const noms = demandes.filter((mot) => !mot.startsWith('--'));
const { nom } = await seConnecter();

for (const scene of noms.length ? noms : Object.keys(SCENES)) {
  const { options = {}, ralenti = RALENTI, preparer, jouer } = SCENES[scene];
  const reglages = typeof options === 'function' ? await options({ ralenti, nom }) : options;
  const plateau = Object.assign(await ouvrirLePlateau({ ralenti: 1, ...reglages }), { essai });
  try {
    await preparer(plateau);
    await plateau.ralentir(ralenti);
    await plateau.tourner();
    await jouer(plateau);
    await plateau.couper(essai ? `essai-${scene}` : scene);
  } catch (erreur) {
    console.error(`${scene} : ${erreur.message.split('\n').slice(0, 4).join(' | ')}`);
    await plateau.photo(`echec-${scene}`);
    process.exitCode = 1;
  }
  await plateau.fermer();
}
