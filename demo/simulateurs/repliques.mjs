// Ce que l'IA « dit » dans la démonstration. Les poids de la photo sont une estimation faite en regardant
// demo/tournage/images/assiette.jpg.
export const REPAS_EN_PHOTO = {
  aliments: [
    { nom: 'Poulet grillé', table: 'Poulet, filet sans peau cru', grammes: 190 },
    { nom: 'Riz blanc', table: 'Riz blanc, cru', grammes: 240 },
    { nom: 'Poivron vert et oignon', table: 'Poivron vert, cru', grammes: 110 },
    { nom: "Huile d'olive", table: "Huile d'olive vierge extra", grammes: 8, etat: 'cru' },
  ],
};

export const REPAS_EN_PHRASE = {
  aliments: [
    { nom: 'Saumon', table: 'Saumon, élevage, cru', grammes: 150 },
    { nom: 'Pommes de terre', table: 'Pomme de terre, sans peau, crue', grammes: 250 },
  ],
};

const lu = (texte, motif) => texte.match(motif)?.[1] ?? '?';
const appel = (nom, valeurs = {}) => ({ nom, arguments: valeurs });
const SERIES_AU_SQUAT = Array.from({ length: 5 }, () => ({ reps: 5, poids: 110 }));

export const REPLIQUES = [
  {
    motif: /squat/i,
    etapes: [
      () => ({ outils: [appel('lireRecuperation'), appel('lireExercice', { exercice: 'Squat à la barre' }), appel('lireProgrammes')] }),
      (resultats) => ({
        outils: [appel('modifierProgramme', {
          programmeId: Number(lu(resultats.find((r) => r.includes('Jambes')) ?? '', /#(\d+)[^\n]*Jambes/)),
          modifications: [{ action: 'REGLER', position: 1, nomActuel: 'Squat à la barre', series: SERIES_AU_SQUAT }],
        })],
      }),
      (resultats) => {
        const tout = resultats.join('\n');
        return {
          texte: `**Force.** Tu as dormi ${lu(tout, /nuit (\d+ h \d+)/)} et ton cœur au repos est à ${lu(tout, /FC repos (\d+)/)}. `
            + `Ton squat est passé de ${lu(tout, /passages : ([\d,]+)/)} à ${lu(tout, /passages : [\d,]+ → ([\d,]+)/)} kg de 1RM estimé.\n\n`
            + 'Ta séance est réglée : **5 × 5 à 110 kg**.',
        };
      },
    ],
  },
];
