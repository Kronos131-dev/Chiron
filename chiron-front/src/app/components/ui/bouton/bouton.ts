import { Directive, computed, input } from '@angular/core';

export type TonBouton = 'principal' | 'contour' | 'verre' | 'discret' | 'danger' | 'accompli';
export type TailleBouton = 'geant' | 'grand' | 'moyen' | 'carre' | 'icone';

const COMMUN =
  'inline-flex items-center justify-center gap-2 text-center font-semibold select-none ' +
  'transition-[scale,background-color,filter,opacity] duration-150 ease-sortie active:scale-[0.97] ' +
  'disabled:opacity-45 disabled:active:scale-100 aria-busy:pointer-events-none ' +
  "aria-busy:before:size-4 aria-busy:before:animate-tour aria-busy:before:rounded-full aria-busy:before:border-2 aria-busy:before:border-current aria-busy:before:border-r-transparent aria-busy:before:content-['']";

const TONS: Record<TonBouton, string> = {
  principal: 'cuivre font-bold hover:not-disabled:brightness-105',
  contour: 'bg-white/8 text-encre hover:not-disabled:bg-white/12',
  verre: 'verre text-encre hover:not-disabled:brightness-125',
  discret: 'text-encre hover:not-disabled:bg-surface-haute/60',
  danger: 'border border-erreur text-erreur hover:not-disabled:bg-erreur/10',
  accompli: 'cuivre font-bold hover:not-disabled:brightness-105',
};

const TAILLES: Record<TailleBouton, string> = {
  geant: 'min-h-15 rounded-bouton px-6 text-lg',
  grand: 'min-h-14 rounded-bouton px-6 text-[1.0625rem]',
  moyen: 'min-h-11 rounded-bouton px-4 text-[0.9375rem]',
  carre: 'size-15 shrink-0 rounded-bouton',
  icone: 'size-11 shrink-0 rounded-full',
};

@Directive({
  selector: 'button[appBouton], a[appBouton]',
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'occupe() || null',
  },
})
export class Bouton {
  readonly ton = input<TonBouton>('principal');
  readonly taille = input<TailleBouton>('grand');
  readonly occupe = input(false);

  protected readonly classes = computed(
    () => `${COMMUN} ${TONS[this.ton()]} ${TAILLES[this.taille()]}`,
  );
}
