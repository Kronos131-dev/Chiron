export interface Glissement {
  detacher(): void;
}

const DISTANCE_MIN_PX = 70;
const RATIO_HORIZONTAL = 1.8;
const DUREE_MAX_MS = 700;
const BORD_IGNORE_PX = 28;

const PART_SUIVIE = 0.35;
const DEPART_DU_SUIVI_PX = 12;
const RETOUR = { duration: 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };

const BALISES_IGNOREES = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

// WHY: un glissement qui part du bord de l'écran appartient au geste de retour d'Android, et
// un glissement qui part d'un curseur ou d'une zone qui défile horizontalement appartient à
// cet élément. Les voler ferait changer de page pendant qu'on règle un volume.
function gesteRefuse(cible: EventTarget | null, x: number, largeur: number): boolean {
  if (x < BORD_IGNORE_PX || x > largeur - BORD_IGNORE_PX) return true;

  let element = cible instanceof Element ? cible : null;
  while (element) {
    if (BALISES_IGNOREES.has(element.tagName)) return true;
    if (element.hasAttribute('data-sans-glissement')) return true;
    if (element.scrollWidth > element.clientWidth + 1) {
      const debordement = getComputedStyle(element).overflowX;
      if (debordement === 'auto' || debordement === 'scroll') return true;
    }
    element = element.parentElement;
  }
  return false;
}

export function brancherGlissement(
  document: Document,
  changerDePage: (sens: 1 | -1) => void,
  peutChanger: (sens: 1 | -1) => boolean = () => true,
): Glissement {
  let departX = 0;
  let departY = 0;
  let departMs = 0;
  let valide = false;
  let page: HTMLElement | null = null;

  const reposer = () => {
    if (!page) return;
    const transform = page.style.transform;
    page.style.transform = '';
    if (transform) page.animate?.([{ transform }, { transform: 'none' }], RETOUR);
    page = null;
  };

  // WHY: la page suit le doigt d'un tiers de sa course. Elle montre qu'un geste est compris et vers
  // où il mène, sans promettre une page voisine qui n'est pas encore dessinée.
  const suivre = (evenement: TouchEvent) => {
    if (!valide) return;
    const doigt = evenement.touches[0];
    const ecartX = doigt.clientX - departX;
    const ecartY = doigt.clientY - departY;
    if (!page) {
      if (Math.max(Math.abs(ecartX), Math.abs(ecartY)) < DEPART_DU_SUIVI_PX) return;
      const horizontal = Math.abs(ecartX) > Math.abs(ecartY) * RATIO_HORIZONTAL;
      if (!horizontal || !peutChanger(ecartX < 0 ? 1 : -1)) {
        valide = false;
        return;
      }
      page = document.querySelector('main');
    }
    if (page) page.style.transform = `translateX(${ecartX * PART_SUIVIE}px)`;
  };

  const commencer = (evenement: TouchEvent) => {
    valide = false;
    if (evenement.touches.length !== 1) return;
    const doigt = evenement.touches[0];
    if (gesteRefuse(evenement.target, doigt.clientX, window.innerWidth)) return;
    departX = doigt.clientX;
    departY = doigt.clientY;
    departMs = Date.now();
    valide = true;
  };

  const sensDuGeste = (doigt: Touch): 1 | -1 | null => {
    const ecartX = doigt.clientX - departX;
    const ecartY = doigt.clientY - departY;
    if (Date.now() - departMs > DUREE_MAX_MS) return null;
    if (Math.abs(ecartX) < DISTANCE_MIN_PX) return null;
    if (Math.abs(ecartX) < Math.abs(ecartY) * RATIO_HORIZONTAL) return null;
    return ecartX < 0 ? 1 : -1;
  };

  const terminer = (evenement: TouchEvent) => {
    if (!valide) return;
    valide = false;
    const doigt = evenement.changedTouches[0];
    const sens = doigt ? sensDuGeste(doigt) : null;
    if (sens === null) {
      reposer();
      return;
    }
    page = null;
    changerDePage(sens);
  };

  const annuler = () => {
    valide = false;
    reposer();
  };

  document.addEventListener('touchstart', commencer, { passive: true });
  document.addEventListener('touchmove', suivre, { passive: true });
  document.addEventListener('touchend', terminer, { passive: true });
  document.addEventListener('touchcancel', annuler, { passive: true });

  return {
    detacher: () => {
      document.removeEventListener('touchstart', commencer);
      document.removeEventListener('touchmove', suivre);
      document.removeEventListener('touchend', terminer);
      document.removeEventListener('touchcancel', annuler);
    },
  };
}
