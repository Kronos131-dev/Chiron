import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  phosphorMagnifyingGlass,
  phosphorMicrophone,
  phosphorPlus,
} from '@ng-icons/phosphor-icons/regular';
import { phosphorPlayFill } from '@ng-icons/phosphor-icons/fill';
import { ActiveSessionService } from '../../service/active-session.service';
import { AuthService } from '../../service/auth.service';
import { CatalogueService } from '../../service/catalogue.service';
import { ChironApi, PropositionSeance } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { I18nService } from '../../service/i18n.service';
import { LancementSeanceService } from '../../service/lancement-seance.service';
import { NotificationService } from '../../service/notification.service';
import { TranslatePipe } from '../../service/translate.pipe';
import { imageDuMuscle } from '../../shared/catalogue';
import { demonstrationDe } from '../../shared/gestes';
import { deplacer } from '../../shared/seance-active';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { ilYA } from '../../util/dates';
import { normaliser } from '../../util/recherche';
import { HeaderComponent } from '../shared/header/header';
import { PhotoAchille } from '../ui/achille/photo/photo';
import { Bouton } from '../ui/bouton/bouton';
import { Saisie } from '../ui/champ/saisie';
import { Etat } from '../ui/etat/etat';
import { ActionSurProgramme, FicheProgramme } from './fiche-programme/fiche-programme';

const PROGRAMMES_SANS_RECHERCHE = 6;

@Component({
  selector: 'app-programme',
  imports: [
    Bouton,
    CdkDrag,
    CdkDropList,
    Etat,
    HeaderComponent,
    NgIcon,
    PhotoAchille,
    RouterLink,
    Saisie,
    TranslatePipe,
  ],
  providers: [
    provideIcons({ phosphorMagnifyingGlass, phosphorMicrophone, phosphorPlayFill, phosphorPlus }),
  ],
  templateUrl: './programme.html',
})
export class Programme implements OnInit {
  protected readonly chargement = signal<Chargement<PropositionSeance[]>>(EN_ATTENTE);
  protected readonly recherche = signal('');

  protected readonly programmes = computed(() => {
    const chargement = this.chargement();
    return chargement.etat === 'pret' ? chargement.valeur : [];
  });
  protected readonly visibles = computed(() => {
    const cherche = normaliser(this.recherche());
    if (!cherche) return this.programmes();
    return this.programmes().filter(({ titre }) => normaliser(titre ?? '').includes(cherche));
  });
  protected readonly cherchable = computed(
    () => this.programmes().length > PROGRAMMES_SANS_RECHERCHE,
  );
  protected readonly vedettes = computed(
    () =>
      new Map(
        this.programmes().map(({ id, exercices }) => [
          id,
          exercices
            .map((exercice) => this.catalogue.ficheDe(exercice.exerciceDefinitionId, exercice.nom))
            .find((fiche) => fiche && demonstrationDe(fiche)) ?? null,
        ]),
      ),
  );
  protected readonly attenteDuToucher = { touch: 280, mouse: 0 };

  constructor(
    protected readonly lancement: LancementSeanceService,
    protected readonly seanceEnCours: ActiveSessionService,
    protected readonly catalogue: CatalogueService,
    private api: ChironApi,
    private auth: AuthService,
    private dialogue: DialogueService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.catalogue.charger();
    this.charger();
  }

  protected charger(): void {
    suivre(this.api.getPropositions(), this.chargement);
  }

  protected image({ muscles }: PropositionSeance): string {
    return imageDuMuscle(muscles[0]?.muscle ?? null);
  }

  protected contenu(programme: PropositionSeance): string {
    return [
      this.i18n.pluriel('today.exercices', programme.exercices.length),
      this.i18n.pluriel('today.series', programme.nbSeries),
    ].join(', ');
  }

  protected derniereFois({ derniereFois }: PropositionSeance): string {
    if (!derniereFois) return this.i18n.t('today.jamaisFaite');
    return this.i18n.t('today.derniereFois', {
      quand: ilYA(derniereFois, new Date(), this.i18n.lang()),
    });
  }

  protected estEnCours({ id }: PropositionSeance): boolean {
    return this.seanceEnCours.isActiveFor(String(id));
  }

  protected ouvrir(programme: PropositionSeance): void {
    const rang = this.programmes().findIndex(({ id }) => id === programme.id);
    this.dialogue
      .ouvrirFeuille<ActionSurProgramme>(FicheProgramme, {
        programme,
        premier: rang === 0,
        dernier: rang === this.programmes().length - 1,
      })
      .closed.subscribe((action) => {
        if (action === 'commencer') void this.lancement.commencer(String(programme.id));
        if (action === 'modifier') this.router.navigate(['/programme', programme.id, 'edit']);
        if (action === 'supprimer') void this.supprimer(programme);
        if (action === 'monter') this.reordonner(rang, rang - 1);
        if (action === 'descendre') this.reordonner(rang, rang + 1);
      });
  }

  protected deposer({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.reordonner(previousIndex, currentIndex);
  }

  private reordonner(depuis: number, vers: number): void {
    if (depuis === vers) return;
    const avant = this.programmes();
    const apres = deplacer(avant, depuis, vers);
    this.chargement.set({ etat: 'pret', valeur: apres });
    this.api
      .updateProgrammesOrder(
        this.auth.getUsername()!,
        apres.map(({ id }) => id),
      )
      .subscribe({
        error: () => {
          this.chargement.set({ etat: 'pret', valeur: avant });
          this.notifications.erreur(this.i18n.t('programme.ordreEchec'));
        },
      });
  }

  private async supprimer(programme: PropositionSeance): Promise<void> {
    const accord = await this.dialogue.confirmer({
      titre: this.i18n.t('programme.supprimer.titre', {
        titre: programme.titre || this.i18n.t('seance.sansTitre'),
      }),
      message: this.i18n.t('programme.supprimer.message'),
      action: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!accord) return;
    this.api.deleteProgramme(programme.id, this.auth.getUsername()!).subscribe({
      next: () => {
        this.notifications.succes(this.i18n.t('programme.supprime'));
        this.charger();
      },
      error: () => this.notifications.erreur(this.i18n.t('programme.deleteError')),
    });
  }
}
