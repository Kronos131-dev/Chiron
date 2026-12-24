import {
  Component,
  booleanAttribute,
  OnInit,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorBarcode, phosphorSparkle } from '@ng-icons/phosphor-icons/regular';
import { Observable, Subscription, forkJoin, map, of } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  LigneRepas,
  LigneSaisie,
  MomentRepas,
  ligneDepuisAliment,
  ligneDepuisAnalyse,
} from '../../../shared/nutrition';
import { raisonDuRefus } from '../../../util/refus-analyse';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Redaction, Redige } from '../../ui/redaction/redaction';
import { LignesRepas } from '../lignes-repas/lignes-repas';
import { RechercheAliment } from '../recherche-aliment/recherche-aliment';
import { Scanner } from '../scanner/scanner';

export const DESCRIPTION_MAX = 1000;

@Component({
  selector: 'app-saisie-aliments',
  imports: [Bouton, Champ, LignesRepas, NgIcon, RechercheAliment, Redaction, Saisie, TranslatePipe],
  providers: [provideIcons({ phosphorBarcode, phosphorSparkle })],
  templateUrl: './saisie-aliments.html',
  host: { class: 'block' },
})
export class SaisieAliments implements OnInit {
  protected readonly DESCRIPTION_MAX = DESCRIPTION_MAX;
  readonly libelle = input.required<string>();
  readonly titreLignes = input.required<string>();
  readonly moment = input<MomentRepas | null>(null);
  readonly directe = input(false, { transform: booleanAttribute });
  readonly probleme = model('');
  readonly lignes = model.required<LigneSaisie[]>();
  readonly texte = model('');
  readonly photos = model<string[]>([]);
  readonly description = output<Redige>();

  protected readonly recherche = signal('');
  protected readonly descriptionOuverte = signal(false);
  protected readonly analyse = signal<Subscription | null>(null);
  protected readonly noteDirectement = computed(() => this.directe() && !this.lignes().length);

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    if (this.texte() || this.photos().length) this.descriptionOuverte.set(true);
  }

  lignesEnregistrables(): Observable<LigneRepas[]> {
    return forkJoin(this.lignes().map((ligne) => this.enregistrable(ligne)));
  }

  protected ajouter(lignes: LigneSaisie[]): void {
    this.lignes.update((actuelles) => [...actuelles, ...lignes]);
    this.recherche.set('');
  }

  protected envoyer(redige: Redige): void {
    this.probleme.set('');
    if (this.noteDirectement()) this.description.emit(redige);
    else this.analyser(redige);
  }

  protected interrompre(): void {
    this.analyse()?.unsubscribe();
    this.analyse.set(null);
  }

  protected scanner(ligne?: LigneSaisie): void {
    this.dialogue.ouvrirFeuille<Aliment>(Scanner).closed.subscribe((aliment) => {
      if (!aliment) return;
      if (ligne) this.preciser(ligne, aliment);
      else this.ajouter([ligneDepuisAliment(aliment)]);
    });
  }

  private analyser(redige: Redige): void {
    const analyse = new Subscription();
    this.analyse.set(analyse);
    analyse.add(
      this.api.analyserRepas(redige.texte, redige.photos, this.i18n.lang()).subscribe({
        next: (analysees) => {
          this.analyse.set(null);
          if (!analysees.length) {
            this.reprendre(redige, 'nutrition.rienReconnu');
            return;
          }
          this.ajouter(analysees.map(ligneDepuisAnalyse));
          this.descriptionOuverte.set(false);
        },
        error: (erreur: unknown) => {
          this.analyse.set(null);
          this.reprendre(redige, raisonDuRefus(erreur));
        },
      }),
    );
  }

  private reprendre({ texte, photos }: Redige, probleme: string): void {
    this.texte.set(texte);
    this.photos.set(photos);
    this.probleme.set(probleme);
  }

  private enregistrable(ligne: LigneSaisie): Observable<LigneRepas> {
    const enLigne = (aliment: Aliment): LigneRepas => ({
      alimentId: aliment.id,
      ...ligne.quantite,
    });
    if (ligne.aliment) return of(enLigne(ligne.aliment));
    return this.api
      .creerAliment({
        nom: ligne.nom,
        ...ligne.estimation!,
        portionG: null,
        estime: !ligne.valeursLues,
      })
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
