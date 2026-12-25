import { Atmosphere } from '../../../../shared/mondes';

interface Reglage {
  nombre: number;
  teintes: readonly string[];
  rayon: readonly [min: number, max: number];
  montee: readonly [min: number, max: number];
  derive: number;
  scintillement: number;
}

interface Particule {
  x: number;
  y: number;
  rayon: number;
  montee: number;
  phase: number;
  teinte: string;
}

const REGLAGES: Record<Atmosphere, Reglage> = {
  poussiere: {
    nombre: 34,
    teintes: ['255, 214, 170', '255, 190, 130'],
    rayon: [0.6, 1.7],
    montee: [3, 10],
    derive: 14,
    scintillement: 0.5,
  },
  braises: {
    nombre: 42,
    teintes: ['255, 138, 60', '255, 92, 36', '255, 190, 110'],
    rayon: [0.7, 2.1],
    montee: [26, 74],
    derive: 26,
    scintillement: 3.4,
  },
  embruns: {
    nombre: 38,
    teintes: ['190, 240, 232', '130, 214, 205'],
    rayon: [0.5, 1.6],
    montee: [6, 20],
    derive: 34,
    scintillement: 1.1,
  },
  opales: {
    nombre: 40,
    teintes: ['255, 196, 176', '176, 240, 224', '240, 190, 255'],
    rayon: [0.6, 2],
    montee: [-12, 8],
    derive: 20,
    scintillement: 2.4,
  },
  orage: {
    nombre: 36,
    teintes: ['176, 206, 255', '224, 236, 255'],
    rayon: [0.5, 1.5],
    montee: [-60, -28],
    derive: 10,
    scintillement: 2,
  },
  or: {
    nombre: 40,
    teintes: ['255, 224, 150', '255, 244, 214', '247, 190, 90'],
    rayon: [0.6, 1.9],
    montee: [-16, -5],
    derive: 18,
    scintillement: 1.6,
  },
};

const DEFINITION_MAX = 2;
const REPOS_ENTRE_DEUX_IMAGES_MS = 30;
const DUREE_MS = 8000;
const ARRET_EN_DOUCEUR_MS = 2000;

function entre([min, max]: readonly [number, number]): number {
  return min + Math.random() * (max - min);
}

function naitre({ rayon, montee, teintes }: Reglage): Particule {
  return {
    x: Math.random(),
    y: Math.random(),
    rayon: entre(rayon),
    montee: entre(montee),
    phase: Math.random() * Math.PI * 2,
    teinte: teintes[Math.floor(Math.random() * teintes.length)],
  };
}

// WHY: ce décor reste derrière l'écran tant qu'il est ouvert. Dessiné sans fin, il occupait le processeur
// et vidait la batterie pour un détail : il s'anime à l'arrivée, ralentit, puis se fige.
export function animerLesParticules(toile: HTMLCanvasElement, atmosphere: Atmosphere): () => void {
  const pinceau = toile.getContext('2d');
  if (!pinceau || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const reglage = REGLAGES[atmosphere];
  const particules = Array.from({ length: reglage.nombre }, () => naitre(reglage));
  let image = 0;
  let precedente = 0;
  let debut = 0;
  let temps = 0;

  const peindre = (instant: number) => {
    debut ||= instant;
    const reste = DUREE_MS - (instant - debut);
    image = reste > 0 ? requestAnimationFrame(peindre) : 0;
    if (instant - precedente < REPOS_ENTRE_DEUX_IMAGES_MS) return;
    const allure = Math.min(1, Math.max(0, reste / ARRET_EN_DOUCEUR_MS));
    const ecoule = Math.min(0.1, (instant - (precedente || instant)) / 1000) * allure;
    precedente = instant;
    temps += ecoule;
    const definition = Math.min(devicePixelRatio, DEFINITION_MAX);
    const largeur = toile.clientWidth;
    const hauteur = toile.clientHeight;
    if (!largeur || !hauteur) return;
    if (toile.width !== Math.round(largeur * definition)) {
      toile.width = Math.round(largeur * definition);
      toile.height = Math.round(hauteur * definition);
    }
    pinceau.setTransform(definition, 0, 0, definition, 0, 0);
    pinceau.clearRect(0, 0, largeur, hauteur);
    pinceau.globalCompositeOperation = 'lighter';
    for (const particule of particules) {
      const age = temps + particule.phase;
      particule.y = (particule.y - (particule.montee * ecoule) / hauteur + 1) % 1;
      const x = particule.x * largeur + Math.sin(age * 0.6) * reglage.derive;
      const y = particule.y * hauteur;
      const bords = Math.sin(particule.y * Math.PI);
      const force = bords * (0.55 + 0.45 * Math.sin(age * reglage.scintillement));
      pinceau.fillStyle = `rgba(${particule.teinte}, ${(force * 0.22).toFixed(3)})`;
      pinceau.beginPath();
      pinceau.arc(x, y, particule.rayon * 3, 0, Math.PI * 2);
      pinceau.fill();
      pinceau.fillStyle = `rgba(${particule.teinte}, ${force.toFixed(3)})`;
      pinceau.beginPath();
      pinceau.arc(x, y, particule.rayon, 0, Math.PI * 2);
      pinceau.fill();
    }
  };

  const guetteur = new IntersectionObserver((entrees) => {
    cancelAnimationFrame(image);
    debut = 0;
    image = entrees.at(-1)!.isIntersecting ? requestAnimationFrame(peindre) : 0;
  });
  guetteur.observe(toile);
  return () => {
    cancelAnimationFrame(image);
    guetteur.disconnect();
  };
}
