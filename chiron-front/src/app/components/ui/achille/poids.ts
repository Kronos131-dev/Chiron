import { MathUtils, Vector3 } from 'three';

import { CorpsPose, Cote } from './pose';

const PESANTEUR = 9.81;
const DEMI_FENETRE = 0.06;
const SECOUSSE_SENSIBLE = { debut: 2.5, pleine: 8 };
const SECOUSSE_MAXIMALE = 3 * PESANTEUR;
const PRISE_QUI_ENTRAINE = 7;
const COTES: Cote[] = ['G', 'D'];

// WHY: lancée, une kettlebell ne pend plus à la verticale : elle prolonge les bras, tirée par sa propre
// vitesse. Ce qu'elle « sent » est la pesanteur moins l'accélération de la main. Au sommet d'un swing,
// où les deux s'annulent, seule la main qui serre la poignée la dirige encore.
export function sentirLePoids(poser: (decalage: number) => CorpsPose): CorpsPose {
  const [avant, corps, apres] = [-DEMI_FENETRE, 0, DEMI_FENETRE].map(poser);
  for (const cote of COTES) {
    const main = corps.mains[cote];
    const secousse = avant.mains[cote].prise
      .clone()
      .add(apres.mains[cote].prise)
      .addScaledVector(main.prise, -2)
      .divideScalar(DEMI_FENETRE ** 2)
      .clampLength(0, SECOUSSE_MAXIMALE);
    const { debut, pleine } = SECOUSSE_SENSIBLE;
    const part = MathUtils.smoothstep(secousse.length(), debut, pleine);
    const avantBras = main.poignet
      .clone()
      .sub(corps.os.get(`avantHaut${cote}`)!.position)
      .normalize();
    main.poids = new Vector3(0, -PESANTEUR, 0)
      .addScaledVector(secousse, -part)
      .addScaledVector(avantBras, PRISE_QUI_ENTRAINE * part)
      .normalize();
  }
  return corps;
}
