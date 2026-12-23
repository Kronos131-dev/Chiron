import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante, regularite } from '../../../shared/sante';
import { LectureSante } from '../lecture-sante';

@Component({
  selector: 'app-carte-regularite',
  imports: [TranslatePipe],
  templateUrl: './carte-regularite.html',
  host: { class: 'block' },
})
export class CarteRegularite {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly regularite = computed(() => regularite(this.jours(), this.jour()));
  protected readonly graphe = computed(() => {
    const { nuits, coucher, lever } = this.regularite() ?? { nuits: [], coucher: 0, lever: 0 };
    const debut = Math.min(...nuits.map((nuit) => nuit.debut));
    const etendue = Math.max(...nuits.map((nuit) => nuit.fin)) - debut;
    const part = (minutes: number) => ((minutes - debut) / etendue) * 100;
    return {
      nuits: nuits.map((nuit) => ({
        jour: nuit.jour,
        haut: part(nuit.debut),
        hauteur: part(nuit.fin) - part(nuit.debut),
      })),
      coucher: part(coucher),
      lever: part(lever),
    };
  });

  constructor(protected lire: LectureSante) {}
}
