import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorCaretLeft, phosphorCaretRight } from '@ng-icons/phosphor-icons/regular';
import { phosphorTrophyFill } from '@ng-icons/phosphor-icons/fill';
import { Subscription } from 'rxjs';
import { ChironApi } from '../../service/chiron-api';
import { DiscussionService } from '../../service/discussion.service';
import { I18nService } from '../../service/i18n.service';
import { NotificationService } from '../../service/notification.service';
import { RappelHebdoService } from '../../service/rappel-hebdo.service';
import { TranslatePipe } from '../../service/translate.pipe';
import {
  ComparaisonHebdo,
  MesureDeLaSemaine,
  estVide,
  mesuresDeForme,
  mesuresDeNutrition,
  musclesDeLaSemaine,
} from '../../shared/bilan-hebdo';
import { Chargement, EN_ATTENTE, suivre } from '../../util/chargement';
import { decalerLeJour, jourIso, lundiDe } from '../../util/dates';
import { HeaderComponent } from '../shared/header/header';
import { Bouton } from '../ui/bouton/bouton';
import { Etat } from '../ui/etat/etat';

@Component({
  selector: 'app-bilan',
  imports: [Bouton, Etat, HeaderComponent, NgIcon, TranslatePipe],
  providers: [provideIcons({ phosphorCaretLeft, phosphorCaretRight, phosphorTrophyFill })],
  templateUrl: './bilan.html',
})
export class Bilan implements OnInit {
  protected readonly lundi = signal('');
  protected readonly bilan = signal<Chargement<ComparaisonHebdo>>(EN_ATTENTE);
  protected readonly derniereFinie = decalerLeJour(lundiDe(jourIso(new Date())), -7);
  protected readonly periode = computed(() => {
    const debut = this.lundi();
    const format = new Intl.DateTimeFormat(this.langue(), { day: 'numeric', month: 'long' });
    const midi = (jour: string) => new Date(`${jour}T12:00:00`);
    return debut ? format.formatRange(midi(debut), midi(decalerLeJour(debut, 6))) : '';
  });
  protected readonly detail = computed(() => {
    const bilan = this.bilan();
    if (bilan.etat !== 'pret') return null;
    const { semaine, precedente } = bilan.valeur;
    const { seances, series, minutes } = semaine.entrainement;
    const avant = precedente.entrainement;
    return {
      vide: estVide(semaine),
      chiffres: [
        this.chiffre('bilan.seances', seances, seances - avant.seances),
        this.chiffre('bilan.series', series, series - avant.series),
        this.chiffre('bilan.minutes', minutes, minutes - avant.minutes),
      ],
      records: semaine.entrainement.records,
      muscles: musclesDeLaSemaine(bilan.valeur),
      tableaux: [
        { titre: 'bilan.nutrition', mesures: mesuresDeNutrition(bilan.valeur) },
        { titre: 'bilan.forme', mesures: mesuresDeForme(bilan.valeur) },
      ].filter(({ mesures }) => mesures.length),
    };
  });

  private requete: Subscription | null = null;

  constructor(
    protected readonly rappel: RappelHebdoService,
    private api: ChironApi,
    private discussion: DiscussionService,
    private i18n: I18nService,
    private notifications: NotificationService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const demandee = this.route.snapshot.queryParamMap.get('semaine');
    const valide = demandee && !Number.isNaN(Date.parse(`${demandee}T12:00:00`));
    const lundi = valide ? lundiDe(demandee) : this.derniereFinie;
    this.aller(lundi > this.derniereFinie ? this.derniereFinie : lundi);
    void this.rappel.verifier();
  }

  protected decaler(semaines: number): void {
    this.aller(decalerLeJour(this.lundi(), 7 * semaines));
  }

  protected charger(): void {
    this.requete?.unsubscribe();
    this.bilan.set(EN_ATTENTE);
    this.requete = suivre(this.api.getBilanHebdo(this.lundi()), this.bilan);
  }

  protected charge(reps: number, poids: number): string {
    return poids
      ? this.i18n.t('bilan.charge', { reps, poids: this.nombre(poids, 2) })
      : this.i18n.pluriel('bilan.reps', reps);
  }

  protected nombre(valeur: number, decimales = 0): string {
    return new Intl.NumberFormat(this.langue(), { maximumFractionDigits: decimales }).format(
      valeur,
    );
  }

  protected ecart(valeur: number, decimales = 0): string {
    return new Intl.NumberFormat(this.langue(), {
      maximumFractionDigits: decimales,
      signDisplay: 'exceptZero',
    }).format(valeur);
  }

  protected complement({ cible, ecart, decimales }: MesureDeLaSemaine): string {
    const parties = [
      cible === null ? '' : this.i18n.t('bilan.cible', { cible: this.nombre(cible) }),
      ecart ? this.ecart(ecart, decimales) : '',
    ];
    return parties.filter(Boolean).join(', ');
  }

  protected enParler(): void {
    this.discussion.ouvrir();
    this.discussion.nouvelle();
    this.discussion.envoyer(this.i18n.t('bilan.demande', { periode: this.periode() }));
    this.router.navigate(['/chat']);
  }

  protected async basculerLeRappel(champ: HTMLInputElement): Promise<void> {
    try {
      await (this.rappel.actif() ? this.rappel.desactiver() : this.rappel.activer());
    } catch {
      const refuse = Notification.permission === 'denied';
      this.notifications.erreur(this.i18n.t(refuse ? 'bilan.rappelRefuse' : 'bilan.rappelEchec'));
    }
    champ.checked = this.rappel.actif();
  }

  private aller(lundi: string): void {
    this.lundi.set(lundi);
    this.charger();
  }

  private chiffre(cle: string, valeur: number, ecart: number) {
    return { cle, valeur: this.nombre(valeur), ecart: ecart ? this.ecart(ecart) : '' };
  }

  private langue(): string {
    return this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
  }
}
