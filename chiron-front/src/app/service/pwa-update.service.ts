import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
import { estImmersif } from '../shared/navigation';
import { I18nService } from './i18n.service';
import { NavigationService } from './navigation.service';
import { NotificationService } from './notification.service';

const HEURE_MS = 3_600_000;
const CHOIX_DE_FICHIER = 'input[type=file]';

@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly versions = inject(SwUpdate);
  private readonly navigation = inject(NavigationService);
  private readonly notifications = inject(NotificationService);
  private readonly i18n = inject(I18nService);
  private readonly dialogues = inject(Dialog);
  private prete = false;
  private choisitUnFichier = false;

  init(): void {
    if (!this.versions.isEnabled) return;

    this.versions.versionUpdates
      .pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'))
      .subscribe(() => this.proposer());
    this.versions.unrecoverable.subscribe(() => this.reparer());

    this.suivreLesChoixDeFichier();
    this.verifier();
    setInterval(() => this.verifier(), HEURE_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.verifier();
      else this.appliquerEnSilence();
    });
  }

  private proposer(): void {
    this.prete = true;
    if (document.visibilityState === 'hidden') {
      this.appliquerEnSilence();
      return;
    }
    if (estImmersif(this.navigation.url())) return;
    this.notifications.info(this.i18n.t('maj.prete'), {
      libelle: this.i18n.t('maj.appliquer'),
      executer: () => this.recharger(),
    });
  }

  // WHY: la version en cache est abîmée, il faut recharger. Mais pas entre deux séries : la séance ne
  // demande plus rien au cache une fois ouverte, la réparation peut attendre qu'elle se termine.
  private reparer(): void {
    this.prete = true;
    if (!this.occupe()) this.recharger();
  }

  // WHY: recharger la page efface ce qui s'y prépare, un texte saisi comme un repas en cours d'analyse.
  // La nouvelle version attend donc l'arrière-plan, sans séance, ni champ, ni feuille ouverte.
  private appliquerEnSilence(): void {
    const enSaisie = document.activeElement?.matches('input, textarea, [contenteditable]') ?? false;
    if (this.prete && !enSaisie && !this.occupe()) this.recharger();
  }

  private occupe(): boolean {
    return (
      this.choisitUnFichier ||
      this.dialogues.openDialogs.length > 0 ||
      estImmersif(this.navigation.url())
    );
  }

  // WHY: l'appareil photo et la galerie recouvrent la page, qui se croit alors à l'arrière-plan.
  // Recharger à ce moment jetait la photo avant même qu'elle n'arrive.
  private suivreLesChoixDeFichier(): void {
    const suivre = (type: string, ouvert: boolean) =>
      document.addEventListener(type, ({ target }) => {
        if ((target as Element).matches?.(CHOIX_DE_FICHIER)) this.choisitUnFichier = ouvert;
      });
    suivre('click', true);
    suivre('change', false);
    suivre('cancel', false);
  }

  private recharger(): void {
    this.versions
      .activateUpdate()
      .catch(() => false)
      .then(() => document.location.reload());
  }

  private verifier(): void {
    this.versions.checkForUpdate().catch(() => undefined);
  }
}
