export interface RubriqueDuGuide {
  titre: string;
  texte: string;
}

export interface GuideDeLApplication {
  accroche: string;
  rubriques: RubriqueDuGuide[];
}

export const GUIDE_FR: GuideDeLApplication = {
  accroche:
    "Chiron réunit ton carnet d'entraînement et un coach qui le lit. Parle-lui normalement : « J'ai fait 4 x 8 au développé couché à 80 kg » suffit pour enregistrer un exercice.",
  rubriques: [
    {
      titre: "Aujourd'hui",
      texte:
        'Ta semaine en constellation, la prochaine séance, ton alimentation et ta récupération. Un jour entraîné devient une étoile dorée.',
    },
    {
      titre: 'Séances',
      texte: "Tes programmes, le journal de tout ce que tu as fait et la bibliothèque d'exercices.",
    },
    {
      titre: 'Coach',
      texte: "Enregistre à la voix ou au clavier, demande un conseil ou l'analyse d'une séance.",
    },
    {
      titre: 'Nutrition',
      texte:
        'Écris, dicte ou photographie ton repas, puis suis tes calories et tes macronutriments.',
    },
    {
      titre: 'Progrès',
      texte:
        'Courbes de force, volume, muscles travaillés, poids, et ton rang, de Éphèbe à Olympien.',
    },
  ],
};

export const GUIDE_EN: GuideDeLApplication = {
  accroche:
    'Chiron pairs your training log with a coach who reads it. Talk to it normally: "I did 4 x 8 on the bench press at 80 kg" is enough to log an exercise.',
  rubriques: [
    {
      titre: 'Today',
      texte:
        'Your week as a constellation, the next session, your food and your recovery. A day you train becomes a golden star.',
    },
    {
      titre: 'Training',
      texte: 'Your programmes, the journal of everything you have done and the exercise library.',
    },
    {
      titre: 'Coach',
      texte: 'Log by voice or keyboard, ask for advice or for a review of a session.',
    },
    {
      titre: 'Nutrition',
      texte: 'Type, dictate or photograph your meal, then follow your calories and macronutrients.',
    },
    {
      titre: 'Progress',
      texte: 'Strength curves, volume, muscles trained, weight, and your rank, Ephebe to Olympian.',
    },
  ],
};
