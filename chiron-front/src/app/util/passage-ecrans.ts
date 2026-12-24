import { inject } from '@angular/core';
import { Router, ViewTransitionInfo } from '@angular/router';
import { NavigationService } from '../service/navigation.service';
import {
  ONGLETS_NAV,
  cheminSeul,
  estImmersif,
  indexDeLOnglet,
  sectionsDe,
} from '../shared/navigation';

type Marque = Passage | 'section';
export type Passage = 'suivant' | 'precedent' | 'avance' | 'retour' | 'immersion' | 'emersion';

const FICHE_EXERCICE = /^\/exercice\/(\d+)$/;
const PHOTO_PARTAGEE = 'photo-exercice';

function rangDansLOnglet(url: string): number {
  return sectionsDe(url).findIndex(({ chemin }) => chemin === cheminSeul(url));
}

function selonLeRang(depuis: number, vers: number): Passage | null {
  if (depuis === vers) return null;
  return vers > depuis ? 'suivant' : 'precedent';
}

export function passageEntre(depuis: string, vers: string, enArriere: boolean): Passage | null {
  if (cheminSeul(depuis) === cheminSeul(vers)) return null;
  if (estImmersif(vers) !== estImmersif(depuis)) {
    return estImmersif(vers) ? 'immersion' : 'emersion';
  }

  const rangs = [rangDansLOnglet(depuis), rangDansLOnglet(vers)];
  const onglets = [indexDeLOnglet(depuis), indexDeLOnglet(vers)];
  const entreRacines = [depuis, vers].every((url) => estUneRacine(url));
  if (entreRacines && onglets[0] !== onglets[1]) return selonLeRang(onglets[0], onglets[1]);
  if (entreRacines && rangs.every((rang) => rang >= 0)) return selonLeRang(rangs[0], rangs[1]);

  const remonte = cheminSeul(depuis).startsWith(cheminSeul(vers));
  return enArriere || remonte ? 'retour' : 'avance';
}

function sontDuMemeOnglet(depuis: string, vers: string): boolean {
  return (
    rangDansLOnglet(depuis) >= 0 &&
    rangDansLOnglet(vers) >= 0 &&
    indexDeLOnglet(depuis) === indexDeLOnglet(vers)
  );
}

function estUneRacine(url: string): boolean {
  return rangDansLOnglet(url) >= 0 || ONGLETS_NAV.some(({ chemin }) => chemin === cheminSeul(url));
}

export function exerciceDeLaFiche(url: string): string | null {
  return FICHE_EXERCICE.exec(cheminSeul(url))?.[1] ?? null;
}

// WHY: un nom de transition doit être unique dans la page, sans quoi le navigateur l'abandonne en
// entier. Seule la vignette touchée le porte, le temps du passage.
function nommerLaVignette(exercice: string): void {
  const vignettes = document.querySelectorAll<HTMLElement>(`[data-exercice="${exercice}"]`);
  const visible = [...vignettes].find((vignette) => {
    const { top, bottom } = vignette.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  });
  if (visible) visible.style.viewTransitionName = PHOTO_PARTAGEE;
}

export function animerLePassage({ transition }: ViewTransitionInfo): void {
  const navigation = inject(Router).currentNavigation();
  const ecran = inject(NavigationService);
  const depuis = ecran.url();
  const vers = navigation?.finalUrl?.toString();
  if (!navigation || !vers) return;
  if (cheminSeul(depuis) === cheminSeul(vers)) {
    transition.skipTransition();
    return;
  }

  const passage = passageEntre(depuis, vers, navigation.trigger === 'popstate');
  if (passage && 'types' in transition) {
    const marques = transition.types as Set<Marque>;
    marques.add(passage);
    if (sontDuMemeOnglet(depuis, vers)) marques.add('section');
  }

  const [quittee, ouverte] = [exerciceDeLaFiche(depuis), exerciceDeLaFiche(vers)];
  if (ouverte && !quittee) nommerLaVignette(ouverte);
  if (quittee && !ouverte) {
    ecran.ficheQuittee.set(Number(quittee));
    transition.finished.finally(() => ecran.ficheQuittee.set(null));
  }
}
