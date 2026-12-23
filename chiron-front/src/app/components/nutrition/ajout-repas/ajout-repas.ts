import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, OnDestroy, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorBarcode,
  phosphorCamera,
  phosphorMicrophone,
  phosphorStop,
  phosphorX,
} from '@ng-icons/phosphor-icons/regular';
import { finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { preparerPhoto } from '../../../service/photo';
import { estNatif } from '../../../service/plateforme';
import { creerReconnaissance } from '../../../service/reconnaissance-vocale';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  Journee,
  LigneRepas,
  LigneSaisie,
  MOMENTS,
  MomentRepas,
  Recette,
  cleUnique,
  ligneDepuisAliment,
  ligneDepuisAnalyse,
  macrosDeLaLigne,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import { TotalMacros } from '../../ui/total-macros/total-macros';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';
import { Scanner } from '../scanner/scanner';

export interface DonneesAjoutRepas {
  jour: string;
  moment: MomentRepas;
}

export interface RepasAjoute {
  journee: Journee;
  ajoutees: number[];
}

const MOTS_D_UNE_RECHERCHE = 3;

@Component({
  selector: 'app-ajout-repas',
  imports: [
    Bouton,
    Feuille,
    LignesRepas,
    NgIcon,
    RechercheAliment,
    Saisie,
    TotalMacros,
    TranslatePipe,
  ],
  providers: [
    provideIcons({
      phosphorBarcode,
      phosphorCamera,
      phosphorMicrophone,
      phosphorStop,
      phosphorX,
    }),
  ],
  templateUrl: './ajout-repas.html',
})
export class AjoutRepas implements OnDestroy {
  // WHY: la WebView d'Android n'ouvre l'appareil photo que sur un champ marqué capture, et ce champ
  // perd alors la galerie. Un navigateur propose les deux de lui-même.
  protected readonly natif = estNatif();
  protected readonly moments = MOMENTS;
  protected readonly moment = signal<MomentRepas>('DEJEUNER');
  protected readonly texte = signal('');
  protected readonly photo = signal<string | null>(null);
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly recettes = signal<Recette[]>([]);
  protected readonly ecoute = signal(false);
  protected readonly analyse = signal(false);
  protected readonly envoi = signal(false);
  protected readonly probleme = signal('');

  protected readonly analysable = computed(() => !!this.photo() || this.texte().trim().length > 2);
  protected readonly recherche = computed(() => {
    const texte = this.texte().trim();
    return this.photo() || texte.split(/\s+/).length > MOTS_D_UNE_RECHERCHE ? '' : texte;
  });
  protected readonly montreLaRecherche = computed(
    () =>
      !this.analyse() &&
      !this.photo() &&
      (!!this.recherche() || (!this.texte() && !this.lignes().length)),
  );
  protected readonly macros = computed(() => sommeDesMacros(this.lignes().map(macrosDeLaLigne)));
  protected readonly total = computed(() => nombreLisible(this.macros().kcal, this.i18n.lang()));

  private readonly reconnaissance = creerReconnaissance();
  private readonly cle = cleUnique();

  constructor(
    @Inject(DIALOG_DATA) private donnees: DonneesAjoutRepas,
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private reference: DialogRef<RepasAjoute>,
  ) {
    this.moment.set(donnees.moment);
    this.api.getRecettes().subscribe({
      next: (recettes) => this.recettes.set(recettes),
      error: () => undefined,
    });
  }

  ngOnDestroy(): void {
    this.reconnaissance.arreter();
  }

  protected choisirLeMoment(moment: string): void {
    this.moment.set(moment as MomentRepas);
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.texte.set('');
    this.probleme.set('');
  }

  protected async dicter(): Promise<void> {
    if (this.ecoute()) {
      this.reconnaissance.arreter();
      this.ecoute.set(false);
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
    this.reconnaissance.arreter();
    this.ecoute.set(false);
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
          this.photo.set(null);
        },
        error: () => this.probleme.set('nutrition.analyseImpossible'),
      });
  }

  protected enregistrer(): void {
    if (this.envoi()) return;
    this.envoi.set(true);
    this.probleme.set('');
    forkJoin(this.lignes().map((ligne) => this.enregistrable(ligne)))
      .pipe(
        switchMap((lignes) =>
          this.api.ajouterRepas({
            cle: this.cle,
            jour: this.donnees.jour,
            moment: this.moment(),
            lignes,
          }),
        ),
        finalize(() => this.envoi.set(false)),
      )
      .subscribe({
        next: (repas) => this.reference.close(repas),
        error: () => this.probleme.set('nutrition.enregistrementImpossible'),
      });
  }

  private enregistrable(ligne: LigneSaisie) {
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
