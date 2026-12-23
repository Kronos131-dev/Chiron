import { Component, computed, input, model } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { lireNombre } from '../../../util/nombre';

@Component({
  selector: 'app-case-nombre',
  templateUrl: './case-nombre.html',
  host: { class: 'block min-w-0' },
})
export class CaseNombre {
  readonly libelle = input.required<string>();
  readonly max = input(9999);
  readonly valeur = model<number | null>(null);

  protected readonly affiche = computed(() => {
    const valeur = this.valeur();
    if (valeur === null) return '';
    return this.i18n.lang() === 'fr' ? String(valeur).replace('.', ',') : String(valeur);
  });

  constructor(private i18n: I18nService) {}

  protected saisir(champ: HTMLInputElement): void {
    const nombre = lireNombre(champ.value);
    if (nombre !== undefined) {
      this.valeur.set(nombre === null ? null : Math.min(this.max(), Math.max(0, nombre)));
    }
    champ.value = this.affiche();
  }
}
