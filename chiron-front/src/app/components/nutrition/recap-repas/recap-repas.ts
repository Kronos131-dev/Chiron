import { Component, DestroyRef, computed, model, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorBarcode, phosphorMinus, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { EMPTY, Observable, Subject, catchError, concatMap, defer, finalize, tap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { EnvoiRepasService } from '../../../service/envoi-repas.service';
import { vibrerLegerement } from '../../../service/haptique';
import { I18nService } from '../../../service/i18n.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  Aliment,
  Consommation,
  DESCRIPTION_MAX,
  Journee,
  LigneNotee,
  Quantite,
  RepasNote,
  ReponseRepas,
  enGrammes,
  kcalPossibles,
  portionVoisine,
  sommeDesMacros,
  suivreLaJournee,
} from '../../../shared/nutrition';
import { CleDeDemande } from '../../../util/cle-de-demande';
import { nombreLisible } from '../../../util/nombre';
import { quantiteLisible } from '../../../util/quantite';
import { raisonDuRefus } from '../../../util/refus-analyse';
import { Bouton } from '../../ui/bouton/bouton';
import { ChiffreVivant } from '../../ui/chiffre-vivant/chiffre-vivant';
import { ListeVivante } from '../../ui/liste-vivante/liste-vivante';
import { Redaction, Redige } from '../../ui/redaction/redaction';
import { TotalMacros } from '../../ui/total-macros/total-macros';
import { EditionConsommation } from '../edition-consommation/edition-consommation';
import { Scanner } from '../scanner/scanner';

const MENTION_CRU = /,?\s+(?:crue?s?|secs?|sèches?)$/i;

@Component({
  selector: 'app-recap-repas',
  imports: [Bouton, ChiffreVivant, ListeVivante, NgIcon, Redaction, TotalMacros, TranslatePipe],
  providers: [provideIcons({ phosphorBarcode, phosphorMinus, phosphorPlus })],
  templateUrl: './recap-repas.html',
  host: { class: 'block' },
})
export class RecapRepas {
  protected readonly DESCRIPTION_MAX = DESCRIPTION_MAX;
  readonly repas = model.required<RepasNote>();
  readonly termine = output<void>();

  protected readonly texte = signal('');
  protected readonly correction = signal(false);
  protected readonly probleme = signal('');
  protected readonly macros = computed(() =>
    sommeDesMacros(this.repas().lignes.map(({ consommation }) => consommation.macros)),
  );
  protected readonly entre = computed(() => {
    const kcal = kcalPossibles(this.repas().lignes);
    return kcal && { min: this.nombre(kcal.minG), max: this.nombre(kcal.maxG) };
  });
  protected readonly reste = computed(() => {
    const { jour, objectif, total } = this.repas().journee;
    if (!objectif || jour !== this.journee.aujourdhui()) return null;
    const kcal = Math.round(objectif.kcal - total.kcal);
    const proteines = Math.round(objectif.proteines - total.proteines);
    if (kcal < 0) return this.i18n.t('nutrition.depasse', { kcal: this.nombre(-kcal) });
    const cle = proteines > 0 ? 'oracle.reste' : 'nutrition.reste';
    return this.i18n.t(cle, { kcal: this.nombre(kcal), proteines: this.nombre(proteines) });
  });
  protected readonly autreJour = computed(() => {
    const { jour } = this.repas().journee;
    if (jour === this.journee.aujourdhui()) return null;
    return new Date(`${jour}T12:00:00`).toLocaleDateString(this.i18n.lang(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  });

  private readonly corrections = new CleDeDemande();
  private readonly ajouts = new CleDeDemande();
  private readonly gestes = new Subject<Observable<unknown>>();
  private detruit = false;

  constructor(
    private api: ChironApi,
    private dialogue: DialogueService,
    private envoi: EnvoiRepasService,
    private i18n: I18nService,
    private journee: JourneeOlympusService,
    destruction: DestroyRef,
  ) {
    this.gestes.pipe(concatMap((geste) => geste)).subscribe();
    destruction.onDestroy(() => (this.detruit = true));
  }

  protected ajuster(ligne: LigneNotee, sens: 1 | -1): void {
    vibrerLegerement();
    this.peser(ligne, (actuelle) => enGrammes(portionVoisine(actuelle, sens)));
  }

  protected modifier({ consommation }: LigneNotee): void {
    const donnees = { jour: this.repas().journee.jour, consommation };
    this.dialogue
      .ouvrirFeuille<Journee>(EditionConsommation, donnees)
      .closed.subscribe((journee) => journee && this.suivre(journee));
  }

  protected scanner(ligne: LigneNotee): void {
    this.dialogue.ouvrirFeuille<Aliment>(Scanner).closed.subscribe((aliment) => {
      if (aliment) this.peser(ligne, masse, { aliment });
    });
  }

  protected repondre(reponse: ReponseRepas): void {
    const { effet, ligne, aliment, quantiteG, libelle } = reponse;
    const { lignes, question } = this.repas();
    if (effet === 'DIRE') {
      this.corriger({ texte: `${question!.texte} ${libelle}`, photos: [] });
    } else if (effet === 'PESER' && lignes[ligne!]) {
      this.peser(lignes[ligne!], () => enGrammes(quantiteG!), { reponse });
    } else if (effet === 'AJOUTER' && aliment) {
      this.completer(aliment, enGrammes(quantiteG!));
    } else {
      this.montrer({ ...this.repas(), question: null });
    }
  }

  protected corriger({ texte }: Redige): void {
    const { journee, moment, lignes } = this.repas();
    const remplace = lignes.map(({ consommation }) => consommation.id);
    this.correction.set(true);
    this.executer(
      () =>
        this.envoi
          .noter({
            cle: this.corrections.pour({ texte, remplace }),
            jour: journee.jour,
            moment: moment ?? lignes[0].consommation.moment,
            texte,
            photos: [],
            remplace,
            langue: this.i18n.lang(),
          })
          .pipe(finalize(() => this.correction.set(false))),
      (repas) => {
        this.corrections.aboutie();
        if (repas.lignes.some(({ consommation }) => remplace.includes(consommation.id))) {
          this.reprendre(texte, 'oracle.pasCompris');
          return;
        }
        this.journee.afficher(repas.journee);
        this.montrer(repas);
      },
      (erreur) => this.reprendre(texte, raisonDuRefus(erreur)),
    );
  }

  protected annuler(): void {
    const { journee, lignes } = this.repas();
    this.journee.retirer(
      journee.jour,
      lignes.map(({ consommation }) => consommation.id),
    );
    this.termine.emit();
  }

  protected nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }

  protected nom({ consommation, cuitG }: LigneNotee): string {
    const { nom } = consommation.aliment;
    return cuitG ? nom.replace(MENTION_CRU, '') : nom;
  }

  protected servi({ consommation, cuitG, quantiteEstimee }: LigneNotee): string {
    const servi = cuitG
      ? this.i18n.t('oracle.cuits', { g: this.nombre(cuitG) })
      : quantiteLisible(consommation, this.i18n);
    return quantiteEstimee ? this.i18n.t('oracle.environ', { quantite: servi }) : servi;
  }

  // WHY: deux touches rapides sur « plus » partent l'une après l'autre. Chaque geste lit donc la ligne
  // au moment où il s'exécute, pas celle affichée quand le doigt s'est posé.
  private peser(
    { consommation: { id } }: LigneNotee,
    peser: (ligne: LigneNotee) => Quantite,
    { aliment, reponse }: { aliment?: Aliment; reponse?: ReponseRepas } = {},
  ): void {
    const visee = ({ consommation }: LigneNotee) => consommation.id === id;
    this.executer(
      () => {
        const actuelle = this.repas().lignes.find(visee);
        if (!actuelle) return EMPTY;
        const { moment, aliment: ancien } = actuelle.consommation;
        const ligne = { alimentId: (aliment ?? ancien).id, ...peser(actuelle) };
        return this.api.modifierConsommation(id, moment, ligne);
      },
      (journee) => {
        this.suivre(journee);
        if (!reponse) return;
        const lignes = this.repas().lignes.map((ligne) =>
          visee(ligne) ? { ...ligne, cuitG: reponse.cuitG } : ligne,
        );
        this.montrer({ ...this.repas(), lignes, question: null });
      },
    );
  }

  private completer(aliment: Aliment, quantite: Quantite): void {
    const { journee, lignes } = this.repas();
    const { id: avec, moment } = lignes[0].consommation;
    const ligne = { alimentId: aliment.id, ...quantite };
    this.executer(
      () =>
        this.api.ajouterRepas({
          cle: this.ajouts.pour(ligne),
          jour: journee.jour,
          moment,
          lignes: [ligne],
          avec,
        }),
      ({ journee, ajoutees }) => {
        this.ajouts.aboutie();
        const nouvelles = journee.consommations
          .filter(({ id }) => ajoutees.includes(id))
          .map(ligneSure);
        this.suivre(journee, null, nouvelles);
      },
    );
  }

  private suivre(
    journee: Journee,
    question = this.repas().question,
    nouvelles: LigneNotee[] = [],
  ): void {
    const avant = this.repas();
    const repas = suivreLaJournee(avant, journee);
    const memesLignes = repas.lignes.length === avant.lignes.length;
    this.journee.afficher(journee);
    this.montrer({
      ...repas,
      lignes: [...repas.lignes, ...nouvelles],
      question: memesLignes ? question : null,
    });
  }

  private montrer(repas: RepasNote): void {
    if (this.detruit) return;
    if (repas.lignes.length) this.repas.set(repas);
    else this.termine.emit();
  }

  private executer<T>(
    demander: () => Observable<T>,
    reussir: (reponse: T) => void,
    echouer: (erreur: unknown) => void = () =>
      this.probleme.set('nutrition.enregistrementImpossible'),
  ): void {
    this.probleme.set('');
    this.gestes.next(
      defer(demander).pipe(
        tap(reussir),
        catchError((erreur: unknown) => {
          echouer(erreur);
          return EMPTY;
        }),
      ),
    );
  }

  private reprendre(texte: string, probleme: string): void {
    this.texte.set(texte);
    this.probleme.set(probleme);
  }
}

const masse = ({ consommation }: LigneNotee) => enGrammes(consommation.quantiteG);

function ligneSure(consommation: Consommation): LigneNotee {
  return { consommation, quantiteEstimee: false, fourchette: null, cuitG: null, aScanner: false };
}
