import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { estSurLEcranDAccueil } from '../util/installation-ios';

// WHY: selon la version d'iOS, l'icône rouvre l'adresse de la page d'où elle a été posée. Sans cette
// garde, l'athlète qui vient d'installer Chiron retomberait à chaque fois sur le mode d'emploi.
export const pasEncoreInstalleeGuard: CanActivateFn = () =>
  !estSurLEcranDAccueil() || inject(Router).createUrlTree(['/']);
