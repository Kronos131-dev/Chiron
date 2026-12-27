import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { DISQUES_D_HALTERE, MANCHE_USUEL, disquesParCote } from '../../../shared/charge';
import { Cadre, Place, nomDuDisque, projeter } from '../barre-chargee/projection';

const CADRE: Cadre = { largeur: 0.56, hauteur: 0.347, origineX: 0.28, origineY: 0.1735 };
const DEMI_POIGNEE_M = 0.075;
const POIGNEE_M = 0.2;
const EMBOUT_M = 0.1;
const JEU_ENTRE_DISQUES_M = 0.001;
const DEMI_LONGUEUR_MAXIMALE_M = 0.22;

type Bout = -1 | 1;

interface Piece extends Place {
  cle: string;
  source: string;
  disque: boolean;
  bout: Bout | 0;
}

@Component({
  selector: 'app-haltere-charge',
  imports: [TranslatePipe],
  templateUrl: './haltere-charge.html',
  styleUrl: './haltere-charge.css',
  host: {
    class: 'relative block overflow-hidden',
    '[style.aspect-ratio]': `'${CADRE.largeur} / ${CADRE.hauteur}'`,
  },
})
export class HaltereCharge {
  readonly poids = input.required<number | null>();
  readonly manche = input(MANCHE_USUEL);

  protected readonly disques = computed(() =>
    disquesParCote(this.poids(), this.manche(), DISQUES_D_HALTERE),
  );
  protected readonly detail = computed(() =>
    this.disques()
      .map(({ poids }) => poids)
      .join(' + '),
  );

  // WHY: les images s'empilent dans l'ordre du document. Le bout gauche est le plus loin de l'œil :
  // il se pose en premier, de l'extérieur vers la main, et le bout droit en dernier, à rebours.
  protected readonly pieces = computed<Piece[]>(() => [
    ...this.tete(-1).reverse(),
    this.placer('poignee', POIGNEE_M, 0, 0),
    ...this.tete(1),
  ]);

  private readonly demiLongueur = computed(() =>
    this.disques().reduce(
      (longueur, { epaisseur }) => longueur + epaisseur + JEU_ENTRE_DISQUES_M,
      DEMI_POIGNEE_M,
    ),
  );
  private readonly echelle = computed(() =>
    Math.min(1, DEMI_LONGUEUR_MAXIMALE_M / this.demiLongueur()),
  );

  private tete(bout: Bout): Piece[] {
    let position = DEMI_POIGNEE_M;
    const enfiles = this.disques().map(({ poids, epaisseur, cote }, rang) => {
      const lieu = bout * (position + epaisseur / 2);
      position += epaisseur + JEU_ENTRE_DISQUES_M;
      return this.placer(nomDuDisque(poids), cote, lieu, bout, rang);
    });
    return [...enfiles, this.placer('embout', EMBOUT_M, bout * position, bout)];
  }

  private placer(
    nom: string,
    cote: number,
    position: number,
    bout: Bout | 0,
    rang: number | null = null,
  ): Piece {
    return {
      cle: `${nom}:${bout}:${rang}`,
      source: `/images/charge/haltere/${nom}.webp`,
      disque: rang !== null,
      bout,
      ...projeter(CADRE, cote, position, this.echelle()),
    };
  }
}
