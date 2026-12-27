export const SEMAINES = 13;
export const FICHIER_COMPTE = 'compte.json';

const POUSSEE = {
  titre: 'Poussée', jour: 0, heure: '18:05', minutes: 68, note: 'Force au couché, volume ensuite.',
  notes: { 12: 'Record au couché. La barre est montée droite.' },
  exercices: [
    { nom: 'Développé couché à la barre', poids: 80, gain: 15, series: 4, reps: 6, repos: 180, consigne: 'Omoplates serrées, pieds ancrés.' },
    { nom: 'Développé incliné aux haltères', poids: 26, gain: 6, pas: 2, series: 3, reps: 10 },
    { nom: 'Développé militaire debout à la barre', poids: 45, gain: 10, series: 3, reps: 8, repos: 150 },
    { nom: 'Élévations latérales aux haltères', poids: 10, gain: 2, pas: 1, series: 3, reps: 15, repos: 60, bloc: 1 },
    { nom: 'Extension triceps au-dessus de la tête à la corde (poulie basse)', poids: 22.5, gain: 7.5, series: 3, reps: 12, repos: 90, bloc: 1 },
  ],
};
const TIRAGE = {
  titre: 'Tirage', jour: 1, heure: '18:20', minutes: 64, note: 'Tirer avec les coudes.',
  exercices: [
    { nom: 'Soulevé de terre à la barre', poids: 130, gain: 30, series: 3, reps: 5, repos: 210 },
    { nom: 'Traction lestée', poids: 7.5, gain: 12.5, series: 4, reps: 6, repos: 180 },
    { nom: 'Rowing buste penché à la barre', poids: 65, gain: 12.5, series: 3, reps: 8, repos: 150 },
    { nom: 'Tirage horizontal à la poulie basse', poids: 57.5, gain: 10, series: 3, reps: 12 },
    { nom: 'Curl biceps aux haltères', poids: 14, gain: 4, pas: 2, series: 3, reps: 10, repos: 90 },
  ],
};
const EPAULES = {
  titre: 'Haut du corps', jour: 2, heure: '12:15', minutes: 42, note: 'Séance courte du midi.',
  exercices: [
    { nom: 'Développé incliné à la barre', poids: 62.5, gain: 10, series: 3, reps: 8, repos: 150 },
    { nom: 'Tirage poitrine à la poulie haute', poids: 60, gain: 10, series: 3, reps: 10 },
    { nom: 'Dips aux barres parallèles', poids: 5, gain: 15, series: 3, reps: 8 },
    { nom: 'Curl à la barre', poids: 30, gain: 7.5, series: 3, reps: 10, repos: 90 },
  ],
};
const JAMBES = {
  titre: 'Jambes', jour: 3, heure: '18:10', minutes: 71, note: 'Descendre sous la parallèle.',
  exercices: [
    { nom: 'Squat à la barre', poids: 87.5, gain: 22.5, series: 4, reps: 6, repos: 180, consigne: 'Sous la parallèle, genoux dehors.' },
    { nom: 'Soulevé de terre roumain à la barre', poids: 80, gain: 20, series: 3, reps: 8, repos: 150 },
    { nom: 'Presse à cuisses', poids: 150, gain: 40, pas: 5, series: 3, reps: 10, repos: 150 },
    { nom: 'Leg curl assis à la machine', poids: 40, gain: 10, series: 3, reps: 12, repos: 90 },
  ],
};
const COURSE = {
  titre: 'Sortie longue', jour: 5, heure: '10:00', minutes: 40, dehors: true,
  exercices: [{ nom: 'Course en extérieur', dureeMin: 44, gain: 0.5, distanceM: 7200, repos: 0 }],
};

export const PROGRAMMES = [POUSSEE, TIRAGE, EPAULES, JAMBES, COURSE];

export const HEROS = {
  nom: 'Léandre',
  poidsDebut: 76.2,
  poids: 78.4,
  profil: {
    dateNaissance: '1998-03-14', sexe: 'HOMME', tailleCm: 181, poidsCorps: 78.4, niveauExperience: 'INTERMEDIAIRE',
    objectifPrincipal: 'HYPERTROPHIE', frequenceVisee: 5, materielDisponible: ['BARRE', 'HALTERES', 'POULIE', 'MACHINE', 'BARRE_FIXE'],
    blessures: 'Épaule gauche sensible sur le développé nuque.', preferences: 'Séances de moins de 75 minutes.',
  },
  salles: [
    {
      nom: 'Palestre du Lion',
      exercices: [
        ['Presse à cuisses', 'Au fond, à gauche'],
        ['Leg curl assis à la machine', 'Rangée des jambes'],
        ['Tirage poitrine à la poulie haute', 'Tour de poulies'],
        ['Tirage horizontal à la poulie basse', 'Tour de poulies'],
        ['Squat à la barre', 'Rack 2'],
        ['Développé couché à la barre', 'Banc près de la fenêtre'],
      ],
    },
    { nom: 'Salle du bureau', exercices: [['Développé incliné à la barre', ''], ['Dips aux barres parallèles', '']] },
  ],
};

// Un rang différent sur presque chaque épreuve, Spartiate au total. Au couché, noter 95 kg × 6 suffit à passer Héros.
export const RECORDS = [
  { exerciseType: 'DEVELOPPE_COUCHE', poids: 90, nombreReps: 5 },
  { exerciseType: 'SQUAT', poids: 110, nombreReps: 6 },
  { exerciseType: 'SOULEVE_DE_TERRE', poids: 160, nombreReps: 5 },
  { exerciseType: 'TRACTIONS', poids: 12.5, nombreReps: 6 },
  { exerciseType: 'DIPS', poids: 20, nombreReps: 6 },
  { exerciseType: 'COURSE_5KM', tempsSecondes: 26 * 60 + 40 },
  { exerciseType: 'COURSE_10KM', tempsSecondes: 64 * 60 },
];

// Seuils de l'application (poids soulevé / poids de corps), pour donner à chaque figurant le rang voulu.
export const SEUILS = {
  DEVELOPPE_COUCHE: [0.7, 0.85, 1, 1.15, 1.3, 1.45, 1.6],
  SQUAT: [0.95, 1.15, 1.3, 1.5, 1.7, 1.9, 2.1],
  SOULEVE_DE_TERRE: [1.1, 1.3, 1.5, 1.75, 2, 2.2, 2.4],
};

export const RECETTES = [
  { nom: 'Porridge banane et amandes', ingredients: [['Avoine, crue', 80], ['Lait demi-écrémé (aliment moyen)', 250], ['Banane, chair sans peau, crue', 120], ['Amande, avec peau, sans sel ajouté', 20]] },
  { nom: 'Omelette et avocat', ingredients: [['Oeuf cru', 180], ['Avocat, chair sans peau, sans noyau, cru', 80], ['Pomme de terre, sans peau, crue', 200]] },
  { nom: 'Poulet, riz et brocoli', ingredients: [['Poulet, filet sans peau cru', 180], ['Riz blanc, cru', 100], ['Brocoli, cru', 150], ["Huile d'olive vierge extra", 10]] },
  { nom: 'Pâtes au bœuf', ingredients: [['Pâtes sèches, standard, crues', 120], ['Boeuf, steak haché 5% MG cru', 150], ["Huile d'olive vierge extra", 10]] },
  { nom: 'Skyr, miel et amandes', ingredients: [['Skyr', 250], ['Miel', 15], ['Amande, avec peau, sans sel ajouté', 25]] },
  { nom: 'Saumon et pommes de terre', ingredients: [['Saumon, élevage, cru', 160], ['Pomme de terre, sans peau, crue', 300], ['Haricot vert, cru', 150], ["Huile d'olive vierge extra", 8]] },
];

const jour = (petitDejeuner, dejeuner, diner) => ({ PETIT_DEJEUNER: petitDejeuner, DEJEUNER: dejeuner, COLLATION: 'Skyr, miel et amandes', DINER: diner });
const [PORRIDGE, OMELETTE, POULET, PATES, , SAUMON] = RECETTES.map(({ nom }) => nom);
export const SEMAINE_TYPE = [
  jour(PORRIDGE, POULET, SAUMON), jour(PORRIDGE, PATES, POULET), jour(OMELETTE, POULET, PATES), jour(PORRIDGE, POULET, SAUMON),
  jour(PORRIDGE, PATES, POULET), jour(OMELETTE, SAUMON, PATES), jour(OMELETTE, POULET, SAUMON),
];

const FORCE_DE_L_ARC = {
  titre: 'Cuisses de marbre', jour: 0, heure: '07:30', minutes: 58, note: 'Descente en trois secondes, remontée franche.',
  exercices: [
    { nom: 'Front squat à la barre', poids: 60, gain: 10, series: 4, reps: 6, repos: 180 },
    { nom: 'Hip thrust à la barre', poids: 100, gain: 20, series: 4, reps: 8, repos: 150 },
    { nom: 'Fente bulgare aux haltères', poids: 18, gain: 4, pas: 2, series: 3, reps: 10 },
    { nom: 'Leg curl assis à la machine', poids: 40, gain: 5, series: 3, reps: 12, repos: 90 },
  ],
};

export const ATHLETES = [
  { nom: 'Atalante', rang: 6, force: 1.05, profil: { sexe: 'FEMME', poidsCorps: 61, tailleCm: 170, niveauExperience: 'AVANCE' }, programmes: [FORCE_DE_L_ARC, TIRAGE, EPAULES] },
  { nom: 'Milon', rang: 8, force: 1.45, profil: { poidsCorps: 96, tailleCm: 186, niveauExperience: 'EXPERT' }, programmes: [POUSSEE, TIRAGE, JAMBES] },
  { nom: 'Ajax', rang: 7, force: 1.2, profil: { poidsCorps: 92, tailleCm: 188, niveauExperience: 'AVANCE' }, programmes: [POUSSEE, JAMBES] },
  { nom: 'Hippolyte', rang: 2, force: 0.7, profil: { sexe: 'FEMME', poidsCorps: 64, tailleCm: 172 }, programmes: [EPAULES, JAMBES] },
  { nom: 'Philoctète', rang: 1, force: 0.55, profil: { poidsCorps: 72, tailleCm: 177, niveauExperience: 'DEBUTANT' }, programmes: [POUSSEE, TIRAGE] },
  { nom: 'Diagoras', rang: 3, force: 0.95, profil: { poidsCorps: 81, tailleCm: 180 }, programmes: [TIRAGE, JAMBES] },
];
