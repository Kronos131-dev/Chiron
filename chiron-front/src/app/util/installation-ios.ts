export type Appareil = 'iphone' | 'ipad' | 'android' | 'ordinateur';
export type Situation = 'iphone' | 'ipad' | 'horsSafari' | 'android' | 'ordinateur';
export type PremierBouton = 'partager' | 'points' | 'lignes';

const IPHONE = /iPhone|iPod/;
const VERSION_DE_SAFARI = /Version\/(\d+)\S* .*Safari\//;

// WHY: ces applications gardent « Version/ » et « Safari/ » dans leur signature. Les autres
// navigateurs et les pages ouvertes dans Instagram ou Facebook n'ont pas « Version/ ».
const SOUS_LES_TRAITS_DE_SAFARI = /OPT\/|DuckDuckGo|Ddg\/|YaBrowser|Snapchat/;

// WHY: un iPad se présente comme un Mac. Seul l'écran tactile l'en distingue : aucun Mac n'en a.
function estUnIpad(signature: string, pointsTactiles: number): boolean {
  return /iPad/.test(signature) || (/Macintosh/.test(signature) && pointsTactiles > 1);
}

function estSafari(signature: string): boolean {
  return VERSION_DE_SAFARI.test(signature) && !SOUS_LES_TRAITS_DE_SAFARI.test(signature);
}

export function appareilPour(signature: string, pointsTactiles: number): Appareil {
  if (IPHONE.test(signature)) return 'iphone';
  if (estUnIpad(signature, pointsTactiles)) return 'ipad';
  return /Android/.test(signature) ? 'android' : 'ordinateur';
}

export function situationPour(signature: string, pointsTactiles: number): Situation {
  const appareil = appareilPour(signature, pointsTactiles);
  const chezApple = appareil === 'iphone' || appareil === 'ipad';
  return chezApple && !estSafari(signature) ? 'horsSafari' : appareil;
}

// WHY: Apple déplace le partage à chaque version : bouton au milieu de la barre jusqu'à iOS 18, menu
// ••• à droite sur iOS 26, menu ≡ à gauche de l'adresse sur iOS 27. Depuis iOS 26 la signature
// annonce toujours « iPhone OS 18 » ; seul le numéro de Safari dit la vérité.
export function premierBoutonPour(signature: string): PremierBouton {
  const version = Number(VERSION_DE_SAFARI.exec(signature)?.[1] ?? 0);
  if (version >= 27) return 'lignes';
  return version === 26 ? 'points' : 'partager';
}

export function estSurLEcranDAccueil(): boolean {
  const { standalone } = navigator as Navigator & { standalone?: boolean };
  return standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
}
