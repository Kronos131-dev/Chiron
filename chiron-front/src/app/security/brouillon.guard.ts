import { CanDeactivateFn } from '@angular/router';

export interface GardeUnBrouillon {
  peutQuitter(): boolean | Promise<boolean>;
}

export const brouillonGuard: CanDeactivateFn<GardeUnBrouillon> = (ecran) => ecran.peutQuitter();
