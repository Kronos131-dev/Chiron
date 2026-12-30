import { Component, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorCamera,
  phosphorMagnifyingGlass,
  phosphorMicrophone,
} from '@ng-icons/phosphor-icons/regular';
import { aUnAppareilPhoto } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';

export type ChoixDAjout = { type: 'voix' | 'liste' } | { type: 'photo'; fichier: File };

@Component({
  selector: 'app-moyens-d-ajout',
  imports: [NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCamera, phosphorMagnifyingGlass, phosphorMicrophone })],
  templateUrl: './moyens-d-ajout.html',
})
export class MoyensDAjout {
  readonly choisi = output<ChoixDAjout>();

  protected readonly appareilPhoto = aUnAppareilPhoto();
  protected readonly moyens = [
    { type: 'voix', icone: 'phosphorMicrophone' },
    { type: 'photo', icone: 'phosphorCamera' },
    { type: 'liste', icone: 'phosphorMagnifyingGlass' },
  ] as const;

  protected choisir(type: 'voix' | 'photo' | 'liste', appareil: HTMLInputElement): void {
    if (type === 'photo') appareil.click();
    else this.choisi.emit({ type });
  }

  protected photographier(appareil: HTMLInputElement): void {
    const fichier = appareil.files?.[0];
    if (fichier) this.choisi.emit({ type: 'photo', fichier });
    appareil.value = '';
  }
}
