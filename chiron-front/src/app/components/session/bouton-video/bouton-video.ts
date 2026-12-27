import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorVideoCameraFill } from '@ng-icons/phosphor-icons/fill';
import { phosphorVideoCamera } from '@ng-icons/phosphor-icons/regular';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';

@Component({
  selector: 'app-bouton-video',
  imports: [Bouton, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorVideoCamera, phosphorVideoCameraFill })],
  templateUrl: './bouton-video.html',
  host: { class: 'block shrink-0' },
})
export class BoutonVideo {
  readonly rang = input.required<number>();
  readonly filmee = input.required<boolean>();
}
