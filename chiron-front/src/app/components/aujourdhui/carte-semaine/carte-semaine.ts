import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorFlameFill } from '@ng-icons/phosphor-icons/fill';
import { phosphorCaretRight } from '@ng-icons/phosphor-icons/regular';
import { JourSemaine, Semaine } from '../../../service/chiron-api';
import { I18nService } from '../../../service/i18n.service';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Chargement } from '../../../util/chargement';
import { Bouton } from '../../ui/bouton/bouton';

interface Barre {
  date: string;
  jour: string;
  hauteur: number;
  repere: number;
  entraine: boolean;
  aujourdhui: boolean;
  passe: boolean;
  lien: string[] | null;
  parametres: Record<string, string>;
  description: string;
}

const HAUTEUR_D_UNE_SEANCE_SANS_CHARGE = 14;

function dateLocale(iso: string): Date {
  const [annee, mois, jour] = iso.split('-').map(Number);
  return new Date(annee, mois - 1, jour);
}

@Component({
  selector: 'app-carte-semaine',
  imports: [Bouton, NgIcon, RouterLink, TranslatePipe],
  providers: [provideIcons({ phosphorCaretRight, phosphorFlameFill })],
  templateUrl: './carte-semaine.html',
  styleUrl: './carte-semaine.css',
  host: { class: 'block carte p-5 lg:p-6' },
})
export class CarteSemaine {
  readonly semaine = input.required<Chargement<Semaine>>();
  readonly reessayer = output<void>();

  protected readonly donnees = computed(() => {
    const semaine = this.semaine();
    return semaine.etat === 'pret' ? semaine.valeur : null;
  });

  private readonly chargeMaximale = computed(() => {
    const semaine = this.donnees();
    if (!semaine) return 0;
    return Math.max(
      0,
      ...[...semaine.jours, ...semaine.semainePrecedente].map((jour) => jour.tonnage),
    );
  });

  protected readonly barres = computed<Barre[]>(() => {
    const semaine = this.donnees();
    if (!semaine) return [];
    const nomCourt = new Intl.DateTimeFormat(this.locale(), { weekday: 'short' });
    const nomLong = new Intl.DateTimeFormat(this.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return semaine.jours.map((jour, rang) => {
      const date = dateLocale(jour.date);
      return {
        date: jour.date,
        jour: nomCourt.format(date).replace('.', ''),
        hauteur: this.hauteur(jour),
        repere: this.hauteur(semaine.semainePrecedente[rang]),
        entraine: jour.seances.length > 0,
        aujourdhui: jour.date === semaine.aujourdHui,
        passe: jour.date < semaine.aujourdHui,
        ...this.destination(jour),
        description: `${nomLong.format(date)} : ${this.resume(jour, semaine.aujourdHui)}`,
      };
    });
  });

  protected readonly resumeSemaineDerniere = computed(() => {
    const precedente = this.donnees()?.semainePrecedente ?? [];
    const seances = precedente.reduce((total, jour) => total + jour.seances.length, 0);
    if (!seances) return '';
    const charge = precedente.reduce((total, jour) => total + jour.tonnage, 0);
    return `${this.i18n.pluriel('today.seances', seances)}, ${this.nombre(charge)} kg`;
  });

  constructor(private i18n: I18nService) {}

  protected nombre(valeur: number): string {
    return Math.round(valeur).toLocaleString(this.locale());
  }

  private hauteur(jour: JourSemaine | undefined): number {
    if (!jour?.seances.length) return 0;
    if (!jour.tonnage) return HAUTEUR_D_UNE_SEANCE_SANS_CHARGE;
    const part = jour.tonnage / this.chargeMaximale();
    return Math.max(HAUTEUR_D_UNE_SEANCE_SANS_CHARGE, Math.round(part * 100));
  }

  private destination(jour: JourSemaine): Pick<Barre, 'lien' | 'parametres'> {
    if (!jour.seances.length) return { lien: null, parametres: {} };
    if (jour.seances.length > 1) return { lien: ['/journal'], parametres: {} };
    return { lien: ['/session', String(jour.seances[0].id)], parametres: { from: 'journal' } };
  }

  private resume(jour: JourSemaine, aujourdhui: string): string {
    if (!jour.seances.length) {
      if (jour.date === aujourdhui) return this.i18n.t('semaine.pasEncore');
      return this.i18n.t(jour.date < aujourdhui ? 'semaine.repos' : 'semaine.aVenir');
    }
    const titres = jour.seances.map((seance) => seance.titre || this.i18n.t('seance.sansTitre'));
    return `${titres.join(' + ')}, ${this.nombre(jour.tonnage)} kg`;
  }

  private locale(): string {
    return this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB';
  }
}
