import { Component, OnDestroy, booleanAttribute, computed, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorMinus, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { vibrerLegerement } from '../../../service/haptique';
import { Requis } from '../requis/requis';

const ATTENTE_MS = 420;
const CADENCE_MS = 80;

let compteur = 0;

@Component({
  selector: 'app-compteur',
  imports: [NgIcon, Requis, TranslatePipe],
  providers: [provideIcons({ phosphorMinus, phosphorPlus })],
  templateUrl: './compteur.html',
  host: { class: 'block' },
})
export class Compteur implements OnDestroy {
  readonly libelle = input.required<string>();
  readonly unite = input('');
  readonly geant = input(false, { transform: booleanAttribute });
  readonly requis = input(false, { transform: booleanAttribute });
  readonly pas = input(1);
  readonly min = input(0);
  readonly max = input(999);
  readonly depart = input(0);
  readonly valeur = model<number | null>(null);

  protected readonly id = `compteur-${compteur++}`;
  protected readonly affiche = computed(() => {
    const valeur = this.valeur();
    if (valeur === null) return '';
    return this.i18n.lang() === 'fr' ? String(valeur).replace('.', ',') : String(valeur);
  });

  private minuterie: ReturnType<typeof setTimeout> | null = null;
  private appuiLong = false;

  constructor(private i18n: I18nService) {}

  ngOnDestroy(): void {
    this.relacher();
  }

  protected appuyer(sens: 1 | -1): void {
    this.relacher();
    this.appuiLong = false;
    const repeter = () => {
      this.appuiLong = true;
      this.changer(sens);
      this.minuterie = setTimeout(repeter, CADENCE_MS);
    };
    this.minuterie = setTimeout(repeter, ATTENTE_MS);
  }

  protected relacher(): void {
    if (this.minuterie !== null) clearTimeout(this.minuterie);
    this.minuterie = null;
  }

  protected cliquer(sens: 1 | -1): void {
    if (this.appuiLong) this.appuiLong = false;
    else this.changer(sens);
  }

  protected saisir(champ: HTMLInputElement): void {
    const texte = champ.value.trim().replace(',', '.');
    const nombre = texte === '' ? null : Number(texte);
    if (nombre === null || Number.isFinite(nombre)) {
      this.valeur.set(nombre === null ? null : this.borner(nombre));
    }
    champ.value = this.affiche();
  }

  private changer(sens: 1 | -1): void {
    const actuelle = this.valeur();
    const suivante = actuelle === null ? this.depart() : this.borner(actuelle + sens * this.pas());
    if (suivante === actuelle) return;
    vibrerLegerement();
    this.valeur.set(suivante);
  }

  private borner(valeur: number): number {
    const arrondie = Math.round(valeur * 100) / 100;
    return Math.min(this.max(), Math.max(this.min(), arrondie));
  }
}
