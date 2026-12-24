import { Geste } from '../geste';
import { ABDOS } from './abdos';
import { BANCS } from './bancs';
import { BRAS } from './bras';
import { CHARNIERES } from './charnieres';
import { CUISSES } from './cuisses';
import { DOS } from './dos';
import { ELANS } from './elans';
import { EPAULES } from './epaules';
import { HALTEROPHILIE } from './halterophilie';
import { JAMBES } from './jambes';
import { POUSSEE } from './poussee';
import { SANGLES } from './sangles';
import { TIRAGE } from './tirage';
import { TRONC } from './tronc';

const TOUS = {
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
};

export type NomDeGeste = keyof typeof TOUS;

export const MOUVEMENTS: Record<NomDeGeste, Geste> = TOUS;
