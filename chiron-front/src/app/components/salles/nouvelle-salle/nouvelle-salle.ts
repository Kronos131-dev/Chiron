import { HttpErrorResponse } from '@angular/common/http';
import { Component, output, signal } from '@angular/core';
import { Salle } from '../../../service/chiron-api';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';

@Component({
  selector: 'app-nouvelle-salle',
  imports: [Bouton, Champ, Saisie, TranslatePipe],
  templateUrl: './nouvelle-salle.html',
  host: { class: 'block' },
})
export class NouvelleSalle {
  readonly creee = output<Salle>();

  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);

  constructor(private salles: SallesService) {}

  protected creer(evenement: Event, saisie: HTMLInputElement): void {
    evenement.preventDefault();
    const nom = saisie.value.trim();
    if (!nom || this.enCours()) return;
    this.erreur.set('');
    this.enCours.set(true);
    this.salles.creer(nom).subscribe({
      next: (salle) => {
        this.enCours.set(false);
        saisie.value = '';
        this.creee.emit(salle);
      },
      error: ({ status }: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreur.set(status === 409 ? 'salles.dejaPris' : 'salles.ecritureImpossible');
      },
    });
  }
}
