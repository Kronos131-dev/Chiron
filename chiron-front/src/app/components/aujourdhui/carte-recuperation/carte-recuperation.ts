import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SanteResume } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Chargement } from '../../../util/chargement';
import { Bouton } from '../../ui/bouton/bouton';

interface Mesure {
  cle: string;
  valeur: string;
  unite: string;
}

@Component({
  selector: 'app-carte-recuperation',
  imports: [Bouton, RouterLink, TranslatePipe],
  templateUrl: './carte-recuperation.html',
  host: { class: 'block' },
})
export class CarteRecuperation {
  readonly sante = input.required<Chargement<SanteResume>>();
  readonly reessayer = output<void>();

  protected readonly mesures = computed<Mesure[]>(() => {
    const sante = this.sante();
    if (sante.etat !== 'pret') return [];
    const { scoreSommeil, scorePreparation, fcRepos, pas } = sante.valeur;
    return [
      { cle: 'sante.sommeil', nombre: scoreSommeil, unite: '/ 100' },
      { cle: 'sante.forme', nombre: scorePreparation, unite: '/ 100' },
      { cle: 'sante.fcRepos', nombre: fcRepos, unite: 'bpm' },
      { cle: 'sante.pas', nombre: pas, unite: '' },
    ]
      .filter((mesure) => mesure.nombre !== null)
      .map(({ cle, nombre, unite }) => ({ cle, unite, valeur: this.nombre(nombre ?? 0) }));
  });

  constructor(private i18n: I18nService) {}

  private nombre(valeur: number): string {
    return valeur.toLocaleString(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB');
  }
}
