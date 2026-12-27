// Point d'entrée unique des services simulés : montre, modèle de langage, fiches produit.
import { createServer } from 'node:http';
import { modele } from './modele.mjs';
import { montre } from './montre.mjs';
import { produits } from './produits.mjs';

const PORT = 9191;

createServer(async (requete, reponse) => {
  const url = new URL(requete.url, `http://${requete.headers.host}`);
  const envoyer = (corps, statut = 200) =>
    reponse.writeHead(statut, { 'content-type': 'application/json' }).end(JSON.stringify(corps));
  try {
    const service = url.pathname.split('/')[1];
    if (service === 'montre') await montre(requete, reponse, url, envoyer);
    else if (service === 'modele') await modele(requete, reponse, envoyer);
    else if (service === 'produits') produits(url, envoyer);
    else envoyer({ error: 'inconnu' }, 404);
  } catch (erreur) {
    console.error(requete.method, url.pathname, erreur);
    if (!reponse.headersSent) envoyer({ error: { message: String(erreur) } }, 500);
  }
  console.log(requete.method, url.pathname, reponse.statusCode);
}).listen(PORT, '127.0.0.1', () => console.log(`Simulateurs sur ${PORT}`));
