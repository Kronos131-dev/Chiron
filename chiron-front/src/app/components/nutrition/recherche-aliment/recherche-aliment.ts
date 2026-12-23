import {
  Component,
  DestroyRef,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  AlimentRecent,
  LigneSaisie,
  MomentRepas,
  Recette,
  ligneDepuisAliment,
  lignesDUnePortion,
} from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';

const PAUSE_DE_FRAPPE_MS = 220;
const LETTRES_MIN = 2;

@Component({
  selector: 'app-recherche-aliment',
  imports: [Bouton, TranslatePipe],
  templateUrl: './recherche-aliment.html',
  host: { class: 'block' },
})
export class RechercheAliment {
  readonly texte = input.required<string>();
  readonly moment = input<MomentRepas | null>(null);
  readonly recettes = input<Recette[]>([]);
  readonly choisies = output<LigneSaisie[]>();

  protected readonly trouves = signal<Aliment[]>([]);
  protected readonly recents = signal<AlimentRecent[]>([]);
  protected readonly cherche = signal(false);
  protected readonly echec = signal(false);
  protected readonly requete = computed(() => {
    const texte = this.texte().trim();
    return texte.length >= LETTRES_MIN ? texte : '';
  });
  protected readonly recettesVisibles = computed(() => {
    const requete = this.requete().toLowerCase();
    return this.recettes().filter(({ nom }) => nom.toLowerCase().includes(requete));
  });

  constructor(
    private api: ChironApi,
    private i18n: I18nService,
    private destruction: DestroyRef,
  ) {
    toObservable(this.requete)
      .pipe(
        debounceTime(PAUSE_DE_FRAPPE_MS),
        switchMap((q) =>
          q
            ? this.api.chercherAliments(q).pipe(
                map((aliments) => ({ aliments, echec: false })),
                catchError(() => of({ aliments: [] as Aliment[], echec: true })),
              )
            : of({ aliments: [] as Aliment[], echec: false }),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ aliments, echec }) => {
        this.trouves.set(aliments);
        this.echec.set(echec);
      });

    effect(() => {
      const moment = this.moment();
      if (moment) untracked(() => this.lireLesRecents(moment));
    });
  }

  protected prendre({ aliment, ...quantite }: AlimentRecent): void {
    this.choisies.emit([ligneDepuisAliment(aliment, quantite)]);
  }

  protected choisir(aliment: Aliment): void {
    this.choisies.emit([ligneDepuisAliment(aliment)]);
  }

  protected choisirRecette(recette: Recette): void {
    this.choisies.emit(lignesDUnePortion(recette));
  }

  protected chercherDesProduits(): void {
    this.cherche.set(true);
    this.api
      .chercherProduits(this.requete())
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (produits) => {
          this.trouves.set(produits);
          this.cherche.set(false);
        },
        error: () => {
          this.echec.set(true);
          this.cherche.set(false);
        },
      });
  }

  protected kcal(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  protected quantite({ quantite, unite }: AlimentRecent): string {
    const nombre = nombreLisible(quantite, this.i18n.lang(), 2);
    return `${nombre}\u00a0${this.i18n.t(`nutrition.unite.${unite}`)}`;
  }

  private lireLesRecents(moment: MomentRepas): void {
    this.api
      .getAlimentsRecents(moment)
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({ next: (recents) => this.recents.set(recents), error: () => undefined });
  }
}
