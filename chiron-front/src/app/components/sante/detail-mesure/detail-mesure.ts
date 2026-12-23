import { DIALOG_DATA } from '@angular/cdk/dialog';
import { Component, Inject, computed, linkedSignal, signal } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { CleMesure, JourDeSante, moyenne, serie } from '../../../shared/sante';
import { Feuille } from '../../ui/feuille/feuille';
import { OptionSegment, Segments } from '../../ui/segments/segments';
import { GrapheMesure } from '../graphe-mesure/graphe-mesure';
import { LectureSante } from '../lecture-sante';

export interface DemandeDeDetail {
  cle: CleMesure;
  jours: JourDeSante[];
  jour: string;
}

type Periode = '7' | '30' | '90';

@Component({
  selector: 'app-detail-mesure',
  imports: [Feuille, GrapheMesure, Segments, TranslatePipe],
  templateUrl: './detail-mesure.html',
})
export class DetailMesure {
  protected readonly periodes: OptionSegment[] = ['7', '30', '90'].map((valeur) => ({
    valeur,
    cle: `sante.periode.${valeur}`,
  }));
  protected readonly periode = signal<Periode | null>('30');
  protected readonly points = computed(() =>
    serie(this.demande.jours, this.demande.cle, this.demande.jour, Number(this.periode() ?? 30)),
  );
  protected readonly connus = computed(() => this.points().filter(({ valeur }) => valeur !== null));
  protected readonly choisi = linkedSignal<string | null>(() => (this.points(), this.demande.jour));
  protected readonly pointChoisi = computed(
    () => this.points().find(({ jour }) => jour === this.choisi()) ?? null,
  );
  protected readonly moyenne = computed(() => moyenne(this.points().map(({ valeur }) => valeur)));
  protected readonly bilan = computed(() => {
    const valeurs = this.connus().map(({ valeur }) => valeur!);
    if (!valeurs.length) return [];
    return [
      { cle: 'sante.detail.moyenne', valeur: this.moyenne() },
      { cle: 'sante.detail.min', valeur: Math.min(...valeurs) },
      { cle: 'sante.detail.max', valeur: Math.max(...valeurs) },
    ];
  });
  protected readonly lignes = computed(() => [...this.connus()].reverse());

  constructor(
    @Inject(DIALOG_DATA) protected demande: DemandeDeDetail,
    protected lire: LectureSante,
  ) {}
}
