import { Injectable } from '@angular/core';
import { I18nService } from '../../service/i18n.service';
import { CleMesure, heureDepuisLaSoiree, mesure } from '../../shared/sante';
import { decalerLeJour, jourIso } from '../../util/dates';
import { dureeLisible } from '../../util/duration';
import { nombreLisible } from '../../util/nombre';

export const SANS_VALEUR = '—';

@Injectable({ providedIn: 'root' })
export class LectureSante {
  constructor(private i18n: I18nService) {}

  valeur(cle: CleMesure, valeur: number | null | undefined): string {
    if (valeur === null || valeur === undefined) return SANS_VALEUR;
    const { format, decimales } = mesure(cle);
    if (format === 'duree') return dureeLisible(valeur);
    if (format === 'heure') return heureDepuisLaSoiree(valeur);
    return this.nombre(valeur, decimales);
  }

  avecUnite(cle: CleMesure, valeur: number | null | undefined): string {
    const texte = this.valeur(cle, valeur);
    const { unite } = mesure(cle);
    return texte === SANS_VALEUR || !unite ? texte : `${texte}\u00a0${unite}`;
  }

  ecart(cle: CleMesure, ecart: number): string {
    const { format } = mesure(cle);
    const taille = Math.abs(ecart);
    const texte =
      format === 'nombre' ? this.nombre(taille, mesure(cle).decimales) : dureeLisible(taille);
    return `${ecart < 0 ? '−' : '+'}${texte}`;
  }

  nombre(valeur: number | null | undefined, decimales = 0): string {
    return valeur === null || valeur === undefined
      ? SANS_VALEUR
      : nombreLisible(valeur, this.i18n.lang(), decimales);
  }

  heure(instant: string | Date): string {
    return this.format({ hour: '2-digit', minute: '2-digit' }).format(new Date(instant));
  }

  jour(jour: string): string {
    return (
      this.jourProche(jour) ??
      this.format({ weekday: 'long', day: 'numeric', month: 'long' }).format(midi(jour))
    );
  }

  jourBref(jour: string): string {
    return this.jourProche(jour) ?? this.jourCourt(jour);
  }

  jourCourt(jour: string): string {
    return this.format({ day: 'numeric', month: 'short' }).format(midi(jour));
  }

  private jourProche(jour: string): string | null {
    const aujourdhui = jourIso(new Date());
    if (jour === aujourdhui) return this.i18n.t('nav.aujourdhui');
    return jour === decalerLeJour(aujourdhui, -1) ? this.i18n.t('sante.hier') : null;
  }

  private format(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-GB', options);
  }
}

function midi(jour: string): Date {
  return new Date(`${jour}T12:00:00`);
}
