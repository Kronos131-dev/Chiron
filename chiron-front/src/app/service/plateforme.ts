import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AuRetour, garderLEcranAuRetour } from '../util/retour-navigateur';
import type { Arret } from './arrets.service';

interface ChironCoquillePlugin {
  prete(): Promise<void>;
  dernierArret(): Promise<Partial<Arret>>;
  oublierLArret(): Promise<void>;
}

const ECRAN_TACTILE = '(pointer: coarse)';

export const ChironCoquille = registerPlugin<ChironCoquillePlugin>('ChironCoquille');

export function estNatif(): boolean {
  return Capacitor.isNativePlatform();
}

// WHY: sur Android, un champ de fichier n'ouvre l'appareil photo que s'il est marqué capture, et il
// perd alors la galerie. C'est vrai de la WebView comme de Chrome depuis Android 14 : un téléphone a
// donc besoin de deux champs, sur le site aussi. Un ordinateur n'a qu'un explorateur de fichiers.
export function aUnAppareilPhoto(): boolean {
  return estNatif() || !!window.matchMedia?.(ECRAN_TACTILE).matches;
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

interface ChironConnexionPlugin {
  ouvrir(options: { url: string }): Promise<void>;
}

const ChironConnexion = registerPlugin<ChironConnexionPlugin>('ChironConnexion');

export function ouvrirLaConnexion(url: string): void {
  if (!estNatif()) {
    ouvrirALExterieur(url);
    return;
  }
  ChironConnexion.ouvrir({ url }).catch(() => ouvrirALExterieur(url));
}

export function ouvrirDansUnOnglet(url: string): void {
  if (!estNatif()) {
    window.open(url, '_blank');
    return;
  }
  Browser.open({ url }).catch(() => {});
}

const retoursInterceptes: AuRetour[] = [];

// WHY: le retour d'Android, comme celui du navigateur, remonte l'historique sans demander l'avis de
// l'écran. Une saisie qui ne vit qu'en mémoire disparaissait donc sur un simple appui ; l'écran qui
// en tient une reçoit le retour à la place de l'historique.
export function intercepterRetour(gestionnaire: AuRetour): () => void {
  retoursInterceptes.push(gestionnaire);
  if (!estNatif()) garderLEcranAuRetour(() => retoursInterceptes.at(-1));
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
    const gestionnaire = retoursInterceptes.at(-1);
    if (gestionnaire) gestionnaire();
    else if (canGoBack) window.history.back();
    else quitter();
  }).catch(() => {});
}

export function leverLeRideau(): void {
  if (estNatif()) ChironCoquille.prete().catch(() => {});
}

export function quitterApplication(): void {
  App.exitApp().catch(() => {});
}
