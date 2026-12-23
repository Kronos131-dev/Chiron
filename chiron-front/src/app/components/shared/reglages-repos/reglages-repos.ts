import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, Inject, Optional, computed } from '@angular/core';
import { EcranAllumeService } from '../../../service/ecran-allume.service';
import { ReposService } from '../../../service/repos.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { REPS_LOURDES } from '../../../shared/repos';
import { ListeModifiable } from '../../../shared/seance-active';
import { Feuille } from '../../ui/feuille/feuille';
import { ChoixRepos } from '../choix-repos/choix-repos';

export interface DonneesReglagesRepos {
  liste: ListeModifiable;
  id: ExerciceForm['id'];
}

@Component({
  selector: 'app-reglages-repos',
  imports: [ChoixRepos, Feuille, TranslatePipe],
  templateUrl: './reglages-repos.html',
})
export class ReglagesRepos {
  protected readonly repsLourdes = REPS_LOURDES;
  protected readonly exercice = computed(() =>
    this.donnees?.liste.exercices().find(({ id }) => id === this.donnees?.id),
  );

  constructor(
    @Optional() @Inject(DIALOG_DATA) private donnees: DonneesReglagesRepos | null,
    protected repos: ReposService,
    protected readonly ecran: EcranAllumeService,
  ) {
    repos.charger();
  }

  protected choisirPourLExercice(reposSecondes: number | null): void {
    if (this.donnees) this.donnees.liste.changer(this.donnees.id, { reposSecondes });
  }
}
