import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante } from '../../../shared/sante';
import { LectureSante } from '../lecture-sante';

@Component({
  selector: 'app-carte-zones',
  imports: [TranslatePipe],
  templateUrl: './carte-zones.html',
  host: { class: 'block' },
})
export class CarteZones {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly zones = computed(() => {
    const mesures = this.jours().find(({ jour }) => jour === this.jour())?.mesures;
    const zones = [
      { cle: 'zoneModerate', minutes: mesures?.minutesZoneBruleuse, teinte: 'bg-effort/45' },
      { cle: 'zoneIntense', minutes: mesures?.minutesZoneCardio, teinte: 'bg-effort/70' },
      { cle: 'zoneMax', minutes: mesures?.minutesZonePic, teinte: 'bg-effort' },
    ];
    if (zones.every(({ minutes }) => minutes == null)) return [];
    const maximum = Math.max(1, ...zones.map(({ minutes }) => minutes ?? 0));
    return zones.map((zone) => ({ ...zone, part: ((zone.minutes ?? 0) / maximum) * 100 }));
  });

  constructor(protected lire: LectureSante) {}
}
