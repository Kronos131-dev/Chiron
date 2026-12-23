import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorBarbell,
  phosphorBicycle,
  phosphorPersonSimpleRun,
  phosphorPersonSimpleWalk,
  phosphorSoccerBall,
  phosphorTimer,
} from '@ng-icons/phosphor-icons/regular';
import { TypeActivite } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante } from '../../../shared/sante';
import { durationMinutes } from '../../../util/duration';
import { LectureSante } from '../lecture-sante';

const NOMBRE_AFFICHE = 4;
const ICONES: Record<TypeActivite, string> = {
  MUSCULATION: 'phosphorBarbell',
  MARCHE: 'phosphorPersonSimpleWalk',
  COURSE: 'phosphorPersonSimpleRun',
  VELO: 'phosphorBicycle',
  FOOTBALL: 'phosphorSoccerBall',
  SPORT_AUTRE: 'phosphorTimer',
};

@Component({
  selector: 'app-carte-activites',
  imports: [NgIcon, TranslatePipe],
  providers: [
    provideIcons({
      phosphorBarbell,
      phosphorBicycle,
      phosphorPersonSimpleRun,
      phosphorPersonSimpleWalk,
      phosphorSoccerBall,
      phosphorTimer,
    }),
  ],
  templateUrl: './carte-activites.html',
  host: { class: 'block' },
})
export class CarteActivites {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly activites = computed(() =>
    this.jours()
      .filter(({ jour }) => jour <= this.jour())
      .flatMap(({ jour, activites }) => activites.map((activite) => ({ jour, activite })))
      .sort((a, b) => b.activite.startTime.localeCompare(a.activite.startTime))
      .slice(0, NOMBRE_AFFICHE)
      .map(({ jour, activite }) => ({
        id: activite.id,
        cle: `sante.activite.${activite.typeActivite}`,
        icone: ICONES[activite.typeActivite],
        quand: `${this.lire.jourBref(jour)}, ${this.lire.heure(activite.startTime)}`,
        duree: this.lire.valeur(
          'dureeActivites',
          durationMinutes(activite.startTime, activite.endTime),
        ),
        details: [
          activite.calories
            ? `${activite.caloriesEstimees ? '≈ ' : ''}${this.lire.nombre(activite.calories)} kcal`
            : '',
          activite.fcMoyenne ? `${this.lire.nombre(activite.fcMoyenne)} bpm` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      })),
  );

  constructor(private lire: LectureSante) {}
}
