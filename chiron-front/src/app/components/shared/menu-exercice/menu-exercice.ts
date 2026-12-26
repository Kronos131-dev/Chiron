import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowDown,
  phosphorArrowUp,
  phosphorBookOpen,
  phosphorLink,
  phosphorLinkBreak,
  phosphorPlayCircle,
  phosphorSwap,
  phosphorTrash,
  phosphorWrench,
} from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { ExamenService } from '../../../service/examen.service';
import { demonstrationDe } from '../../../shared/gestes';
import { ReposService } from '../../../service/repos.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { ExerciceForm } from '../../../shared/exercise-forms';
import { ListeModifiable } from '../../../shared/seance-active';
import {
  chargesDe,
  chargesParDefaut,
  cleParCharge,
  peutSeNoterDeDeuxFacons,
} from '../../../shared/soulevement';
import { Saisie } from '../../ui/champ/saisie';
import { ChoixRepos } from '../choix-repos/choix-repos';
import { Feuille } from '../../ui/feuille/feuille';
import { OptionSegment, Segments } from '../../ui/segments/segments';

export interface DonneesMenuExercice {
  liste: ListeModifiable;
  id: ExerciceForm['id'];
  enSalle?: boolean;
}

@Component({
  selector: 'app-menu-exercice',
  imports: [ChoixRepos, Feuille, NgIcon, Saisie, Segments, TranslatePipe],
  providers: [
    provideIcons({
      phosphorArrowDown,
      phosphorArrowUp,
      phosphorBookOpen,
      phosphorLink,
      phosphorLinkBreak,
      phosphorPlayCircle,
      phosphorSwap,
      phosphorTrash,
      phosphorWrench,
    }),
  ],
  templateUrl: './menu-exercice.html',
})
export class MenuExercice {
  protected readonly rang = computed(() =>
    this.donnees.liste.exercices().findIndex(({ id }) => id === this.donnees.id),
  );
  protected readonly exercice = computed(() => this.donnees.liste.exercices()[this.rang()]);
  protected readonly dernier = computed(
    () => this.rang() === this.donnees.liste.exercices().length - 1,
  );
  protected readonly deForce = computed(
    () => !this.exercice()?.cardioType && !this.exercice()?.wodType,
  );

  private readonly fiche = computed(
    () => this.catalogue.parId().get(this.exercice()?.definitionId ?? 0) ?? null,
  );
  protected readonly demontrable = computed(() => {
    const fiche = this.fiche();
    return !!fiche && !!demonstrationDe(fiche);
  });
  protected readonly charges = computed(() => String(chargesDe(this.exercice())));
  protected readonly faconsDeNoter = computed<OptionSegment[]>(() =>
    peutSeNoterDeDeuxFacons(this.exercice(), this.fiche())
      ? [
          { valeur: '2', cle: cleParCharge(this.fiche()) },
          { valeur: '1', cle: 'charge.auTotal' },
        ]
      : [],
  );

  constructor(
    @Inject(DIALOG_DATA) protected readonly donnees: DonneesMenuExercice,
    private reference: DialogRef<string>,
    private router: Router,
    protected repos: ReposService,
    private catalogue: CatalogueService,
    private examen: ExamenService,
  ) {
    catalogue.charger();
  }

  protected changer(changement: Partial<ExerciceForm>): void {
    this.donnees.liste.changer(this.donnees.id, changement);
  }

  protected basculerDeCote(): void {
    const unilateral = !this.exercice().unilateral;
    this.changer({ unilateral, charges: chargesParDefaut(this.fiche(), unilateral) });
  }

  protected noterAutrement(charges: string | null): void {
    if (charges) this.changer({ charges: Number(charges) });
  }

  protected deplacer(sens: 1 | -1): void {
    this.donnees.liste.deplacer(this.rang(), this.rang() + sens);
  }

  protected lier(): void {
    const { blockId } = this.exercice();
    if (blockId != null) this.donnees.liste.delier(blockId);
    else this.donnees.liste.lierAuSuivant(this.donnees.id, 'SUPERSET');
    this.reference.close();
  }

  protected remplacer(): void {
    this.reference.close('remplacer');
  }

  protected noterLeRepere(): void {
    this.reference.close('repere');
  }

  protected retirer(): void {
    this.reference.close();
    this.donnees.liste.retirer(this.donnees.id);
  }

  protected voirLeMouvement(): void {
    void this.examen.ouvrir([this.fiche()!]);
    this.reference.close();
  }

  protected voirLaFiche(): void {
    this.reference.close();
    this.router.navigate(['/exercice', this.exercice().definitionId]);
  }
}
