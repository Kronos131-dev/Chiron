import { BreakpointObserver } from '@angular/cdk/layout';
import {
  Component,
  ElementRef,
  OnDestroy,
  Signal,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { CADRES, Cadre, Chaleurs } from '../../../shared/statue';
import { enDefilement, horsDefilement } from '../../../util/defilement';
import { Braise, Forge } from './forge';

const ECRAN_LARGE = '(min-width: 64rem)';
const ANIMATIONS_REDUITES = '(prefers-reduced-motion: reduce)';
const DUREE_DE_CHAUFFE_MS = 1500;
const DECALAGE_PAR_MUSCLE_MS = 110;
const REPOS_ENTRE_DEUX_IMAGES_MS = 30;
const PAS_MAXIMAL_MS = 100;
const VEILLE_MS = 8000;
const ASSOUPISSEMENT_MS = 1200;
const DEFINITION_MAX = 2;
const DEJA_EN_MEMOIRE_MS = 120;
const APRES_LE_PASSAGE_MS = 420;
const AVANCE = '200px';

function ralentir(avancement: number): number {
  return 1 - (1 - avancement) ** 3;
}

function estTiede(chaleurs: Chaleurs): boolean {
  return Object.values(chaleurs).some((chaleur) => chaleur > 0);
}

@Component({
  selector: 'app-statue',
  templateUrl: './statue.html',
  styleUrl: './statue.css',
  host: {
    '[style.aspect-ratio]': 'proportions()',
    '[attr.role]': "description() ? 'img' : null",
    '[attr.aria-label]': 'description() || null',
    '[attr.aria-hidden]': 'description() ? null : true',
    '[class.en-memoire]': 'enMemoire()',
  },
})
export class Statue implements OnDestroy {
  readonly cadre = input<Cadre>('buste');
  readonly panoramique = input(false, { transform: booleanAttribute });
  readonly vivante = input(false, { transform: booleanAttribute });
  readonly chaleurs = input<Chaleurs>({});
  readonly description = input('');

  protected readonly cadrage = computed<Cadre>(() => {
    const large = `${this.cadre()}-large`;
    return this.panoramique() && this.ecranLarge() && large in CADRES
      ? (large as Cadre)
      : this.cadre();
  });
  protected readonly proportions = computed(() => {
    const { largeur, hauteur } = CADRES[this.cadrage()];
    return `${largeur} / ${hauteur}`;
  });
  private readonly naissance = performance.now();
  protected readonly enMemoire = signal(false);
  protected readonly silhouettePrete = signal<Cadre | null>(null);
  protected readonly bronzePret = signal<Cadre | null>(null);

  private readonly ecranLarge: Signal<boolean>;
  private readonly toile = viewChild<ElementRef<HTMLCanvasElement>>('feu');
  private readonly rallumages = signal(0);

  private foyer: { toile: HTMLCanvasElement; forge: Promise<Forge | null> } | null = null;
  private actuelles: Chaleurs = {};
  private chauffe = 0;
  private image = 0;
  private visible = false;
  private eveilleeJusqua = 0;
  private vivacite = 0;
  private continuer: FrameRequestCallback | null = null;
  private guetteur: IntersectionObserver | null = null;

  constructor(ecrans: BreakpointObserver) {
    this.ecranLarge = toSignal(ecrans.observe(ECRAN_LARGE).pipe(map(({ matches }) => matches)), {
      initialValue: ecrans.isMatched(ECRAN_LARGE),
    });
    afterRenderEffect(() => {
      this.rallumages();
      const cadre = this.cadrage();
      const chaleurs = this.chaleurs();
      const toile = this.toile()?.nativeElement;
      const allumee = this.foyer?.toile === toile;
      if (!toile || this.bronzePret() !== cadre || (!allumee && !estTiede(chaleurs))) return;
      void this.chauffer(toile, cadre, chaleurs);
    });
  }

  ngOnDestroy(): void {
    this.chauffe++;
    this.eteindre();
  }

  protected montrerLaSilhouette(): void {
    this.enMemoire.set(performance.now() - this.naissance < DEJA_EN_MEMOIRE_MS);
    this.silhouettePrete.set(this.cadrage());
  }

  protected rallumer(): void {
    this.foyer = null;
    this.rallumages.update((nombre) => nombre + 1);
  }

  private async chauffer(
    toile: HTMLCanvasElement,
    cadre: Cadre,
    chaleurs: Chaleurs,
  ): Promise<void> {
    const chauffe = ++this.chauffe;
    if (this.foyer?.toile !== toile) {
      this.eteindre();
      this.actuelles = {};
      this.foyer = { toile, forge: this.allumerAuCalme(toile, cadre) };
    }
    const forge = await this.foyer.forge;
    if (!forge || chauffe !== this.chauffe) return;
    this.animer(forge, toile, cadre, chaleurs);
    this.guetter(toile);
  }

  // WHY: compiler les nuanceurs et charger les muscles bloque le fil principal plusieurs images de
  // suite. Le faire pendant le passage d'un écran à l'autre le faisait saccader.
  private async allumerAuCalme(toile: HTMLCanvasElement, cadre: Cadre): Promise<Forge | null> {
    await new Promise((suite) => setTimeout(suite, APRES_LE_PASSAGE_MS));
    await this.approche(toile);
    await horsDefilement();
    return toile.isConnected ? Forge.allumer(toile, cadre) : null;
  }

  private approche(toile: HTMLCanvasElement): Promise<void> {
    return new Promise((suite) => {
      this.guetteur?.disconnect();
      const guetteur = new IntersectionObserver(
        (entrees) => {
          if (!entrees.at(-1)!.isIntersecting) return;
          guetteur.disconnect();
          suite();
        },
        { rootMargin: AVANCE },
      );
      guetteur.observe(toile);
      this.guetteur = guetteur;
    });
  }

  private animer(forge: Forge, toile: HTMLCanvasElement, cadre: Cadre, cibles: Chaleurs): void {
    const immobile = matchMedia(ANIMATIONS_REDUITES).matches;
    const vivante = this.vivante() && !immobile;
    const { muscles } = CADRES[cadre];
    const duree = DUREE_DE_CHAUFFE_MS + muscles.length * DECALAGE_PAR_MUSCLE_MS;
    const departs = { ...this.actuelles };
    const ordre = [...muscles].sort((a, b) => (cibles[b] ?? 0) - (cibles[a] ?? 0));
    let debut = 0;
    let derniere = 0;
    let precedente = 0;

    const braises = (ecoule: number): Braise[] =>
      muscles.map((muscle) => {
        const attente = ordre.indexOf(muscle) * DECALAGE_PAR_MUSCLE_MS;
        const part = Math.min(1, Math.max(0, ecoule - attente) / DUREE_DE_CHAUFFE_MS);
        const depart = departs[muscle] ?? 0;
        const chaleur = depart + ((cibles[muscle] ?? 0) - depart) * ralentir(part);
        this.actuelles[muscle] = chaleur;
        return { chaleur, montee: depart ? 1 : ralentir(part) };
      });

    this.continuer = (instant) => {
      debut ||= instant;
      const enPause = !immobile && enDefilement();
      if (enPause) {
        const attente = instant - (precedente || instant);
        debut += attente;
        derniere += derniere && attente;
      }
      precedente = instant;
      const chauffeEnCours = derniere - debut < duree;
      const ecoule = immobile ? duree : instant - debut;
      const eveillee = vivante && instant < this.eveilleeJusqua;
      if (!enPause && (chauffeEnCours || instant - derniere >= REPOS_ENTRE_DEUX_IMAGES_MS)) {
        if (chauffeEnCours) forge.chauffer(braises(ecoule));
        this.ajuster(toile, cadre);
        const pas = Math.min(instant - derniere, PAS_MAXIMAL_MS) / ASSOUPISSEMENT_MS;
        this.vivacite = Math.min(1, Math.max(0, this.vivacite + (eveillee ? pas : -pas)));
        forge.peindre(instant / 1000, this.vivacite);
        derniere = immobile ? debut + duree : instant;
      }
      const reste = enPause || eveillee || this.vivacite > 0 || derniere - debut < duree;
      this.image = this.visible && reste ? requestAnimationFrame(this.continuer!) : 0;
    };
  }

  private ajuster(toile: HTMLCanvasElement, cadre: Cadre): void {
    const { largeur, hauteur } = CADRES[cadre];
    const affichee = toile.clientWidth * Math.min(devicePixelRatio, DEFINITION_MAX);
    const voulue = Math.min(largeur, Math.round(affichee));
    if (toile.width === voulue) return;
    toile.width = voulue;
    toile.height = Math.round((voulue * hauteur) / largeur);
  }

  private guetter(toile: HTMLCanvasElement): void {
    this.guetteur?.disconnect();
    this.guetteur = new IntersectionObserver((entrees) => {
      this.visible = entrees.at(-1)!.isIntersecting;
      cancelAnimationFrame(this.image);
      this.image = 0;
      this.reveiller();
    });
    this.guetteur.observe(toile);
    if (!this.vivante()) return;
    window.addEventListener('pointerdown', this.reveiller, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.reveiller);
  }

  // WHY: une statue qui rougeoie sans fin occupe la carte graphique tant que l'écran est allumé, même posé
  // sur un banc. Elle vit quelques secondes, se fige braises posées, et repart au premier toucher.
  private readonly reveiller = (): void => {
    this.eveilleeJusqua = performance.now() + VEILLE_MS;
    if (this.visible && !this.image) this.image = requestAnimationFrame(this.continuer!);
  };

  private eteindre(): void {
    cancelAnimationFrame(this.image);
    this.guetteur?.disconnect();
    window.removeEventListener('pointerdown', this.reveiller, { capture: true });
    document.removeEventListener('visibilitychange', this.reveiller);
    void this.foyer?.forge.then((forge) => forge?.eteindre());
    this.foyer = null;
  }
}
