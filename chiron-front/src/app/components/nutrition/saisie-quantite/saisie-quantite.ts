import { Component, computed, input, model } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Aliment, Quantite, UniteMenagere, unitesPour } from '../../../shared/nutrition';
import { lireNombre } from '../../../util/nombre';

const GRAMMES_MAX = 10_000;

@Component({
  selector: 'app-saisie-quantite',
  imports: [TranslatePipe],
  templateUrl: './saisie-quantite.html',
  host: { class: 'flex shrink-0 items-stretch' },
})
export class SaisieQuantite {
  readonly aliment = input<Pick<Aliment, 'nom' | 'portionG'> | null>(null);
  readonly nom = input.required<string>();
  readonly valeur = model.required<Quantite>();

  protected readonly unites = computed(() => unitesPour(this.aliment()));
  protected readonly affichee = computed(() => {
    const texte = String(Math.round(this.valeur().quantite * 100) / 100);
    return this.i18n.lang() === 'fr' ? texte.replace('.', ',') : texte;
  });

  constructor(private i18n: I18nService) {}

  protected saisir(champ: HTMLInputElement): void {
    const quantite = lireNombre(champ.value);
    if (quantite) this.changer(quantite, this.valeur().unite);
    champ.value = this.affichee();
  }

  // WHY: changer d'unité garde la masse déjà estimée. Repartir de « 1 » transformerait 27 g d'huile
  // en une seule cuillère sans que personne ne le demande.
  protected choisir(unite: string): void {
    const grammes = this.poidsDe(unite as UniteMenagere);
    const quantite = Math.max(0.5, Math.round((this.valeur().quantiteG / grammes) * 2) / 2);
    this.changer(unite === 'G' ? Math.round(this.valeur().quantiteG) : quantite, unite);
  }

  private changer(quantite: number, unite: string): void {
    const quantiteG = Math.min(GRAMMES_MAX, quantite * this.poidsDe(unite as UniteMenagere));
    this.valeur.set({ quantiteG, unite: unite as UniteMenagere, quantite });
  }

  private poidsDe(unite: UniteMenagere): number {
    const connue = this.unites().find((proposee) => proposee.unite === unite);
    return connue?.grammes ?? this.valeur().quantiteG / this.valeur().quantite;
  }
}
