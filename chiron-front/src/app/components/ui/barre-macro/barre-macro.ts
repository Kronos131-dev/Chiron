import { Component, booleanAttribute, computed, input } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { MacroAffichee, TEINTES_DES_MACROS } from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';

@Component({
  selector: 'div[appBarreMacro]',
  imports: [TranslatePipe],
  templateUrl: './barre-macro.html',
  host: { class: 'grid grid-cols-[auto_1fr_auto] items-center gap-x-2.5 gap-y-1.5' },
})
export class BarreMacro {
  readonly macro = input.required<MacroAffichee>();
  readonly valeur = input<number | null>(0);
  readonly objectif = input<number | null>(null);
  readonly partielle = input(false, { transform: booleanAttribute });
  readonly serree = input(false, { transform: booleanAttribute });

  protected readonly teinte = computed(() => TEINTES_DES_MACROS[this.macro()]);
  protected readonly part = computed(() => {
    const objectif = this.objectif();
    return objectif ? Math.min(100, ((this.valeur() ?? 0) / objectif) * 100) : 0;
  });
  protected readonly texte = computed(() => {
    const valeur = this.valeur();
    if (valeur === null) return '—';
    const objectif = this.objectif();
    const mesure = objectif
      ? `${this.nombre(valeur)} / ${this.nombre(objectif)} g`
      : `${this.nombre(valeur)} g`;
    return this.partielle() ? this.i18n.t('nutrition.auMoins', { valeur: mesure }) : mesure;
  });

  constructor(private i18n: I18nService) {}

  private nombre(valeur: number): string {
    return nombreLisible(valeur, this.i18n.lang());
  }
}
