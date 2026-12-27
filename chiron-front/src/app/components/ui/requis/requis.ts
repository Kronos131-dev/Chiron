import { Component } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';

@Component({
  selector: 'app-requis',
  imports: [TranslatePipe],
  templateUrl: './requis.html',
})
export class Requis {}
