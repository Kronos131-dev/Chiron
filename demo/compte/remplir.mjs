// Remplit un compte de démonstration par l'API publique, comme le ferait l'application.
//   node demo/compte/remplir.mjs                                  compte local complet, montre et athlètes publics
//   node demo/compte/remplir.mjs --cible https://exemple.fr/api   le compte seul, daté d'aujourd'hui
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API, decaler, entier, entre, hasard, JOUR, jourDeSemaine, lundiDe, TRAVAIL } from '../commun.mjs';
import { CODE_BARRES } from '../simulateurs/produits.mjs';
import { ATHLETES, FICHIER_COMPTE, HEROS, PROGRAMMES, RECETTES, RECORDS, SEMAINE_TYPE, SEMAINES, SEUILS } from './donnees.mjs';

const argument = process.argv.indexOf('--cible');
const cible = argument > 0 ? process.argv[argument + 1].replace(/\/$/, '') : API;
const local = cible === API;
const aujourdhui = local ? JOUR : new Date().toISOString().slice(0, 10);

// Chaque compte a son client : l'athlète principal et les figurants se remplissent en même temps.
async function requeter(avec, methode, chemin, corps) {
  const reponse = await fetch(cible + chemin, {
    method: methode,
    headers: { 'content-type': 'application/json', ...(avec ? { authorization: `Bearer ${avec}` } : {}) },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  const texte = await reponse.text();
  if (!reponse.ok) throw new Error(`${methode} ${chemin} → ${reponse.status} ${texte.slice(0, 300)}`);
  try {
    return JSON.parse(texte);
  } catch {
    return texte;
  }
}

async function parLots(taches, taille = 6) {
  const file = [...taches];
  await Promise.all(Array.from({ length: taille }, async () => {
    while (file.length) await file.shift()();
  }));
}

const clientDe = (jeton) => (methode, chemin, corps) => requeter(jeton, methode, chemin, corps);

const inscrire = async (nom) => {
  const password = randomBytes(12).toString('base64url') + '-9a';
  const email = `${nom.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase()}@demo.invalid`;
  const { token } = await requeter(null, 'POST', '/auth/register', { username: nom, email, password });
  return { nom, password, appeler: clientDe(token) };
};

let catalogue;
const fiche = (nom) => {
  const trouvee = catalogue.get(nom);
  if (!trouvee) throw new Error(`Exercice absent du catalogue : ${nom}`);
  return trouvee;
};

const arrondi = (poids, pas) => Math.round(poids / pas) * pas;

// Une charge monte par paliers, avec une semaine d'allègement sur quatre : c'est ce qui rend une courbe
// de progression crédible.
function series(exercice, semaine, tirage, force) {
  if (exercice.dureeMin) {
    const dureeMin = Math.round(exercice.dureeMin - (exercice.gain ?? 0) * semaine);
    return [{ dureeMin, distanceM: exercice.distanceM }];
  }
  const allegee = semaine % 4 === 2;
  const progres = (semaine / (SEMAINES - 1)) * exercice.gain * force;
  const poids = Math.max(0, arrondi((exercice.poids * force + progres) * (allegee ? 0.9 : 1), exercice.pas ?? 2.5));
  return Array.from({ length: exercice.series }, (_, rang) => ({
    poids,
    reps: Math.max(3, exercice.reps - (rang >= exercice.series - 1 ? entier(tirage, 0, 2) : 0) + (allegee ? 1 : 0)),
  }));
}

const exerciceDto = (exercice, lesSeries) => ({
  nom: exercice.nom,
  exerciceDefinitionId: fiche(exercice.nom).id,
  commentaire: exercice.consigne ?? null,
  series: lesSeries,
  blockId: exercice.bloc ?? null,
  blockType: exercice.bloc ? 'SUPERSET' : null,
  unilateral: false,
  reposSecondes: exercice.repos ?? 120,
  charges: fiche(exercice.nom).charges,
});

const heureDe = (jour, heure, minutes) => {
  const [h, m] = heure.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${jour}T${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}:00`;
};

async function creerProgrammes(appeler, programmes, force = 1) {
  const ids = new Map();
  for (const programme of programmes) {
    const cible = programme.exercices.map((e) => exerciceDto(e, series(e, SEMAINES - 1, () => 0, force)));
    const reponse = await appeler('POST', '/programmes', { titre: programme.titre, note: programme.note, historique: false, exercices: cible });
    ids.set(programme.titre, Number(String(reponse).match(/\d+/)[0]));
  }
  return ids;
}

async function remplirJournal(appeler, programmes, ids, salles, force = 1, semaines = SEMAINES) {
  const lundi = lundiDe(aujourdhui);
  for (let semaine = SEMAINES - semaines; semaine < SEMAINES; semaine++) {
    for (const programme of programmes) {
      const jour = decaler(lundi, (semaine - SEMAINES + 1) * 7 + programme.jour);
      const tirage = hasard(`${programme.titre}-${jour}`);
      if (jour >= aujourdhui || (semaine < SEMAINES - 2 && tirage() < 0.06)) continue;
      const decalage = entier(tirage, -12, 12);
      await appeler('POST', '/programmes', {
        titre: programme.titre,
        note: programme.notes?.[semaine] ?? null,
        startTime: heureDe(jour, programme.heure, decalage),
        endTime: heureDe(jour, programme.heure, decalage + programme.minutes + entier(tirage, -5, 6)),
        historique: true,
        modeleId: ids.get(programme.titre),
        salleId: programme.dehors ? null : salles?.[programme.jour === 2 ? 1 : 0] ?? null,
        cleEnvoi: `demo-${programme.titre}-${jour}`.slice(0, 60),
        exercices: programme.exercices.map((e) => exerciceDto(e, series(e, semaine, tirage, force))),
      });
    }
  }
}

async function remplirSalles(appeler) {
  const ids = [];
  for (const salle of HEROS.salles) {
    const { id } = await appeler('POST', '/salles', { nom: salle.nom });
    ids.push(id);
    for (const [nom, repere] of salle.exercices) await appeler('PUT', `/salles/${id}/exercices/${fiche(nom).id}`, { repere });
  }
  return ids;
}

async function alimentsDe(appeler) {
  const ids = new Map();
  const noms = [...new Set(RECETTES.flatMap(({ ingredients }) => ingredients.map(([nom]) => nom)))];
  for (const nom of noms) {
    if (nom === 'Skyr') {
      ids.set(nom, local ? (await appeler('GET', `/nutrition/aliments/code-barres/${CODE_BARRES}`)).id : null);
      continue;
    }
    const trouves = await appeler('GET', `/nutrition/aliments?q=${encodeURIComponent(nom)}`);
    ids.set(nom, (trouves.find((a) => a.nom === nom) ?? trouves[0])?.id);
  }
  return ids;
}

async function remplirNutrition(appeler) {
  await appeler('PUT', '/nutrition/objectif', { activite: 'MODERE', but: 'PRISE', automatique: true });
  const aliments = await alimentsDe(appeler);
  const recettes = new Map();
  for (const { nom, ingredients } of RECETTES) {
    const lignes = ingredients.filter(([i]) => aliments.get(i)).map(([i, quantiteG]) => ({ alimentId: aliments.get(i), quantiteG }));
    recettes.set(nom, await appeler('POST', '/nutrition/recettes', { nom, portions: 1, ingredients: lignes }));
  }
  const prevusDuJour = new Map();
  const JOURS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  for (const [rang, repas] of SEMAINE_TYPE.entries()) {
    for (const [moment, nom] of Object.entries(repas)) {
      const prevu = await appeler('POST', '/nutrition/semaine', { jourSemaine: JOURS[rang], moment, recetteId: recettes.get(nom).id, quantite: 1 });
      if (rang === jourDeSemaine(aujourdhui)) prevusDuJour.set(moment, prevu.id);
    }
  }
  const taches = [];
  for (let recul = SEMAINES * 7 - 1; recul >= 0; recul--) {
    const jour = decaler(aujourdhui, -recul);
    const tirage = hasard(`repas-${jour}`);
    for (const [moment, nom] of Object.entries(SEMAINE_TYPE[jourDeSemaine(jour)])) {
      if (recul === 0 && (moment === 'COLLATION' || moment === 'DINER')) continue;
      if (recul > 0 && tirage() < 0.05) continue;
      const portions = Math.round(entre(tirage, 0.88, 1.12) * 20) / 20;
      const repas = recul === 0 ? { repasPrevuId: prevusDuJour.get(moment) } : { recetteId: recettes.get(nom).id, portions };
      taches.push(() => appeler('POST', '/nutrition/consommations', { cle: `demo-${jour}-${moment}`, jour, moment, ...repas }));
    }
    if (recul % 3 === 0) {
      const avance = 1 - recul / (SEMAINES * 7);
      const poidsKg = Math.round((HEROS.poidsDebut + avance * (HEROS.poids - HEROS.poidsDebut) + entre(tirage, -0.25, 0.25)) * 10) / 10;
      taches.push(() => appeler('POST', '/nutrition/pesees', { jour, poidsKg: recul === 0 ? HEROS.poids : poidsKg }));
    }
  }
  await parLots(taches);
}

async function remplirForme(appeler) {
  const taches = [];
  for (let recul = SEMAINES * 7 - 1; recul >= 0; recul--) {
    const date = decaler(aujourdhui, -recul);
    const tirage = hasard(`forme-${date}`);
    const apresJambes = jourDeSemaine(date) === 4;
    const creux = (chance) => (tirage() < chance ? 1 : 0);
    taches.push(() => appeler('POST', '/etat-journalier', {
      date,
      sommeilHeures: Math.round(entre(tirage, 7.0, 8.2) * 10) / 10,
      fatigue: 2 + creux(0.3),
      courbatures: (apresJambes ? 3 : 1) + creux(0.4),
      stress: 1 + creux(0.5),
      energie: 4 + creux(0.35) - (apresJambes ? 1 : 0),
    }));
  }
  await parLots(taches, 1);
}

async function relierLaMontre(appeler) {
  const { authorizeUrl } = await appeler('GET', '/fitbit/authorize-url');
  const versLApplication = await fetch(authorizeUrl, { redirect: 'manual' });
  await fetch(versLApplication.headers.get('location'), { redirect: 'manual' });
  const TYPES_SUIVIS = 12;
  for (let essai = 0; essai < 90; essai++) {
    const etats = await appeler('GET', '/sante/sync');
    if (etats.length >= TYPES_SUIVIS || etats.some(({ typeDonnee }) => typeDonnee === 'EXERCISE')) {
      // La nuit et l'effort de la semaine ne se notent qu'au passage suivant, une fois l'historique complet.
      await appeler('POST', '/sante/sync');
      return;
    }
    await new Promise((suite) => setTimeout(suite, 500));
  }
  throw new Error('La synchronisation de la montre ne se termine pas.');
}

async function poserLesRecords(appeler, nom, records) {
  for (const record of records) await appeler('POST', `/performance/${encodeURIComponent(nom)}/record`, record);
}

const recordsDuRang = (rang, poidsCorps) => (rang < 2 ? [] : Object.entries(SEUILS).map(([exerciseType, seuils]) => (
  { exerciseType, poids: Math.ceil((seuils[rang - 2] * poidsCorps * 1.02) / 1.125 / 2.5) * 2.5, nombreReps: 5 })));

async function chargerCatalogue(appeler) {
  const lu = await appeler('GET', '/exercices/catalogue');
  catalogue = new Map((Array.isArray(lu) ? lu : lu.content).map((e) => [e.nomFr, e]));
}

async function creerFigurant(athlete) {
  const { appeler } = athlete;
  await appeler('PUT', '/profile-setup', { ...HEROS.profil, ...athlete.profil, isOnboarded: true });
  await appeler('POST', '/nutrition/pesees', { jour: aujourdhui, poidsKg: athlete.profil.poidsCorps });
  const ids = await creerProgrammes(appeler, athlete.programmes, athlete.force);
  await remplirJournal(appeler, athlete.programmes, ids, null, athlete.force, 4);
  await poserLesRecords(appeler, athlete.nom, recordsDuRang(athlete.rang, athlete.profil.poidsCorps));
  await appeler('PUT', `/profile/${encodeURIComponent(athlete.nom)}/visibility?isPublic=true`);
  console.log('athlète public :', athlete.nom);
}

async function remplirHeros({ appeler }) {
  const salles = await remplirSalles(appeler);
  const programmes = await creerProgrammes(appeler, PROGRAMMES);
  await remplirJournal(appeler, PROGRAMMES, programmes, salles);
  await appeler('PUT', '/programmes/order', ['Jambes', 'Poussée', 'Tirage', 'Haut du corps', 'Sortie longue'].map((titre) => programmes.get(titre)));
  await poserLesRecords(appeler, HEROS.nom, RECORDS);
  console.log('journal rempli');
  await Promise.all([remplirNutrition(appeler), remplirForme(appeler)]);
  console.log('nutrition et forme remplies');
  await appeler('PUT', `/profile/${encodeURIComponent(HEROS.nom)}/visibility?isPublic=${local}`);
  if (local) {
    await relierLaMontre(appeler);
    console.log('montre reliée');
  }
}

const compte = await inscrire(HEROS.nom);
const figurants = local ? await Promise.all(ATHLETES.map(async (athlete) => ({ ...athlete, ...(await inscrire(athlete.nom)) }))) : [];
const identifiants = ({ nom, password }) => ({ nom, motDePasse: password });
writeFileSync(join(TRAVAIL, FICHIER_COMPTE), JSON.stringify({ cible, ...identifiants(compte), figurants: figurants.map(identifiants) }, null, 2), { mode: 0o600 });
await chargerCatalogue(compte.appeler);
await compte.appeler('PUT', '/profile-setup', { ...HEROS.profil, isOnboarded: true });
await Promise.all([remplirHeros(compte), ...figurants.map(creerFigurant)]);
console.log(`Compte « ${compte.nom} » prêt. Identifiants : ${join(TRAVAIL, FICHIER_COMPTE)}`);
