import { Component, computed, input } from '@angular/core';
import { SanteActiviteDto } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';

@Component({
  selector: 'app-activite-montre',
  imports: [TranslatePipe],
  templateUrl: './activite-montre.html',
  host: { class: 'block' },
})
export class ActiviteMontre {
  readonly activite = input.required<SanteActiviteDto>();

  protected readonly mesures = computed(() => {
    const { fcMoyenne, calories, caloriesEstimees, chargeCardio, minutesZoneActive } =
      this.activite();
    return [
      { cle: 'journal.activite.avgHr', valeur: fcMoyenne, unite: 'bpm', environ: false },
      {
        cle: 'journal.activite.calories',
        valeur: calories,
        unite: 'kcal',
        environ: caloriesEstimees,
      },
      { cle: 'journal.activite.cardioLoad', valeur: chargeCardio, unite: '', environ: false },
      {
        cle: 'journal.activite.activeMinutes',
        valeur: minutesZoneActive,
        unite: 'min',
        environ: false,
      },
    ].flatMap(({ valeur, ...mesure }) =>
      valeur ? [{ ...mesure, valeur: Math.round(valeur) }] : [],
    );
  });
  protected readonly zones = computed(() => {
    const activite = this.activite();
    const zones = [
      { cle: 'zoneLow', minutes: activite.minutesZoneBasse, couleur: 'bg-coeur/25' },
      { cle: 'zoneModerate', minutes: activite.minutesZoneBruleuse, couleur: 'bg-coeur/50' },
      { cle: 'zoneIntense', minutes: activite.minutesZoneCardio, couleur: 'bg-coeur/75' },
      { cle: 'zoneMax', minutes: activite.minutesZonePic, couleur: 'bg-coeur' },
    ].map((zone) => ({ ...zone, minutes: zone.minutes ?? 0 }));
    return zones.some(({ minutes }) => minutes > 0) ? zones : [];
  });
}
