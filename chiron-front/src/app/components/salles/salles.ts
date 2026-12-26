import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretRight } from '@ng-icons/phosphor-icons/regular';
import { Salle } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { SallesService } from '../../service/salles.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { ilYA } from '../../util/dates';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';
import { NouvelleSalle } from './nouvelle-salle/nouvelle-salle';

@Component({
  selector: 'app-salles',
  imports: [Bouton, Etat, HeaderComponent, NgIcon, NouvelleSalle, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCaretRight })],
  templateUrl: './salles.html',
})
export class Salles implements OnInit {
  protected readonly formulaireOuvert = signal(false);

  constructor(
    protected readonly salles: SallesService,
    private i18n: I18nService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.salles.charger();
  }

  protected ouvrir({ id }: Salle): void {
    this.router.navigate(['/salles', id]);
  }

  protected resume({ exercices, seances, derniereFois }: Salle): string {
    const faisables = this.i18n.pluriel('salles.exercices', exercices.length);
    const visites = derniereFois
      ? this.i18n.t('salles.visite', {
          seances: this.i18n.pluriel('salles.seances', seances),
          quand: ilYA(derniereFois, new Date(), this.i18n.lang()),
        })
      : this.i18n.t('salles.jamaisVisitee');
    return `${faisables}. ${visites}.`;
  }
}
