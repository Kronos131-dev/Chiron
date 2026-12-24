import type { Orbite } from './orbite';

const AZIMUT_PAR_PIXEL = 0.009;
const ELEVATION_PAR_PIXEL = 0.0065;
const ELAN_MAXIMAL = 5.5;
const MEMOIRE_MS = 90;
const DOUBLE_TOUCHER_MS = 320;
const TREMBLEMENT_PX = 8;
const ZOOM_PAR_CRAN = 0.0016;
const PAS_AU_CLAVIER = 0.2;
const ZOOM_AU_CLAVIER = 1.2;

interface Doigt {
  x: number;
  y: number;
}

interface Releve extends Doigt {
  ms: number;
}

// WHY: un doigt fait tourner la caméra, deux la rapprochent et la déplacent, deux touchers brefs la
// ramènent. Lâchée en plein mouvement, elle finit sa course au lieu de s'arrêter net.
export class Manette {
  private readonly doigts = new Map<number, Doigt>();
  private releves: Releve[] = [];
  private depart: Releve | null = null;
  private dernierToucher = -Infinity;

  constructor(
    private readonly toile: HTMLElement,
    private readonly orbite: () => Orbite | null,
    private readonly signaler: () => void,
  ) {}

  poser(evenement: PointerEvent): void {
    this.toile.setPointerCapture?.(evenement.pointerId);
    this.doigts.set(evenement.pointerId, { x: evenement.clientX, y: evenement.clientY });
    this.depart = { x: evenement.clientX, y: evenement.clientY, ms: evenement.timeStamp };
    this.releves = [this.depart];
  }

  glisser(evenement: PointerEvent): void {
    const doigt = this.doigts.get(evenement.pointerId);
    const orbite = this.orbite();
    if (!doigt || !orbite) return;
    const suivant = { x: evenement.clientX, y: evenement.clientY };
    if (this.doigts.size === 1) {
      orbite.tourner(
        (doigt.x - suivant.x) * AZIMUT_PAR_PIXEL,
        (suivant.y - doigt.y) * ELEVATION_PAR_PIXEL,
      );
      this.releves.push({ ...suivant, ms: evenement.timeStamp });
      this.releves = this.releves.filter(({ ms }) => evenement.timeStamp - ms <= MEMOIRE_MS);
    } else this.pincer(orbite, evenement.pointerId, doigt, suivant);
    this.doigts.set(evenement.pointerId, suivant);
    this.signaler();
  }

  lever(evenement: PointerEvent): void {
    const seul = this.doigts.size === 1 && this.doigts.has(evenement.pointerId);
    this.doigts.delete(evenement.pointerId);
    const orbite = this.orbite();
    if (!seul || !orbite || !this.depart) return;
    if (this.aSeulementTouche(evenement)) {
      const double = evenement.timeStamp - this.dernierToucher < DOUBLE_TOUCHER_MS;
      this.dernierToucher = double ? -Infinity : evenement.timeStamp;
      if (double) orbite.regarderDepuis('conseillee');
    } else this.lancer(orbite, evenement.timeStamp);
    this.signaler();
  }

  abandonner(evenement: PointerEvent): void {
    this.doigts.delete(evenement.pointerId);
  }

  rouler(evenement: WheelEvent): void {
    const { x, y } = this.lieu({ x: evenement.clientX, y: evenement.clientY });
    this.orbite()?.zoomer(Math.exp(-evenement.deltaY * ZOOM_PAR_CRAN), x, y);
    evenement.preventDefault();
    this.signaler();
  }

  taper(evenement: KeyboardEvent): void {
    const orbite = this.orbite();
    const gestes: Record<string, () => void> = {
      ArrowLeft: () => orbite?.tourner(-PAS_AU_CLAVIER, 0),
      ArrowRight: () => orbite?.tourner(PAS_AU_CLAVIER, 0),
      ArrowUp: () => orbite?.tourner(0, PAS_AU_CLAVIER / 2),
      ArrowDown: () => orbite?.tourner(0, -PAS_AU_CLAVIER / 2),
      '+': () => orbite?.zoomer(ZOOM_AU_CLAVIER),
      '-': () => orbite?.zoomer(1 / ZOOM_AU_CLAVIER),
    };
    const geste = gestes[evenement.key];
    if (!geste) return;
    geste();
    evenement.preventDefault();
    this.signaler();
  }

  private pincer(orbite: Orbite, id: number, avant: Doigt, apres: Doigt): void {
    const autre = [...this.doigts].find(([autreId]) => autreId !== id)![1];
    const ecart = (doigt: Doigt) => Math.hypot(doigt.x - autre.x, doigt.y - autre.y);
    const milieu = (doigt: Doigt) =>
      this.lieu({ x: (doigt.x + autre.x) / 2, y: (doigt.y + autre.y) / 2 });
    const [ancien, nouveau] = [milieu(avant), milieu(apres)];
    orbite.zoomer(ecart(apres) / Math.max(1, ecart(avant)), nouveau.x, nouveau.y);
    orbite.deplacer(nouveau.x - ancien.x, nouveau.y - ancien.y);
  }

  private lieu({ x, y }: Doigt): Doigt {
    const cadre = this.toile.getBoundingClientRect();
    return {
      x: ((x - cadre.left) / cadre.width) * 2 - 1,
      y: 1 - ((y - cadre.top) / cadre.height) * 2,
    };
  }

  private aSeulementTouche({ clientX, clientY, timeStamp }: PointerEvent): boolean {
    const { x, y, ms } = this.depart!;
    return (
      Math.hypot(clientX - x, clientY - y) < TREMBLEMENT_PX && timeStamp - ms < DOUBLE_TOUCHER_MS
    );
  }

  private lancer(orbite: Orbite, maintenant: number): void {
    const [premier, dernier] = [this.releves[0], this.releves.at(-1)!];
    const secondes = (maintenant - premier.ms) / 1000;
    if (secondes <= 0 || maintenant - dernier.ms > MEMOIRE_MS) return;
    const borner = (vitesse: number) => Math.max(-ELAN_MAXIMAL, Math.min(ELAN_MAXIMAL, vitesse));
    orbite.lancer(
      borner(((premier.x - dernier.x) * AZIMUT_PAR_PIXEL) / secondes),
      borner(((dernier.y - premier.y) * ELEVATION_PAR_PIXEL) / secondes),
    );
  }
}
