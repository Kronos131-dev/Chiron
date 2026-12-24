import { Injectable, Optional, signal } from '@angular/core';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom } from 'rxjs';
import { ChironApi } from './chiron-api';
import { I18nService } from './i18n.service';
import { estNatif } from './plateforme';

@Injectable({ providedIn: 'root' })
export class RappelHebdoService {
  // WHY: la WebView d'Android n'a pas de notifications web, et Safari sur iPhone ne les ouvre qu'une
  // fois Chiron ajouté à l'écran d'accueil.
  readonly possible: boolean;
  readonly actif = signal(false);
  readonly occupe = signal(false);

  constructor(
    @Optional() private push: SwPush,
    private api: ChironApi,
    private i18n: I18nService,
  ) {
    this.possible = !!this.push?.isEnabled && !estNatif() && 'PushManager' in window;
  }

  async verifier(): Promise<void> {
    if (!this.possible) return;
    try {
      const abonnement = await firstValueFrom(this.push.subscription);
      const adresses = abonnement ? await firstValueFrom(this.api.getAppareilsPrevenus()) : [];
      this.actif.set(!!abonnement && adresses.includes(abonnement.endpoint));
    } catch {
      this.actif.set(false);
    }
  }

  // WHY: le navigateur refuse un nouvel abonnement tant qu'il en garde un fait avec une autre clé du
  // serveur. On repart donc toujours de zéro.
  activer(): Promise<void> {
    return this.occuper(async () => {
      const { clePublique } = await firstValueFrom(this.api.getClePush());
      await this.oublier();
      const abonnement = await this.push.requestSubscription({ serverPublicKey: clePublique });
      const { endpoint, keys } = abonnement.toJSON();
      await firstValueFrom(
        this.api.prevenirCetAppareil({ endpoint, keys, langue: this.i18n.lang() }),
      );
      this.actif.set(true);
    });
  }

  desactiver(): Promise<void> {
    return this.occuper(async () => {
      const abonnement = await firstValueFrom(this.push.subscription);
      if (abonnement) {
        await firstValueFrom(this.api.nePlusPrevenirCetAppareil(abonnement.endpoint));
      }
      await this.oublier();
      this.actif.set(false);
    });
  }

  // WHY: sans adresse valide, le service de notification répond 410 au prochain envoi et le serveur
  // supprime l'abonnement. Aucun appel n'est nécessaire, même une fois déconnecté.
  async oublier(): Promise<void> {
    if (!this.possible || !(await firstValueFrom(this.push.subscription))) return;
    await this.push.unsubscribe();
  }

  private async occuper(tache: () => Promise<void>): Promise<void> {
    if (this.occupe()) return;
    this.occupe.set(true);
    try {
      await tache();
    } finally {
      this.occupe.set(false);
    }
  }
}
