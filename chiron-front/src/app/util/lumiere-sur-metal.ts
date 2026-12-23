const AMORTI = 0.09;
const REPOS = 0.002;
const DEGRES_POUR_TOUT = 28;
const ECLAT_AU_REPOS = 0.16;
const BALAYAGE_MS = 1500;

function borner(valeur: number): number {
  return Math.max(-1, Math.min(1, valeur));
}

export function eclats(angle: number): { gauche: number; droite: number } {
  const cote = borner(angle);
  return {
    gauche: ECLAT_AU_REPOS + Math.max(0, -cote) * (1 - ECLAT_AU_REPOS),
    droite: ECLAT_AU_REPOS + Math.max(0, cote) * (1 - ECLAT_AU_REPOS),
  };
}

export function eclairerLeMetal(element: HTMLElement): () => void {
  const appliquer = (angle: number) => {
    const { gauche, droite } = eclats(angle);
    element.style.setProperty('--eclat-gauche', gauche.toFixed(3));
    element.style.setProperty('--eclat-droite', droite.toFixed(3));
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    appliquer(0);
    return () => {};
  }

  const depart = performance.now();
  let voulu = 0;
  let actuel = -1;
  let penche = 0;
  let survole = 0;
  let image = 0;
  let visible = true;

  const avancer = (instant: number) => {
    const balayage = Math.min(1, (instant - depart) / BALAYAGE_MS);
    if (balayage < 1) {
      actuel = -Math.cos(balayage * Math.PI);
    } else {
      actuel += (voulu - actuel) * AMORTI;
    }
    appliquer(actuel);
    const enMouvement = balayage < 1 || Math.abs(voulu - actuel) > REPOS;
    image = enMouvement && visible ? requestAnimationFrame(avancer) : 0;
  };
  const viser = () => {
    const { top, height } = element.getBoundingClientRect();
    const defile = -top / Math.max(1, height);
    voulu = borner(Math.sin(defile * Math.PI * 1.6) + penche + survole);
    if (!image && visible) image = requestAnimationFrame(avancer);
  };
  const incliner = ({ gamma }: DeviceOrientationEvent) => {
    if (gamma === null) return;
    penche = borner(gamma / DEGRES_POUR_TOUT);
    viser();
  };
  const survoler = ({ clientX, pointerType }: PointerEvent) => {
    if (pointerType !== 'mouse') return;
    survole = (clientX / innerWidth) * 2 - 1;
    viser();
  };
  const guetteur = new IntersectionObserver((entrees) => {
    visible = entrees.at(-1)!.isIntersecting;
    if (visible) viser();
  });

  appliquer(actuel);
  guetteur.observe(element);
  addEventListener('scroll', viser, { passive: true });
  addEventListener('deviceorientation', incliner, { passive: true });
  addEventListener('pointermove', survoler, { passive: true });
  return () => {
    cancelAnimationFrame(image);
    guetteur.disconnect();
    removeEventListener('scroll', viser);
    removeEventListener('deviceorientation', incliner);
    removeEventListener('pointermove', survoler);
  };
}
