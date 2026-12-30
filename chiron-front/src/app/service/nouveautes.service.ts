import { Dialog } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { NouveautesManquees, nouveautesManquees } from '../shared/nouveautes';
import { AuthService } from './auth.service';
import { DialogueService } from './dialogue.service';
import { NavigationService } from './navigation.service';

const CLE = 'chiron.nouveautesVues';
const ACCUEIL = '/';

@Injectable({ providedIn: 'root' })
export class NouveautesService {
  constructor(
    private auth: AuthService,
    private dialogue: DialogueService,
    private fenetres: Dialog,
    private navigation: NavigationService,
  ) {}

  async montrer(): Promise<void> {
    const cle = `${CLE}.${this.auth.getUsername()}`;
    const manquees = nouveautesManquees(localStorage.getItem(cle));
    if (!manquees) return;
    const { NouveautesVersion } =
      await import('../components/shared/nouveautes-version/nouveautes-version');
    if (!this.accueilLibre()) return;
    this.dialogue
      .ouvrirFeuille<void, NouveautesManquees>(NouveautesVersion, manquees)
      .closed.subscribe(() => localStorage.setItem(cle, manquees.version));
  }

  private accueilLibre(): boolean {
    const surLAccueil = this.navigation.url().split('?')[0] === ACCUEIL;
    return surLAccueil && this.fenetres.openDialogs.length === 0;
  }
}
