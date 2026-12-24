import { Injectable } from '@angular/core';
import { ComponentType, Overlay } from '@angular/cdk/overlay';
import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import { animerLaSortie, estomperLaSortie } from '../util/sortie-feuille';
import { intercepterRetourNatif } from './plateforme';
import { Confirmation, DemandeConfirmation } from '../components/ui/confirmation/confirmation';

const GRAND_ECRAN = '(min-width: 40rem)';

@Injectable({ providedIn: 'root' })
export class DialogueService {
  constructor(
    private dialog: Dialog,
    private overlay: Overlay,
  ) {}

  async confirmer(demande: DemandeConfirmation): Promise<boolean> {
    const reference = this.dialog.open<boolean, DemandeConfirmation>(Confirmation, {
      ...this.presentation(),
      role: 'alertdialog',
      ariaDescribedBy: demande.message ? 'confirmation-message' : null,
      data: demande,
    });
    animerLaSortie(reference);
    this.fermerAuRetour(reference);
    return (await firstValueFrom(reference.closed, { defaultValue: false })) === true;
  }

  ouvrirFeuille<R = unknown, D = unknown, C = unknown>(
    composant: ComponentType<C>,
    donnees?: D,
  ): DialogRef<R, C> {
    const reference = this.dialog.open<R, D, C>(composant, {
      ...this.presentation<D, R, C>(),
      data: donnees,
    });
    animerLaSortie(reference);
    this.fermerAuRetour(reference);
    return reference;
  }

  ouvrirEnGrand<R = unknown, D = unknown, C = unknown>(
    composant: ComponentType<C>,
    donnees?: D,
  ): DialogRef<R, C> {
    const reference = this.dialog.open<R, D, C>(composant, {
      panelClass: 'panneau-plein',
      hasBackdrop: false,
      width: '100vw',
      height: '100dvh',
      maxWidth: '100vw',
      positionStrategy: this.overlay.position().global().top('0').left('0'),
      data: donnees,
    });
    estomperLaSortie(reference);
    this.fermerAuRetour(reference);
    return reference;
  }

  private fermerAuRetour(reference: Pick<DialogRef<unknown>, 'close' | 'closed'>): void {
    const liberer = intercepterRetourNatif(() => {
      reference.close();
      return true;
    });
    reference.closed.subscribe(liberer);
  }

  private presentation<D, R, C>(): DialogConfig<D, DialogRef<R, C>> {
    const position = this.overlay.position().global().centerHorizontally();
    const auCentre = window.matchMedia?.(GRAND_ECRAN).matches ?? false;
    return {
      backdropClass: 'voile',
      panelClass: 'panneau-feuille',
      autoFocus: 'first-heading',
      positionStrategy: auCentre ? position.centerVertically() : position.bottom('0'),
    };
  }
}
