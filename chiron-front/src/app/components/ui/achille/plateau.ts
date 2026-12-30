import { Injectable, effect, inject, untracked } from '@angular/core';
import { StatueAffichee } from '../../../service/statue-affichee';
import { horsDefilement } from '../../../util/defilement';
import { quandLaMemoirePresse } from '../../../util/memoire-graphique';
import { Atelier } from './atelier';
import { Fonderie } from './fonderie';

const SURSIS_MS = 20_000;
const PERTES_TOLEREES = 2;

export interface Locataire {
  readonly hote: HTMLElement;
  recevoir(atelier: Atelier): void;
  ceder(): void;
  renoncer(): void;
}

export interface Equipement {
  fonderie: Fonderie;
  atelier: Atelier;
}

// WHY: chaque écran ouvrait son propre moteur 3D. Un téléphone n'en supporte que quelques-uns à la fois,
// et Android ferme l'application quand la mémoire déborde. Une seule toile passe donc d'écran en écran :
// le dernier arrivé la prend, celui d'avant la retrouve quand il s'en va.
@Injectable({ providedIn: 'root' })
export class Plateau {
  private readonly affichee = inject(StatueAffichee);
  private readonly locataires: Locataire[] = [];
  private equipement: Promise<Equipement> | null = null;
  private monte: Equipement | null = null;
  private pertes = 0;
  private sursis: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      this.compterLeSursis();
      if (document.visibilityState === 'visible' && !this.equipement) void this.installer();
    });
    quandLaMemoirePresse(() => void this.demonter());
    effect(() => {
      this.affichee.statue();
      untracked(() => void this.changerDeStatue());
    });
  }

  louer(locataire: Locataire): Promise<void> {
    this.occupant?.ceder();
    this.locataires.push(locataire);
    return this.installer();
  }

  rendre(locataire: Locataire): void {
    const occupait = locataire === this.occupant;
    const rang = this.locataires.indexOf(locataire);
    if (rang >= 0) this.locataires.splice(rang, 1);
    if (occupait) void this.installer();
  }

  private get occupant(): Locataire | undefined {
    return this.locataires.at(-1);
  }

  private async installer(): Promise<void> {
    const occupant = this.occupant;
    this.compterLeSursis();
    if (!occupant) {
      this.monte?.fonderie.toile.remove();
      return;
    }
    try {
      const { fonderie, atelier } = await this.equiper();
      if (occupant !== this.occupant) return;
      if (fonderie.toile.parentElement !== occupant.hote) occupant.hote.append(fonderie.toile);
      occupant.recevoir(atelier);
    } catch {
      if (occupant === this.occupant) occupant.renoncer();
    }
  }

  private equiper(): Promise<Equipement> {
    this.equipement ??= this.monter().catch((erreur: unknown) => {
      this.equipement = null;
      throw erreur;
    });
    return this.equipement;
  }

  private async monter(): Promise<Equipement> {
    const equipement = await this.construire();
    equipement.fonderie.toile.addEventListener('webglcontextlost', () => this.perdre(equipement), {
      once: true,
    });
    this.monte = equipement;
    return equipement;
  }

  protected async construire(): Promise<Equipement> {
    const fonderie = await Fonderie.ouvrir(this.affichee.statue());
    fonderie.toile.className = 'block size-full';
    await horsDefilement();
    const atelier = new Atelier(fonderie);
    await horsDefilement();
    return { fonderie, atelier };
  }

  private async changerDeStatue(): Promise<void> {
    await this.equipement?.catch(() => null);
    if (!this.monte || this.monte.fonderie.statue === this.affichee.statue()) return;
    this.liquider(this.monte);
    this.occupant?.ceder();
    if (this.occupant) void this.installer();
  }

  private get utile(): boolean {
    return !!this.occupant && document.visibilityState === 'visible';
  }

  // WHY: une application à l'arrière-plan est la première qu'Android sacrifie, et la plus lourde d'abord.
  // Téléphone posé entre deux séries, on rend donc la mémoire de la 3D pour que la séance reste ouverte.
  private compterLeSursis(): void {
    clearTimeout(this.sursis);
    if (this.utile) return;
    this.sursis = setTimeout(() => void this.demonter(), SURSIS_MS);
  }

  private async demonter(): Promise<void> {
    await this.equipement?.catch(() => null);
    if (!this.monte || this.utile) return;
    this.liquider(this.monte);
    this.occupant?.ceder();
  }

  // WHY: Android reprend la carte graphique d'une application passée à l'arrière-plan. Ce n'est pas une
  // panne : on remonte tout au retour. Perdue plusieurs fois sous les yeux de l'athlète, on renonce.
  private perdre(equipement: Equipement): void {
    if (equipement !== this.monte) return;
    this.liquider(equipement);
    this.occupant?.ceder();
    if (document.visibilityState !== 'visible') return;
    if (++this.pertes > PERTES_TOLEREES) this.occupant?.renoncer();
    else if (this.occupant) void this.installer();
  }

  private liquider({ fonderie, atelier }: Equipement): void {
    this.equipement = null;
    this.monte = null;
    fonderie.toile.remove();
    atelier.fermer();
    fonderie.fermer();
  }
}
