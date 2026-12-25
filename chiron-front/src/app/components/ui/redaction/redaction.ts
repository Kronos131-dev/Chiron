import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  booleanAttribute,
  OnDestroy,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowUp,
  phosphorCamera,
  phosphorImage,
  phosphorKeyboard,
  phosphorMicrophone,
  phosphorStop,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { preparerPhoto } from '../../../service/photo';
import { estNatif } from '../../../service/plateforme';
import { creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { TranslatePipe } from '../../../service/translate.pipe';
import { corrigerVocabulaire } from '../../../util/vocabulaire-vocal';
import { Bouton } from '../bouton/bouton';

export interface Redige {
  texte: string;
  photos: string[];
}

const CARACTERES_PAR_LIGNE = 32;
const LIGNES_MAX = 6;
const PHOTOS_MAX = 3;
const GRAND_BOUTON = 'min-h-20 min-w-0 flex-1 flex-col gap-1! px-1! text-[0.9375rem]!';

@Component({
  selector: 'app-redaction',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [
    provideIcons({
      phosphorArrowUp,
      phosphorCamera,
      phosphorImage,
      phosphorKeyboard,
      phosphorMicrophone,
      phosphorStop,
      phosphorX,
    }),
  ],
  templateUrl: './redaction.html',
  host: { class: 'block' },
})
export class Redaction implements OnDestroy {
  // WHY: la WebView d'Android n'ouvre l'appareil photo que sur un champ marqué capture, et ce champ
  // perd alors la galerie. Un navigateur propose les deux de lui-même.
  protected readonly natif = estNatif();
  protected readonly GRAND_BOUTON = GRAND_BOUTON;
  readonly invite = input.required<string>();
  readonly exemple = input('');
  readonly longueurMax = input(8000);
  readonly enCours = input(false);
  readonly directe = input(false, { transform: booleanAttribute });
  readonly enBoutons = input(false, { transform: booleanAttribute });
  readonly avecPhotos = input(true);
  readonly texte = model('');
  readonly photos = model<string[]>([]);
  readonly envoi = output<Redige>();
  readonly arret = output<void>();

  protected readonly ecoute = signal(false);
  protected readonly ecriture = signal(false);
  protected readonly pret = computed(() => !!this.texte().trim() || this.photos().length > 0);
  protected readonly auRepos = computed(
    () => this.enBoutons() && !this.ecriture() && !this.ecoute() && !this.enCours() && !this.pret(),
  );
  protected readonly placeDisponible = computed(
    () => this.avecPhotos() && !this.enCours() && this.photos().length < PHOTOS_MAX,
  );

  // WHY: Safari ne sait pas encore agrandir un champ à la taille de son texte. Ce compte approché
  // prend le relais ; les autres navigateurs l'ignorent.
  protected readonly lignes = computed(() => {
    const lignes = this.texte()
      .split('\n')
      .reduce((total, ligne) => total + Math.ceil((ligne.length + 1) / CARACTERES_PAR_LIGNE), 0);
    return Math.min(lignes, LIGNES_MAX);
  });

  private readonly saisie = viewChild<ElementRef<HTMLTextAreaElement>>('saisie');
  private readonly reconnaissance = creerReconnaissance();

  constructor(
    private rendu: ChangeDetectorRef,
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

  // WHY: iOS n'ouvre le clavier que si le champ prend le focus pendant le geste lui-même. Attendre le
  // prochain rendu laisserait l'athlète devant un champ à toucher une seconde fois.
  protected ecrire(): void {
    this.ecriture.set(true);
    this.rendu.detectChanges();
    this.saisie()?.nativeElement.focus();
  }

  protected envoyer(): void {
    if (!this.pret() || this.enCours()) return;
    this.arreterLaDictee();
    const redige = { texte: this.texte().trim(), photos: this.photos() };
    this.texte.set('');
    this.photos.set([]);
    this.ecriture.set(false);
    this.envoi.emit(redige);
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
        if (this.directe() && !debut) this.envoyer();
      },
      erreur: (raison) => {
        this.ecoute.set(false);
        this.notifications.info(this.i18n.t('chat.micError', { error: raison }));
      },
    });
  }

  protected async prendrePhoto(champ: HTMLInputElement): Promise<void> {
    const fichiers = [...(champ.files ?? [])].slice(0, PHOTOS_MAX - this.photos().length);
    const premieres = !this.photos().length;
    champ.value = '';
    try {
      const prises = await Promise.all(fichiers.map(preparerPhoto));
      this.photos.update((photos) => [...photos, ...prises]);
      if (this.directe() && premieres && !this.texte().trim()) this.envoyer();
    } catch {
      this.notifications.erreur(this.i18n.t('nutrition.photoIllisible'));
    }
  }

  protected retirerPhoto(rang: number): void {
    this.photos.update((photos) => photos.filter((_, i) => i !== rang));
  }

  private arreterLaDictee(): void {
    this.reconnaissance.arreter();
    this.ecoute.set(false);
  }
}
