import { MathUtils, Vector3 } from 'three';
import { flexionDeLaHanche } from './exigences';
import type { CorpsPose, Squelette } from './pose';

const LE_VENTRE_TOUCHE_LA_CUISSE = 86;
const LE_VENTRE_EST_SUR_LA_CUISSE = 112;
const EPAISSEUR_DU_PLI = 0.075;

// WHY: assis et penché, le ventre vient sur la cuisse et le pli se referme. Un rouleau posé dans le
// creux du bassin entrerait alors de cinq centimètres dans le ventre ; il se cale devant.
export function pliDeLaHanche(corps: CorpsPose, squelette: Squelette): Vector3 {
  const ferme = MathUtils.smoothstep(
    flexionDeLaHanche(corps, 'G'),
    LE_VENTRE_TOUCHE_LA_CUISSE,
    LE_VENTRE_EST_SUR_LA_CUISSE,
  );
  const pli = squelette.barrePortee('hanches', corps);
  return pli.setZ(pli.z + EPAISSEUR_DU_PLI * ferme);
}
