import { inject } from '@angular/core';
import { ResolveFn, Routes } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { authGuard } from './security/auth.guard';
import { brouillonGuard } from './security/brouillon.guard';
import { pasEncoreInstalleeGuard } from './security/ecran-accueil.guard';
import { I18nService } from './service/i18n.service';

function titre(cle: string): ResolveFn<string> {
  return () => `${inject(I18nService).t(cle)} | Chiron`;
}

const graphiques = [provideCharts(withDefaultRegisterables())];

const session = () => import('./components/session/session').then((m) => m.Session);
const profil = () => import('./components/profile/profile').then((m) => m.Profile);
const tresor = () => import('./components/tresor/tresor').then((m) => m.Tresor);
const editeur = () =>
  import('./components/programme-builder/programme-builder').then((m) => m.ProgrammeBuilder);
const assistant = () =>
  import('./components/export-assistant/export-assistant').then((m) => m.ExportAssistant);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: titre('nav.aujourdhui'),
    loadComponent: () => import('./components/aujourdhui/aujourdhui').then((m) => m.Aujourdhui),
    canActivate: [authGuard],
  },
  {
    path: 'login',
    title: titre('login.title.login'),
    loadComponent: () => import('./components/login/login').then((m) => m.Login),
  },
  {
    path: 'connexion-google',
    title: titre('login.title.login'),
    loadComponent: () =>
      import('./components/connexion-google/connexion-google').then((m) => m.ConnexionGoogle),
  },
  {
    path: 'reset-password',
    title: titre('reset.title'),
    loadComponent: () =>
      import('./components/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'ios',
    title: titre('ios.titre'),
    loadComponent: () =>
      import('./components/installer-ios/installer-ios').then((m) => m.InstallerIos),
    canActivate: [pasEncoreInstalleeGuard],
  },
  {
    path: 'onboarding',
    title: titre('onboarding.titre.1'),
    loadComponent: () =>
      import('./components/onboarding/onboarding').then((m) => m.OnboardingComponent),
    canActivate: [authGuard],
  },
  {
    path: 'chat',
    title: titre('nav.coach'),
    loadComponent: () => import('./components/chat/chat').then((m) => m.Chat),
    canActivate: [authGuard],
  },
  {
    path: 'nutrition',
    title: titre('nav.bilan'),
    loadComponent: () => import('./components/nutrition/nutrition').then((m) => m.Nutrition),
    canActivate: [authGuard],
  },
  {
    path: 'nutrition/objectifs',
    title: titre('nav.objectifs'),
    loadComponent: () =>
      import('./components/nutrition/objectifs/objectifs').then((m) => m.ObjectifsNutrition),
    canActivate: [authGuard],
  },
  {
    path: 'nutrition/semaine',
    title: titre('nav.semaineType'),
    loadComponent: () =>
      import('./components/nutrition/semaine/semaine').then((m) => m.SemaineType),
    canActivate: [authGuard],
  },
  {
    path: 'nutrition/repas',
    title: titre('nav.repas'),
    loadComponent: () => import('./components/nutrition/repas/repas').then((m) => m.Repas),
    canActivate: [authGuard],
  },
  { path: 'nutrition/recettes', redirectTo: 'nutrition/repas' },
  {
    path: 'journal',
    title: titre('nav.journal'),
    loadComponent: () => import('./components/journal/journal').then((m) => m.Journal),
    canActivate: [authGuard],
  },
  {
    path: 'bilan',
    title: titre('bilan.titre'),
    loadComponent: () => import('./components/bilan/bilan').then((m) => m.Bilan),
    canActivate: [authGuard],
  },
  {
    path: 'programme',
    title: titre('nav.programmes'),
    loadComponent: () => import('./components/programme/programme').then((m) => m.Programme),
    canActivate: [authGuard],
  },
  {
    path: 'programme/new',
    title: titre('builder.newTitle'),
    loadComponent: editeur,
    canActivate: [authGuard],
    canDeactivate: [brouillonGuard],
  },
  {
    path: 'programme/:id/edit',
    title: titre('builder.editTitle'),
    loadComponent: editeur,
    canActivate: [authGuard],
    canDeactivate: [brouillonGuard],
  },
  {
    path: 'session',
    title: titre('session.title'),
    loadComponent: session,
    canActivate: [authGuard],
  },
  {
    path: 'session/:id',
    title: titre('session.title'),
    loadComponent: session,
    canActivate: [authGuard],
    canDeactivate: [brouillonGuard],
  },
  {
    path: 'session/:id/wod/:exoId',
    title: titre('wod.title'),
    loadComponent: () => import('./components/wod/wod').then((m) => m.Wod),
    canActivate: [authGuard],
  },
  {
    path: 'session/:id/course/:exoId',
    title: titre('course.title'),
    loadComponent: () => import('./components/course/course').then((m) => m.Course),
    canActivate: [authGuard],
  },
  {
    path: 'bibliotheque',
    title: titre('nav.exercices'),
    loadComponent: () =>
      import('./components/bibliotheque/bibliotheque').then((m) => m.Bibliotheque),
    canActivate: [authGuard],
  },
  {
    path: 'exercice/:id',
    title: titre('nav.exercices'),
    loadComponent: () =>
      import('./components/exercice-detail/exercice-detail').then((m) => m.ExerciceDetailComponent),
    canActivate: [authGuard],
  },
  {
    path: 'statistics',
    title: titre('nav.statistiques'),
    loadComponent: () => import('./components/statistics/statistics').then((m) => m.Statistics),
    canActivate: [authGuard],
    providers: graphiques,
  },
  {
    path: 'tresor',
    title: titre('nav.rangs'),
    loadComponent: tresor,
    canActivate: [authGuard],
  },
  {
    path: 'tresor/:id',
    title: titre('nav.rangs'),
    loadComponent: tresor,
    canActivate: [authGuard],
  },
  {
    path: 'fitbit',
    title: titre('nav.sante'),
    loadComponent: () => import('./components/sante/sante').then((m) => m.Sante),
    canActivate: [authGuard],
  },
  {
    path: 'agora',
    title: titre('nav.agora'),
    loadComponent: () => import('./components/agora/agora').then((m) => m.Agora),
    canActivate: [authGuard],
  },
  {
    path: 'profile',
    title: titre('profile.title'),
    loadComponent: profil,
    canActivate: [authGuard],
  },
  {
    path: 'profile/:id',
    title: titre('profile.title'),
    loadComponent: profil,
    canActivate: [authGuard],
  },
  {
    path: 'settings',
    title: titre('settings.title'),
    loadComponent: () => import('./components/settings/settings').then((m) => m.Settings),
    canActivate: [authGuard],
  },
  {
    path: 'salles',
    title: titre('salles.titre'),
    loadComponent: () => import('./components/salles/salles').then((m) => m.Salles),
    canActivate: [authGuard],
  },
  {
    path: 'salles/:id',
    title: titre('salles.titre'),
    loadComponent: () => import('./components/salles/une-salle/une-salle').then((m) => m.UneSalle),
    canActivate: [authGuard],
  },
  {
    path: 'assistants',
    title: titre('assistants.titre'),
    loadComponent: () => import('./components/assistants/assistants').then((m) => m.Assistants),
    canActivate: [authGuard],
  },
  {
    path: 'autoriser',
    title: titre('autoriser.titre'),
    loadComponent: () => import('./components/autoriser/autoriser').then((m) => m.Autoriser),
    canActivate: [authGuard],
  },
  {
    path: 'exports',
    title: titre('header.exports'),
    loadComponent: () => import('./components/exports/exports').then((m) => m.Exports),
    canActivate: [authGuard],
  },
  {
    path: 'exports/new',
    title: titre('header.exports'),
    loadComponent: assistant,
    canActivate: [authGuard],
  },
  {
    path: 'exports/:id/edit',
    title: titre('header.exports'),
    loadComponent: assistant,
    canActivate: [authGuard],
  },
  // WHY: instruments de mesure pour valider le GPS écran éteint et le rendu des tracés sur un vrai
  // téléphone. Ils ne sont liés depuis aucun écran.
  {
    path: 'labo-gps',
    loadComponent: () => import('./components/labo-gps/labo-gps').then((m) => m.LaboGps),
    canActivate: [authGuard],
  },
  {
    path: 'labo-carte',
    loadComponent: () => import('./components/labo-carte/labo-carte').then((m) => m.LaboCarte),
    canActivate: [authGuard],
  },
  { path: '**', redirectTo: '' },
];
