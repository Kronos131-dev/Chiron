import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, Inject, OnInit, signal } from '@angular/core';
import { ChironApi } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Nutriment } from '../../../shared/nutrition';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Etat } from '../../ui/etat/etat';
import { Feuille } from '../../ui/feuille/feuille';

@Component({
  selector: 'app-micronutriments',
  imports: [Bouton, Etat, Feuille, TranslatePipe],
  templateUrl: './micronutriments.html',
})
export class Micronutriments implements OnInit {
  protected readonly familles = ['VITAMINE', 'MINERAL', 'ACIDE_GRAS'] as const;
  protected readonly nutriments = signal<Chargement<Nutriment[]>>(EN_ATTENTE);

  constructor(
    @Inject(DIALOG_DATA) private jour: string,
    private api: ChironApi,
    private i18n: I18nService,
  ) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getMicronutriments(this.jour), this.nutriments);
  }

  protected de(famille: string, nutriments: Nutriment[]): Nutriment[] {
    return nutriments.filter((nutriment) => nutriment.famille === famille);
  }

  protected part({ apport, reference }: Nutriment): number {
    return Math.min(100, Math.round((apport / reference) * 100));
  }

  protected apport({ apport, reference, unite }: Nutriment): string {
    const langue = this.i18n.lang();
    return `${nombreLisible(apport, langue, 1)} / ${nombreLisible(reference, langue, 1)} ${unite}`;
  }
}
