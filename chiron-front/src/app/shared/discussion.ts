export interface ActionCoach {
  id: number;
  outil: string;
  titre: string;
  lignes: string[];
  annulable: boolean;
  annulee: boolean;
}

export interface ReponseCoach {
  conversationId: number;
  reply: string;
  actions: ActionCoach[];
}

export interface DemandeAuCoach {
  message: string;
  conversationId: number | null;
  language: string;
  cle: string;
  seance?: string;
}

export type EvenementCoach =
  | { nature: 'conversation'; id: number }
  | { nature: 'outil'; nom: string }
  | { nature: 'texte'; morceau: string }
  | { nature: 'action'; action: ActionCoach }
  | { nature: 'fin'; reponse: ReponseCoach }
  | { nature: 'erreur'; statut: number };

export interface MessageDeDiscussion {
  auteur: 'athlete' | 'coach';
  texte: string;
  actions: ActionCoach[];
  outil: string | null;
  enCours: boolean;
}

export function messageDe(
  auteur: MessageDeDiscussion['auteur'],
  texte = '',
  actions: ActionCoach[] = [],
): MessageDeDiscussion {
  return { auteur, texte, actions, outil: null, enCours: false };
}

export function reponseAttendue(): MessageDeDiscussion {
  return { ...messageDe('coach'), enCours: true };
}

export function completer(
  message: MessageDeDiscussion,
  evenement: EvenementCoach,
): MessageDeDiscussion {
  switch (evenement.nature) {
    case 'outil':
      return { ...message, outil: evenement.nom };
    case 'texte':
      return { ...message, texte: message.texte + evenement.morceau, outil: null };
    case 'action':
      return { ...message, actions: [...message.actions, evenement.action] };
    case 'fin':
      return messageDe('coach', evenement.reponse.reply, evenement.reponse.actions);
    default:
      return message;
  }
}

const FIN_DE_BLOC = '\n\n';

// WHY: le navigateur rend à chaque fois tout le texte reçu depuis le début, coupé n'importe où. On
// reprend donc après le dernier bloc complet.
export class LecteurDeFlux {
  private lus = 0;

  lire(recu: string): EvenementCoach[] {
    const evenements: EvenementCoach[] = [];
    for (;;) {
      const fin = recu.indexOf(FIN_DE_BLOC, this.lus);
      if (fin < 0) return evenements;
      const evenement = lireLeBloc(recu.slice(this.lus, fin));
      this.lus = fin + FIN_DE_BLOC.length;
      if (evenement) evenements.push(evenement);
    }
  }
}

function lireLeBloc(bloc: string): EvenementCoach | null {
  let nom = '';
  let corps = '';
  for (const ligne of bloc.split('\n')) {
    if (ligne.startsWith('event:')) nom = ligne.slice('event:'.length).trim();
    if (ligne.startsWith('data:')) corps += ligne.slice('data:'.length);
  }
  if (!corps) return null;
  const donnees = JSON.parse(corps);
  switch (nom) {
    case 'conversation':
    case 'outil':
    case 'texte':
    case 'erreur':
      return { nature: nom, ...donnees };
    case 'action':
      return { nature: nom, action: donnees };
    case 'fin':
      return { nature: nom, reponse: donnees };
    default:
      return null;
  }
}

const DEMANDES_LOURDES = [
  /\bvid[ée]os?\b/,
  /\b(bilan|analyse|analysis|review)\b.*\b(complet|compl[èe]te|full|mois|months?|trimestres?|semestres?|ann[ée]es?|years?)\b/,
  /\b(cycle|planification|p[ée]riodisation|mesocycle|macrocycle|periodi[sz]ation)\b/,
  /\b(programmes?|programs?|plans?)\b.*\b(semaines|mois|weeks|months)\b/,
];

export function pourUnAssistant(demande: string): boolean {
  const texte = demande.toLowerCase().normalize('NFC');
  return DEMANDES_LOURDES.some((motif) => motif.test(texte));
}
