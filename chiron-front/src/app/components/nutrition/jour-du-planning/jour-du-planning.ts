import { Component, computed, input } from '@angular/core';
import { JourneeOlympusService } from '../../../service/journee-olympus.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Consommation } from '../../../shared/nutrition';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-jour-du-planning',
  imports: [Bouton, TranslatePipe],
  templateUrl: './jour-du-planning.html',
  host: { class: 'block' },
})
export class JourDuPlanning {
  readonly consommations = input.required<Consommation[]>();

  protected readonly lignes = computed(() =>
    this.consommations().filter(({ duPlanning }) => duPlanning),
  );

  constructor(private journee: JourneeOlympusService) {}

  protected retirer(): void {
    this.journee.retirer(
      this.journee.jour(),
      this.lignes().map(({ id }) => id),
    );
  }
}
