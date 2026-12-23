import { Component, computed, input, output } from '@angular/core';
import { MuscleRecuperation } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Chaleurs, estUnMuscle } from '../../../shared/statue';
import { Chargement } from '../../../util/chargement';
import { Bouton } from '../../ui/bouton/bouton';
import { Statue } from '../../ui/statue/statue';

const MUSCLES_AFFICHES = 4;
const BRAISE_LA_PLUS_FAIBLE = 0.4;

@Component({
  selector: 'app-carte-muscles',
  imports: [Bouton, Statue, TranslatePipe],
  templateUrl: './carte-muscles.html',
  host: { class: 'block carte p-5 lg:p-6' },
})
export class CarteMuscles {
  readonly recuperation = input.required<Chargement<MuscleRecuperation[]>>();
  readonly reessayer = output<void>();

  protected readonly chauds = computed(() => {
    const recuperation = this.recuperation();
    if (recuperation.etat !== 'pret') return [];
    return recuperation.valeur.filter(({ muscle }) => estUnMuscle(muscle));
  });

  protected readonly chaleurs = computed<Chaleurs>(() =>
    Object.fromEntries(
      this.chauds().map(({ muscle, chaleur }) => [
        muscle,
        BRAISE_LA_PLUS_FAIBLE + (1 - BRAISE_LA_PLUS_FAIBLE) * chaleur,
      ]),
    ),
  );

  protected readonly lignes = computed(() =>
    this.chauds()
      .slice(0, MUSCLES_AFFICHES)
      .map(({ muscle, chaleur, pretDansHeures }) => ({
        muscle,
        chaleur: Math.round(chaleur * 100),
        pret: pretDansHeures
          ? this.i18n.t('muscles.pretDans', { delai: this.delai(pretDansHeures) })
          : this.i18n.t('muscles.pret'),
      })),
  );

  constructor(private i18n: I18nService) {}

  private delai(heures: number): string {
    const enJours = heures >= 24;
    return new Intl.NumberFormat(this.i18n.lang(), {
      style: 'unit',
      unit: enJours ? 'day' : 'hour',
      unitDisplay: enJours ? 'long' : 'short',
      maximumFractionDigits: 0,
    }).format(enJours ? Math.round(heures / 24) : heures);
  }
}
