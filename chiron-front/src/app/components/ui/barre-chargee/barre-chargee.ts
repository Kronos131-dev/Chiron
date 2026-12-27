import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { BARRE_OLYMPIQUE, disquesParCote } from '../../../shared/charge';
import { Cadre, Place, nomDuDisque, projeter } from './projection';

const LARGEUR_M = 0.84;
const HAUTEUR_M = 0.52;
const ORIGINE_X_M = 0.46;
const ORIGINE_Y_M = 0.245;
const JEU_ENTRE_DISQUES_M = 0.0015;
const EMBOUT_M = 0.24;
const FUT_LARGEUR_M = 0.9;
const FUT_CENTRE_M = 0.85;
const FUT_HAUTEUR_M = 0.7;
const CADRE: Cadre = {
  largeur: LARGEUR_M,
  hauteur: HAUTEUR_M,
  origineX: ORIGINE_X_M,
  origineY: ORIGINE_Y_M,
};

interface Piece extends Place {
  cle: string;
  source: string;
  disque: boolean;
}

function placer(cle: string, cote: number, position: number, disque = false): Piece {
  return {
    cle,
    source: `/images/charge/${cle.split(':')[0]}.webp`,
    ...projeter(CADRE, cote, position),
    disque,
  };
}

@Component({
  selector: 'app-barre-chargee',
  imports: [TranslatePipe],
  templateUrl: './barre-chargee.html',
  styleUrl: './barre-chargee.css',
  host: {
    class: 'relative block overflow-hidden',
    '[style.aspect-ratio]': `'${LARGEUR_M} / ${HAUTEUR_M}'`,
  },
})
export class BarreChargee {
  readonly poids = input.required<number | null>();
  readonly barre = input(BARRE_OLYMPIQUE);

  protected readonly fut = {
    gauche: ((ORIGINE_X_M - FUT_CENTRE_M) / LARGEUR_M) * 100,
    haut: ((ORIGINE_Y_M - FUT_HAUTEUR_M / 2) / HAUTEUR_M) * 100,
    largeur: (FUT_LARGEUR_M / LARGEUR_M) * 100,
  };

  protected readonly disques = computed(() => disquesParCote(this.poids(), this.barre()));
  protected readonly detail = computed(() =>
    this.disques()
      .map(({ poids }) => poids)
      .join(' + '),
  );

  protected readonly pieces = computed<Piece[]>(() => {
    let position = 0;
    const empilees = this.disques().map(({ poids, epaisseur, cote }, rang) => {
      const nom = `${nomDuDisque(poids)}:${rang}`;
      const piece = placer(nom, cote, position + epaisseur / 2, true);
      position += epaisseur + JEU_ENTRE_DISQUES_M;
      return piece;
    });
    return [...empilees, placer('embout', EMBOUT_M, position)];
  });
}
