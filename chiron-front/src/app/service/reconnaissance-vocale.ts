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

const ChironVoix = registerPlugin<ChironVoixPlugin>('ChironVoix');

class ReconnaissanceWeb implements ReconnaissanceVocale {
  private moteur: any = null;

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

    moteur.onresult = (evenement: any) => {
      const resultat = evenement.results[evenement.results.length - 1];
      const texte = String(resultat[0].transcript);
      if (resultat.isFinal) ecouteur.final(texte);
      else ecouteur.partiel?.(texte);
    };
    moteur.onerror = (evenement: any) => ecouteur.erreur(String(evenement?.error ?? 'erreur'));
    moteur.onend = () => {
      if (this.moteur === moteur) this.moteur = null;
    };

    this.moteur = moteur;
    try {
      moteur.start();
    } catch {
      this.moteur = null;
      ecouteur.erreur('demarrage');
    }
  }

  arreter(): void {
    if (!this.moteur) return;
    try {
      this.moteur.stop();
    } catch {}
    this.moteur = null;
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
