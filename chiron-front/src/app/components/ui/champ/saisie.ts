import { Directive, ElementRef, Optional } from '@angular/core';
import { Champ } from './champ';

@Directive({
  selector: 'input[appSaisie], textarea[appSaisie], select[appSaisie]',
  host: {
    class:
      'block w-full rounded-champ border border-champ bg-fond px-4 text-base text-encre ' +
      'transition-colors placeholder:text-encre-douce/75 hover:border-encre-douce ' +
      'focus:border-encre aria-invalid:border-erreur disabled:opacity-50',
    '[class.min-h-13]': '!multiligne',
    '[class.min-h-28]': 'multiligne',
    '[class.py-3]': 'multiligne',
    '[class.liste-deroulante]': 'liste',
    '[class.pr-13]': 'champ?.secret()',
    '[attr.id]': 'champ?.idSaisie',
    '[attr.type]': 'type',
    '[attr.aria-invalid]': 'champ?.erreur() ? true : null',
    '[attr.aria-describedby]': 'message',
  },
})
export class Saisie {
  protected readonly multiligne: boolean;
  protected readonly liste: boolean;
  private readonly typeInitial: string | null;

  constructor(
    element: ElementRef<HTMLElement>,
    @Optional() protected readonly champ: Champ | null,
  ) {
    this.multiligne = element.nativeElement.tagName === 'TEXTAREA';
    this.liste = element.nativeElement.tagName === 'SELECT';
    this.typeInitial = element.nativeElement.getAttribute('type');
  }

  protected get type(): string | null {
    if (!this.champ?.secret()) return this.typeInitial;
    return this.champ.revele() ? 'text' : 'password';
  }

  protected get message(): string | null {
    return this.champ?.erreur() || this.champ?.aide() ? this.champ.idMessage : null;
  }
}
