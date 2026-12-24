import { Component, OnDestroy, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowUp,
  phosphorCamera,
  phosphorMicrophone,
  phosphorStop,
} from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { preparerPhoto } from '../../../service/photo';
import { creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { TranslatePipe } from '../../../service/translate.pipe';
import { corrigerVocabulaire } from '../../../util/vocabulaire-vocal';
import { Bouton } from '../../ui/bouton/bouton';

const CARACTERES_PAR_LIGNE = 32;
const LIGNES_MAX = 6;

@Component({
  selector: 'app-redaction',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorArrowUp, phosphorCamera, phosphorMicrophone, phosphorStop })],
  templateUrl: './redaction.html',
  host: { class: 'block' },
})
export class Redaction implements OnDestroy {
  readonly enCours = input(false);
  readonly envoi = output<string>();
  readonly arret = output<void>();
  readonly photo = output<string>();

  protected readonly texte = signal('');
  protected readonly ecoute = signal(false);

  // WHY: Safari ne sait pas encore agrandir un champ à la taille de son texte. Ce compte approché
  // prend le relais ; les autres navigateurs l'ignorent.
  protected readonly lignes = computed(() => {
    const lignes = this.texte()
      .split('\n')
      .reduce((total, ligne) => total + Math.ceil((ligne.length + 1) / CARACTERES_PAR_LIGNE), 0);
    return Math.min(lignes, LIGNES_MAX);
  });

  private readonly reconnaissance = creerReconnaissance();

  constructor(
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  ngOnDestroy(): void {
    this.reconnaissance.arreter();
  }

  protected valider(evenement: Event): void {
    const { shiftKey, isComposing } = evenement as KeyboardEvent;
    if (shiftKey || isComposing) return;
    evenement.preventDefault();
    this.envoyer();
  }

  protected envoyer(): void {
    const texte = this.texte().trim();
    if (!texte || this.enCours()) return;
    this.arreterLaDictee();
    this.envoi.emit(texte);
    this.texte.set('');
  }

  protected async dicter(): Promise<void> {
    if (this.ecoute()) {
      this.arreterLaDictee();
      return;
    }
    if (!(await this.reconnaissance.disponible())) {
      this.notifications.info(this.i18n.t('chat.noSpeech'));
      return;
    }
    const debut = this.texte().trim();
    const completer = (dit: string) => this.texte.set([debut, dit].filter(Boolean).join(' '));
    this.ecoute.set(true);
    this.reconnaissance.demarrer(this.i18n.lang() === 'en' ? 'en-US' : 'fr-FR', {
      partiel: completer,
      final: (dit) => {
        completer(corrigerVocabulaire(dit));
        this.ecoute.set(false);
      },
      erreur: (raison) => {
        this.ecoute.set(false);
        this.notifications.info(this.i18n.t('chat.micError', { error: raison }));
      },
    });
  }

  protected async prendrePhoto(champ: HTMLInputElement): Promise<void> {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    try {
      this.photo.emit(await preparerPhoto(fichier));
    } catch {
      this.notifications.erreur(this.i18n.t('nutrition.photoIllisible'));
    }
  }

  private arreterLaDictee(): void {
    this.reconnaissance.arreter();
    this.ecoute.set(false);
  }
}
