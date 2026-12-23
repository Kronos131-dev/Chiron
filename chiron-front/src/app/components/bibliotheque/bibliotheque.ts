import { Component } from '@angular/core';
import { TranslatePipe } from '../../service/translate.pipe';
import { Catalogue } from '../shared/catalogue/catalogue';
import { HeaderComponent } from '../shared/header/header';

@Component({
  selector: 'app-bibliotheque',
  imports: [Catalogue, HeaderComponent, TranslatePipe],
  templateUrl: './bibliotheque.html',
})
export class Bibliotheque {}
