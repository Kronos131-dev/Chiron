import { Injectable } from '@angular/core';
import { App } from '@capacitor/app';
import { estImmersif } from '../shared/navigation';
import { I18nService } from './i18n.service';
import { NavigationService } from './navigation.service';
import { NotificationService } from './notification.service';
import { estNatif, ouvrirALExterieur } from './plateforme';

const DERNIERE_VERSION = 'https://api.github.com/repos/Kronos131-dev/Chiron/releases/latest';
const TELECHARGEMENT = 'https://chiron-sanctuaire.fr/chiron.apk';
const ETIQUETTE = /^android-v1\.(\d+)$/;
const CLE = 'chiron.majApk';
const JOUR_MS = 86_400_000;

export function estPlusRecente(etiquette: string, installee: string): boolean {
  const publiee = ETIQUETTE.exec(etiquette)?.[1];
  return !!publiee && Number(publiee) > Number(installee);
}

// WHY: l'APK s'installe à la main, hors du Play Store : rien ne prévient quand une version plus
// récente existe, et le téléphone garderait la sienne indéfiniment.
@Injectable({ providedIn: 'root' })
export class MajApkService {
  constructor(
    private navigation: NavigationService,
    private notifications: NotificationService,
    private i18n: I18nService,
  ) {}

  init(): void {
    if (!estNatif()) return;
    void this.verifier();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.verifier();
    });
  }

  private async verifier(): Promise<void> {
    const dejaVu = Date.now() - Number(localStorage.getItem(CLE) ?? 0) < JOUR_MS;
    if (dejaVu || estImmersif(this.navigation.url())) return;
    try {
      const [{ build }, reponse] = await Promise.all([App.getInfo(), fetch(DERNIERE_VERSION)]);
      if (!reponse.ok) return;
      const { tag_name: etiquette } = await reponse.json();
      localStorage.setItem(CLE, String(Date.now()));
      if (estPlusRecente(String(etiquette), build)) this.proposer();
    } catch {
      return;
    }
  }

  private proposer(): void {
    this.notifications.info(this.i18n.t('maj.apk'), {
      libelle: this.i18n.t('maj.installer'),
      executer: () => ouvrirALExterieur(TELECHARGEMENT),
    });
  }
}
