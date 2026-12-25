import { Injectable } from '@angular/core';
import { Chaleurs } from '../../../shared/statue';
import { horsDefilement } from '../../../util/defilement';
import { quandLaMemoirePresse } from '../../../util/memoire-graphique';
import { Atelier } from './atelier';
import { Fonderie } from './fonderie';
import { Charge, Geste } from './geste';

const SURSIS_MS = 120_000;
const PERTES_TOLEREES = 2;

export interface Locataire {
  readonly hote: HTMLElement;
  recevoir(atelier: Atelier): void;
  ceder(): void;
  repeindre(redimensionnee: boolean): void;
  renoncer(): void;
}

export interface Equipement {
  fonderie: Fonderie;
  vivant: Atelier;
  chambre: Atelier;
}

// WHY: chaque écran ouvrait son propre moteur 3D. Un téléphone n'en supporte que quelques-uns à la fois,
// et Android ferme l'application quand la mémoire déborde. Une seule toile passe donc d'écran en écran :
// le dernier arrivé la prend, celui d'avant la retrouve quand il s'en va.
@Injectable({ providedIn: 'root' })
export class Plateau {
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

  async photographier(
    geste: Geste,
    charge: Charge,
    chaleurs: Chaleurs,
    cote: number,
  ): Promise<ImageData> {
    const { fonderie, chambre } = await this.equiper();
    const { rendu, toile } = fonderie;
    chambre.composerLaPhoto(geste, charge, chaleurs, cote);
    await chambre.compiler();
    await horsDefilement();
    const tropPetite = Math.min(toile.width, toile.height) < cote;
    if (tropPetite) {
      rendu.setPixelRatio(1);
      rendu.setSize(cote, cote, false);
    }
    chambre.photographier(cote);
    const photo = fonderie.relever(cote);
    this.occupant?.repeindre(tropPetite);
    this.compterLeSursis();
    return photo;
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
      const { fonderie, vivant } = await this.equiper();
      if (occupant !== this.occupant) return;
      if (fonderie.toile.parentElement !== occupant.hote) occupant.hote.append(fonderie.toile);
      occupant.recevoir(vivant);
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
    const fonderie = await Fonderie.ouvrir();
    fonderie.toile.className = 'block size-full';
    await horsDefilement();
    const vivant = new Atelier(fonderie);
    const chambre = new Atelier(fonderie);
    await horsDefilement();
    vivant.eleverLeSanctuaire();
    return { fonderie, vivant, chambre };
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

  private liquider({ fonderie, vivant, chambre }: Equipement): void {
    this.equipement = null;
    this.monte = null;
    fonderie.toile.remove();
    vivant.fermer();
    chambre.fermer();
    fonderie.fermer();
  }
}
