import { Component, computed, input } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { nombreLisible } from '../../../util/nombre';

interface Signe {
  cle: string;
  texte: string;
  chiffre: number | null;
}

@Component({
  selector: 'app-chiffre-vivant',
  templateUrl: './chiffre-vivant.html',
  styleUrl: './chiffre-vivant.css',
})
export class ChiffreVivant {
  readonly valeur = input.required<number>();
  readonly decimales = input(0);

  protected readonly rouleau = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly texte = computed(() =>
    nombreLisible(this.valeur(), this.i18n.lang(), this.decimales()),
  );
  // WHY: les rangs se comptent depuis la droite. Les unités restent les unités quand un chiffre
  // apparaît à gauche, et chaque colonne roule vers sa nouvelle valeur au lieu d'être remplacée.
  protected readonly signes = computed<Signe[]>(() => {
    const signes = [...this.texte()];
    return signes.map((texte, rang) => ({
      cle: `${signes.length - rang}-${/\d/.test(texte) ? 'chiffre' : texte}`,
      texte,
      chiffre: /\d/.test(texte) ? Number(texte) : null,
    }));
  });

  constructor(private i18n: I18nService) {}
}
