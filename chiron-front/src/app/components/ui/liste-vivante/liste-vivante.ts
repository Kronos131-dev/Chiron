import { Directive, ElementRef, OnDestroy, afterNextRender } from '@angular/core';

const DEPLACEMENT_MIN_PX = 1;
const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';

interface Place {
  gauche: number;
  haut: number;
}

function enCoursDeGlisserDeposer(liste: HTMLElement): boolean {
  return liste.classList.contains('cdk-drop-list-dragging');
}

// WHY: la position se mesure dans la liste et non à l'écran. Un défilement ou une transition de
// page déplace tout le monde d'un bloc, et ne doit animer personne.
@Directive({ selector: '[appListeVivante]' })
export class ListeVivante implements OnDestroy {
  private readonly liste: HTMLElement;
  private places = new Map<HTMLElement, Place>();
  private guetteur: MutationObserver | null = null;
  private tailles: ResizeObserver | null = null;

  constructor({ nativeElement }: ElementRef<HTMLElement>) {
    this.liste = nativeElement;
    afterNextRender(() => {
      this.places = this.relever();
      this.guetteur = new MutationObserver(() => this.accompagner());
      this.guetteur.observe(this.liste, { childList: true, subtree: true });
      if (typeof ResizeObserver === 'undefined') return;
      this.tailles = new ResizeObserver(() => (this.places = this.relever()));
      this.tailles.observe(this.liste);
    });
  }

  ngOnDestroy(): void {
    this.guetteur?.disconnect();
    this.tailles?.disconnect();
  }

  private relever(): Map<HTMLElement, Place> {
    const enfants = [...this.liste.children] as HTMLElement[];
    return new Map(
      enfants.map((enfant) => [enfant, { gauche: enfant.offsetLeft, haut: enfant.offsetTop }]),
    );
  }

  private accompagner(): void {
    const avant = this.places;
    this.places = this.relever();
    if (enCoursDeGlisserDeposer(this.liste) || matchMedia?.(ANIMATIONS_REDUITES).matches) return;

    const style = getComputedStyle(this.liste);
    const options = {
      duration: parseFloat(style.getPropertyValue('--duree-nette')) || 260,
      easing: style.getPropertyValue('--ease-ressort') || 'ease-out',
    };
    for (const [enfant, place] of this.places) {
      const ancienne = avant.get(enfant);
      if (!ancienne) continue;
      const [x, y] = [ancienne.gauche - place.gauche, ancienne.haut - place.haut];
      if (Math.max(Math.abs(x), Math.abs(y)) < DEPLACEMENT_MIN_PX) continue;
      enfant.animate?.([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
        ...options,
        composite: 'add',
      });
    }
  }
}
