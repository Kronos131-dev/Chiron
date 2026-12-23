const PART_QUI_FERME = 0.25;
const VITESSE_QUI_FERME = 0.4;
const SEUIL_DU_GESTE_PX = 6;
const MEMOIRE_DE_VITESSE_MS = 100;
const RETOUR = { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };

interface Releve {
  x: number;
  y: number;
  ms: number;
}

export interface Feuillet {
  panneau: HTMLElement;
  poignee: HTMLElement;
  contenu: HTMLElement;
  voile: HTMLElement | null;
  fermer: () => void;
}

const GESTES_RESERVES = '.cdk-drag-handle, input[type="range"], [data-sans-glissement]';

function peutEncoreRemonter(cible: EventTarget | null, limite: HTMLElement): boolean {
  let element = cible instanceof Element ? cible : null;
  while (element && limite.contains(element)) {
    if (element.scrollTop > 0) return true;
    element = element.parentElement;
  }
  return false;
}

export function doitFermer(distance: number, hauteur: number, vitesse: number): boolean {
  if (distance <= 0) return false;
  return vitesse > VITESSE_QUI_FERME || distance > hauteur * PART_QUI_FERME;
}

// WHY: au-delà de sa butée, la feuille suit de moins en moins. Un arrêt net se lit comme un bug.
export function amortir(ecart: number): number {
  return ecart >= 0 ? ecart : -8 * Math.log1p(-ecart / 8);
}

export function vitesseDe(releves: Releve[]): number {
  const dernier = releves.at(-1);
  const premier = releves.find(({ ms }) => dernier && dernier.ms - ms <= MEMOIRE_DE_VITESSE_MS);
  if (!dernier || !premier || dernier.ms === premier.ms) return 0;
  return (dernier.y - premier.y) / (dernier.ms - premier.ms);
}

// WHY: le doigt déplace la feuille sans passer par l'état du composant. Chaque image compte, et un
// cycle de détection de changement par image se sent sur un téléphone modeste.
export function tirerPourFermer(feuillet: Feuillet): () => void {
  const { panneau, poignee, contenu, voile, fermer } = feuillet;
  const abandon = new AbortController();
  let releves: Releve[] = [];
  let depart: Releve | null = null;
  let depuisLeContenu = false;
  let enCours = false;

  const placer = (ecart: number) => {
    panneau.style.transform = `translateY(${amortir(ecart)}px)`;
    if (!voile) return;
    voile.style.transition = 'none';
    voile.style.opacity = String(1 - Math.max(0, ecart) / panneau.offsetHeight);
  };

  const revenir = () => {
    const transform = panneau.style.transform;
    panneau.style.transform = '';
    panneau.animate?.([{ transform }, { transform: 'none' }], RETOUR);
    if (!voile) return;
    voile.style.transition = '';
    voile.style.opacity = '';
  };

  const commencer = (evenement: TouchEvent) => {
    enCours = false;
    depart = null;
    const cible = evenement.target;
    if (evenement.touches.length !== 1) return;
    if (cible instanceof Element && cible.closest(GESTES_RESERVES)) return;
    const { clientX: x, clientY: y } = evenement.touches[0];
    depart = { x, y, ms: evenement.timeStamp };
    releves = [depart];
    depuisLeContenu = contenu.contains(cible as Node);
  };

  const suivre = (evenement: TouchEvent) => {
    if (!depart) return;
    const { clientX: x, clientY: y } = evenement.touches[0];
    const ecart = y - depart.y;
    const deCote = Math.abs(x - depart.x);
    if (!enCours) {
      if (Math.max(deCote, Math.abs(ecart)) < SEUIL_DU_GESTE_PX) return;
      const defileEncore =
        depuisLeContenu && (ecart < 0 || peutEncoreRemonter(evenement.target, contenu));
      if (deCote > Math.abs(ecart) || defileEncore || !evenement.cancelable) {
        depart = null;
        return;
      }
      enCours = true;
    }
    evenement.preventDefault();
    releves.push({ x, y, ms: evenement.timeStamp });
    placer(ecart);
  };

  const relacher = () => {
    if (!depart || !enCours) return;
    const distance = releves.at(-1)!.y - depart.y;
    depart = null;
    enCours = false;
    if (doitFermer(distance, panneau.offsetHeight, vitesseDe(releves))) fermer();
    else revenir();
  };

  const annuler = () => {
    if (enCours) revenir();
    depart = null;
    enCours = false;
  };

  const { signal } = abandon;
  for (const zone of [poignee, contenu]) {
    zone.addEventListener('touchstart', commencer, { passive: true, signal });
    zone.addEventListener('touchmove', suivre, { passive: false, signal });
    zone.addEventListener('touchend', relacher, { signal });
    zone.addEventListener('touchcancel', annuler, { signal });
  }
  return () => abandon.abort();
}
