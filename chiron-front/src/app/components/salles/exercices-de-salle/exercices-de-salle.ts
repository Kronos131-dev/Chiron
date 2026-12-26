import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorX } from '@ng-icons/phosphor-icons/regular';
import { ExerciceCatalogue } from '../../../service/chiron-api';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Catalogue } from '../../shared/catalogue/catalogue';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-exercices-de-salle',
  imports: [Bouton, Catalogue, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorX })],
  templateUrl: './exercices-de-salle.html',
  host: { class: 'flex h-dvh flex-col bg-fond text-encre' },
})
export class ExercicesDeSalle {
  protected readonly ranges = computed(
    () => this.salles.parId(this.salleId)?.exercices.map(({ definitionId }) => definitionId) ?? [],
  );

  constructor(
    @Inject(DIALOG_DATA) private readonly salleId: number,
    private salles: SallesService,
    private reference: DialogRef<void>,
  ) {}

  protected basculer({ id }: ExerciceCatalogue): void {
    if (this.ranges().includes(id)) this.salles.retirer(this.salleId, id);
    else this.salles.ranger(this.salleId, id);
  }

  protected fermer(): void {
    this.reference.close();
  }
}
