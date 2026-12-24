import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, effect } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorArrowsLeftRight,
  phosphorMicrophone,
  phosphorMinus,
  phosphorPencilSimple,
  phosphorPlus,
} from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Changement, LigneDeSeries } from '../../../shared/commande-seance';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';
import type { CommandeSeance, EtapeDeCommande } from './commande-seance';

export type AutreExercice = { action: number; nom: string };

const TITRES: Record<EtapeDeCommande, string> = {
  ecoute: 'dicter.titreEcoute',
  texte: 'dicter.titre',
  envoi: 'dicter.titre',
  proposition: 'dicter.titreProposition',
  applique: 'dicter.titreProposition',
  reponse: 'dicter.titreReponse',
};

@Component({
  selector: 'app-commande-vocale',
  imports: [Bouton, Champ, Feuille, NgIcon, Saisie, TranslatePipe],
  providers: [
    provideIcons({
      phosphorArrowsLeftRight,
      phosphorMicrophone,
      phosphorMinus,
      phosphorPencilSimple,
      phosphorPlus,
    }),
  ],
  templateUrl: './commande-vocale.html',
})
export class CommandeVocale {
  protected readonly titre = computed(() => TITRES[this.commande.etape()]);

  constructor(
    @Inject(DIALOG_DATA) protected readonly commande: CommandeSeance,
    private reference: DialogRef<AutreExercice>,
    private i18n: I18nService,
  ) {
    effect(() => {
      if (this.commande.etape() === 'applique') this.reference.close();
    });
  }

  protected fermer(): void {
    this.reference.close();
  }

  protected choisirUnAutre({ action, exercice }: Changement): void {
    this.reference.close({ action: action!, nom: exercice.nom });
  }

  protected lien({ exercice, partenaires }: Changement): string {
    const cle = exercice.blockType === 'BISET' ? 'execution.biset' : 'execution.superset';
    return this.i18n.t(cle, { nom: partenaires.join(', ') });
  }

  protected retrait({ exercice }: Changement): string {
    const nombre = exercice.series.filter(({ faite }) => faite).length;
    if (!nombre) return this.i18n.t('dicter.retire');
    return this.i18n.t(nombre === 1 ? 'dicter.retireFaite' : 'dicter.retireFaites', { nombre });
  }

  protected quelleSerie({ rang, nombre }: LigneDeSeries): string {
    return nombre === 1
      ? this.i18n.t('execution.serie', { rang })
      : this.i18n.t('dicter.seriesDeA', { de: rang, a: rang + nombre - 1 });
  }

  protected etat({ serie, nombre, nature }: LigneDeSeries): string {
    const seule = nombre === 1;
    if (nature === 'retrait') {
      if (serie.faite) return seule ? 'dicter.faiteRetiree' : 'dicter.faitesRetirees';
      return seule ? 'dicter.retiree' : 'dicter.retirees';
    }
    if (!serie.faite) return 'dicter.aFaire';
    return seule ? 'dicter.faite' : 'dicter.faites';
  }

  protected chargeChangee({ avant, serie }: LigneDeSeries): boolean {
    return !!avant && ((avant.poids ?? 0) !== (serie.poids ?? 0) || avant.reps !== serie.reps);
  }
}
