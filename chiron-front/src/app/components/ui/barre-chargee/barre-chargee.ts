import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../../service/translate.pipe';
import { BARRE_OLYMPIQUE, disquesParCote } from '../../../shared/charge';

const LARGEUR_M = 0.84;
const HAUTEUR_M = 0.52;
const ORIGINE_X_M = 0.46;
const ORIGINE_Y_M = 0.245;
const JEU_ENTRE_DISQUES_M = 0.0015;
const EMBOUT_M = 0.24;
const FUT_LARGEUR_M = 0.9;
const FUT_CENTRE_M = 0.85;
const FUT_HAUTEUR_M = 0.7;

// WHY: chaque pièce a été rendue par une caméra orthographique tournée de 47 degrés autour de la
// barre. Glisser une pièce d'un mètre le long de l'axe la déplace donc toujours d'autant à l'image.
const AXE_X = 0.7314;
const AXE_Y = 0.1338;

interface Piece {
  cle: string;
  source: string;
  gauche: number;
  haut: number;
  largeur: number;
  disque: boolean;
}

function placer(cle: string, cote: number, position: number, disque = false): Piece {
  return {
    cle,
    source: `/images/charge/${cle.split(':')[0]}.webp`,
    gauche: ((ORIGINE_X_M + position * AXE_X - cote / 2) / LARGEUR_M) * 100,
    haut: ((ORIGINE_Y_M + position * AXE_Y - cote / 2) / HAUTEUR_M) * 100,
    largeur: (cote / LARGEUR_M) * 100,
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
      const nom = `disque-${String(poids).replace('.', '_')}:${rang}`;
      const piece = placer(nom, cote, position + epaisseur / 2, true);
      position += epaisseur + JEU_ENTRE_DISQUES_M;
      return piece;
    });
    return [...empilees, placer('embout', EMBOUT_M, position)];
  });
}
