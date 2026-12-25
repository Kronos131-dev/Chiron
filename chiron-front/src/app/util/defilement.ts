const REPOS_MS = 140;
const OUBLI_MS = 1000;
const FIN_ANNONCEE = 'onscrollend' in window;

let dernierMouvement = -Infinity;
let enCours = false;

function noter(defile: boolean): void {
  dernierMouvement = performance.now();
  enCours = defile;
}

window.addEventListener('scroll', () => noter(FIN_ANNONCEE), { capture: true, passive: true });
window.addEventListener('scrollend', () => noter(false), { capture: true, passive: true });

// WHY: un téléphone à la peine n'annonce un défilement qu'une fois par image, donc parfois à plus de
// 140 ms d'écart. S'en tenir à ce délai relançait les dessins en plein geste, et l'image suivante tardait
// encore plus. On attend donc la fin annoncée, avec un oubli au cas où l'élément disparaît avant elle.
export function enDefilement(): boolean {
  return performance.now() - dernierMouvement < (enCours ? OUBLI_MS : REPOS_MS);
}

export async function horsDefilement(): Promise<void> {
  do {
    const delai = enDefilement() ? REPOS_MS : 0;
    await new Promise((suite) => setTimeout(suite, delai));
  } while (enDefilement());
}
