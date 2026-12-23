import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import type { SeanceEnCours } from '../seance-en-cours';
import { PlanSeance } from './plan-seance';

export type ChoixDuPlan = { type: 'terminer' | 'ajouter' | 'repos' | 'abandonner' };

@Component({
  selector: 'app-feuille-plan',
  imports: [Bouton, Champ, Feuille, PlanSeance, Saisie, TranslatePipe],
  templateUrl: './feuille-plan.html',
})
export class FeuillePlan {
  constructor(
    @Inject(DIALOG_DATA) protected readonly seance: SeanceEnCours,
    private reference: DialogRef<ChoixDuPlan>,
  ) {}

  protected aller(id: ExerciceForm['id']): void {
    this.seance.aller(id);
    this.reference.close();
  }

  protected choisir(type: ChoixDuPlan['type']): void {
    this.reference.close({ type });
  }

  protected renommer(titre: string): void {
    this.seance.titre.set(titre.trim() || this.seance.titre());
    this.seance.garder();
  }
}
