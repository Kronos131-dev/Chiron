import { Location } from '@angular/common';
import { Component, booleanAttribute, computed, input } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '../../service/translate.pipe';
import { Place, memePlace, placeParente } from '../../shared/rangement';
import { Catalogue } from '../shared/catalogue/catalogue';
import { HeaderComponent } from '../shared/header/header';

const OUVERTE_DEPUIS_LE_RAYON = { ouverteDepuisLeRayon: true };

@Component({
  selector: 'app-bibliotheque',
  imports: [Catalogue, HeaderComponent, TranslatePipe],
  templateUrl: './bibliotheque.html',
})
export class Bibliotheque {
  readonly muscle = input<string>();
  readonly famille = input<string>();
  readonly apart = input<string>();
  readonly pratiques = input(false, { transform: booleanAttribute });

  protected readonly place = computed<Place>(() => ({
    muscle: this.muscle(),
    famille: this.famille(),
    apart: this.apart(),
    pratiques: this.pratiques() || undefined,
  }));

  constructor(
    private router: Router,
    private location: Location,
  ) {}

  protected aller(place: Place): void {
    const remonte = memePlace(place, placeParente(this.place()));
    const etat = this.location.getState() as Partial<typeof OUVERTE_DEPUIS_LE_RAYON> | null;
    if (remonte && etat?.ouverteDepuisLeRayon) {
      this.location.back();
      return;
    }
    void this.router.navigate(['/bibliotheque'], {
      queryParams: place,
      replaceUrl: remonte,
      state: remonte ? undefined : OUVERTE_DEPUIS_LE_RAYON,
    });
  }
}
