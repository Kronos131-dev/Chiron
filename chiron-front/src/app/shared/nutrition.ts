export type MomentRepas = 'PETIT_DEJEUNER' | 'DEJEUNER' | 'COLLATION' | 'DINER';
export type UniteMenagere = 'G' | 'CAC' | 'CAS' | 'PIECE' | 'PORTION';
export type SourceAliment = 'CIQUAL' | 'OPEN_FOOD_FACTS' | 'PERSONNEL' | 'ESTIMATION';
export type NiveauActivite = 'SEDENTAIRE' | 'LEGER' | 'MODERE' | 'INTENSE';
export type ButNutrition = 'PERTE' | 'MAINTIEN' | 'PRISE';
export type JourSemaine =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface Macros {
  kcal: number;
  proteines: number;
  glucides: number;
  lipides: number;
  fibres?: number | null;
}

export interface Aliment extends Macros {
  id: number;
  nom: string;
  source: SourceAliment;
  personnel: boolean;
  portionG: number | null;
}

export interface Quantite {
  quantiteG: number;
  unite: UniteMenagere;
  quantite: number;
}

export interface AlimentRecent extends Quantite {
  aliment: Aliment;
}

export interface Consommation extends Quantite {
  id: number;
  moment: MomentRepas;
  aliment: Aliment;
  macros: Macros;
  lot: string | null;
  lotNom: string | null;
  duPlanning: boolean;
}

export interface RepasMange {
  cle: string;
  lot: string | null;
  nom: string;
  lignes: Consommation[];
  macros: Macros;
}

export interface RepasPrevu {
  id: number;
  jourSemaine: JourSemaine;
  moment: MomentRepas;
  nom: string;
  aliment: Aliment | null;
  recetteId: number | null;
  quantiteG: number | null;
  unite: UniteMenagere | null;
  quantite: number;
  macros: Macros;
}

export interface Journee {
  jour: string;
  objectif: Macros | null;
  total: Macros;
  consommations: Consommation[];
  prevus: RepasPrevu[];
}

export interface BilanDuJour {
  jour: string;
  total: Macros | null;
  objectif: Macros | null;
}

export interface LigneRepas extends Quantite {
  alimentId: number;
}

export interface AjoutRepas {
  cle: string;
  jour: string;
  moment: MomentRepas;
  lignes?: LigneRepas[];
  recetteId?: number;
  portions?: number;
  repasPrevuId?: number;
  avec?: number;
}

export interface RepasAjoute {
  journee: Journee;
  ajoutees: number[];
}

export interface Fourchette {
  minG: number;
  maxG: number;
}

export interface LigneAnalysee {
  nom: string;
  quantiteG: number;
  unite: UniteMenagere | null;
  quantite: number | null;
  quantiteEstimee: boolean;
  fourchette: Fourchette | null;
  cuitG: number | null;
  aScanner: boolean;
  valeursLues: boolean;
  aliment: Aliment | null;
  estimation: Macros | null;
}

export interface RepasDecrit {
  cle: string;
  jour: string;
  moment: MomentRepas;
  texte: string;
  photos: string[];
  remplace: number[];
  langue: string;
}

export interface LigneNotee {
  consommation: Consommation;
  quantiteEstimee: boolean;
  fourchette: Fourchette | null;
  cuitG: number | null;
  aScanner: boolean;
  normaleG?: number;
}

export type EffetReponse = 'AUCUN' | 'PESER' | 'AJOUTER' | 'DIRE';

export interface ReponseRepas {
  libelle: string;
  effet: EffetReponse;
  ligne: number | null;
  aliment: Aliment | null;
  quantiteG: number | null;
  cuitG: number | null;
}

export interface QuestionRepas {
  texte: string;
  reponses: ReponseRepas[];
}

export interface RepasNote {
  journee: Journee;
  moment: MomentRepas | null;
  lignes: LigneNotee[];
  question: QuestionRepas | null;
}

export interface NouvelAliment extends Macros {
  nom: string;
  portionG: number | null;
  estime: boolean;
}

export interface Ingredient extends Quantite {
  aliment: Aliment;
  macros: Macros;
}

export interface Recette {
  id: number;
  nom: string;
  portions: number;
  parPortion: Macros;
  ingredients: Ingredient[];
}

export interface RecetteSaisie {
  nom: string;
  portions: number;
  ingredients: LigneRepas[];
}

export interface RepasPrevuSaisi {
  jourSemaine: JourSemaine;
  moment: MomentRepas;
  recetteId?: number;
  alimentId?: number;
  quantiteG?: number;
  unite?: UniteMenagere;
  quantite: number;
}

export interface ObjectifNutrition {
  activite: NiveauActivite;
  but: ButNutrition;
  automatique: boolean;
  cible: Macros | null;
  conseil: Macros | null;
  manquants: string[];
}

export interface ObjectifNutritionSaisi extends Partial<Macros> {
  activite: NiveauActivite;
  but: ButNutrition;
  automatique: boolean;
}

export interface Nutriment {
  nutriment: string;
  famille: 'MINERAL' | 'VITAMINE' | 'ACIDE_GRAS';
  unite: string;
  apport: number;
  reference: number;
  couverture: number;
}

export interface Pesee {
  jour: string;
  poidsKg: number;
}

export interface ImportOlympus {
  disponible: boolean;
  pseudo: string | null;
  importeLe: string | null;
}

export interface LigneSaisie {
  cle: string;
  nom: string;
  aliment: Aliment | null;
  estimation: Macros | null;
  quantite: Quantite;
  quantiteEstimee: boolean;
  aScanner: boolean;
  valeursLues?: boolean;
  cuisson?: number | null;
}

export const DESCRIPTION_MAX = 1000;
export const JOURS_SEMAINE: JourSemaine[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];
export const MACROS_VIDES: Macros = { kcal: 0, proteines: 0, glucides: 0, lipides: 0 };
export const MACROS_DETAILLEES = ['proteines', 'glucides', 'lipides'] as const;
export const MACROS_AFFICHEES = [...MACROS_DETAILLEES, 'fibres'] as const;
export type MacroAffichee = (typeof MACROS_AFFICHEES)[number];
export const TEINTES_DES_MACROS: Record<MacroAffichee, string> = {
  proteines: 'bg-proteines',
  glucides: 'bg-glucides',
  lipides: 'bg-lipides',
  fibres: 'bg-fibres',
};

const QUANTITE_PAR_DEFAUT_G = 100;
const POIDS_D_UN_OEUF_G = 50;
const PAS_HORS_FOURCHETTE = 0.25;

// WHY: \b ne connaît que les lettres ASCII. « œuf », écrit avec la ligature par Open Food Facts,
// n'y serait jamais reconnu.
const mot = (racine: string) => new RegExp(`(?<!\\p{L})(?:${racine})(?!\\p{L})`, 'iu');
const OEUF = mot('œufs?|oeufs?');
const CUILLERES: [RegExp, number, number][] = [
  [mot('huiles?'), 4.5, 13.5],
  [mot('miel|beurre|confiture|tartiner|purée'), 7, 21],
  [mot('sucre|sel'), 4, 12],
  [mot('farine|cacao|poudre'), 3, 9],
];
const CUILLERE_ORDINAIRE = [5, 15];

export interface UniteProposee {
  unite: UniteMenagere;
  grammes: number;
}

export function unitesPour(aliment: Pick<Aliment, 'nom' | 'portionG'> | null): UniteProposee[] {
  const grammes: UniteProposee = { unite: 'G', grammes: 1 };
  if (!aliment) return [grammes];
  if (OEUF.test(aliment.nom)) return [grammes, { unite: 'PIECE', grammes: POIDS_D_UN_OEUF_G }];
  const [cafe, soupe] =
    CUILLERES.find(([motif]) => motif.test(aliment.nom))?.slice(1) ?? CUILLERE_ORDINAIRE;
  const unites: UniteProposee[] = [
    grammes,
    { unite: 'CAC', grammes: cafe as number },
    { unite: 'CAS', grammes: soupe as number },
  ];
  if (aliment.portionG) unites.push({ unite: 'PORTION', grammes: aliment.portionG });
  return unites;
}

export function quantiteHabituelle(aliment: Pick<Aliment, 'nom' | 'portionG'>): Quantite {
  const comptee = unitesPour(aliment).find(({ unite }) => unite === 'PIECE' || unite === 'PORTION');
  if (!comptee) return enGrammes(QUANTITE_PAR_DEFAUT_G);
  return { quantiteG: comptee.grammes, unite: comptee.unite, quantite: 1 };
}

export function enGrammes(grammes: number): Quantite {
  const arrondis = Math.max(1, Math.round(grammes));
  return { quantiteG: arrondis, unite: 'G', quantite: arrondis };
}

export function macrosPour(pour100: Macros | null, grammes: number): Macros {
  if (!pour100) return MACROS_VIDES;
  const part = grammes / 100;
  return {
    kcal: pour100.kcal * part,
    proteines: pour100.proteines * part,
    glucides: pour100.glucides * part,
    lipides: pour100.lipides * part,
    fibres: pour100.fibres == null ? null : pour100.fibres * part,
  };
}

function sommeConnue(a?: number | null, b?: number | null): number | null {
  return a == null && b == null ? null : (a ?? 0) + (b ?? 0);
}

export function fibresPartielles(aliments: (Macros | null)[]): boolean {
  return aliments.some((aliment) => aliment?.fibres == null);
}

export function sommeDesMacros(liste: Macros[]): Macros {
  return liste.reduce(
    (total, macros) => ({
      kcal: total.kcal + macros.kcal,
      proteines: total.proteines + macros.proteines,
      glucides: total.glucides + macros.glucides,
      lipides: total.lipides + macros.lipides,
      fibres: sommeConnue(total.fibres, macros.fibres),
    }),
    MACROS_VIDES,
  );
}

export function macrosDeLaLigne(ligne: LigneSaisie): Macros {
  return macrosPour(ligne.aliment ?? ligne.estimation, ligne.quantite.quantiteG);
}

export function ligneDepuisAliment(aliment: Aliment, quantite?: Quantite): LigneSaisie {
  return {
    cle: cleUnique(),
    nom: aliment.nom,
    aliment,
    estimation: null,
    quantite: quantite ?? quantiteHabituelle(aliment),
    quantiteEstimee: false,
    aScanner: false,
  };
}

export function ligneDepuisAnalyse(analysee: LigneAnalysee): LigneSaisie {
  return {
    cle: cleUnique(),
    nom: analysee.aliment?.nom ?? analysee.nom,
    aliment: analysee.aliment,
    estimation: analysee.estimation,
    quantite:
      analysee.unite && analysee.quantite
        ? {
            quantiteG: analysee.quantiteG,
            unite: analysee.unite,
            quantite: analysee.quantite,
          }
        : enGrammes(analysee.quantiteG),
    quantiteEstimee: analysee.quantiteEstimee,
    aScanner: analysee.aScanner,
    valeursLues: analysee.valeursLues,
    cuisson: analysee.cuitG && analysee.cuitG / analysee.quantiteG,
  };
}

export function poidsServi({ quantite, cuisson }: LigneSaisie): number | null {
  return cuisson ? Math.round(quantite.quantiteG * cuisson) : null;
}

export function kcalPossibles(lignes: LigneNotee[]): Fourchette | null {
  if (!lignes.some(({ quantiteEstimee, fourchette }) => quantiteEstimee && fourchette)) return null;
  const kcal = (borne: keyof Fourchette) =>
    lignes.reduce((total, { consommation, quantiteEstimee, fourchette }) => {
      const grammes = quantiteEstimee && fourchette ? fourchette[borne] : consommation.quantiteG;
      return total + macrosPour(consommation.aliment, grammes).kcal;
    }, 0);
  return { minG: kcal('minG'), maxG: kcal('maxG') };
}

export function portionVoisine(notee: LigneNotee, sens: 1 | -1): number {
  const { consommation, fourchette } = notee;
  const grammes = consommation.quantiteG;
  const paliers = fourchette ? [fourchette.minG, notee.normaleG ?? grammes, fourchette.maxG] : [];
  const voisine =
    sens > 0
      ? paliers.find((palier) => palier > grammes)
      : paliers.reverse().find((palier) => palier < grammes);
  return voisine ?? Math.max(1, Math.round(grammes * (1 + sens * PAS_HORS_FOURCHETTE)));
}

export function suivreLaJournee(repas: RepasNote, journee: Journee): RepasNote {
  const lignes = repas.lignes.flatMap((ligne) => {
    const consommation = journee.consommations.find(({ id }) => id === ligne.consommation.id);
    return consommation ? [ligneActualisee(ligne, consommation)] : [];
  });
  return { ...repas, journee, lignes };
}

function ligneActualisee(ligne: LigneNotee, consommation: Consommation): LigneNotee {
  const { quantiteG, aliment } = ligne.consommation;
  return {
    ...ligne,
    consommation,
    normaleG: ligne.normaleG ?? quantiteG,
    quantiteEstimee: ligne.quantiteEstimee && consommation.quantiteG === quantiteG,
    cuitG: ligne.cuitG && Math.round((ligne.cuitG * consommation.quantiteG) / quantiteG),
    aScanner: ligne.aScanner && consommation.aliment.id === aliment.id,
  };
}

export function regrouperParRepas(consommations: Consommation[]): RepasMange[] {
  const groupes = new Map<string, Consommation[]>();
  for (const ligne of consommations) {
    const cle = ligne.lot ?? `aliment-${ligne.id}`;
    groupes.set(cle, [...(groupes.get(cle) ?? []), ligne]);
  }
  return [...groupes].map(([cle, lignes]) => ({
    cle,
    lot: lignes[0].lot,
    nom: lignes[0].lotNom ?? lignes.map(({ aliment }) => aliment.nom.split(',')[0]).join(', '),
    lignes,
    macros: sommeDesMacros(lignes.map(({ macros }) => macros)),
  }));
}

export function momentPour(date: Date): MomentRepas {
  const heure = date.getHours() + date.getMinutes() / 60;
  if (heure < 10.5) return 'PETIT_DEJEUNER';
  if (heure < 15) return 'DEJEUNER';
  return heure < 18.5 ? 'COLLATION' : 'DINER';
}

// WHY: crypto.randomUUID n'existe qu'en contexte sécurisé. En http sur le réseau local, un
// téléphone ne pourrait plus rien enregistrer.
export function cleUnique(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const [a, b, c, d] = crypto.getRandomValues(new Uint32Array(4));
  const hexa = [a, b, c, d].map((mot) => mot.toString(16).padStart(8, '0')).join('');
  return `${hexa.slice(0, 8)}-${hexa.slice(8, 12)}-4${hexa.slice(13, 16)}-a${hexa.slice(17, 20)}-${hexa.slice(20)}`;
}
