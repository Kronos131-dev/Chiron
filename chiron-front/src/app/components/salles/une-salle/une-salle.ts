import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretRight, phosphorPlus } from '@ng-icons/phosphor-icons/regular';
import { CatalogueService } from '../../../service/catalogue.service';
import { ExerciceCatalogue } from '../../../service/chiron-api';
import { DialogueService } from '../../../service/dialogue.service';
import { I18nService } from '../../../service/i18n.service';
import { NotificationService } from '../../../service/notification.service';
import { SallesService } from '../../../service/salles.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { GROUPES } from '../../../shared/catalogue';
import { ilYA } from '../../../util/dates';
import { HeaderComponent } from '../../shared/header/header';
import { VignetteExercice } from '../../shared/vignette-exercice/vignette-exercice';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Etat } from '../../ui/etat/etat';
import { ExercicesDeSalle } from '../exercices-de-salle/exercices-de-salle';
import { ChoixDuRepere, RepereMachine } from '../repere-machine/repere-machine';

interface MachineRangee {
  fiche: ExerciceCatalogue;
  nom: string;
  repere: string | null;
}

@Component({
  selector: 'app-une-salle',
  imports: [
    Bouton,
    Champ,
    Etat,
    HeaderComponent,
    NgIcon,
    RouterLink,
    Saisie,
    TranslatePipe,
    VignetteExercice,
  ],
  providers: [provideIcons({ phosphorCaretRight, phosphorPlus })],
  templateUrl: './une-salle.html',
})
export class UneSalle implements OnInit {
  readonly id = input.required<string>();

  protected readonly erreurDuNom = signal('');
  protected readonly rattachement = signal(false);
  protected readonly salle = computed(() => this.salles.parId(Number(this.id())));
  protected readonly visites = computed(() => {
    const { seances = 0, derniereFois = null } = this.salle() ?? {};
    if (!derniereFois) return this.i18n.t('salles.jamaisVisitee');
    return this.i18n.t('salles.visite', {
      seances: this.i18n.pluriel('salles.seances', seances),
      quand: ilYA(derniereFois, new Date(), this.i18n.lang()),
    });
  });
  protected readonly groupes = computed(() => {
    const fiches = this.catalogue.parId();
    const rangees = (this.salle()?.exercices ?? []).flatMap(({ definitionId, repere }) => {
      const fiche = fiches.get(definitionId);
      return fiche ? [{ fiche, nom: this.i18n.pick(fiche.nomFr, fiche.nomEn), repere }] : [];
    });
    return GROUPES.map((muscle) => ({
      muscle,
      machines: rangees
        .filter(({ fiche }) => fiche.musclePrincipal === muscle)
        .sort((a, b) => a.nom.localeCompare(b.nom)),
    })).filter(({ machines }) => machines.length);
  });

  constructor(
    protected readonly salles: SallesService,
    private catalogue: CatalogueService,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.salles.charger();
    this.catalogue.charger();
  }

  protected choisirLesExercices(): void {
    this.dialogue.ouvrirEnGrand(ExercicesDeSalle, this.salle()!.id);
  }

  protected ouvrir({ fiche, nom, repere }: MachineRangee): void {
    const { id } = this.salle()!;
    this.dialogue
      .ouvrirFeuille<ChoixDuRepere>(RepereMachine, { exercice: nom, repere, retirable: true })
      .closed.subscribe((choix) => {
        if (choix?.type === 'noter') this.salles.ranger(id, fiche.id, choix.repere);
        if (choix?.type === 'retirer') this.salles.retirer(id, fiche.id);
      });
  }

  protected renommer(saisie: HTMLInputElement): void {
    const { id, nom } = this.salle()!;
    const nouveau = saisie.value.trim();
    this.erreurDuNom.set('');
    if (!nouveau || nouveau === nom) {
      saisie.value = nom;
      return;
    }
    this.salles.renommer(id, nouveau).subscribe({
      error: ({ status }: HttpErrorResponse) =>
        this.erreurDuNom.set(status === 409 ? 'salles.dejaPris' : 'salles.ecritureImpossible'),
    });
  }

  protected async rattacher(): Promise<void> {
    const { id, nom } = this.salle()!;
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('salles.rattacherTitre', { nom }),
      message: this.i18n.t('salles.rattacherMessage'),
      action: this.i18n.t('salles.rattacherAction'),
    });
    if (!accord) return;
    this.rattachement.set(true);
    this.salles.rattacherLesAnciennesSeances(id).subscribe({
      next: () => {
        this.rattachement.set(false);
        this.notifications.succes(this.i18n.t('salles.rattachees'));
      },
      error: () => {
        this.rattachement.set(false);
        this.notifications.erreur(this.i18n.t('salles.ecritureImpossible'));
      },
    });
  }

  protected async supprimer(): Promise<void> {
    const { id, nom } = this.salle()!;
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('salles.supprimerTitre', { nom }),
      message: this.i18n.t('salles.supprimerMessage'),
      action: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!accord) return;
    this.salles.supprimer(id).subscribe({
      next: () => this.router.navigate(['/salles'], { replaceUrl: true }),
      error: () => this.notifications.erreur(this.i18n.t('salles.ecritureImpossible')),
    });
  }
}
