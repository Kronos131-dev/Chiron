import { Component, computed, effect, input, signal } from '@angular/core';
import { area, line } from 'd3-shape';
import { ChironApi, SanteFcPoint } from '../../../service/chiron-api';
import { TranslatePipe } from '../../../service/translate.pipe';
import { JourDeSante } from '../../../shared/sante';
import { Chargement, EN_ATTENTE, suivre } from '../../../util/chargement';
import { LectureSante } from '../lecture-sante';

const MINUTES_PAR_JOUR = 1440;
const TROU_MINUTES = 20;
const PAS_ECHELLE = 20;

interface Releve {
  minute: number;
  bas: number;
  moyenne: number;
  haut: number;
}

@Component({
  selector: 'app-carte-coeur',
  imports: [TranslatePipe],
  templateUrl: './carte-coeur.html',
  host: { class: 'block' },
})
export class CarteCoeur {
  readonly jours = input.required<JourDeSante[]>();
  readonly jour = input.required<string>();

  protected readonly points = signal<Chargement<SanteFcPoint[]>>(EN_ATTENTE);
  protected readonly heures = ['00', '06', '12', '18', '24'];
  protected readonly choisi = signal<number | null>(null);

  protected readonly mesures = computed(
    () => this.jours().find(({ jour }) => jour === this.jour())?.mesures ?? null,
  );
  protected readonly releves = computed<Releve[]>(() => {
    const points = this.points();
    if (points.etat !== 'pret') return [];
    return points.valeur
      .filter(({ fcMoyenne }) => fcMoyenne !== null)
      .map(({ horodatage, fcMin, fcMoyenne, fcMax }) => ({
        minute: Number(horodatage.slice(11, 13)) * 60 + Number(horodatage.slice(14, 16)),
        bas: fcMin ?? fcMoyenne!,
        moyenne: fcMoyenne!,
        haut: fcMax ?? fcMoyenne!,
      }));
  });
  private readonly echelle = computed(() => {
    const releves = this.releves();
    return {
      bas: Math.floor(Math.min(...releves.map(({ bas }) => bas)) / PAS_ECHELLE) * PAS_ECHELLE,
      haut: Math.ceil(Math.max(...releves.map(({ haut }) => haut)) / PAS_ECHELLE) * PAS_ECHELLE,
    };
  });
  protected readonly graduations = computed(() => {
    const { bas, haut } = this.echelle();
    return [haut, Math.round((bas + haut) / 2), bas];
  });
  protected readonly traces = computed(() => {
    const troncons = this.troncons();
    const x = ({ minute }: Releve) => (minute / MINUTES_PAR_JOUR) * 100;
    const enveloppe = area<Releve>()
      .x(x)
      .y0(({ bas }) => this.ordonnee(bas))
      .y1(({ haut }) => this.ordonnee(haut));
    const courbe = line<Releve>()
      .x(x)
      .y(({ moyenne }) => this.ordonnee(moyenne));
    return troncons.map((troncon) => ({
      enveloppe: enveloppe(troncon) ?? '',
      courbe: courbe(troncon) ?? '',
    }));
  });
  protected readonly repere = computed(() => {
    const choisi = this.choisi();
    const releves = this.releves();
    if (choisi === null || !releves.length) return null;
    const releve = releves.reduce((proche, candidat) =>
      Math.abs(candidat.minute - choisi) < Math.abs(proche.minute - choisi) ? candidat : proche,
    );
    const deux = (n: number) => String(n).padStart(2, '0');
    return {
      gauche: (releve.minute / MINUTES_PAR_JOUR) * 100,
      haut: this.ordonnee(releve.moyenne),
      texte: `${deux(Math.floor(releve.minute / 60))}:${deux(releve.minute % 60)}, ${this.lire.nombre(releve.moyenne)} bpm`,
    };
  });

  constructor(
    api: ChironApi,
    protected lire: LectureSante,
  ) {
    effect((annuler) => {
      const jour = this.jour();
      this.points.set(EN_ATTENTE);
      this.choisi.set(null);
      const suivi = suivre(api.getSanteFrequenceCardiaque(jour), this.points);
      annuler(() => suivi.unsubscribe());
    });
  }

  protected choisirLaMinute(evenement: Event): void {
    this.choisi.set(Number((evenement.target as HTMLInputElement).value));
  }

  protected survoler({ pointerType, offsetX, target }: PointerEvent): void {
    const largeur = (target as HTMLElement).clientWidth;
    if (pointerType !== 'mouse' || !largeur) return;
    this.choisi.set(Math.round((offsetX / largeur) * MINUTES_PAR_JOUR));
  }

  private troncons(): Releve[][] {
    const troncons: Releve[][] = [];
    for (const releve of this.releves()) {
      const courant = troncons.at(-1);
      const precedent = courant?.at(-1);
      if (courant && precedent && releve.minute - precedent.minute <= TROU_MINUTES) {
        courant.push(releve);
      } else {
        troncons.push([releve]);
      }
    }
    return troncons;
  }

  private ordonnee(valeur: number): number {
    const { bas, haut } = this.echelle();
    return 100 - ((valeur - bas) / (haut - bas || 1)) * 100;
  }
}
