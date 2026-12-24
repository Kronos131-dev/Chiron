import { DialogRef } from '@angular/cdk/dialog';

const SORTIE_MS = 240;
const SORTIE = { duration: SORTIE_MS, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' };
const PETIT_ECRAN = '(max-width: 39.99rem)';
const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';

function partir(hote: HTMLElement, panneau: HTMLElement, voile: HTMLElement | null): void {
  const depart = panneau.style.transform || 'none';
  const arrivee = matchMedia(PETIT_ECRAN).matches ? 'translateY(100%)' : 'scale(0.97)';
  const opacite = matchMedia(PETIT_ECRAN).matches ? 1 : 0;
  const options = SORTIE as KeyframeAnimationOptions;

  voile?.animate([{ opacity: getComputedStyle(voile).opacity }, { opacity: 0 }], options);
  panneau
    .animate(
      [
        { transform: depart, opacity: 1 },
        { transform: arrivee, opacity: opacite },
      ],
      options,
    )
    .finished.finally(() => hote.remove());
}

// WHY: le CDK retire la feuille du document à l'instant où elle se ferme, et la suite (enregistrer,
// rendre le focus) en dépend. Plutôt que de retarder tout le monde, on ferme pour de vrai tout de
// suite et on rejoue le départ sur les éléments devenus inertes.
export function animerLaSortie<R, C>(reference: DialogRef<R, C>): void {
  const fermer = reference.close.bind(reference);
  reference.close = (resultat, options) => {
    const {
      hostElement: hote,
      overlayElement: panneau,
      backdropElement: voile,
    } = reference.overlayRef;
    const racine = hote?.parentElement;
    const [allure, placement] = [hote?.className ?? '', hote?.style.cssText ?? ''];
    const cadre = panneau?.querySelector('.cdk-dialog-container');
    const contenu = [...(cadre?.childNodes ?? [])];
    fermer(resultat, options);
    const immobile =
      !racine ||
      !cadre ||
      !panneau.animate ||
      hote.isConnected ||
      matchMedia(ANIMATIONS_REDUITES).matches;
    if (immobile) return;

    // WHY: en se retirant, le CDK efface aussi le placement de l'hôte. Sans lui la feuille repartirait
    // du haut de l'écran.
    hote.className = allure;
    hote.style.cssText = placement;
    hote.inert = true;
    hote.style.pointerEvents = 'none';
    panneau.style.pointerEvents = 'none';
    cadre.replaceChildren(...contenu);
    panneau.replaceChildren(cadre);
    hote.replaceChildren(...(voile ? [voile] : []), panneau);
    racine.append(hote);
    if (hote.hasAttribute('popover')) hote.showPopover?.();
    partir(hote, panneau, voile);
  };
}

const FONDU = { duration: 180, easing: 'ease-out', fill: 'forwards' };

export function estomperLaSortie<R, C>(reference: DialogRef<R, C>): void {
  const fermer = reference.close.bind(reference);
  reference.close = (resultat, options) => {
    const panneau = reference.overlayRef.overlayElement;
    if (!panneau.animate || matchMedia(ANIMATIONS_REDUITES).matches) {
      return fermer(resultat, options);
    }
    panneau.style.pointerEvents = 'none';
    panneau
      .animate([{ opacity: 1 }, { opacity: 0 }], FONDU as KeyframeAnimationOptions)
      .finished.finally(() => fermer(resultat, options));
  };
}
