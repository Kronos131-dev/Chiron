import { Dialog } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { estImmersif } from '../shared/navigation';
import { DialogueService } from './dialogue.service';
import { InstallateurApkService } from './installateur-apk.service';
import { NavigationService } from './navigation.service';
import { estNatif } from './plateforme';

const DERNIERE_VERSION = 'https://api.github.com/repos/Kronos131-dev/Chiron/releases/latest';
const FICHIER = 'chiron.apk';
// WHY: les applications déjà installées ne reconnaissent que « android-v1.N » : changer l'étiquette les
// priverait de toute mise à jour. La version montrée à l'athlète se lit donc dans le titre.
const ETIQUETTE = /^android-v1\.(\d+)$/;
const VERSION_DU_TITRE = /\d+(?:\.\d+)+$/;
const CLE_REFUS = 'chiron.majApkRefusee';
const JOUR_MS = 86_400_000;
const ENTRE_DEUX_CONTROLES_MS = 600_000;
const CADENCE_MS = 60_000;

export interface VersionPubliee {
  version: string;
  url: string;
  empreinte: string;
  octets: number;
}

interface PublicationGithub {
  tag_name: string;
  name?: string | null;
  assets: { name: string; browser_download_url: string; digest: string | null; size: number }[];
}

export function versionAInstaller(
  { tag_name: etiquette, name: titre, assets }: PublicationGithub,
  installee: string,
): VersionPubliee | null {
  const numero = ETIQUETTE.exec(etiquette)?.[1];
  const fichier = assets.find(({ name }) => name === FICHIER);
  if (!numero || !fichier?.digest || Number(numero) <= Number(installee)) return null;
  return {
    version: VERSION_DU_TITRE.exec(titre ?? '')?.[0] ?? `1.${numero}`,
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
    document.addEventListener('visibilitychange', () => this.verifierSiVisible());
    // WHY: une version publiée pendant que l'application est ouverte, ou un contrôle tombé pendant une
    // séance, attendrait sinon que l'athlète quitte l'application puis y revienne.
    setInterval(() => this.verifierSiVisible(), CADENCE_MS);
  }

  async verifier(): Promise<void> {
    const maintenant = Date.now();
    const tropTot = maintenant - this.dernierControle < ENTRE_DEUX_CONTROLES_MS;
    if (tropTot || this.occupe()) return;
    this.dernierControle = maintenant;
    try {
      const [installee, reponse] = await Promise.all([
        this.installateur.versionInstallee(),
        fetch(DERNIERE_VERSION),
      ]);
      const version = reponse.ok ? versionAInstaller(await reponse.json(), installee) : null;
      if (version && !this.refusee(version)) await this.proposer(version);
    } catch {
      this.dernierControle = 0;
    }
  }

  private verifierSiVisible(): void {
    if (document.visibilityState === 'visible') void this.verifier();
  }

  // WHY: le pipeline publie plusieurs versions par jour. Un refus ne vaut que pour la version vue :
  // retenir la seule date ferait taire pendant un jour toutes celles qui la suivent.
  private refusee({ version }: VersionPubliee): boolean {
    const [refusee, date] = (localStorage.getItem(CLE_REFUS) ?? '').split(' ');
    return refusee === version && Date.now() - Number(date) < JOUR_MS;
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
        if (!lancee) localStorage.setItem(CLE_REFUS, `${version.version} ${Date.now()}`);
      });
  }
}
