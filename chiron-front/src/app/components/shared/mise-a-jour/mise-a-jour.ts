import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, computed, signal } from '@angular/core';
import { I18nService } from '../../../service/i18n.service';
import { InstallateurApkService } from '../../../service/installateur-apk.service';
import type { VersionPubliee } from '../../../service/maj-apk.service';
import { ouvrirALExterieur } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';
import { nombreLisible } from '../../../util/nombre';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

const TELECHARGEMENT = 'https://chiron-sanctuaire.fr/chiron.apk';
const OCTETS_PAR_MO = 1_000_000;
const NON_AUTORISEE = 'AUTORISATION';

@Component({
  selector: 'app-mise-a-jour',
  imports: [Bouton, Feuille, TranslatePipe],
  templateUrl: './mise-a-jour.html',
})
export class MiseAJour {
  protected readonly part = signal<number | null>(null);
  protected readonly probleme = signal<'maj.autorisation' | 'maj.echec' | null>(null);
  protected readonly taille = computed(() =>
    nombreLisible(this.version.octets / OCTETS_PAR_MO, this.i18n.lang()),
  );

  constructor(
    @Inject(DIALOG_DATA) protected readonly version: VersionPubliee,
    private reference: DialogRef<boolean>,
    private i18n: I18nService,
    private installateur: InstallateurApkService,
  ) {}

  protected plusTard(): void {
    this.reference.close(false);
  }

  protected async installer(): Promise<void> {
    this.probleme.set(null);
    this.part.set(0);
    try {
      await this.installateur.installer(this.version, (part) => this.part.set(part));
      this.reference.close(true);
    } catch (erreur) {
      const { code } = erreur as { code?: string };
      this.probleme.set(code === NON_AUTORISEE ? 'maj.autorisation' : 'maj.echec');
    } finally {
      this.part.set(null);
    }
  }

  protected ouvrirLeNavigateur(): void {
    ouvrirALExterieur(TELECHARGEMENT);
    this.reference.close(true);
  }
}
