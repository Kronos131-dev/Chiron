// Photographie chaque écran du compte, pour vérifier qu'aucun n'est vide ou en erreur avant de tourner.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { TRAVAIL } from '../commun.mjs';
import { ouvrirLePlateau } from './studio.mjs';

mkdirSync(join(TRAVAIL, 'reperage'), { recursive: true });
const PAGES = (process.argv[2] ?? '/,/programme,/journal,/bibliotheque,/exercice/64,/statistics,/tresor,/fitbit,/agora,/nutrition,/nutrition/repas,/nutrition/semaine,/chat,/salles,/assistants,/bilan,/profile/Atalante,/profile').split(',');
const format = process.argv[3] ?? 'mobile';
const lots = Array.from({ length: 3 }, (_, rang) => PAGES.filter((_, i) => i % 3 === rang));
await Promise.all(lots.map(async (chemins) => {
  const plateau = await ouvrirLePlateau({ ralenti: 1, format });
  for (const chemin of chemins) {
    try {
      await plateau.aller(chemin);
      await plateau.attendre(1500);
      await plateau.photo(`${format}${chemin.replaceAll('/', '_')}`);
    } catch (erreur) {
      console.error(chemin, erreur.message.split('\n')[0]);
    }
  }
  await plateau.fermer();
}));
