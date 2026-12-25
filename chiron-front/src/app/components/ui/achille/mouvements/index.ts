import { Geste } from '../geste';
import { ABDOS } from './abdos';
import { BANCS } from './bancs';
import { BRAS } from './bras';
import { CHARNIERES } from './charnieres';
import { COURSES } from './course';
import { CUISSES } from './cuisses';
import { DOS } from './dos';
import { ELANS } from './elans';
import { ELANS_VARIANTES } from './elans-variantes';
import { EPAULES } from './epaules';
import { EXPLOSIFS } from './explosifs';
import { HALTEROPHILIE } from './halterophilie';
import { HALTEROPHILIE_VARIANTES } from './halterophilie-variantes';
import { PRESSIONS } from './pressions';
import { EPAULES_VARIANTES } from './epaules-variantes';
import { BRAS_VARIANTES } from './bras-variantes';
import { ISOLATIONS } from './isolations';
import { JAMBES_VARIANTES } from './jambes-variantes';
import { JAMBES } from './jambes';
import { LANCERS } from './lancers';
import { MOBILITE_DEBOUT } from './mobilite-debout';
import { MOBILITE_SOL } from './mobilite-sol';
import { ROULEAU } from './mobilite-rouleau';
import { NAGES } from './nages';
import { POUSSEE } from './poussee';
import { SANGLES } from './sangles';
import { CARDIO } from './cardio';
import { CARDIO_LIBRE } from './cardio-libre';
import { CHARGES_LOURDES } from './charges-lourdes';
import { TIRAGE } from './tirage';
import { TIRAGES_VARIANTES } from './tirages-variantes';
import { TRONC } from './tronc';
import { TRONC_VARIANTES } from './tronc-variantes';

const depuisLeHaut = <Gestes extends Record<string, Geste>>(
  gestes: Gestes,
  noms: (keyof Gestes)[],
): Gestes => ({
  ...gestes,
  ...Object.fromEntries(
    noms.map((nom) => {
      const [bas, ...suite] = gestes[nom].cles;
      return [nom, { ...gestes[nom], cles: [...suite, bas] }];
    }),
  ),
});

const DECRITS = {
  ...JAMBES,
  ...TIRAGE,
  ...POUSSEE,
  ...TRONC,
  ...HALTEROPHILIE,
  ...ABDOS,
  ...BANCS,
  ...BRAS,
  ...CHARNIERES,
  ...CUISSES,
  ...DOS,
  ...ELANS,
  ...EPAULES,
  ...SANGLES,
  ...PRESSIONS,
  ...EPAULES_VARIANTES,
  ...BRAS_VARIANTES,
  ...ISOLATIONS,
  ...JAMBES_VARIANTES,
  ...TIRAGES_VARIANTES,
  ...CHARGES_LOURDES,
  ...TRONC_VARIANTES,
  ...EXPLOSIFS,
  ...COURSES,
  ...LANCERS,
  ...HALTEROPHILIE_VARIANTES,
  ...ELANS_VARIANTES,
  ...CARDIO,
  ...CARDIO_LIBRE,
  ...NAGES,
  ...ROULEAU,
  ...MOBILITE_DEBOUT,
  ...MOBILITE_SOL,
};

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

export const MOUVEMENTS: Record<NomDeGeste, Geste> = depuisLeHaut(DECRITS, BRAS_TENDUS_AU_DEPART);
