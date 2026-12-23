import { Component, booleanAttribute, computed, input, output } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { vibrerLegerement } from '../../../service/haptique';
import { PAS_DE_REPOS, REPOS_MAX, REPOS_MIN } from '../../../shared/repos';
import { chronometre } from '../../../util/duration';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-choix-repos',
  imports: [Bouton, TranslatePipe],
  templateUrl: './choix-repos.html',
  host: { class: 'block' },
})
export class ChoixRepos {
  readonly libelle = input.required<string>();
  readonly aide = input('');
  readonly valeur = input.required<number | null>();
  readonly repli = input(0);
  readonly facultatif = input(false, { transform: booleanAttribute });
  readonly choisie = output<number | null>();

  protected readonly affichee = computed(() =>
    chronometre(this.valeur() ?? this.repli()).replace(/^0/, ''),
  );

  protected changer(sens: 1 | -1): void {
    const voulue = (this.valeur() ?? this.repli()) + sens * PAS_DE_REPOS;
    vibrerLegerement();
    this.choisie.emit(Math.min(REPOS_MAX, Math.max(REPOS_MIN, voulue)));
  }

  protected basculer(): void {
    this.choisie.emit(this.valeur() === null ? this.repli() : null);
  }
}
