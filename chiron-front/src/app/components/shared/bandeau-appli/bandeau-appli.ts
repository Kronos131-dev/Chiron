import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorX } from '@ng-icons/phosphor-icons/regular';
import { estNatif } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';
import { appareilPour, estSurLEcranDAccueil } from '../../../util/installation-ios';
import { Bouton } from '../../ui/bouton/bouton';

const CLE_FERMETURE = 'chiron.bandeauAppliFerme';
const SILENCE_MS = 30 * 86_400_000;

function fermeRecemment(): boolean {
  return Date.now() - Number(localStorage.getItem(CLE_FERMETURE)) < SILENCE_MS;
}

@Component({
  selector: 'app-bandeau-appli',
  imports: [Bouton, NgIcon, RouterLink, TranslatePipe],
  templateUrl: './bandeau-appli.html',
  viewProviders: [provideIcons({ phosphorX })],
})
export class BandeauAppli {
  protected readonly appareil = appareilPour(navigator.userAgent, navigator.maxTouchPoints);
  protected readonly visible = signal(
    this.appareil !== 'ordinateur' && !estNatif() && !estSurLEcranDAccueil() && !fermeRecemment(),
  );

  protected fermer(): void {
    localStorage.setItem(CLE_FERMETURE, String(Date.now()));
    this.visible.set(false);
  }
}
