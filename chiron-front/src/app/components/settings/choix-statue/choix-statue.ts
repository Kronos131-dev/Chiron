import { Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCheckCircleFill } from '@ng-icons/phosphor-icons/fill';
import { phosphorPersonArmsSpread } from '@ng-icons/phosphor-icons/regular';
import { StatueAffichee } from '../../../service/statue-affichee';
import { StatueService } from '../../../service/statue.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { STATUES, portraitDe } from '../../../shared/statue';

@Component({
  selector: 'app-choix-statue',
  imports: [NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCheckCircleFill, phosphorPersonArmsSpread })],
  templateUrl: './choix-statue.html',
})
export class ChoixStatue {
  protected readonly statues = STATUES.map((statue) => ({
    statue,
    portrait: portraitDe(statue, 'buste'),
  }));

  constructor(
    protected readonly affichee: StatueAffichee,
    protected readonly choix: StatueService,
  ) {}
}
