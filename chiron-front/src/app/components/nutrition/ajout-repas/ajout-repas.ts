import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, OnInit, computed, signal, viewChild } from '@angular/core';
import { finalize, switchMap } from 'rxjs';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { NotificationService } from '../../../service/notification.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  LigneSaisie,
  RepasAjoute,
  RepasNote,
  cleUnique,
  macrosDeLaLigne,
  momentPour,
  sommeDesMacros,
} from '../../../shared/nutrition';
import { CleDeDemande } from '../../../util/cle-de-demande';
import { nombreLisible } from '../../../util/nombre';
import { raisonDuRefus } from '../../../util/refus-analyse';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { Redige } from '../../ui/redaction/redaction';
import { TotalMacros } from '../../ui/total-macros/total-macros';
import { RecapRepas } from '../recap-repas/recap-repas';
import { SaisieAliments } from '../saisie-aliments/saisie-aliments';

export interface DonneesAjoutRepas {
  jour: string;
  description?: Redige;
}

@Component({
  selector: 'app-ajout-repas',
  imports: [Bouton, Feuille, RecapRepas, SaisieAliments, TotalMacros, TranslatePipe],
  templateUrl: './ajout-repas.html',
})
export class AjoutRepas implements OnInit {
  protected readonly moment = momentPour(new Date());
  protected readonly lignes = signal<LigneSaisie[]>([]);
  protected readonly texte = signal('');
  protected readonly photos = signal<string[]>([]);
  protected readonly probleme = signal('');
  protected readonly lecture = signal<Redige | null>(null);
  protected readonly repas = signal<RepasNote | null>(null);
  protected readonly titre = computed(() => {
    if (this.repas()) return 'nutrition.enregistre';
    return this.lecture() ? 'nutrition.analyseEnCours' : 'nutrition.ajouterTitre';
  });
  protected readonly envoi = signal(false);
  protected readonly echec = signal(false);
  protected readonly macros = computed(() => sommeDesMacros(this.lignes().map(macrosDeLaLigne)));
  protected readonly total = computed(() => nombreLisible(this.macros().kcal, this.i18n.lang()));

  private readonly saisie = viewChild(SaisieAliments);
  private readonly cle = cleUnique();
  private readonly descriptions = new CleDeDemande();
  private fermee = false;

  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesAjoutRepas,
    private api: ChironApi,
    private i18n: I18nService,
    private journee: JourneeOlympusService,
    private notifications: NotificationService,
    private reference: DialogRef<RepasAjoute>,
  ) {
    reference.closed.subscribe(() => (this.fermee = true));
  }

  ngOnInit(): void {
    if (this.donnees.description) this.noter(this.donnees.description);
  }

  protected noter(description: Redige): void {
    this.lecture.set(description);
    this.probleme.set('');
    this.api
      .noterRepas({
        ...description,
        cle: this.descriptions.pour(description),
        jour: this.donnees.jour,
        moment: this.moment,
        remplace: [],
        langue: this.i18n.lang(),
      })
      .subscribe({
        next: (repas) => {
          if (repas.lignes.length) this.montrer(repas);
          else this.reprendre(description, 'nutrition.rienReconnu');
        },
        error: (erreur: unknown) => this.reprendre(description, raisonDuRefus(erreur)),
      });
  }

  protected fermer(): void {
    this.reference.close();
  }

  protected enregistrer(): void {
    const saisie = this.saisie();
    if (this.envoi() || !saisie) return;
    this.envoi.set(true);
    this.echec.set(false);
    saisie
      .lignesEnregistrables()
      .pipe(
        switchMap((lignes) =>
          this.api.ajouterRepas({
            cle: this.cle,
            jour: this.donnees.jour,
            moment: this.moment,
            lignes,
          }),
        ),
        finalize(() => this.envoi.set(false)),
      )
      .subscribe({
        next: (repas) => this.reference.close(repas),
        error: () => this.echec.set(true),
      });
  }

  // WHY: fermer la feuille n'arrête pas le serveur, qui note le repas de toute façon. L'annonce, avec
  // son bouton Annuler, prend alors la place du récapitulatif que personne ne verra.
  private montrer(repas: RepasNote): void {
    if (this.fermee) {
      const ajoutees = repas.lignes.map(({ consommation }) => consommation.id);
      this.journee.annoncer({ journee: repas.journee, ajoutees });
      return;
    }
    this.journee.afficher(repas.journee);
    this.repas.set(repas);
    this.lecture.set(null);
  }

  private reprendre({ texte, photos }: Redige, probleme: string): void {
    if (this.fermee) {
      this.notifications.erreur(this.i18n.t(probleme));
      return;
    }
    this.texte.set(texte);
    this.photos.set(photos);
    this.probleme.set(probleme);
    this.lecture.set(null);
  }
}
