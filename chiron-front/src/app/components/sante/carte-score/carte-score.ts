import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante, moyenneDeReference } from '../../../shared/sante';
import { LectureSante } from '../lecture-sante';

const MAX_DUREE = 50;
const MAX_COMPOSITION = 25;
const MAX_RESTAURATION = 25;

@Component({
  selector: 'app-carte-score',
  imports: [TranslatePipe],
  templateUrl: './carte-score.html',
  host: { class: 'block' },
})
export class CarteScore {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly nuit = computed(
    () => this.jours().find(({ jour }) => jour === this.jour())?.nuit ?? null,
  );
  protected readonly moyenne = computed(() =>
    moyenneDeReference(this.jours(), 'scoreSommeil', this.jour()),
  );
  protected readonly parties = computed(() => {
    const nuit = this.nuit();
    return [
      { cle: 'duree', points: nuit?.scoreDuree ?? null, maximum: MAX_DUREE },
      { cle: 'composition', points: nuit?.scoreComposition ?? null, maximum: MAX_COMPOSITION },
      { cle: 'restauration', points: nuit?.scoreRestauration ?? null, maximum: MAX_RESTAURATION },
    ].filter(({ points }) => points !== null);
  });

  constructor(protected lire: LectureSante) {}
}
