// Une entrée par scène. « preparer » se joue hors caméra, « jouer » devant. chemin() écrit le fil d'Ariane
// affiché à côté du téléphone : c'est toujours le vrai trajet, touche par touche.
import { join } from 'node:path';
import { brancherLAssistant } from '../mcp/client.mjs';
import { filmDuProduit } from './camera.mjs';
import { appelerLApi } from './studio.mjs';

const RALENTI_3D = 26;
const IMAGES = join(import.meta.dirname, 'images');
const onglet = (nom) => `nav a:has-text("${nom}")`;
const section = (chemin) => `app-sections a[href="${chemin}"]`;
const libelle = (debut) => `button[aria-label^="${debut}"]`;
const VOIR = libelle('Voir le mouvement');
const COMPTE = libelle('Ouvrir le menu du compte');
const DICTER = 'button[aria-label*="icter"]';

const accueil = async (p, ...aPrecharger) => {
  await p.aller('/');
  await p.prechauffer(...aPrecharger);
  await p.allerDedans('/');
  await p.attendre(900);
};
const depuisLAccueil = (...aPrecharger) => (p) => accueil(p, ...aPrecharger);
const surLesRepas = async (p) => {
  await p.aller('/nutrition/repas');
  await p.attendre(600);
};
const resultatDuRepas = async (p) => {
  p.repere('envoi');
  await p.page.getByText('Repas enregistré').waitFor({ timeout: 60_000 });
  p.repere('resultat');
  await p.attendre(2300);
};

const estPret = (p) => p.page.getByText('Achille entre en scène').waitFor({ state: 'detached' });

// Achille met plusieurs secondes à se charger : on l'ouvre une première fois hors caméra.
const chaufferAchille = async (p, id) => {
  await p.aller(`/exercice/${id}`);
  await p.toucher(VOIR);
  await estPret(p);
  await p.attendre(400);
  await p.toucher(libelle('Fermer'));
};

const montrerAchille = (id, duree) => ({
  ralenti: RALENTI_3D,
  preparer: async (p) => {
    await p.aller(`/exercice/${id}`);
    await p.toucher(VOIR);
    await estPret(p);
    await p.attendre(300);
  },
  jouer: (p) => p.attendre(duree),
});

const versRepas = async (p) => {
  await p.attendre(350);
  p.chemin('Nutrition');
  await p.toucher(onglet('Nutrition'), { attente: 650 });
  p.chemin('Nutrition', 'Repas');
  await p.toucher('nav a[href="/nutrition/repas"]', { attente: 500 });
};

const versProgres = async (p) => {
  await p.attendre(350);
  p.chemin('Ton compte');
  await p.toucher(COMPTE, { attente: 480 });
  p.chemin('Ton compte', 'Progrès');
  await p.toucher('a[href="/statistics"]', { attente: 700 });
};

const LANCER_LA_COURSE = 'button:has-text("Lancer la course")';
const DEPART = { lat: 48.8606, lon: 2.3376 };
const METRES_PAR_DEGRE = 111_195;

// Une sortie déjà commencée, posée dans la mémoire de l'app comme elle l'y laisse elle-même, puis un GPS qui avance.
const reprendreLaCourse = ({ page, depart, metresParDegre, kmh, km }) => {
  const [, , routineId, , exoId] = page.split('/');
  const maintenant = Date.now();
  const vitesse = kmh / 3.6;
  const secondes = Math.round((km * 1000) / vitesse);
  const position = (s) => ({ lat: depart.lat + (s * vitesse) / metresParDegre, lon: depart.lon });
  const points = Array.from({ length: Math.floor(secondes / 4) + 1 }, (_, n) => ({ ...position(n * 4), t: maintenant - (secondes - n * 4) * 1000, alt: null }));
  localStorage.setItem('chiron.course', JSON.stringify({ routineId, exoId, points, msAccumules: 0, repriseA: maintenant - secondes * 1000, cibleMinParKm: 5, paliersAnnonces: Math.floor(km) }));
  navigator.geolocation.watchPosition = (recevoir) => setInterval(() => {
    const { lat, lon } = position((Date.now() - maintenant) / 1000 + secondes);
    recevoir({ timestamp: Date.now(), coords: { latitude: lat, longitude: lon, accuracy: 4, altitude: null } });
  }, 1000);
};

// Les carrés du générique : un écran par fonctionnalité que les chapitres n'ont pas montrée.
const carre = (preparer, jouer) => ({ options: { format: 'carre' }, preparer, jouer });
const defilerDoucement = (distance, ms) => async (p) => {
  await p.attendre(700);
  await p.defiler(distance, ms);
  await p.attendre(900);
};

export const SCENES = {
  'carre-semaine': carre(async (p) => {
    await p.aller('/nutrition/semaine');
    await p.defiler(150, 50);
    await p.attendre(500);
  }, defilerDoucement(560, 4200)),
  'carre-planning': carre(async (p) => {
    await p.aller('/nutrition');
    await p.attendre(900);
  }, async (p) => {
    await p.attendre(700);
    await p.toucher(libelle('mercredi'), { attente: 4200 });
  }),
  'carre-salle': carre(async (p) => {
    const { salles } = await appelerLApi('GET', '/salles');
    await p.aller(`/salles/${salles.find(({ nom }) => nom === 'Palestre du Lion').id}`);
    await p.attendre(500);
    await p.defilerVers('text="Dos"', 50);
    await p.attendre(400);
  }, defilerDoucement(330, 3600)),
  'carre-muscles': carre(async (p) => {
    await p.aller('/');
    await p.attendre(700);
    await p.defilerVers('#titre-muscles', 50);
    await p.attendre(1500);
    await p.defilerVers('app-carte-muscles app-statue', 50);
    await p.attendre(600);
  }, defilerDoucement(250, 2600)),
  'carre-bilan': carre(async (p) => {
    await p.aller('/bilan');
    await p.attendre(900);
  }, defilerDoucement(320, 3000)),
  'carre-course': carre(async (p) => {
    await p.aller('/programme');
    await p.attendre(500);
    await p.defilerVers(libelle('Commencer Sortie longue'), 50);
    await p.toucher(libelle('Commencer Sortie longue'), { attente: 1500 });
    await p.defilerVers(LANCER_LA_COURSE, 50);
    await p.toucher(LANCER_LA_COURSE, { attente: 1200 });
    const { pathname } = new URL(p.page.url());
    await p.toucher(libelle('Retour à la séance'), { attente: 900 });
    await p.page.evaluate(reprendreLaCourse, { page: pathname, depart: DEPART, metresParDegre: METRES_PAR_DEGRE, kmh: 12.4, km: 7.38 });
    await p.defilerVers(LANCER_LA_COURSE, 50);
    await p.toucher(LANCER_LA_COURSE, { attente: 3500 });
  }, (p) => p.attendre(6500)),
  'carre-squat': {
    ralenti: RALENTI_3D,
    options: { format: 'carre' },
    preparer: async (p) => {
      await p.aller('/exercice/64');
      await p.toucher(VOIR);
      await estPret(p);
      await p.glisser(250, 330, 205, 330, 400);
      await p.attendre(300);
    },
    jouer: (p) => p.attendre(6500),
  },

  geste: {
    preparer: async (p) => {
      await chaufferAchille(p, 64);
      await p.toucher(onglet("Aujourd'hui"), { attente: 1200 });
    },
    jouer: async (p) => {
      await p.attendre(700);
      p.chemin('Séances');
      await p.toucher(onglet('Séances'), { attente: 520 });
      p.chemin('Séances', 'Exercices');
      await p.toucher(section('/bibliotheque'), { attente: 700 });
      await p.toucher('input[type=search]', { attente: 200 });
      await p.ecrire('squat', 75);
      await p.attendre(450);
      p.chemin('Séances', 'Exercices', 'Squat à la barre');
      await p.toucher('text="Squat à la barre"', { attente: 750 });
      await p.toucher(VOIR, { attente: 200 });
      await estPret(p);
      p.repere('achille');
      await p.ralentir(RALENTI_3D);
      await p.attendre(1500);
      await p.glisser(300, 470, 90, 455, 1100);
      await p.attendre(1300);
    },
  },
  'achille-souleve': montrerAchille(47, 3000),
  'achille-couche': montrerAchille(44, 3000),
  'achille-traction': montrerAchille(560, 3000),

  salle: {
    preparer: async (p) => {
      p.assistant = await brancherLAssistant();
      await accueil(p, '/settings', '/salles', '/assistants');
    },
    jouer: async (p) => {
      await p.attendre(350);
      p.chemin('Ton compte');
      await p.toucher(COMPTE, { attente: 420 });
      p.chemin('Ton compte', 'Réglages');
      await p.toucher('a[href="/settings"]', { attente: 420 });
      await p.defilerVers('a[href="/salles"]', 520);
      p.chemin('Ton compte', 'Réglages', 'Mes salles');
      await p.toucher('a[href="/salles"]', { attente: 480 });
      p.chemin('Ton compte', 'Réglages', 'Mes salles', 'Palestre du Lion');
      await p.toucher('text="Palestre du Lion"', { attente: 800 });
      p.chemin('Mes salles', 'Palestre du Lion', 'Depuis une photo');
      await p.toucher('a[href="/assistants"]', { attente: 900 });
      p.repere('assistant');
      p.noter('outil', { nom: 'chercherExercices', reponse: await p.assistant.appeler('chercherExercices', { texte: 'pectoraux', materiel: 'MACHINE' }) });
      await p.attendre(500);
      p.noter('outil', {
        nom: 'enregistrerSalle',
        reponse: await p.assistant.appeler('enregistrerSalle', { nom: 'Palestre du Lion', machines: [{ exercice: '#456', repere: 'Double axe, à droite' }] }),
      });
      await p.attendre(900);
      p.chemin('Ton compte', 'Réglages', 'Mes salles', 'Palestre du Lion');
      await p.toucher('app-header button, app-header a', { attente: 0 });
      await p.page.getByText('Développé pectoraux à la machine').waitFor();
      p.repere('apparue');
      await p.attendre(2200);
    },
  },

  seance: {
    preparer: accueil,
    jouer: async (p) => {
      await p.attendre(700);
      p.chemin('Aujourd’hui', 'Commencer');
      await p.toucher('text="Commencer"', { attente: 1500 });
      await p.faireDire({ phrase: '6 à 110', attente: 350, parMot: 230 });
      p.repere('dictee');
      await p.toucher(DICTER, { attente: 0 });
      await p.attendre(2900);
      await p.faireDire({ phrase: "Non, c'était 7 reps", attente: 300, parMot: 200 });
      p.repere('correction');
      await p.toucher(DICTER, { attente: 0 });
      await p.attendre(2900);
      await p.toucher(libelle('Fermer'), { attente: 1700 });
    },
  },

  'repas-texte': {
    preparer: depuisLAccueil('/nutrition', '/nutrition/repas'),
    jouer: async (p) => {
      await versRepas(p);
      await p.toucher('app-redaction button:has-text("Écrire")', { attente: 250 });
      await p.ecrire('200 g de riz cuit, 3 œufs et un avocat', 34);
      await p.attendre(200);
      await p.toucher(libelle('Envoyer'), { attente: 0 });
      await resultatDuRepas(p);
    },
  },
  'repas-voix': {
    preparer: surLesRepas,
    jouer: async (p) => {
      p.chemin('Nutrition', 'Repas');
      await p.attendre(250);
      await p.faireDire({ phrase: 'Un pavé de saumon avec une bonne portion de pommes de terre', attente: 300, parMot: 150 });
      await p.toucher('app-redaction button:has-text("Dicter")', { attente: 0 });
      await resultatDuRepas(p);
    },
  },
  'repas-photo': {
    preparer: surLesRepas,
    jouer: async (p) => {
      p.chemin('Nutrition', 'Repas');
      await p.attendre(250);
      const choix = p.page.waitForEvent('filechooser');
      await p.toucher('app-redaction button:has-text("Photo")', { attente: 150 });
      await (await choix).setFiles(join(IMAGES, 'assiette.jpg'));
      await resultatDuRepas(p);
    },
  },
  'code-barres': {
    options: async ({ ralenti }) => ({ camera: await filmDuProduit(ralenti) }),
    preparer: surLesRepas,
    jouer: async (p) => {
      p.chemin('Nutrition', 'Repas');
      await p.attendre(300);
      await p.toucher('button:has-text("Scanner un code-barres")', { attente: 0 });
      p.repere('scan');
      await p.page.getByText('Place le code-barres').waitFor();
      await p.page.getByText('Place le code-barres').waitFor({ state: 'detached' });
      p.repere('trouve');
      await p.attendre(1900);
    },
  },

  journal: {
    preparer: depuisLAccueil('/programme', '/journal'),
    jouer: async (p) => {
      await p.attendre(400);
      p.chemin('Séances');
      await p.toucher(onglet('Séances'), { attente: 520 });
      p.chemin('Séances', 'Journal');
      await p.toucher(section('/journal'), { attente: 900 });
      await p.toucher(libelle('Mois précédent'), { attente: 700 });
      await p.toucher(libelle('Mois précédent'), { attente: 700 });
      await p.toucher(libelle('Mois suivant'), { attente: 300 });
      await p.toucher(libelle('Mois suivant'), { attente: 600 });
      await p.defiler(430, 700);
      await p.attendre(300);
      await p.toucher('text="Poussée"', { attente: 1100 });
      await p.defiler(430, 800);
      await p.attendre(700);
    },
  },
  progres: {
    preparer: depuisLAccueil('/statistics'),
    jouer: async (p) => {
      await versProgres(p);
      await p.toucher('button:has-text("Exercices")', { attente: 600 });
      await p.toucher('input[placeholder^="Rechercher un exercice"]', { attente: 150 });
      await p.ecrire('squat', 70);
      await p.attendre(350);
      p.chemin('Ton compte', 'Progrès', 'Squat à la barre');
      await p.toucher('button:has-text("Squat à la barre")', { attente: 1700 });
    },
  },
  montre: {
    preparer: depuisLAccueil('/fitbit'),
    jouer: async (p) => {
      await p.attendre(300);
      p.chemin('Santé');
      await p.toucher(onglet('Santé'), { attente: 1700 });
      await p.defiler(560, 1000);
      await p.attendre(900);
      await p.defiler(560, 1000);
      await p.attendre(800);
    },
  },

  agora: {
    preparer: depuisLAccueil('/agora', '/profile/Atalante', '/programme'),
    jouer: async (p) => {
      await p.attendre(300);
      p.chemin('Agora');
      await p.toucher(onglet('Agora'), { attente: 1000 });
      p.chemin('Agora', 'Atalante');
      await p.toucher('text="Atalante"', { attente: 1500 });
      await p.defiler(520, 800);
      await p.attendre(350);
      p.repere('copie');
      await p.toucher('button[aria-label="Copier Cuisses de marbre"]', { attente: 900 });
      p.chemin('Séances');
      await p.toucher(onglet('Séances'), { attente: 1600 });
    },
  },
  rangs: {
    options: ({ nom }) => ({ stockage: { [`chiron_rang_vu:${nom}`]: '5' } }),
    preparer: depuisLAccueil('/statistics', '/tresor'),
    jouer: async (p) => {
      await versProgres(p);
      p.chemin('Ton compte', 'Progrès', 'Rangs');
      await p.toucher(section('/tresor'), { attente: 1300 });
      p.repere('ecus');
      await p.defiler(2150, 2600);
      await p.attendre(200);
      await p.defiler(-1590, 900);
      await p.attendre(150);
      p.repere('record');
      await p.toucher('button:has-text("Mettre à jour")', { attente: 500 });
      await p.saisir(p.page.locator('input[type=number]').nth(0), '95');
      await p.attendre(250);
      await p.saisir(p.page.locator('input[type=number]').nth(1), '6');
      await p.attendre(650);
      await p.toucher('text="Confirmer"', { attente: 700 });
      await p.defiler(-600, 600);
      await p.attendre(900);
      p.chemin('Aujourd’hui');
      await p.toucher(onglet("Aujourd'hui"), { attente: 600 });
      p.chemin('Ton compte');
      await p.toucher(COMPTE, { attente: 420 });
      p.chemin('Ton compte', 'Mon profil');
      p.repere('montee');
      await p.toucher('text="Voir mon profil"', { attente: 3800 });
    },
  },

  coach: {
    preparer: depuisLAccueil('/chat'),
    jouer: async (p) => {
      await p.attendre(300);
      p.chemin('Coach');
      await p.toucher(onglet('Coach'), { attente: 750 });
      await p.toucher('textarea', { attente: 200 });
      await p.ecrire('Je force au squat ce soir ? Si oui, règle ma séance.', 30);
      await p.attendre(200);
      p.repere('envoi');
      await p.toucher(libelle('Envoyer'), { attente: 0 });
      await p.page.getByText('Tu as dormi').waitFor({ timeout: 90_000 });
      p.repere('reponse');
      await p.page.getByText('Ta séance est réglée').waitFor({ timeout: 90_000 });
      await p.attendre(2600);
    },
  },
  assistant: {
    preparer: async (p) => {
      p.assistant = await brancherLAssistant();
      await accueil(p, '/settings', '/assistants');
    },
    jouer: async (p) => {
      await p.attendre(300);
      p.chemin('Ton compte');
      await p.toucher(COMPTE, { attente: 380 });
      p.chemin('Ton compte', 'Réglages');
      await p.toucher('a[href="/settings"]', { attente: 380 });
      await p.defilerVers('a[href="/assistants"]', 520);
      p.chemin('Ton compte', 'Réglages', 'Connecter une IA');
      await p.toucher('a[href="/assistants"]', { attente: 900 });
      await p.toucher('text="Copier l’adresse"', { attente: 900 });
      await p.defiler(430, 600);
      await p.attendre(500);
      p.repere('assistant');
      await p.toucher(onglet("Aujourd'hui"), { attente: 900 });
      p.chemin('Aujourd’hui');
      for (const [nom, valeurs] of [['lireBilan', { nbSemaines: 12 }], ['lireRecuperation', {}], ['lireMuscles', {}]]) {
        p.noter('outil', { nom, reponse: await p.assistant.appeler(nom, valeurs) });
        await p.attendre(700);
      }
      p.noter('outil', {
        nom: 'preparerSeance',
        reponse: await p.assistant.appeler('preparerSeance', {
          titre: "Jambes d'airain", salle: 'Palestre du Lion',
          exercices: [
            { nom: 'Squat à la barre', series: 5, reps: 5, poids: 110, repos: 180 },
            { nom: 'Soulevé de terre roumain à la barre', series: 3, reps: 8, poids: 100, repos: 150 },
            { nom: 'Presse à cuisses', series: 3, reps: 10, poids: 190, repos: 120 },
          ],
        }),
      });
      await p.attendre(600);
      await p.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      p.repere('prete');
      await p.attendre(2600);
    },
  },

  ordinateur: {
    options: { format: 'ordinateur' },
    preparer: depuisLAccueil('/fitbit', '/agora', '/programme'),
    jouer: async (p) => {
      await p.attendre(1700);
      for (const nom of ['Santé', 'Agora', 'Séances']) await p.toucher(`${onglet(nom)} >> visible=true`, { attente: 1700 });
    },
  },
};
