// Le découpage. Tout se compte en mesures de musique : une mesure dure 1,5 s, soit 160 battements par minute.
// Dans « rythme », « camera » et « textes », un instant est une seconde du rush, ou un repère posé au tournage
// (« envoi », « scan+0.4 »…) : une scène retournée garde donc son montage.
// « vertical » remplace, dans la version 1080 × 1920 seulement, les réglages du même nom.
// Une loupe agrandit à côté du téléphone un morceau de l'écran : quand, jusqu'à quand, l'instant montré, le cadre.
// « surPlace » n'ajoute que le cadre, quand l'écran montre déjà ce morceau en grand.
export const MESURE = 1.5;
export const OUVERTURE = 1;

export const PROLOGUE = {
  mesures: 4,
  phrases: [[0.4, 'Chaque héros a eu un maître.'], [3.2, 'Le tien s’appelle Chiron.']],
};

export const CHAPITRES = [
  {
    grec: 'ΕΦΗΒΟΣ', nom: 'Éphèbe', verbe: 'Apprends.', monde: '1-v2', ecu: 'ephebe-grec', accent: '#ffc58c',
    plans: [
      {
        scene: 'geste', mesures: 6,
        textes: [[0, 'Achille te montre le geste.', '1 179 exercices animés en 3D. Tourne autour, vois le muscle qui travaille.']],
        rythme: [[0.35, 'achille-1.4', 1.2], ['achille+0.1', 'achille+4.1', 0.88]],
        camera: [[0, 1, 195, 400], ['achille+0.2', 1.12, 195, 400]],
      },
      {
        triptyque: [['achille-souleve', 'Soulevé de terre'], ['achille-couche', 'Développé couché'], ['achille-traction', 'Traction']], mesures: 3, vitesse: 0.66,
        textes: [[0, 'Le bon mouvement, avant la charge.', '']],
      },
    ],
  },
  {
    grec: 'ΑΡΓΟΝΑΥΤΗΣ', nom: 'Argonaute', verbe: 'Explore.', monde: '2', ecu: 'argonaute', accent: '#8fe0dc',
    plans: [
      {
        scene: 'salle', mesures: 8,
        textes: [[0, 'Une machine inconnue ? Photographie-la.', ''], ['apparue+0.1', 'Elle entre dans ta salle.', 'Ton assistant la reconnaît, Chiron la range avec son mouvement.']],
        rythme: [[0.2, 'assistant', 1.05], ['assistant', 'apparue-0.05', 0.5], ['apparue-0.05', 'apparue+2.2', 0.65]],
        camera: [[0, 1, 195, 400], ['apparue+0.15', 1.5, 195, 430]],
        assistant: [
          ['assistant-1.1', { dit: 'C’est quoi, cette machine ?', image: 'machine.jpg' }],
          ['outil:chercherExercices', { outil: 'chercherExercices', rendu: 'Développé pectoraux à la machine' }],
          ['outil:enregistrerSalle', { outil: 'enregistrerSalle', rendu: 'Palestre du Lion, 16 exercices' }],
        ],
        vertical: {
          assistant: [
            ['assistant-1.1', { dit: 'C’est quoi, cette machine ?', image: 'machine.jpg' }, 'apparue'],
            ['outil:chercherExercices', { outil: 'chercherExercices', rendu: 'Développé pectoraux' }, 'apparue'],
            ['outil:enregistrerSalle', { outil: 'enregistrerSalle', rendu: 'Palestre du Lion' }, 'apparue'],
          ],
        },
      },
    ],
  },
  {
    grec: 'ΟΠΛΙΤΗΣ', nom: 'Hoplite', verbe: 'Combats.', monde: '3', ecu: 'hoplite-grec', accent: '#ffd08a',
    plans: [
      {
        scene: 'seance', mesures: 10,
        textes: [[0, 'Lève. Dis-le. C’est noté.', 'Les mains sur la barre, pas sur l’écran.'], ['correction', 'Tu t’es trompé ? Dis-le aussi.', 'Six reps deviennent sept, à la voix.'], ['correction+3.24', 'Le repos part tout seul.', 'Et ta séance continue même sans réseau.']],
        rythme: [[0.3, 'dictee', 1.2], ['dictee', 'dictee+2.1', 0.85], ['dictee+2.1', 'correction', 0.5], ['correction', 'correction+1.4', 0.7], ['correction+1.4', 'correction+3.24', 0.58], ['correction+3.24', 'correction+5.15', 0.72]],
        camera: [[0, 1, 195, 400], ['dictee+0.3', 1.3, 195, 560], ['dictee+1.6', 1.4, 195, 340], ['correction+0.3', 1.3, 195, 560], ['correction+1.4', 1.4, 195, 340], ['correction+3.24', 1.36, 195, 520]],
        loupes: [['dictee+2.1', 'correction+3.24', 'dictee+2.8', [12, 242, 366, 54]], ['correction+1.85', 'correction+3.24', 'correction+2.4', [12, 242, 366, 54]]],
        vertical: {
          loupes: [
            ['dictee+2.1', 'correction', 'dictee+2.8', [12, 242, 366, 54], 'surPlace'],
            ['correction+0.2', 'correction+1.7', 'dictee+2.8', [12, 242, 366, 54]],
            ['correction+1.85', 'correction+3.24', 'correction+2.4', [12, 242, 366, 54], 'surPlace'],
          ],
        },
      },
    ],
  },
  {
    grec: 'ΜΥΡΜΙΔΩΝ', nom: 'Myrmidon', verbe: 'Nourris-toi.', monde: '4', ecu: 'myrmidon-grec', accent: '#ff8d74',
    plans: [
      {
        scene: 'repas-texte', mesures: 5, textes: [[0, 'Écris ton repas.', 'Chaque aliment pesé, calculé, noté.']],
        rythme: [[0.2, 'envoi', 1.5], ['envoi', 'resultat', 1], ['resultat', 'resultat+2.2', 0.6]],
        camera: [[0, 1, 195, 400], ['resultat+0.15', 1.36, 195, 420]],
      },
      {
        scene: 'repas-voix', mesures: 4, textes: [[0, 'Ou dis-le.', '']],
        rythme: [[0.25, 'envoi', 1], ['envoi', 'resultat', 1.05], ['resultat', 'resultat+2.2', 0.88]],
        camera: [[0, 1.25, 195, 330], ['resultat+0.1', 1.36, 195, 470]],
      },
      {
        scene: 'repas-photo', mesures: 4, textes: [[0, 'Ou montre-le.', 'L’assiette devient des grammes et des macros.']],
        rythme: [[0.2, 'envoi', 0.65], ['envoi', 'resultat', 0.48], ['resultat', 'resultat+2.2', 0.72]],
        camera: [[0, 1.2, 195, 330], ['envoi+0.2', 1.3, 195, 520], ['resultat+0.1', 1.36, 195, 420]],
      },
      {
        scene: 'code-barres', mesures: 3, textes: [[0, 'Un bip, et c’est fait.', '']],
        rythme: [[0.15, 'trouve', 1], ['trouve', 'trouve+1.8', 0.55]],
        camera: [[0, 1.2, 195, 460], ['scan+0.3', 1.36, 195, 520]],
      },
    ],
  },
  {
    grec: 'ΣΠΑΡΤΙΑΤΗΣ', nom: 'Spartiate', verbe: 'Endure.', monde: '5', ecu: 'spartiate', accent: '#ffb06a',
    plans: [
      {
        scene: 'journal', mesures: 5, textes: [[0, 'Chaque combat reste gravé.', 'Le journal garde tes mois, tes charges, ton cœur.']],
        rythme: [[0.2, 10.2, 1.34]], camera: [[0, 1, 195, 400], [2.4, 1.18, 195, 330], [6.2, 1, 195, 400]],
      },
      {
        scene: 'progres', mesures: 4, textes: [[0, 'Vois ta force monter.', 'Treize semaines de squat, en une courbe.']],
        rythme: [[0.2, 6, 0.97]], camera: [[0, 1, 195, 400], [4.1, 1.4, 195, 560]],
      },
      {
        scene: 'montre', mesures: 4, textes: [[0, 'Ta montre dit le reste.', 'Sommeil, cœur, récupération.']],
        rythme: [[0.2, 5.9, 0.95]], camera: [[0, 1, 195, 400], [1, 1.2, 195, 380]],
      },
    ],
  },
  {
    grec: 'ΗΡΩΣ', nom: 'Héros', verbe: 'Conquiers.', monde: '6', ecu: 'heros-grec', accent: '#ffc4ae',
    plans: [
      {
        scene: 'agora', mesures: 5, textes: [[0, 'Un programme te plaît ? Prends-le.', 'Dans l’Agora, copie la séance d’un autre athlète.']],
        camera: [[0, 1, 195, 400], ['copie-0.2', 1.3, 195, 500], ['copie+0.9', 1, 195, 400]],
      },
      {
        scene: 'rangs', mesures: 9,
        textes: [[0, 'Un rang pour chaque épreuve.', 'D’éphèbe à olympien, au poids que tu soulèves.'], ['record', 'Nouveau record.', ''], ['montee+1.3', 'Tu étais spartiate. Te voilà héros.', '']],
        rythme: [[0.2, 'ecus', 1.5], ['ecus', 'record', 1.45], ['record', 'record+4.2', 1.2], ['montee-0.2', 'montee+0.6', 1.2], ['montee+1.1', 'montee+4.2', 0.83]],
        camera: [[0, 1, 195, 400], ['ecus', 1.16, 195, 400], ['record+0.4', 1.25, 195, 440], ['record+2.6', 1.16, 195, 400], ['montee', 1.1, 195, 390]],
      },
    ],
  },
  {
    grec: 'ΘΕΟΣ', nom: 'Dieu', verbe: 'Commande.', monde: '7', ecu: 'dieu', accent: '#b9cbff',
    plans: [
      {
        scene: 'coach', mesures: 6, textes: [[0, 'Un coach qui lit ton carnet.', ''], ['envoi+1', 'Et qui agit.', 'Il lit ta nuit et tes charges, puis règle ta séance. Tu peux tout annuler.']],
        rythme: [[0.2, 'envoi', 1.2], ['envoi', 'reponse', 1.8], ['reponse', 'reponse+3.6', 0.72]],
        camera: [[0, 1, 195, 400], ['reponse', 1.36, 195, 470]],
      },
      {
        scene: 'assistant', mesures: 4,
        textes: [[0, 'Branche ta propre IA.', 'MCP : une adresse à coller, ton accord, et elle connaît ton entraînement.']],
        rythme: [[0.2, 'assistant', 1.05]],
        camera: [[0, 1, 195, 400], [4, 1.2, 195, 330]],
      },
      {
        // Le vrai téléphone, le vrai Claude. Les coupes sautent l'attente et les recherches dans l'app.
        scene: 'assistant-filme', mesures: 15,
        textes: [
          [2.6, 'Demande-lui ta séance.', 'Ici, Claude lit ton carnet avec les outils de Chiron.'],
          [36.5, 'Elle a tout relu.', '18 jours sans jambes : la reprise sera modérée.'],
          [39.2, 'Les charges viennent de tes séances.', ''],
          [42.5, 'Et elle voit ce qui te freine.', ''],
          [142.9, 'Elle prépare. Tu soulèves.', 'Les mêmes charges, déjà dans ton app. Chaque écriture s’annule.'],
        ],
        rythme: [
          [2.6, 5.4, 1.1], [7.6, 11.3, 1.5], [17.6, 20.8, 2.2], [22.5, 26.2, 2.4],
          [36.5, 38.2, 0.7], [38.2, 39.2, 1], [39.2, 39.75, 0.28], [39.75, 42.5, 2.2], [42.5, 44.2, 0.65],
          [142.9, 144.9, 0.9], [144.9, 148.6, 1.15],
        ],
        camera: [[2.6, 1.3, 195, 250], [36.5, 1.3, 195, 330], [39.2, 1.3, 195, 400], [42.5, 1.36, 195, 300], [142.9, 1.1, 195, 400], [144.9, 1.24, 195, 470]],
        chemins: [[142.9, 'Séances', 'Programmes', 'Jambes reprise']],
        assistant: [
          [7.8, { outil: 'Lire le contexte', rendu: 'profil, forme, journée' }, 36.4],
          [8.3, { outil: 'Lire les séances', rendu: 'douze semaines' }, 36.4],
          [9.3, { outil: 'Lire les muscles', rendu: 'charge et récupération' }, 36.4],
          [9.9, { outil: 'Lire les activités', rendu: 'cardio et sorties' }, 36.4],
          [17.7, { outil: 'Lire un exercice', rendu: 'charges et records' }, 36.4],
          [19.4, { outil: 'Chercher un exercice', rendu: 'le catalogue' }, 36.4],
          [22.6, { outil: 'Préparer une séance', rendu: 'Jambes reprise, 5 exercices' }, 36.4],
        ],
      },
    ],
  },
  {
    grec: 'ΟΛΥΜΠΙΟΣ', nom: 'Olympien', verbe: 'Règne.', monde: '8', ecu: 'olympien-grec', accent: '#ffe0a0',
    plans: [{ scene: 'ordinateur', mesures: 3, textes: [[0, 'Tout ton sanctuaire, en grand.', '']], rythme: [[0.9, 7.3, 1.42]] }],
  },
];

// Tout ce que les chapitres n'ont pas eu le temps de montrer : des carrés, deux par deux, leur titre au-dessus.
// « bulle » est une phrase dite par-dessus, par l'assistant ou par la voix de la course.
// « cadre » est le morceau d'écran filmé (gauche, haut, côté), « depart » la seconde du rush où il commence, « vitesse » son allure.
// À la verticale, quatre carrés tiennent à l'écran : la liste monte d'une rangée à chaque instant de « defilements ».
export const SUITE = {
  mesures: 5,
  titre: 'Et plein d’autres choses.',
  defilements: [3.375, 4.875],
  carres: [
    { titre: 'Ta diète, une fois pour toutes', scene: 'carre-semaine', cadre: [0, 72, 320], depart: 0.3 },
    { titre: 'Un planning qui se remplit seul', scene: 'carre-planning', cadre: [0, 72, 320], depart: 0.6 },
    { titre: 'Ta salle scannée par ton IA', scene: 'carre-salle', cadre: [0, 72, 320], depart: 0.3, photo: 'machine.jpg' },
    { titre: 'Muscles chauds, temps de récup', scene: 'carre-muscles', cadre: [0, 158, 320], depart: 0.6, vitesse: 0.75 },
    { titre: 'Ta série filmée, ton geste analysé', scene: 'carre-squat', cadre: [-40, 112, 400], depart: 0, viseur: true, bulle: 'Buste plus droit en remontant.' },
    { titre: 'Tes repas notés par ton IA (MCP)', dit: 'Ce soir : poulet, riz et brocoli', outil: 'Enregistrer un repas', chiffre: '592 kcal', detail: '66 g de protéines' },
    { titre: 'Course GPS, guidée à la voix', scene: 'carre-course', cadre: [8, 54, 300], depart: 0, bulle: '« Allure 4 minutes 51. »' },
    { titre: 'Ton bilan de la semaine', scene: 'carre-bilan', cadre: [0, 72, 320], depart: 0.3 },
  ],
};

export const FIN = {
  mesures: 5,
  mentions: [
    'Compte de démonstration, montre et course simulées. Coach, analyse des repas et du geste, reconnaissance des machines scénarisés.',
    'Conversation avec Claude filmée en vrai, raccourcie au montage.',
    'Photos : « Healthy Dinner », THX0477, et « Dual Axis Chest Press », Dakil Auctioneers (Flickr, CC BY 2.0, recadrées).',
  ],
};
