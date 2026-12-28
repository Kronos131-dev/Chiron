import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, OnInit, computed, signal } from '@angular/core';
import { EnvoiRepasService } from '../../../service/envoi-repas.service';
import { I18nService } from '../../../service/i18n.service';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { NotificationService } from '../../../service/notification.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { DESCRIPTION_MAX, RepasNote, momentPour } from '../../../shared/nutrition';
import { CleDeDemande } from '../../../util/cle-de-demande';
import { raisonDuRefus } from '../../../util/refus-analyse';
import { Feuille } from '../../ui/feuille/feuille';
import { Redaction, Redige } from '../../ui/redaction/redaction';
import { RecapRepas } from '../recap-repas/recap-repas';

export interface DonneesAjoutRepas {
  jour: string;
  description: Redige;
}

@Component({
  selector: 'app-ajout-repas',
  imports: [Feuille, RecapRepas, Redaction, TranslatePipe],
  templateUrl: './ajout-repas.html',
})
export class AjoutRepas implements OnInit {
  protected readonly DESCRIPTION_MAX = DESCRIPTION_MAX;
  protected readonly texte = signal('');
  protected readonly photos = signal<string[]>([]);
  protected readonly probleme = signal('');
  protected readonly lecture = signal<Redige | null>(null);
  protected readonly repas = signal<RepasNote | null>(null);
  protected readonly titre = computed(() => {
    if (this.repas()) return 'nutrition.enregistre';
    return this.lecture() ? 'nutrition.analyseEnCours' : 'nutrition.ajouter';
  });

  private readonly moment = momentPour(new Date());
  private readonly descriptions = new CleDeDemande();
  private fermee = false;

  constructor(
    @Inject(DIALOG_DATA) private donnees: DonneesAjoutRepas,
    private envoi: EnvoiRepasService,
    private i18n: I18nService,
    private journee: JourneeOlympusService,
    private notifications: NotificationService,
    private reference: DialogRef<void>,
  ) {
    reference.closed.subscribe(() => (this.fermee = true));
  }

  ngOnInit(): void {
    this.noter(this.donnees.description);
  }

  protected noter(description: Redige): void {
    this.lecture.set(description);
    this.probleme.set('');
    this.envoi
      .noter({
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
