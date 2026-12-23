import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import {
  CleCarteSimple,
  JourDeSante,
  estFavorable,
  mesure,
  moyenneDeReference,
  serie,
} from '../../../shared/sante';
import { jourIso } from '../../../util/dates';
import { GrapheMesure } from '../graphe-mesure/graphe-mesure';
import { LectureSante } from '../lecture-sante';

const JOURS_APERCU = 14;

@Component({
  selector: 'app-carte-mesure',
  imports: [GrapheMesure, TranslatePipe],
  templateUrl: './carte-mesure.html',
  host: { class: 'flex flex-1 flex-col' },
})
export class CarteMesure {
  readonly cle = input.required<CleCarteSimple>();
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly mesure = computed(() => mesure(this.cle()));
  protected readonly points = computed(() =>
    serie(this.jours(), this.cle(), this.jour(), JOURS_APERCU),
  );
  protected readonly valeur = computed(() => this.points().at(-1)?.valeur ?? null);
  protected readonly moyenne = computed(() =>
    moyenneDeReference(this.jours(), this.cle(), this.jour()),
  );
  // WHY: un cumul de la journée en cours est toujours sous la moyenne le matin. L'écart n'a de sens
  // qu'une fois la journée finie.
  protected readonly ecart = computed(() => {
    const [valeur, moyenne] = [this.valeur(), this.moyenne()];
    const enCours = this.mesure().cumul && this.jour() === jourIso(new Date());
    if (valeur === null || moyenne === null || enCours) return null;
    const precision = 10 ** this.mesure().decimales;
    const ecart = Math.round((valeur - moyenne) * precision) / precision;
    const favorable = estFavorable(ecart, this.mesure().sens);
    return {
      texte: this.lire.ecart(this.cle(), ecart),
      ton: favorable === null ? 'text-encre-douce' : favorable ? 'text-reussite' : 'text-effort',
    };
  });

  constructor(protected lire: LectureSante) {}
}
