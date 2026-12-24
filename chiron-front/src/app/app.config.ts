import {
  ApplicationConfig,
  LOCALE_ID,
  isDevMode,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEn from '@angular/common/locales/en';
import localeFr from '@angular/common/locales/fr';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { Capacitor } from '@capacitor/core';
import { routes } from './app.routes';
import { authInterceptor } from './security/auth.interceptor';
import { memoireInterceptor } from './service/memoire.interceptor';
import { reprendreLaPagePerdue } from './util/morceau-perdu';
import { animerLePassage } from './util/passage-ecrans';

registerLocaleData(localeFr);
registerLocaleData(localeEn);

// WHY: Angular fige la locale des dates et des nombres au démarrage. Le texte change de langue à
// chaud, les formats suivent au chargement d'après.
const langue = localStorage.getItem('chiron_lang') ?? 'fr';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: langue === 'en' ? 'en-US' : 'fr-FR' },
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withComponentInputBinding(),
      withNavigationErrorHandler((erreur) => reprendreLaPagePerdue(erreur)),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: animerLePassage,
      }),
    ),
    provideHttpClient(withInterceptors([memoireInterceptor, authInterceptor])),
    // WHY: dans l'app native les fichiers sont déjà locaux, et PwaUpdateService y bouclerait sur
    // des rechargements.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !Capacitor.isNativePlatform(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
