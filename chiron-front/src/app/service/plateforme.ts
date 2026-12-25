import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export type RaisonDArret = 'crash' | 'natif' | 'memoire' | 'blocage' | 'page';

export interface Arret {
  raison: RaisonDArret;
  moment: number;
  detail: string;
}

interface ChironCoquillePlugin {
  prete(): Promise<void>;
  dernierArret(): Promise<Partial<Arret>>;
  oublierLArret(): Promise<void>;
}

const ChironCoquille = registerPlugin<ChironCoquillePlugin>('ChironCoquille');

export function estNatif(): boolean {
  return Capacitor.isNativePlatform();
}

// WHY: dans la WebView, un window.location.href vers Fitbit remplace l'application
// par un site dont on ne revient pas — il n'y a ni barre d'adresse ni bouton retour. Le
// navigateur système, lui, se referme sur Chiron.
export function ouvrirALExterieur(url: string): void {
  if (!estNatif()) {
    window.location.href = url;
    return;
  }
  Browser.open({ url }).catch(() => {
    window.location.href = url;
  });
}

export function ouvrirDansUnOnglet(url: string): void {
  if (!estNatif()) {
    window.open(url, '_blank');
    return;
  }
  Browser.open({ url }).catch(() => {});
}

const retoursInterceptes: (() => boolean)[] = [];

// WHY: le retour d'Android remonte l'historique sans demander l'avis de l'écran. Une saisie qui
// ne vit qu'en mémoire disparaissait donc sur un simple appui ; l'écran qui en tient une reçoit
// le retour en premier et répond true s'il l'a consommé.
export function intercepterRetourNatif(gestionnaire: () => boolean): () => void {
  retoursInterceptes.push(gestionnaire);
  return () => {
    const rang = retoursInterceptes.lastIndexOf(gestionnaire);
    if (rang >= 0) retoursInterceptes.splice(rang, 1);
  };
}

const ENTREES: Record<string, string> = {
  'chiron://nutrition': '/nutrition',
  'chiron://nutrition/ajout': '/nutrition/repas',
  'chiron://programme': '/programme',
  'chiron://journal': '/journal',
};

const RETOUR_GOOGLE = 'chiron://connexion-google?';

export function suivreLIcone(url: string | undefined, ouvrir: (chemin: string) => void): void {
  if (url?.startsWith(RETOUR_GOOGLE)) {
    Browser.close().catch(() => {});
    ouvrir(url.replace('chiron:/', ''));
    return;
  }
  const chemin = url ? ENTREES[url] : undefined;
  if (chemin) ouvrir(chemin);
}

// WHY: sans ce branchement le bouton retour d'Android ferme l'application depuis n'importe
// quel écran, au lieu de remonter d'une page.
export function preparerCoquilleNative(
  quitter: () => void,
  ouvrir: (chemin: string) => void,
): void {
  if (!estNatif()) return;

  StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});

  App.getLaunchUrl()
    .then((lancement) => suivreLIcone(lancement?.url, ouvrir))
    .catch(() => {});
  App.addListener('appUrlOpen', ({ url }) => suivreLIcone(url, ouvrir)).catch(() => {});

  App.addListener('backButton', ({ canGoBack }) => {
    if (retoursInterceptes.at(-1)?.()) return;
    if (canGoBack) window.history.back();
    else quitter();
  }).catch(() => {});
}

export function leverLeRideau(): void {
  if (estNatif()) ChironCoquille.prete().catch(() => {});
}

export async function dernierArret(): Promise<Arret | null> {
  if (!estNatif()) return null;
  const { raison, moment, detail } = await ChironCoquille.dernierArret().catch(
    (): Partial<Arret> => ({}),
  );
  return raison && moment ? { raison, moment, detail: detail ?? '' } : null;
}

export function oublierLArret(): void {
  if (estNatif()) ChironCoquille.oublierLArret().catch(() => {});
}

export function quitterApplication(): void {
  App.exitApp().catch(() => {});
}
