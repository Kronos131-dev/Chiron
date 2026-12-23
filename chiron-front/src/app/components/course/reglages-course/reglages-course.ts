import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { UniteAllure } from '../../../util/allure';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';
import { OptionSegment, Segments } from '../../ui/segments/segments';
import type { Course } from '../course';

@Component({
  selector: 'app-reglages-course',
  imports: [Bouton, Feuille, Segments, TranslatePipe],
  templateUrl: './reglages-course.html',
})
export class ReglagesCourse {
  protected readonly unites: OptionSegment[] = [
    { valeur: 'minParKm', cle: 'course.paceUnitShort.minParKm' },
    { valeur: 'kmh', cle: 'course.paceUnitShort.kmh' },
  ];

  constructor(@Inject(DIALOG_DATA) protected course: Course) {}

  protected choisirUnite(unite: UniteAllure | null): void {
    if (unite) this.course.choisirUnite(unite);
  }
}
