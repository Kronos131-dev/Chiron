import { Component, computed, input, output, signal } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { vibrerDeReussite } from '../../../service/haptique';
import { TranslatePipe } from '../../../service/translate.pipe';
import { SerieForm } from '../../../shared/exercise-forms';
import { chaleursDeLaSeance, posePour } from '../../../shared/statue';
import { tonnage, unRepMax } from '../../../shared/soulevement';
import { durationMinutes } from '../../../util/duration';
import { Bouton } from '../../ui/bouton/bouton';
import { ChiffreVivant } from '../../ui/chiffre-vivant/chiffre-vivant';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { OptionAChoisir, Options } from '../../ui/options/options';
import { Statue } from '../../ui/statue/statue';
import { SeanceEnCours, SeanceTerminee } from '../seance-en-cours';

type Portee = 'faites' | 'toutes';

function meilleure(serie: SerieForm, autre: SerieForm): boolean {
  return (
    unRepMax(serie) > unRepMax(autre) ||
    (unRepMax(serie) === unRepMax(autre) && (serie.reps ?? 0) > (autre.reps ?? 0))
  );
}

@Component({
  selector: 'app-fin-seance',
  imports: [Bouton, Champ, ChiffreVivant, Options, Saisie, Statue, TranslatePipe],
  templateUrl: './fin-seance.html',
  host: { class: 'block' },
})
export class FinSeance {
  readonly seance = input.required<SeanceEnCours>();
  readonly revenir = output<void>();
  readonly partager = output<SeanceTerminee>();
  readonly quitter = output<void>();

  protected readonly portee = signal<Portee[]>(['faites']);
  protected readonly exercicesDuModele = signal(false);
  protected readonly enCours = signal(false);
  protected readonly bilan = signal<SeanceTerminee | null>(null);

  protected readonly partielle = computed(() => {
    const seance = this.seance();
    return seance.faites() > 0 && seance.faites() < seance.total();
  });
  protected readonly portees: OptionAChoisir[] = [
    { valeur: 'faites', cle: 'execution.garderFaites', aide: 'execution.garderFaitesAide' },
    { valeur: 'toutes', cle: 'execution.garderToutes', aide: 'execution.garderToutesAide' },
  ];

  protected readonly chaleurs = computed(() => chaleursDeLaSeance(this.bilan()?.muscles ?? []));
  protected readonly pose = computed(() => posePour(this.chaleurs()));
  protected readonly chiffres = computed(() => {
    const bilan = this.bilan();
    if (!bilan) return [];
    const series = bilan.exercices.reduce((total, exercice) => total + exercice.series.length, 0);
    return [
      { cle: 'execution.kilos', valeur: Math.round(tonnage(bilan.exercices)) },
      { cle: 'execution.series', valeur: series },
      { cle: 'execution.minutes', valeur: durationMinutes(bilan.startTime, bilan.endTime) ?? 1 },
    ].filter(({ valeur }) => valeur > 0);
  });
  protected readonly sansCharge = computed(() =>
    (this.bilan()?.exercices ?? []).some(({ series }) =>
      series.some(({ poids, reps }) => reps && !poids),
    ),
  );
  protected readonly records = computed(() =>
    (this.bilan()?.exercices ?? []).flatMap((exercice) => {
      const battus = exercice.series.filter(({ record }) => record);
      if (!battus.length) return [];
      const meilleur = battus.reduce((a, b) => (meilleure(b, a) ? b : a));
      const reps = meilleur.reps ?? 0;
      const poids = meilleur.poids ? `${this.nombre(meilleur.poids)} kg × ` : '';
      const unite = meilleur.poids ? '' : ` ${this.i18n.t('execution.reps')}`;
      return [{ nom: exercice.nom, serie: `${poids}${reps}${unite}` }];
    }),
  );

  constructor(
    private i18n: I18nService,
    private notifications: NotificationService,
  ) {}

  protected nombre(valeur: number): string {
    return new Intl.NumberFormat(this.i18n.lang(), { maximumFractionDigits: 2 }).format(valeur);
  }

  protected noter(note: string): void {
    this.seance().note.set(note);
    this.seance().garder();
  }

  protected enregistrer(): void {
    if (this.enCours()) return;
    this.enCours.set(true);
    const toutesLesSeries = !this.partielle() || this.portee()[0] === 'toutes';
    this.seance()
      .enregistrer({ toutesLesSeries, exercicesDuModele: this.exercicesDuModele() })
      .subscribe({
        next: (bilan) => {
          this.enCours.set(false);
          this.bilan.set(bilan);
          vibrerDeReussite();
          if (bilan.modeleAJour === false) {
            this.notifications.erreur(this.i18n.t('session.modelUpdateFailed'));
          }
        },
        error: () => {
          this.enCours.set(false);
          this.notifications.erreur(this.i18n.t('session.saveError'));
        },
      });
  }
}
