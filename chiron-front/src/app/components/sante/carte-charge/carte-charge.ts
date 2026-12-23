import { Component, computed, signal } from '@angular/core';
import { ChironApi, SanteCardioHebdo } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { LectureSante } from '../lecture-sante';

const SEMAINES = 8;

@Component({
  selector: 'app-carte-charge',
  imports: [TranslatePipe],
  templateUrl: './carte-charge.html',
  host: { class: 'block' },
})
export class CarteCharge {
  protected readonly semaines = signal<Chargement<SanteCardioHebdo[]>>(EN_ATTENTE);

  protected readonly derniere = computed(() => {
    const semaines = this.semaines();
    return semaines.etat === 'pret' ? (semaines.valeur.at(-1) ?? null) : null;
  });
  protected readonly situation = computed(() => {
    const semaine = this.derniere();
    if (semaine?.chargeCardio == null || !semaine.cibleBasse || !semaine.cibleHaute) return null;
    if (semaine.chargeCardio < semaine.cibleBasse) return 'sante.charge.dessous';
    return semaine.chargeCardio > semaine.cibleHaute ? 'sante.charge.dessus' : 'sante.charge.dans';
  });
  protected readonly graphe = computed(() => {
    const semaines = this.semaines();
    if (semaines.etat !== 'pret') return null;
    const cible = this.derniere();
    const plafond = Math.max(
      1,
      ...semaines.valeur.map(({ chargeCardio }) => chargeCardio ?? 0),
      cible?.cibleHaute ?? 0,
    );
    const part = (valeur: number | null | undefined) => ((valeur ?? 0) / plafond) * 100;
    return {
      cible: cible?.cibleHaute
        ? { bas: part(cible.cibleBasse), hauteur: part(cible.cibleHaute) - part(cible.cibleBasse) }
        : null,
      barres: semaines.valeur.map(({ semaineDebut, chargeCardio }, rang) => ({
        semaineDebut,
        nom: this.lire.jourCourt(semaineDebut),
        hauteur: part(chargeCardio),
        derniere: rang === semaines.valeur.length - 1,
      })),
    };
  });

  constructor(
    api: ChironApi,
    protected lire: LectureSante,
  ) {
    suivre(api.getSanteCardioHebdo(SEMAINES), this.semaines);
  }
}
