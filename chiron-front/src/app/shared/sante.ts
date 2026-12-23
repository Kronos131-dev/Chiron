import type {
  SanteActiviteDto,
  SanteCarte,
  SanteJour,
  SantePreparationJour,
  SanteSommeil,
} from '../service/chiron-api';
import { decalerLeJour } from '../util/dates';
import { durationMinutes } from '../util/duration';

export type Sens = 'haut' | 'bas' | 'neutre';
export type FormatMesure = 'nombre' | 'duree' | 'heure';

export interface Mesure {
  icone: string;
  teinte: string;
  unite: string;
  decimales: number;
  format: FormatMesure;
  sens: Sens;
  cumul: boolean;
  forme: 'barres' | 'ligne';
  lire: (jour: JourDeSante) => number | null;
}

export interface JourDeSante {
  jour: string;
  mesures: SanteJour | null;
  nuit: SanteSommeil | null;
  siestes: SanteSommeil[];
  activites: SanteActiviteDto[];
  forme: number | null;
}

export interface PointDeMesure {
  jour: string;
  valeur: number | null;
}

export interface DonneesSante {
  jours: SanteJour[];
  nuits: SanteSommeil[];
  activites: SanteActiviteDto[];
  formes: SantePreparationJour[];
}

const JOURS_DE_REFERENCE = 30;
const POINTS_MIN_POUR_COMPARER = 5;
const NUITS_DE_REGULARITE = 14;
const NUITS_MIN_POUR_LA_REGULARITE = 4;
const DEBUT_DE_SOIREE_H = 18;
const MINUTES_PAR_HEURE = 60;
const MINUTES_PAR_JOUR = 1440;

const BASE = {
  unite: '',
  decimales: 0,
  format: 'nombre',
  sens: 'neutre',
  cumul: false,
  forme: 'ligne',
} as const;

export const MESURES = {
  forme: {
    ...BASE,
    icone: 'phosphorLightning',
    teinte: 'text-reussite',
    unite: '/ 100',
    sens: 'haut',
    lire: ({ forme }) => forme,
  },
  scoreSommeil: {
    ...BASE,
    icone: 'phosphorMoon',
    teinte: 'text-azur',
    unite: '/ 100',
    sens: 'haut',
    lire: ({ nuit }) => nuit?.score ?? null,
  },
  charge: {
    ...BASE,
    icone: 'phosphorHeartbeat',
    teinte: 'text-effort',
    cumul: true,
    forme: 'barres',
    lire: ({ mesures }) => mesures?.chargeCardio ?? null,
  },
  dureeSommeil: {
    ...BASE,
    icone: 'phosphorBed',
    teinte: 'text-azur',
    format: 'duree',
    sens: 'haut',
    forme: 'barres',
    lire: ({ nuit }) => nuit?.minutesEndormi ?? null,
  },
  coucher: {
    ...BASE,
    icone: 'phosphorMoon',
    teinte: 'text-azur',
    format: 'heure',
    lire: ({ nuit }) => (nuit ? minutesDepuisLaSoiree(nuit.debut, nuit.date) : null),
  },
  fcRepos: {
    ...BASE,
    icone: 'phosphorHeartbeat',
    teinte: 'text-coeur',
    unite: 'bpm',
    sens: 'bas',
    lire: ({ mesures }) => mesures?.fcRepos ?? null,
  },
  fcMoyenne: {
    ...BASE,
    icone: 'phosphorHeartbeat',
    teinte: 'text-coeur',
    unite: 'bpm',
    lire: ({ mesures }) => mesures?.fcMoyenne ?? null,
  },
  vfc: {
    ...BASE,
    icone: 'phosphorWaveform',
    teinte: 'text-lipides',
    unite: 'ms',
    sens: 'haut',
    lire: ({ mesures }) => mesures?.vfcMs ?? null,
  },
  respiration: {
    ...BASE,
    icone: 'phosphorWind',
    teinte: 'text-fibres',
    unite: '/ min',
    decimales: 1,
    lire: ({ mesures }) => mesures?.frequenceRespiratoire ?? null,
  },
  pas: {
    ...BASE,
    icone: 'phosphorSneakerMove',
    teinte: 'text-fibres',
    sens: 'haut',
    cumul: true,
    forme: 'barres',
    lire: ({ mesures }) => mesures?.pas ?? null,
  },
  distance: {
    ...BASE,
    icone: 'phosphorPath',
    teinte: 'text-serie-2',
    unite: 'km',
    decimales: 1,
    sens: 'haut',
    cumul: true,
    forme: 'barres',
    lire: ({ mesures }) => (mesures?.distanceM == null ? null : mesures.distanceM / 1000),
  },
  calories: {
    ...BASE,
    icone: 'phosphorFlame',
    teinte: 'text-brulees',
    unite: 'kcal',
    cumul: true,
    forme: 'barres',
    lire: ({ mesures }) => mesures?.caloriesTotales ?? null,
  },
  minutesActives: {
    ...BASE,
    icone: 'phosphorTimer',
    teinte: 'text-effort',
    unite: 'min',
    sens: 'haut',
    cumul: true,
    forme: 'barres',
    lire: ({ mesures }) => mesures?.minutesZoneActive ?? null,
  },
  dureeActivites: {
    ...BASE,
    icone: 'phosphorBarbell',
    teinte: 'text-action',
    format: 'duree',
    cumul: true,
    forme: 'barres',
    lire: ({ activites }) => (activites.length ? activites.reduce(ajouterLaDuree, 0) : null),
  },
} satisfies Record<string, Mesure>;

export type CleMesure = keyof typeof MESURES;

export function mesure(cle: CleMesure): Mesure {
  return MESURES[cle];
}

export const CARTES = {
  coeur: 'fcMoyenne',
  stades: 'dureeSommeil',
  scoreSommeil: 'scoreSommeil',
  dureeSommeil: 'dureeSommeil',
  vfc: 'vfc',
  fcRepos: 'fcRepos',
  respiration: 'respiration',
  energie: 'calories',
  pas: 'pas',
  distance: 'distance',
  minutesActives: 'minutesActives',
  zones: 'minutesActives',
  chargeHebdo: 'charge',
  regularite: 'coucher',
  activites: 'dureeActivites',
} as const satisfies Record<string, CleMesure>;

export type CleCarte = keyof typeof CARTES;

const CARTES_SIMPLES = [
  'dureeSommeil',
  'vfc',
  'fcRepos',
  'respiration',
  'pas',
  'distance',
  'minutesActives',
] as const satisfies readonly (CleCarte & CleMesure)[];

export type CleCarteSimple = (typeof CARTES_SIMPLES)[number];

export function estSimple(cle: CleCarte): cle is CleCarteSimple {
  return (CARTES_SIMPLES as readonly string[]).includes(cle);
}

export type CartePlacee = SanteCarte & { cle: CleCarte };

const ORDRE_DORIGINE: CleCarte[] = [
  'stades',
  'coeur',
  'vfc',
  'fcRepos',
  'pas',
  'minutesActives',
  'energie',
  'activites',
  'scoreSommeil',
  'regularite',
  'dureeSommeil',
  'respiration',
  'zones',
  'chargeHebdo',
  'distance',
];

export const DISPOSITION_DORIGINE: CartePlacee[] = ORDRE_DORIGINE.map((cle) => ({
  cle,
  large: !estSimple(cle) || cle === 'distance',
  visible: true,
}));

// WHY: une version plus récente ou plus ancienne de l'app peut avoir enregistré des cartes
// inconnues d'ici. Elles s'ignorent, et les cartes nouvelles s'ajoutent à la fin.
export function placerLesCartes(enregistrees: SanteCarte[]): CartePlacee[] {
  const connues = enregistrees
    .filter((carte): carte is CartePlacee => carte.cle in CARTES)
    .map((carte) => ({ ...carte, large: carte.large || !estSimple(carte.cle) }));
  const nouvelles = DISPOSITION_DORIGINE.filter(
    ({ cle }) => !connues.some((carte) => carte.cle === cle),
  );
  return [...connues, ...nouvelles];
}

export function assemblerLesJours(
  donnees: DonneesSante,
  dernier: string,
  nombre: number,
): JourDeSante[] {
  const jours = Array.from({ length: nombre }, (_, rang) => ({
    jour: decalerLeJour(dernier, rang - nombre + 1),
    mesures: null as SanteJour | null,
    nuit: null as SanteSommeil | null,
    siestes: [] as SanteSommeil[],
    activites: [] as SanteActiviteDto[],
    forme: null as number | null,
  }));
  const parJour = new Map(jours.map((jour) => [jour.jour, jour]));
  for (const mesures of donnees.jours) {
    const jour = parJour.get(mesures.date);
    if (jour) jour.mesures = mesures;
  }
  for (const sommeil of donnees.nuits) {
    const jour = parJour.get(sommeil.date);
    if (!jour) continue;
    if (sommeil.sieste) jour.siestes.push(sommeil);
    else if ((sommeil.minutesEndormi ?? 0) >= (jour.nuit?.minutesEndormi ?? 0)) jour.nuit = sommeil;
  }
  for (const activite of donnees.activites) {
    parJour.get(activite.startTime.slice(0, 10))?.activites.push(activite);
  }
  for (const { date, score } of donnees.formes) {
    const jour = parJour.get(date);
    if (jour) jour.forme = score;
  }
  return jours;
}

export function serie(
  jours: JourDeSante[],
  cle: CleMesure,
  dernier: string,
  nombre: number,
): PointDeMesure[] {
  const premier = decalerLeJour(dernier, 1 - nombre);
  return jours
    .filter(({ jour }) => jour >= premier && jour <= dernier)
    .map((jour) => ({ jour: jour.jour, valeur: mesure(cle).lire(jour) }));
}

export function moyenne(valeurs: (number | null)[]): number | null {
  const connues = valeurs.filter((valeur) => valeur !== null);
  return connues.length ? connues.reduce((a, b) => a + b, 0) / connues.length : null;
}

export function moyenneDeReference(
  jours: JourDeSante[],
  cle: CleMesure,
  jour: string,
): number | null {
  const avant = serie(jours, cle, decalerLeJour(jour, -1), JOURS_DE_REFERENCE)
    .map(({ valeur }) => valeur)
    .filter((valeur) => valeur !== null);
  return avant.length >= POINTS_MIN_POUR_COMPARER ? moyenne(avant) : null;
}

export function estFavorable(ecart: number, sens: Sens): boolean | null {
  if (sens === 'neutre' || ecart === 0) return null;
  return sens === 'haut' ? ecart > 0 : ecart < 0;
}

export function minutesDepuisLaSoiree(instant: string, jourDuReveil: string): number {
  const soiree = new Date(`${decalerLeJour(jourDuReveil, -1)}T${DEBUT_DE_SOIREE_H}:00:00`);
  return Math.round((new Date(instant).getTime() - soiree.getTime()) / 60_000);
}

export function heureDepuisLaSoiree(minutes: number): string {
  const total =
    (((Math.round(minutes) + DEBUT_DE_SOIREE_H * MINUTES_PAR_HEURE) % MINUTES_PAR_JOUR) +
      MINUTES_PAR_JOUR) %
    MINUTES_PAR_JOUR;
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${deux(Math.floor(total / MINUTES_PAR_HEURE))}:${deux(total % MINUTES_PAR_HEURE)}`;
}

export interface Regularite {
  nuits: { jour: string; debut: number; fin: number }[];
  coucher: number;
  lever: number;
  ecart: number;
}

export function regularite(jours: JourDeSante[], dernier: string): Regularite | null {
  const premier = decalerLeJour(dernier, 1 - NUITS_DE_REGULARITE);
  const nuits = jours
    .filter(({ jour, nuit }) => jour >= premier && jour <= dernier && nuit?.fin)
    .map(({ jour, nuit }) => ({
      jour,
      debut: minutesDepuisLaSoiree(nuit!.debut, jour),
      fin: minutesDepuisLaSoiree(nuit!.fin!, jour),
    }));
  if (nuits.length < NUITS_MIN_POUR_LA_REGULARITE) return null;
  const coucher = moyenne(nuits.map(({ debut }) => debut))!;
  const lever = moyenne(nuits.map(({ fin }) => fin))!;
  const ecarts = nuits.flatMap(({ debut, fin }) => [
    Math.abs(debut - coucher),
    Math.abs(fin - lever),
  ]);
  return { nuits, coucher, lever, ecart: moyenne(ecarts)! };
}

export function deplacerCarte(
  cartes: CartePlacee[],
  affichees: CleCarte[],
  de: number,
  vers: number,
): CartePlacee[] {
  const ordre = [...affichees];
  const [deplacee] = ordre.splice(de, 1);
  ordre.splice(vers, 0, deplacee);
  const parCle = new Map(cartes.map((carte) => [carte.cle, carte]));
  let rang = 0;
  return cartes.map((carte) =>
    affichees.includes(carte.cle) ? parCle.get(ordre[rang++])! : carte,
  );
}

export function carteARemplir(jours: JourDeSante[], cle: CleCarte): boolean {
  if (cle === 'stades') return jours.some(({ nuit }) => nuit?.stadesDisponibles);
  if (cle === 'zones') return jours.some(({ mesures }) => mesures?.minutesZoneCardio != null);
  return jours.some((jour) => mesure(CARTES[cle]).lire(jour) !== null);
}

function ajouterLaDuree(total: number, { startTime, endTime }: SanteActiviteDto): number {
  return total + (durationMinutes(startTime, endTime) ?? 0);
}
