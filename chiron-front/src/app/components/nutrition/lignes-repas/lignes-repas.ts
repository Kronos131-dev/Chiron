import { Component, input, model, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorBarcode, phosphorTrash } from '@ng-icons/phosphor-icons/regular';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { LigneSaisie, Quantite, macrosDeLaLigne, poidsServi } from '../../../shared/nutrition';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { ListeVivante } from '../../ui/liste-vivante/liste-vivante';
import { SaisieQuantite } from '../saisie-quantite/saisie-quantite';

@Component({
  selector: 'app-lignes-repas',
  imports: [Bouton, ListeVivante, NgIcon, SaisieQuantite, TranslatePipe],
  providers: [provideIcons({ phosphorBarcode, phosphorTrash })],
  templateUrl: './lignes-repas.html',
  host: { class: 'block' },
})
export class LignesRepas {
  readonly lignes = model.required<LigneSaisie[]>();
  readonly libelle = input.required<string>();
  readonly scanner = output<LigneSaisie>();

  constructor(private i18n: I18nService) {}

  protected kcal(ligne: LigneSaisie): string {
    return nombreLisible(macrosDeLaLigne(ligne).kcal, this.i18n.lang());
  }

  protected cuits(ligne: LigneSaisie): string | null {
    const grammes = poidsServi(ligne);
    return grammes ? nombreLisible(grammes, this.i18n.lang()) : null;
  }

  protected peser(cle: string, quantite: Quantite): void {
    this.lignes.update((lignes) =>
      lignes.map((ligne) =>
        ligne.cle === cle ? { ...ligne, quantite, quantiteEstimee: false } : ligne,
      ),
    );
  }

  protected retirer(cle: string): void {
    this.lignes.update((lignes) => lignes.filter((ligne) => ligne.cle !== cle));
  }
}
