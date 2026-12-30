import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, Inject, OnDestroy, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCamera, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { Subscription } from 'rxjs';
import { CatalogueService } from '../../../service/catalogue.service';
import { ChironApi, ExerciceCatalogue, MachineReconnue } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { preparerPhoto } from '../../../service/photo';
import { aUnAppareilPhoto } from '../../../service/plateforme';
import { TranslatePipe } from '../../../service/translate.pipe';
import { cleDePanneIa } from '../../../util/panne-reseau';
import { VignetteExercice } from '../../shared/vignette-exercice/vignette-exercice';
import { Bouton } from '../../ui/bouton/bouton';
import { Feuille } from '../../ui/feuille/feuille';

export interface MachineAReconnaitre {
  fichier: Blob;
  salleId: number | null;
}

export type ChoixMachine = { type: 'exercice'; id: number } | { type: 'liste' };

@Component({
  selector: 'app-photo-machine',
  imports: [Bouton, Feuille, NgIcon, TranslatePipe, VignetteExercice],
  providers: [provideIcons({ phosphorCamera, phosphorPlus })],
  templateUrl: './photo-machine.html',
})
export class PhotoMachine implements OnDestroy {
  protected readonly appareilPhoto = aUnAppareilPhoto();
  protected readonly photo = signal<string | null>(null);
  protected readonly alerte = signal<string | null>(null);
  protected readonly reconnue = signal<MachineReconnue | null>(null);
  protected readonly candidats = computed(() =>
    (this.reconnue()?.exercices ?? []).flatMap((id) => this.catalogue.parId().get(id) ?? []),
  );
  protected readonly attente = computed(() => !this.reconnue() && !this.alerte());
  protected readonly titre = computed(() => {
    if (this.attente()) return 'machine.titreAttente';
    return this.candidats().length ? 'machine.titre' : 'machine.titreEchec';
  });

  private demande: Subscription | null = null;
  private essai = 0;

  constructor(
    @Inject(DIALOG_DATA) private donnees: MachineAReconnaitre,
    protected reference: DialogRef<ChoixMachine>,
    private api: ChironApi,
    private catalogue: CatalogueService,
    private i18n: I18nService,
  ) {
    void this.reconnaitre(donnees.fichier);
  }

  ngOnDestroy(): void {
    this.essai++;
    this.demande?.unsubscribe();
  }

  protected nom(exercice: ExerciceCatalogue): string {
    return this.i18n.pick(exercice.nomFr, exercice.nomEn);
  }

  protected reprendre(appareil: HTMLInputElement): void {
    const fichier = appareil.files?.[0];
    if (fichier) void this.reconnaitre(fichier);
    appareil.value = '';
  }

  private async reconnaitre(fichier: Blob): Promise<void> {
    const essai = ++this.essai;
    this.demande?.unsubscribe();
    this.alerte.set(null);
    this.reconnue.set(null);
    this.photo.set(null);
    let photo: string;
    try {
      photo = await preparerPhoto(fichier);
    } catch {
      if (essai === this.essai) this.alerte.set(this.i18n.t('nutrition.photoIllisible'));
      return;
    }
    if (essai !== this.essai) return;
    this.photo.set(photo);
    this.demande = this.api.reconnaitreLaMachine(photo, this.donnees.salleId).subscribe({
      next: (reconnue) => {
        this.reconnue.set(reconnue);
        if (this.candidats().length) return;
        this.alerte.set(
          reconnue.machine
            ? this.i18n.t('machine.sansExercice', { machine: reconnue.machine })
            : this.i18n.t('machine.inconnue'),
        );
      },
      error: (erreur: { status?: number }) => {
        const statut = erreur?.status ?? -1;
        this.alerte.set(this.i18n.t(cleDePanneIa(statut), { statut }));
      },
    });
  }
}
