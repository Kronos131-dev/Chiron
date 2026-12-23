import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  input,
  viewChild,
} from '@angular/core';
import { CdkDialogContainer, DialogRef } from '@angular/cdk/dialog';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorX } from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../service/translate.pipe';
import { tirerPourFermer } from '../../../util/tirer-pour-fermer';
import { Bouton } from '../bouton/bouton';

let compteur = 0;

@Component({
  selector: 'app-feuille',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorX })],
  templateUrl: './feuille.html',
  styleUrl: './feuille.css',
})
export class Feuille {
  readonly titre = input.required<string>();

  protected readonly idTitre = `feuille-titre-${compteur++}`;
  private readonly poignee = viewChild.required<ElementRef<HTMLElement>>('poignee');
  private readonly contenu = viewChild.required<ElementRef<HTMLElement>>('contenu');

  constructor(
    private reference: DialogRef<unknown>,
    destruction: DestroyRef,
  ) {
    const conteneur = reference.containerInstance;
    if (conteneur instanceof CdkDialogContainer) {
      queueMicrotask(() => conteneur._addAriaLabelledBy(this.idTitre));
    }
    afterNextRender(() => {
      const panneau = this.reference.overlayRef?.overlayElement;
      if (!panneau) return;
      const lacher = tirerPourFermer({
        panneau,
        poignee: this.poignee().nativeElement,
        contenu: this.contenu().nativeElement,
        voile: this.reference.overlayRef.backdropElement,
        fermer: () => this.fermer(),
      });
      destruction.onDestroy(lacher);
    });
  }

  protected fermer(): void {
    this.reference.close();
  }
}
