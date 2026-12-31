import { exigerLesContacts } from './contacts';
import { differer, reunir } from '../differe';
import { Geste } from '../geste';
import { ABDOS } from './abdos';
import { BANCS } from './bancs';
import { BRAS } from './bras';
import { BRAS_VARIANTES } from './bras-variantes';
import { BURPEES } from './burpees';
import { CARDIO } from './cardio';
import { CARDIO_LIBRE } from './cardio-libre';
import { CHARGES_LOURDES } from './charges-lourdes';
import { CHARNIERES } from './charnieres';
import { COURSES } from './course';
import { CUISSES } from './cuisses';
import { DOS } from './dos';
import { ELANS } from './elans';
import { ELANS_VARIANTES } from './elans-variantes';
import { EPAULES } from './epaules';
import { EPAULES_VARIANTES } from './epaules-variantes';
import { ETIREMENTS_ASSIS } from './etirements-assis';
import { ETIREMENTS_AU_SOL } from './etirements-au-sol';
import { ETIREMENTS_DEBOUT } from './etirements-debout';
import { ETIREMENTS_DES_BRAS } from './etirements-des-bras';
import { ETIREMENTS_EN_FENTE } from './etirements-en-fente';
import { ETIREMENTS_SUR_LE_DOS } from './etirements-sur-le-dos';
import { EXPLOSIFS } from './explosifs';
import { HALTEROPHILIE } from './halterophilie';
import { HALTEROPHILIE_VARIANTES } from './halterophilie-variantes';
import { ISOLATIONS } from './isolations';
import { JAMBES } from './jambes';
import { JAMBES_VARIANTES } from './jambes-variantes';
import { LANCERS } from './lancers';
import { MACHINES_DE_DOS } from './machines-de-dos';
import { MACHINES_HORS_DOS } from './machines-hors-dos';
import { MOBILITE_DEBOUT } from './mobilite-debout';
import { ROULEAU } from './mobilite-rouleau';
import { MOBILITE_SOL } from './mobilite-sol';
import { NAGES } from './nages';
import { POUSSEE } from './poussee';
import { PRESSIONS } from './pressions';
import { SANGLES } from './sangles';
import { TIRAGE } from './tirage';
import { TIRAGES_VARIANTES } from './tirages-variantes';
import { TRONC } from './tronc';
import { TRONC_VARIANTES } from './tronc-variantes';

const commencerEnHaut = (geste: Geste): Geste => {
  const [bas, ...suite] = geste.cles;
  return { ...geste, cles: [...suite, bas] };
};

function depuisLeHaut<Nom extends string>(
  gestes: Record<Nom, Geste>,
  noms: Nom[],
): Record<Nom, Geste> {
  const retournes = noms.map((nom) => [nom, () => commencerEnHaut(gestes[nom])] as const);
  return reunir(gestes, differer(Object.fromEntries(retournes)));
}

const DECRITS = reunir(
  JAMBES,
  TIRAGE,
  POUSSEE,
  TRONC,
  BURPEES,
  HALTEROPHILIE,
  ABDOS,
  BANCS,
  BRAS,
  CHARNIERES,
  CUISSES,
  DOS,
  ELANS,
  EPAULES,
  SANGLES,
  PRESSIONS,
  EPAULES_VARIANTES,
  BRAS_VARIANTES,
  ISOLATIONS,
  JAMBES_VARIANTES,
  TIRAGES_VARIANTES,
  MACHINES_DE_DOS,
  MACHINES_HORS_DOS,
  CHARGES_LOURDES,
  TRONC_VARIANTES,
  EXPLOSIFS,
  COURSES,
  LANCERS,
  HALTEROPHILIE_VARIANTES,
  ELANS_VARIANTES,
  CARDIO,
  CARDIO_LIBRE,
  NAGES,
  ROULEAU,
  MOBILITE_DEBOUT,
  MOBILITE_SOL,
  ETIREMENTS_SUR_LE_DOS,
  ETIREMENTS_AU_SOL,
  ETIREMENTS_ASSIS,
  ETIREMENTS_EN_FENTE,
  ETIREMENTS_DEBOUT,
  ETIREMENTS_DES_BRAS,
);

// WHY: au couché, aux pompes ou aux dips, une répétition commence bras tendus et par la descente.
// L'ordre des temps à l'écran suit celui des consignes, pas celui où le geste est décrit.
const BRAS_TENDUS_AU_DEPART: (keyof typeof DECRITS)[] = [
  'developpeAuSol',
  'developpeAuSolHalteres',
  'developpeCouche',
  'developpeCoucheLarge',
  'developpeCoucheSerre',
  'developpeCoucheHalteres',
  'developpeCoucheGuide',
  'developpeCoucheSerreGuide',
  'developpeIncline',
  'developpeInclineRaide',
  'developpeInclineHalteres',
  'developpeInclineGuide',
  'developpeInclineNeutre',
  'developpeDecline',
  'developpeDeclineHalteres',
  'developpeDeclineGuide',
  'developpeALaGorge',
  'developpeNeutre',
  'pompe',
  'pompeSerree',
  'pompeLarge',
  'pompeInclinee',
  'pompeDeclinee',
  'pompeProfonde',
  'pompeGenoux',
  'pompePique',
  'pompePoirier',
  'ecarteCouche',
  'ecarteIncline',
  'ecarteDecline',
  'dips',
  'dipsTriceps',
  'dipsAnneaux',
  'dipsAssistes',
  'dipsBanc',
  'pullover',
  'barreAuFront',
  'barreAuFrontDecline',
  'barreAuFrontIncline',
  'haltereAuFront',
  'extensionNuque',
  'extensionNuqueAssise',
  'extensionNuqueBarre',
  'extensionNuqueUnBras',
];

export type NomDeGeste = keyof typeof DECRITS;

export const MOUVEMENTS: Record<NomDeGeste, Geste> = exigerLesContacts(
  depuisLeHaut(DECRITS, BRAS_TENDUS_AU_DEPART),
);
