import { Component, computed, input, model } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';

export interface JourDeBarres {
  jour: string;
  valeurs: (number | null)[];
  description: string;
}

@Component({
  selector: 'app-barres-semaine',
  templateUrl: './barres-semaine.html',
  host: { class: 'block' },
})
export class BarresSemaine {
  readonly jours = input.required<JourDeBarres[]>();
  readonly teintes = input.required<string[]>();
  readonly choisi = model<string | null>(null);

  protected readonly colonnes = computed(() => {
    const jours = this.jours();
    const plafond = Math.max(1, ...jours.flatMap(({ valeurs }) => valeurs.map((v) => v ?? 0)));
    const lettre = new Intl.DateTimeFormat(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB', {
      weekday: 'narrow',
    });
    return jours.map(({ jour, valeurs, description }) => ({
      jour,
      description,
      lettre: lettre.format(new Date(`${jour}T12:00:00`)),
      barres: valeurs.map((valeur, rang) => ({
        teinte: this.teintes()[rang],
        hauteur: valeur ? Math.max(3, (valeur / plafond) * 100) : 0,
      })),
    }));
  });

  constructor(private i18n: I18nService) {}
}
