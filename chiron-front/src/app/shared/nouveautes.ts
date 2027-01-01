import {
  phosphorArrowUUpLeft,
  phosphorBarbell,
  phosphorBellRinging,
  phosphorCamera,
  phosphorChartLineUp,
  phosphorChatCircleText,
  phosphorDeviceMobile,
  phosphorHandGrabbing,
  phosphorListMagnifyingGlass,
  phosphorPersonArmsSpread,
  phosphorPersonSimpleRun,
  phosphorPlay,
  phosphorTag,
  phosphorTarget,
  phosphorUserSwitch,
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

export interface NouveautesManquees extends Nouveautes {
  depuis: string | null;
}

export const NOUVEAUTES: Nouveautes[] = [
  {
    version: '2.13.0',
    points: [
      { cle: 'rangsParProfil', icone: phosphorTarget },
      { cle: 'maxSeriesLongues', icone: phosphorBarbell },
      { cle: 'kilosVersPalier', icone: phosphorChartLineUp },
    ],
  },
  {
    version: '2.12.1',
    points: [
      { cle: 'gestesVerifies', icone: phosphorBarbell },
      { cle: 'nuqueEtMenton', icone: phosphorPersonArmsSpread },
    ],
  },
  {
    version: '2.12.0',
    points: [
      { cle: 'machinesHorsDos', icone: phosphorBarbell },
      { cle: 'machineUnBras', icone: phosphorHandGrabbing },
    ],
  },
  {
    version: '2.11.0',
    points: [{ cle: 'profilCoureur', icone: phosphorPersonSimpleRun }],
  },
  {
    version: '2.10.0',
    points: [
      { cle: 'rangement', icone: phosphorListMagnifyingGlass },
      { cle: 'optionsExercice', icone: phosphorHandGrabbing },
    ],
  },
  {
    version: '2.9.0',
    points: [
      { cle: 'machinesDeDos', icone: phosphorBarbell },
      { cle: 'nomDeLaMachine', icone: phosphorTag },
    ],
  },
  {
    version: '2.7.0',
    points: [{ cle: 'seanceEssai', icone: phosphorBarbell }],
  },
  {
    version: '2.6.0',
    points: [
      { cle: 'choixStatue', icone: phosphorUserSwitch },
      { cle: 'dosSouple', icone: phosphorPersonArmsSpread },
    ],
  },
  {
    version: '2.5.0',
    points: [{ cle: 'gesteJuste', icone: phosphorPersonArmsSpread }],
  },
  {
    version: '2.4.0',
    points: [{ cle: 'bandeauAppli', icone: phosphorDeviceMobile }],
  },
  {
    version: '2.3.0',
    points: [
      { cle: 'photoMachine', icone: phosphorCamera },
      { cle: 'assistantSeance', icone: phosphorChatCircleText },
      { cle: 'commencer', icone: phosphorPlay },
    ],
  },
  {
    version: '2.2.0',
    points: [
      { cle: 'photoRepas', icone: phosphorCamera },
      { cle: 'filmer', icone: phosphorVideoCamera },
      { cle: 'finDuRepos', icone: phosphorBellRinging },
      { cle: 'retour', icone: phosphorArrowUUpLeft },
    ],
  },
];

function estApres(version: string, repere: string): boolean {
  return version.localeCompare(repere, 'en', { numeric: true }) > 0;
}

export function nouveautesManquees(
  vue: string | null,
  historique: Nouveautes[] = NOUVEAUTES,
): NouveautesManquees | null {
  const manquees = vue
    ? historique.filter(({ version }) => estApres(version, vue))
    : historique.slice(0, 1);
  if (!manquees.length) return null;
  const parCle = new Map<string, Nouveaute>();
  for (const point of manquees.flatMap(({ points }) => points)) {
    if (!parCle.has(point.cle)) parCle.set(point.cle, point);
  }
  return {
    version: manquees[0].version,
    points: [...parCle.values()],
    depuis: manquees.length > 1 ? vue : null,
  };
}
