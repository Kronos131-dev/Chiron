export type AuRetour = () => void;

interface EntreeHistorique {
  readonly index: number;
  readonly sameDocument: boolean;
}

interface HistoriqueLisible {
  readonly currentEntry: EntreeHistorique | null;
  entries(): EntreeHistorique[];
}

const UN_ECRAN = 1;

let dernier: () => AuRetour | undefined = () => undefined;
let rangGarde: number | null = null;
let enRetablissement = false;

// WHY: Safari ne connaît cet historique lisible que depuis iOS 26.2. Sans lui, on ne sait ni si
// l'écran précédent est encore Chiron, ni de combien d'écrans le navigateur a reculé.
function historique(): HistoriqueLisible | undefined {
  return (window as { navigation?: HistoriqueLisible }).navigation;
}

function rangCourant(): number | null {
  return historique()?.currentEntry?.index ?? null;
}

function unEcranPrecede(): boolean {
  const rang = rangCourant();
  if (rang === null) return history.length > 1;
  return historique()!.entries()[rang - 1]?.sameDocument ?? false;
}

function ecartARattraper(): number {
  const rang = rangCourant();
  return rang === null || rangGarde === null ? UN_ECRAN : rangGarde - rang || UN_ECRAN;
}

// WHY: un navigateur prévient quand il a déjà changé d'écran, et rien ne permet de refuser. On
// revient donc aussitôt sur l'écran quitté, sans que le routeur voie passer ni l'aller ni le retour,
// puis on ferme ce qui était ouvert dessus.
function auChangementDEcran(evenement: PopStateEvent): void {
  const gestionnaire = dernier();
  if (enRetablissement) {
    enRetablissement = false;
    evenement.stopImmediatePropagation();
    gestionnaire?.();
    return;
  }
  if (!gestionnaire) return;
  evenement.stopImmediatePropagation();
  enRetablissement = true;
  history.go(ecartARattraper());
}

// WHY: Chrome appelle ces écouteurs dans l'ordre où ils ont été posés, sans égard pour « capture ».
// Posé après celui du routeur d'Angular, celui-ci arriverait trop tard : l'écran aurait déjà changé.
export function surveillerLeRetour(): void {
  window.addEventListener('popstate', auChangementDEcran);
}

// WHY: sur le premier écran, reculer quitte le site sans prévenir la page. Une copie de cet écran
// posée devant lui donne au retour un endroit où aller.
export function garderLEcranAuRetour(dernierGestionnaire: () => AuRetour | undefined): void {
  dernier = dernierGestionnaire;
  if (!unEcranPrecede()) history.pushState(history.state, '');
  rangGarde = rangCourant();
}
