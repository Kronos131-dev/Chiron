import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationService } from '../../../service/navigation.service';
import { TranslatePipe } from '../../../service/translate.pipe';

@Component({
  selector: 'app-sections',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './sections.html',
  host: { class: 'block' },
})
export class Sections {
  constructor(protected readonly navigation: NavigationService) {}
}
