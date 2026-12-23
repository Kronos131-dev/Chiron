import { Component, booleanAttribute, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { embrasement } from '../../../shared/statue';
import { Statue } from '../../ui/statue/statue';

@Component({
  selector: 'app-scene-connexion',
  imports: [Statue, TranslatePipe],
  templateUrl: './scene-connexion.html',
  styleUrl: './scene-connexion.css',
})
export class SceneConnexion {
  readonly sobre = input(false, { transform: booleanAttribute });
  readonly ardeur = input(0.5);

  protected readonly chaleurs = computed(() => embrasement(this.ardeur()));
}
