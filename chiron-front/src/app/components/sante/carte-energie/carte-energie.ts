import { Component, computed, effect, input, linkedSignal, signal } from '@angular/core';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { BilanDuJour } from '../../../shared/nutrition';
import { JourDeSante } from '../../../shared/sante';
import { decalerLeJour, jourIso } from '../../../util/dates';
import { BarresSemaine } from '../../ui/barres-semaine/barres-semaine';
import { LectureSante } from '../lecture-sante';

const JOURS = 7;
const JOURS_MIN_POUR_LA_MOYENNE = 2;

@Component({
  selector: 'app-carte-energie',
  imports: [BarresSemaine, TranslatePipe],
  templateUrl: './carte-energie.html',
  host: { class: 'block' },
})
export class CarteEnergie {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly choisi = linkedSignal<string | null>(() => this.jour());
  private readonly bilans = signal<BilanDuJour[]>([]);

  private readonly semaine = computed(() => {
    const premier = decalerLeJour(this.jour(), 1 - JOURS);
    return this.jours()
      .filter(({ jour }) => jour >= premier && jour <= this.jour())
      .map(({ jour, mesures }) => {
        const mangees = this.bilans().find((bilan) => bilan.jour === jour)?.total?.kcal;
        return {
          jour,
          brulees: mesures?.caloriesTotales || null,
          actives: mesures?.caloriesActives ?? 0,
          mangees: mangees ? Math.round(mangees) : null,
        };
      });
  });
  protected readonly barres = computed(() =>
    this.semaine().map(({ jour, brulees, mangees }) => ({
      jour,
      valeurs: [brulees, mangees],
      description: this.i18n.t('sante.energie.jour', {
        jour: this.lire.jour(jour),
        brulees: this.lire.avecUnite('calories', brulees),
        mangees: this.lire.avecUnite('calories', mangees),
      }),
    })),
  );
  protected readonly detail = computed(() => {
    const choisi = this.semaine().find(({ jour }) => jour === this.choisi());
    if (!choisi) return null;
    const mouvement = Math.min(choisi.brulees ?? 0, choisi.actives);
    return { ...choisi, mouvement, repos: (choisi.brulees ?? 0) - mouvement };
  });
  // WHY: la journée en cours est exclue. Le matin, elle compte des calories brûlées depuis minuit
  // face à un seul repas, et ferait croire à un déficit.
  protected readonly bilan = computed(() => {
    const complets = this.semaine().filter(
      ({ jour, brulees, mangees }) => jour !== jourIso(new Date()) && brulees && mangees,
    );
    if (complets.length < JOURS_MIN_POUR_LA_MOYENNE) return '';
    const ecart = Math.round(
      complets.reduce((somme, { brulees, mangees }) => somme + brulees! - mangees!, 0) /
        complets.length,
    );
    return this.i18n.t(ecart >= 0 ? 'sante.energie.deficit' : 'sante.energie.surplus', {
      kcal: this.lire.nombre(Math.abs(ecart)),
      jours: complets.length,
    });
  });

  constructor(
    api: ChironApi,
    private i18n: I18nService,
    protected lire: LectureSante,
  ) {
    effect((annuler) => {
      const fin = this.jour();
      const suivi = api.getBilans(decalerLeJour(fin, 1 - JOURS), fin).subscribe({
        next: (bilans) => this.bilans.set(bilans),
        error: () => this.bilans.set([]),
      });
      annuler(() => suivi.unsubscribe());
    });
  }
}
