import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCheck } from '@ng-icons/phosphor-icons/regular';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { NouvelleSalle } from '../nouvelle-salle/nouvelle-salle';

export interface SalleRetenue {
  id: number | null;
}

@Component({
  selector: 'app-choix-salle',
  imports: [Bouton, Feuille, NgIcon, NouvelleSalle, TranslatePipe],
  providers: [provideIcons({ phosphorCheck })],
  templateUrl: './choix-salle.html',
})
export class ChoixSalle {
  constructor(
    @Inject(DIALOG_DATA) protected readonly actuelle: SalleRetenue,
    protected readonly salles: SallesService,
    private reference: DialogRef<SalleRetenue>,
    private router: Router,
  ) {}

  protected choisir(id: number | null): void {
    this.reference.close({ id });
  }

  protected gerer(): void {
    this.reference.close();
    this.router.navigate(['/salles']);
  }
}
