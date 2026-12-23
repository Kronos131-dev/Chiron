import { Component, input, signal } from '@angular/core';
import { finalize, timeout } from 'rxjs';
import { ConnexionGoogleService, IntentionGoogle } from '../../../service/connexion-google.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Bouton } from '../../ui/bouton/bouton';

const DELAI_MAX_MS = 20_000;

@Component({
  selector: 'app-bouton-google',
  imports: [Bouton, TranslatePipe],
  templateUrl: './bouton-google.html',
})
export class BoutonGoogle {
  readonly intention = input<IntentionGoogle>('connexion');
  readonly retour = input('/');

  protected readonly enCours = signal(false);
  protected readonly echec = signal(false);

  constructor(private connexionGoogle: ConnexionGoogleService) {}

  protected partir(): void {
    if (this.enCours()) return;
    this.enCours.set(true);
    this.echec.set(false);
    this.connexionGoogle
      .partir(this.intention(), this.retour())
      .pipe(
        timeout(DELAI_MAX_MS),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({ error: () => this.echec.set(true) });
  }
}
