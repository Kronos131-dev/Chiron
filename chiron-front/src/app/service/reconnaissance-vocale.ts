import { Capacitor, registerPlugin } from '@capacitor/core';
import { libererLaMemoireGraphique } from '../util/memoire-graphique';

export interface EcouteurVocal {
  partiel?(texte: string): void;
  final(texte: string): void;
  erreur(raison: string): void;
}

export interface ReconnaissanceVocale {
  // WHY: la disponibilité se demande au natif, qui répond par la passerelle. La rendre
  // asynchrone est ce qui permet à l'implémentation Android de dire la vérité plutôt que de
  // répondre « oui » en dur — ce qu'elle faisait, masquant l'absence de moteur.
  disponible(): Promise<boolean>;
  demarrer(langue: string, ecouteur: EcouteurVocal): void;
  arreter(): void;
}

interface Abonnement {
  remove(): Promise<void>;
}

interface ChironVoixPlugin {
  disponible(): Promise<{ disponible: boolean }>;
  demarrer(options: { langue: string }): Promise<void>;
  arreter(): Promise<void>;
  addListener(
    evenement: 'partiel' | 'final',
    ecouteur: (donnees: { texte: string }) => void,
  ): Promise<Abonnement>;
  addListener(
    evenement: 'erreur',
    ecouteur: (donnees: { raison: string }) => void,
  ): Promise<Abonnement>;
}

const SILENCE = 'no-speech';
export const RIEN_ENTENDU = [SILENCE, 'aborted', 'erreur-6', 'erreur-7'];
const SILENCE_MAX_MS = 12_000;

const ChironVoix = registerPlugin<ChironVoixPlugin>('ChironVoix');

export class ReconnaissanceWeb implements ReconnaissanceVocale {
  private moteur: any = null;
  private silence?: ReturnType<typeof setTimeout>;

  async disponible(): Promise<boolean> {
    return this.constructeur() !== null;
  }

  private constructeur(): any | null {
    if (typeof window === 'undefined') return null;
    const global = window as any;
    return global.SpeechRecognition ?? global.webkitSpeechRecognition ?? null;
  }

  demarrer(langue: string, ecouteur: EcouteurVocal): void {
    const Moteur = this.constructeur();
    if (!Moteur) {
      ecouteur.erreur('indisponible');
      return;
    }
    this.arreter();
    libererLaMemoireGraphique();
    const moteur = new Moteur();
    moteur.lang = langue;
    moteur.continuous = false;
    moteur.interimResults = true;
    moteur.maxAlternatives = 3;

    let entendu = '';
    const finir = () => {
      if (this.moteur !== moteur) return;
      this.arreter();
      if (entendu) ecouteur.final(entendu);
      else ecouteur.erreur(SILENCE);
    };
    moteur.onresult = (evenement: any) => {
      if (this.moteur !== moteur) return;
      const resultat = evenement.results[evenement.results.length - 1];
      entendu = String(resultat[0].transcript);
      if (resultat.isFinal) {
        finir();
        return;
      }
      this.guetterLeSilence(finir);
      ecouteur.partiel?.(entendu);
    };
    moteur.onerror = (evenement: any) => {
      if (this.moteur !== moteur) return;
      this.arreter();
      ecouteur.erreur(String(evenement?.error ?? 'erreur'));
    };
    moteur.onend = finir;

    this.moteur = moteur;
    this.guetterLeSilence(finir);
    try {
      moteur.start();
    } catch {
      this.arreter();
      ecouteur.erreur('demarrage');
    }
  }

  // WHY: un micro qu'on arrête rend encore un dernier résultat un instant plus tard. Le repas déjà
  // envoyé à la main partait alors une seconde fois : lâcher le moteur d'abord fait taire la suite.
  arreter(): void {
    clearTimeout(this.silence);
    const moteur = this.moteur;
    this.moteur = null;
    try {
      moteur?.stop();
    } catch {}
  }

  // WHY: depuis l'écran d'accueil d'un iPhone, le micro s'ouvre parfois sans jamais rien rendre, ni
  // texte, ni erreur, ni fin.
  private guetterLeSilence(finir: () => void): void {
    clearTimeout(this.silence);
    this.silence = setTimeout(finir, SILENCE_MAX_MS);
  }
}

export class ReconnaissanceNative implements ReconnaissanceVocale {
  private abonnements: Promise<Abonnement>[] = [];
  private ecouteur: EcouteurVocal | null = null;

  constructor(private voix: ChironVoixPlugin = ChironVoix) {}

  async disponible(): Promise<boolean> {
    try {
      const { disponible } = await this.voix.disponible();
      return disponible;
    } catch {
      return false;
    }
  }

  demarrer(langue: string, ecouteur: EcouteurVocal): void {
    this.ecouteur = ecouteur;
    libererLaMemoireGraphique();
    this.ouvrirLeMicro(langue.startsWith('en') ? 'en' : 'fr', ecouteur).catch((erreur) => {
      if (this.ecouteur !== ecouteur) return;
      this.arreter();
      ecouteur.erreur(String(erreur?.message ?? erreur));
    });
  }

  // WHY: se brancher sur le téléphone prend un instant. Fermer la feuille pendant ce temps ouvrait quand
  // même le micro après coup, sans plus personne pour l'écouter ni l'arrêter.
  private async ouvrirLeMicro(langue: string, ecouteur: EcouteurVocal): Promise<void> {
    if (!this.abonnements.length) this.abonnements = this.sAbonner();
    await Promise.all(this.abonnements);
    if (this.ecouteur === ecouteur) await this.voix.demarrer({ langue });
  }

  private sAbonner(): Promise<Abonnement>[] {
    return [
      this.voix.addListener('partiel', ({ texte }) => this.ecouteur?.partiel?.(texte)),
      this.voix.addListener('final', ({ texte }) => this.ecouteur?.final(texte)),
      this.voix.addListener('erreur', ({ raison }) => this.ecouteur?.erreur(raison)),
    ];
  }

  // WHY: les abonnements n'étaient jamais retirés. Deux passages sur l'écran et chaque phrase
  // partait en double au coach, une fois par instance de composant restée branchée.
  arreter(): void {
    this.voix.arreter().catch(() => {});
    const anciens = this.abonnements;
    this.abonnements = [];
    this.ecouteur = null;
    for (const abonnement of anciens) abonnement.then((pris) => pris.remove()).catch(() => {});
  }
}

export function creerReconnaissance(): ReconnaissanceVocale {
  return Capacitor.isNativePlatform() ? new ReconnaissanceNative() : new ReconnaissanceWeb();
}
