import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { tap } from 'rxjs';
import { ChironApi, CourseTraceDto } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { BilanCourse } from '../../shared/bilan-course/bilan-course';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-trace-course',
  imports: [BilanCourse, Bouton, TranslatePipe],
  templateUrl: './trace-course.html',
  host: { class: 'block' },
})
export class TraceCourse implements OnInit {
  readonly traceId = input.required<number>();
  readonly chargee = output<CourseTraceDto>();

  protected readonly chargement = signal<Chargement<CourseTraceDto>>(EN_ATTENTE);
  protected readonly trace = computed(() => {
    const chargement = this.chargement();
    return chargement.etat === 'pret' ? chargement.valeur : null;
  });

  constructor(private api: ChironApi) {}

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(EN_ATTENTE);
    const trace = this.api
      .getTraceCourse(this.traceId())
      .pipe(tap((lue) => this.chargee.emit(lue)));
    suivre(trace, this.chargement);
  }
}
