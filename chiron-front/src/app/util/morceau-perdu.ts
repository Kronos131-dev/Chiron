import type { NavigationError } from '@angular/router';

const MORCEAU_INTROUVABLE = /dynamically imported module|module script failed/i;
const CLE = 'chiron_page_reprise_le';
const ENTRE_DEUX_REPRISES_MS = 60_000;

// WHY: chaque mise en ligne efface les morceaux de la version d'avant. Une page restée ouverte demande
// alors un fichier qui n'existe plus, et le bouton touché ne fait rien. On rouvre l'écran voulu avec la
// version du moment, une seule fois : si le fichier manque encore, c'est le réseau et non la version.
export function reprendreLaPagePerdue(
  { error, url }: Pick<NavigationError, 'error' | 'url'>,
  ouvrir: (url: string) => void = (cible) => location.assign(cible),
): void {
  if (!navigator.onLine || !MORCEAU_INTROUVABLE.test(String(error?.message ?? error))) return;
  const derniere = Number(sessionStorage.getItem(CLE) ?? 0);
  if (Date.now() - derniere < ENTRE_DEUX_REPRISES_MS) return;
  sessionStorage.setItem(CLE, String(Date.now()));
  ouvrir(url);
}
