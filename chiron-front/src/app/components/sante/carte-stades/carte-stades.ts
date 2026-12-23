import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante, moyenneDeReference } from '../../../shared/sante';
import { LectureSante } from '../lecture-sante';

@Component({
  selector: 'app-carte-stades',
  imports: [TranslatePipe],
  templateUrl: './carte-stades.html',
  host: { class: 'block' },
})
export class CarteStades {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  private readonly choisi = computed(() => this.jours().find(({ jour }) => jour === this.jour()));
  protected readonly nuit = computed(() => this.choisi()?.nuit ?? null);
  protected readonly moyenne = computed(() =>
    moyenneDeReference(this.jours(), 'dureeSommeil', this.jour()),
  );
  protected readonly siestes = computed(() =>
    (this.choisi()?.siestes ?? []).reduce((total, s) => total + (s.minutesEndormi ?? 0), 0),
  );
  protected readonly stades = computed(() => {
    const nuit = this.nuit();
    if (!nuit?.stadesDisponibles) return [];
    const stades = [
      { cle: 'profond', minutes: nuit.minutesProfond ?? 0, teinte: 'bg-serie-2' },
      { cle: 'leger', minutes: nuit.minutesLeger ?? 0, teinte: 'bg-serie-5' },
      { cle: 'paradoxal', minutes: nuit.minutesParadoxal ?? 0, teinte: 'bg-serie-4' },
      { cle: 'eveille', minutes: nuit.minutesEveille ?? 0, teinte: 'bg-serie-1' },
    ];
    const total = stades.reduce((somme, { minutes }) => somme + minutes, 0);
    return stades.map((stade) => ({
      ...stade,
      pourcent: total ? Math.round((stade.minutes / total) * 100) : 0,
    }));
  });

  constructor(protected lire: LectureSante) {}
}
