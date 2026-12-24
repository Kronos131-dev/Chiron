import { Injectable } from '@angular/core';
import type { ExerciceAPhotographier, Studio } from '../components/ui/achille/studio';

const FERMETURE_MS = 6000;
const PREFIXE_DES_ALBUMS = 'achille-';

// WHY: le nom haché de ce module change dès qu'un geste, une lumière ou un nuanceur change dans les
// modules qu'il charge. Les photos d'une version précédente deviennent donc introuvables d'elles-mêmes.
const ALBUM = PREFIXE_DES_ALBUMS + (import.meta.url.split('/').at(-1) ?? '');

interface Commande {
  exercice: ExerciceAPhotographier;
  cote: number;
  livrer: (photo: Blob | null) => void;
}

const imageSuivante = () => new Promise((suite) => setTimeout(suite));

@Injectable({ providedIn: 'root' })
export class PhotographeService {
  private readonly tirages = new Map<string, Promise<string | null>>();
  private readonly commandes: Commande[] = [];
  private album: Promise<Cache | null> | null = null;
  private studio: Studio | null = null;
  private auTravail = false;
  private enPanne = typeof WebGL2RenderingContext === 'undefined';
  private fermeture: ReturnType<typeof setTimeout> | undefined;

  photo(exercice: ExerciceAPhotographier, cote: number): Promise<string | null> {
    const adresse = `/${encodeURIComponent(`${exercice.nomEn}-${exercice.typeEquipement}`)}/${cote}`;
    const connu = this.tirages.get(adresse);
    if (connu) return connu;
    const tirage = this.tirer(adresse, exercice, cote).then(
      (photo) => photo && URL.createObjectURL(photo),
      () => null,
    );
    this.tirages.set(adresse, tirage);
    return tirage;
  }

  private async tirer(
    adresse: string,
    exercice: ExerciceAPhotographier,
    cote: number,
  ): Promise<Blob | null> {
    this.album ??= this.ouvrirLAlbum();
    const album = await this.album;
    const rangee = await album?.match(adresse);
    if (rangee) return rangee.blob();
    const photo = await new Promise<Blob | null>((livrer) => {
      this.commandes.push({ exercice, cote, livrer });
      void this.developper();
    });
    if (photo) await album?.put(adresse, new Response(photo)).catch(() => undefined);
    return photo;
  }

  private async ouvrirLAlbum(): Promise<Cache | null> {
    if (!('caches' in window)) return null;
    try {
      const anciens = (await caches.keys()).filter(
        (nom) => nom.startsWith(PREFIXE_DES_ALBUMS) && nom !== ALBUM,
      );
      await Promise.all(anciens.map((nom) => caches.delete(nom)));
      return await caches.open(ALBUM);
    } catch {
      return null;
    }
  }

  private async developper(): Promise<void> {
    if (this.auTravail) return;
    this.auTravail = true;
    clearTimeout(this.fermeture);
    let commande: Commande | undefined;
    while ((commande = this.commandes.pop())) {
      await imageSuivante();
      commande.livrer(await this.photographier(commande));
    }
    this.auTravail = false;
    this.fermeture = setTimeout(() => this.rangerLeStudio(), FERMETURE_MS);
  }

  private async photographier({ exercice, cote }: Commande): Promise<Blob | null> {
    if (this.enPanne) return null;
    try {
      if (!this.studio) {
        const { Studio } = await import('../components/ui/achille/studio');
        this.studio = new Studio();
      }
      return await this.studio.photographier(exercice, cote);
    } catch {
      this.enPanne = true;
      this.rangerLeStudio();
      return null;
    }
  }

  private rangerLeStudio(): void {
    this.studio?.fermer();
    this.studio = null;
  }
}
