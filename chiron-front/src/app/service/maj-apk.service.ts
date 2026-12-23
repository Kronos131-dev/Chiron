import { Dialog } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { estImmersif } from '../shared/navigation';
import { DialogueService } from './dialogue.service';
import { InstallateurApkService } from './installateur-apk.service';
import { NavigationService } from './navigation.service';
import { estNatif } from './plateforme';

const DERNIERE_VERSION = 'https://api.github.com/repos/Kronos131-dev/Chiron/releases/latest';
const FICHIER = 'chiron.apk';
const ETIQUETTE = /^android-v1\.(\d+)$/;
const CLE_REFUS = 'chiron.majApkRefusee';
const JOUR_MS = 86_400_000;
const ENTRE_DEUX_CONTROLES_MS = 600_000;

export interface VersionPubliee {
  version: string;
  url: string;
  empreinte: string;
  octets: number;
}

interface PublicationGithub {
  tag_name: string;
  assets: { name: string; browser_download_url: string; digest: string | null; size: number }[];
}

export function versionAInstaller(
  { tag_name: etiquette, assets }: PublicationGithub,
  installee: string,
): VersionPubliee | null {
  const numero = ETIQUETTE.exec(etiquette)?.[1];
  const fichier = assets.find(({ name }) => name === FICHIER);
  if (!numero || !fichier?.digest || Number(numero) <= Number(installee)) return null;
  return {
    version: `1.${numero}`,
    url: fichier.browser_download_url,
    empreinte: fichier.digest,
    octets: fichier.size,
  };
}

// WHY: l'APK s'installe à la main, hors du Play Store : rien ne prévient quand une version plus
// récente existe, et le téléphone garderait la sienne indéfiniment.
@Injectable({ providedIn: 'root' })
export class MajApkService {
  private dernierControle = 0;

  constructor(
    private navigation: NavigationService,
    private dialogue: DialogueService,
    private fenetres: Dialog,
    private installateur: InstallateurApkService,
  ) {}

  init(): void {
    if (!estNatif()) return;
    void this.navigation.premierEcran.then(() => this.verifier());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.verifier();
    });
  }

  async verifier(): Promise<void> {
    const maintenant = Date.now();
    const refusee = maintenant - Number(localStorage.getItem(CLE_REFUS) ?? 0) < JOUR_MS;
    const tropTot = maintenant - this.dernierControle < ENTRE_DEUX_CONTROLES_MS;
    if (refusee || tropTot || this.occupe()) return;
    this.dernierControle = maintenant;
    try {
      const [installee, reponse] = await Promise.all([
        this.installateur.versionInstallee(),
        fetch(DERNIERE_VERSION),
      ]);
      const version = reponse.ok ? versionAInstaller(await reponse.json(), installee) : null;
      if (version) await this.proposer(version);
      else if (!reponse.ok) this.dernierControle = 0;
    } catch {
      this.dernierControle = 0;
    }
  }

  // WHY: une fenêtre qui surgit pendant une séance ou par-dessus une saisie ferait perdre le fil.
  private occupe(): boolean {
    const enSaisie = document.activeElement?.matches('input, textarea, [contenteditable]') ?? false;
    return enSaisie || this.fenetres.openDialogs.length > 0 || estImmersif(this.navigation.url());
  }

  private async proposer(version: VersionPubliee): Promise<void> {
    const { MiseAJour } = await import('../components/shared/mise-a-jour/mise-a-jour');
    if (this.occupe()) {
      this.dernierControle = 0;
      return;
    }
    this.dialogue
      .ouvrirFeuille<boolean, VersionPubliee>(MiseAJour, version)
      .closed.subscribe((lancee) => {
        if (!lancee) localStorage.setItem(CLE_REFUS, String(Date.now()));
      });
  }
}
