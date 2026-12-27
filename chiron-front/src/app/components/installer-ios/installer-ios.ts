import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorDotsThreeBold } from '@ng-icons/phosphor-icons/bold';
import { phosphorArrowFatDownFill } from '@ng-icons/phosphor-icons/fill';
import {
  phosphorCheck,
  phosphorExport,
  phosphorList,
  phosphorPlusSquare,
} from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../service/translate.pipe';
import { copierTexte } from '../../service/presse-papiers';
import { PremierBouton, premierBoutonPour, situationPour } from '../../util/installation-ios';
import { Bouton } from '../ui/bouton/bouton';

interface Etape {
  icone: string;
  cle: string;
}

interface Doigt {
  place: string;
  legende: string;
}

const AJOUTER: Etape = { icone: 'phosphorCheck', cle: 'ajouter' };
const FIN: Etape[] = [{ icone: 'phosphorPlusSquare', cle: 'accueil' }, AJOUTER];
const FIN_REPLIEE: Etape[] = [{ icone: 'phosphorPlusSquare', cle: 'accueilReplie' }, AJOUTER];
const DEPUIS_UN_MENU: Etape[] = [{ icone: 'phosphorExport', cle: 'partager' }, ...FIN_REPLIEE];

const ETAPES_IPHONE: Record<PremierBouton, Etape[]> = {
  partager: [{ icone: 'phosphorExport', cle: 'partagerEnBas' }, ...FIN],
  points: [{ icone: 'phosphorDotsThreeBold', cle: 'points' }, ...DEPUIS_UN_MENU],
  lignes: [{ icone: 'phosphorList', cle: 'lignes' }, ...DEPUIS_UN_MENU],
};

function etapesIpad(premierBouton: PremierBouton): Etape[] {
  const fin = premierBouton === 'partager' ? FIN : FIN_REPLIEE;
  return [{ icone: 'phosphorExport', cle: 'partagerEnHaut' }, ...fin];
}

const DOIGT: Record<PremierBouton, Doigt> = {
  partager: { place: 'left-1/2 -translate-x-1/2', legende: 'left-full ml-2' },
  points: { place: 'right-3', legende: 'right-full mr-2' },
  lignes: { place: 'left-[14vw]', legende: 'left-full ml-2' },
};

@Component({
  selector: 'app-installer-ios',
  imports: [Bouton, NgIcon, NgTemplateOutlet, RouterLink, TranslatePipe],
  templateUrl: './installer-ios.html',
  viewProviders: [
    provideIcons({
      phosphorArrowFatDownFill,
      phosphorCheck,
      phosphorDotsThreeBold,
      phosphorExport,
      phosphorList,
      phosphorPlusSquare,
    }),
  ],
})
export class InstallerIos {
  private readonly premierBouton = premierBoutonPour(navigator.userAgent);
  protected readonly situation = situationPour(navigator.userAgent, navigator.maxTouchPoints);
  protected readonly etapes =
    this.situation === 'ipad' ? etapesIpad(this.premierBouton) : ETAPES_IPHONE[this.premierBouton];
  protected readonly doigt = DOIGT[this.premierBouton];

  protected readonly adresse = `${window.location.host}/ios`;
  private readonly lien = `${window.location.origin}/ios`;
  // WHY: ce préfixe, qu'Apple ne documente pas, fait ouvrir un lien par Safari depuis n'importe quelle
  // application. Il ne répond pas avant iOS 17 : le lien à copier reste donc toujours proposé.
  protected readonly lienVersSafari = `x-safari-${this.lien}`;

  protected readonly copie = signal<'attente' | 'faite' | 'refusee'>('attente');

  protected copier(): void {
    copierTexte(Promise.resolve(this.lien)).then(
      () => this.copie.set('faite'),
      () => this.copie.set('refusee'),
    );
  }
}
