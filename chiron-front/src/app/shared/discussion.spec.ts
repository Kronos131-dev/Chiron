import { describe, expect, it } from 'vitest';
import {
  ActionCoach,
  LecteurDeFlux,
  completer,
  pourUnAssistant,
  reponseAttendue,
} from './discussion';

const SERIE: ActionCoach = {
  id: 5,
  outil: 'enregistrerSeries',
  titre: 'Squat',
  lignes: ['8 à 80 kg'],
  annulable: true,
  annulee: false,
};

const FLUX =
  'event:conversation\ndata:{"id":42}\n\n' +
  'event:texte\ndata:{"morceau":"Noté.\\n\\nBien."}\n\n' +
  `event:action\ndata:${JSON.stringify(SERIE)}\n\n`;

describe('LecteurDeFlux', () => {
  it('gives each event once, wherever the network cuts the text', () => {
    const lecteur = new LecteurDeFlux();
    const recus = [];

    for (let fin = 0; fin <= FLUX.length; fin++) recus.push(...lecteur.lire(FLUX.slice(0, fin)));

    expect(recus).toEqual([
      { nature: 'conversation', id: 42 },
      { nature: 'texte', morceau: 'Noté.\n\nBien.' },
      { nature: 'action', action: SERIE },
    ]);
  });

  it('ignores an event it does not know', () => {
    expect(new LecteurDeFlux().lire('event:nouveau\ndata:{}\n\n:ping\n\n')).toEqual([]);
  });
});

describe('completer', () => {
  it('shows the step in progress until words arrive', () => {
    const enLecture = completer(reponseAttendue(), { nature: 'outil', nom: 'lireSeances' });
    expect(enLecture.outil).toBe('lireSeances');

    expect(completer(enLecture, { nature: 'texte', morceau: 'Voilà' })).toMatchObject({
      texte: 'Voilà',
      outil: null,
      enCours: true,
    });
  });

  it('trusts the final answer over the pieces', () => {
    const partiel = completer(reponseAttendue(), { nature: 'texte', morceau: 'Not' });

    expect(
      completer(partiel, {
        nature: 'fin',
        reponse: { conversationId: 1, reply: 'Noté.', actions: [SERIE] },
      }),
    ).toMatchObject({ texte: 'Noté.', actions: [SERIE], enCours: false });
  });
});

describe('pourUnAssistant', () => {
  it.each([
    'Fais-moi un bilan complet de mes trois derniers mois',
    'Construis un cycle de force',
    'Analyse cette vidéo de squat',
    'Un programme sur 12 semaines',
    'Full review of the last year',
  ])('hands over « %s »', (demande) => {
    expect(pourUnAssistant(demande)).toBe(true);
  });

  it.each([
    '8 à 80',
    'Quelle séance aujourd’hui ?',
    'Bilan de ma séance',
    'Crée un programme push',
  ])('keeps « %s »', (demande) => {
    expect(pourUnAssistant(demande)).toBe(false);
  });
});
