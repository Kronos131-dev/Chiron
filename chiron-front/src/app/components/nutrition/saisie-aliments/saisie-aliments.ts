import { Component, OnDestroy, OnInit, computed, input, model, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorBarcode,
  phosphorCamera,
  phosphorMicrophone,
  phosphorSparkle,
  phosphorStop,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { Observable, finalize, forkJoin, map, of } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { preparerPhoto } from '../../../service/photo';
import { estNatif } from '../../../service/plateforme';
import { creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  LigneRepas,
  LigneSaisie,
  MomentRepas,
  ligneDepuisAliment,
  ligneDepuisAnalyse,
} from '../../../shared/nutrition';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';
import { Scanner } from '../scanner/scanner';

@Component({
  selector: 'app-saisie-aliments',
  imports: [Bouton, Champ, LignesRepas, NgIcon, RechercheAliment, Saisie, TranslatePipe],
  providers: [
    provideIcons({
      phosphorBarcode,
      phosphorCamera,
      phosphorMicrophone,
      phosphorSparkle,
      phosphorStop,
      phosphorX,
    }),
  ],
  templateUrl: './saisie-aliments.html',
  host: { class: 'block' },
})
export class SaisieAliments implements OnInit, OnDestroy {
  // WHY: la WebView d'Android n'ouvre l'appareil photo que sur un champ marqué capture, et ce champ
  // perd alors la galerie. Un navigateur propose les deux de lui-même.
  protected readonly natif = estNatif();
  readonly libelle = input.required<string>();
  readonly titreLignes = input.required<string>();
  readonly moment = input<MomentRepas | null>(null);
  readonly aAnalyser = input<string | null>(null);
  readonly lignes = model.required<LigneSaisie[]>();

  protected readonly recherche = signal('');
  protected readonly descriptionOuverte = signal(false);
  protected readonly texte = signal('');
  protected readonly photo = signal<string | null>(null);
  protected readonly ecoute = signal(false);
  protected readonly analyse = signal(false);
  protected readonly probleme = signal('');

  protected readonly analysable = computed(() => !!this.photo() || this.texte().trim().length > 2);

  private readonly reconnaissance = creerReconnaissance();

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  lignesEnregistrables(): Observable<LigneRepas[]> {
    return forkJoin(this.lignes().map((ligne) => this.enregistrable(ligne)));
  }

  ngOnInit(): void {
    const photo = this.aAnalyser();
    if (!photo) return;
    this.photo.set(photo);
    this.descriptionOuverte.set(true);
    this.analyser();
  }

  ngOnDestroy(): void {
    this.reconnaissance.arreter();
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.recherche.set('');
  }

  protected basculerLaDescription(): void {
    this.arreterLaDictee();
    this.descriptionOuverte.update((ouverte) => !ouverte);
  }

  protected async dicter(): Promise<void> {
    if (this.ecoute()) {
      this.arreterLaDictee();
      return;
    }
    this.probleme.set('');
    if (!(await this.reconnaissance.disponible())) {
      this.probleme.set('nutrition.sansMicro');
      return;
    }
    const debut = this.texte().trim();
    const completer = (dit: string) => this.texte.set([debut, dit].filter(Boolean).join(' '));
    this.ecoute.set(true);
    this.reconnaissance.demarrer(this.i18n.lang() === 'en' ? 'en-US' : 'fr-FR', {
      partiel: completer,
      final: (dit) => {
        completer(dit);
        this.ecoute.set(false);
      },
      erreur: () => {
        this.ecoute.set(false);
        this.probleme.set('nutrition.microMuet');
      },
    });
  }

  protected async prendrePhoto(champ: HTMLInputElement): Promise<void> {
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;
    try {
      this.photo.set(await preparerPhoto(fichier));
      this.probleme.set('');
    } catch {
      this.probleme.set('nutrition.photoIllisible');
    }
  }

  protected scanner(ligne?: LigneSaisie): void {
    this.dialogue.ouvrirFeuille<Aliment>(Scanner).closed.subscribe((aliment) => {
      if (!aliment) return;
      if (ligne) this.preciser(ligne, aliment);
      else this.ajouter([ligneDepuisAliment(aliment)]);
    });
  }

  protected analyser(): void {
    if (this.analyse()) return;
    this.arreterLaDictee();
    this.analyse.set(true);
    this.probleme.set('');
    this.api
      .analyserRepas(this.texte().trim(), this.photo())
      .pipe(finalize(() => this.analyse.set(false)))
      .subscribe({
        next: (analysees) => {
          if (!analysees.length) {
            this.probleme.set('nutrition.rienReconnu');
            return;
          }
          this.ajouter(analysees.map(ligneDepuisAnalyse));
          this.texte.set('');
          this.photo.set(null);
          this.descriptionOuverte.set(false);
        },
        error: () => this.probleme.set('nutrition.analyseImpossible'),
      });
  }

  private arreterLaDictee(): void {
    this.reconnaissance.arreter();
    this.ecoute.set(false);
  }

  private enregistrable(ligne: LigneSaisie): Observable<LigneRepas> {
    const enLigne = (aliment: Aliment): LigneRepas => ({
      alimentId: aliment.id,
      ...ligne.quantite,
    });
    if (ligne.aliment) return of(enLigne(ligne.aliment));
    return this.api
      .creerAliment({ nom: ligne.nom, ...ligne.estimation!, portionG: null, estime: true })
      .pipe(
        map((aliment) => {
          this.preciser(ligne, aliment);
          return enLigne(aliment);
        }),
      );
  }

  private preciser(ligne: LigneSaisie, aliment: Aliment): void {
    this.lignes.update((lignes) =>
      lignes.map((autre) =>
        autre.cle === ligne.cle
          ? { ...autre, nom: aliment.nom, aliment, estimation: null, aScanner: false }
          : autre,
      ),
    );
  }
}
