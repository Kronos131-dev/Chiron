import {
  phosphorArrowUUpLeft,
  phosphorBellRinging,
  phosphorCamera,
  phosphorVideoCamera,
} from '@ng-icons/phosphor-icons/regular';

export interface Nouveaute {
  cle: string;
  icone: string;
}

export interface Nouveautes {
  version: string;
  points: Nouveaute[];
}

export const NOUVEAUTES: Nouveautes = {
  version: '2.2.0',
  points: [
    { cle: 'photoRepas', icone: phosphorCamera },
    { cle: 'filmer', icone: phosphorVideoCamera },
    { cle: 'finDuRepos', icone: phosphorBellRinging },
    { cle: 'retour', icone: phosphorArrowUUpLeft },
  ],
};
