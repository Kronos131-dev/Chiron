const MOTS_VIDES = new Set('a au aux d de des du en l la le les un une the of with on'.split(' '));
const LONGUEUR_TOLERANTE = 5;
const LONGUEUR_AU_MILIEU_D_UN_MOT = 4;

const NOM_IDENTIQUE = 100;
const NOM_COMMENCE = 60;
const MOTS_REUNIS = 40;
const MOTS_EPARS = 15;
const BONUS_COUVERTURE = 20;
const BONUS_NOM_PRINCIPAL = 3;
const MALUS_FAUTE = 12;
const SANS_RAPPORT = -1;

interface Forme {
  nom: string;
  texte: string;
  mots: string[];
  principale: boolean;
}

export interface Fiche<T> {
  element: T;
  formes: Forme[];
  mots: string[];
}

export interface Trouvaille<T> {
  element: T;
  noms: string[];
}

export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function motsUtiles(normalise: string): string[] {
  return normalise.split(' ').filter((mot) => mot && !MOTS_VIDES.has(mot));
}

export function indexer<T>(element: T, noms: string[], alias: string[]): Fiche<T> {
  const forme = (nom: string, principale: boolean): Forme => {
    const texte = normaliser(nom);
    return { nom, texte, mots: motsUtiles(texte), principale };
  };
  const formes = [...noms.map((nom) => forme(nom, true)), ...alias.map((nom) => forme(nom, false))];
  return { element, formes, mots: [...new Set(formes.flatMap(({ mots }) => mots))] };
}

function contient(mot: string, cherche: string): boolean {
  if (mot.startsWith(cherche)) return true;
  if (cherche.length < LONGUEUR_AU_MILIEU_D_UN_MOT) return false;
  return mot.includes(cherche) || (cherche.endsWith('s') && mot.startsWith(cherche.slice(0, -1)));
}

function presque(mot: string, cherche: string): boolean {
  if (cherche.length < LONGUEUR_TOLERANTE || Math.abs(mot.length - cherche.length) > 1) {
    return false;
  }
  let i = 0;
  while (i < mot.length && mot[i] === cherche[i]) i++;
  const a = mot.slice(i);
  const b = cherche.slice(i);
  if (a.length > b.length) return a.slice(1) === b;
  if (a.length < b.length) return b.slice(1) === a;
  return a.slice(1) === b.slice(1) || (a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2));
}

function fautes(cherches: string[], mots: string[]): number {
  let total = 0;
  for (const cherche of cherches) {
    if (mots.some((mot) => contient(mot, cherche))) continue;
    if (!mots.some((mot) => presque(mot, cherche))) return -1;
    total++;
  }
  return total;
}

function noterLaForme(
  { texte, mots, principale }: Forme,
  requete: string,
  cherches: string[],
): number {
  const bonus = principale ? BONUS_NOM_PRINCIPAL : 0;
  if (texte === requete || mots.join(' ') === cherches.join(' ')) return NOM_IDENTIQUE + bonus;
  const erreurs = fautes(cherches, mots);
  if (erreurs < 0) return SANS_RAPPORT;
  const base = texte.startsWith(requete) ? NOM_COMMENCE : MOTS_REUNIS;
  const couverture = BONUS_COUVERTURE * Math.min(1, cherches.length / mots.length);
  return base + couverture + bonus - MALUS_FAUTE * erreurs;
}

function noter<T>(
  fiche: Fiche<T>,
  requete: string,
  cherches: string[],
): { note: number; noms: string[] } {
  const reconnues = fiche.formes
    .map((forme) => ({ nom: forme.nom, note: noterLaForme(forme, requete, cherches) }))
    .filter(({ note }) => note >= 0)
    .sort((a, b) => b.note - a.note);
  if (reconnues.length) {
    return { note: reconnues[0].note, noms: reconnues.map(({ nom }) => nom) };
  }
  const erreurs = fautes(cherches, fiche.mots);
  const note = erreurs < 0 ? SANS_RAPPORT : Math.max(0, MOTS_EPARS - MALUS_FAUTE * erreurs);
  return { note, noms: [] };
}

export function rechercher<T>(fiches: Fiche<T>[], saisie: string): Trouvaille<T>[] {
  const requete = normaliser(saisie);
  const cherches = motsUtiles(requete);
  if (!cherches.length) return fiches.map(({ element }) => ({ element, noms: [] }));
  return fiches
    .map((fiche, rang) => ({ element: fiche.element, rang, ...noter(fiche, requete, cherches) }))
    .filter(({ note }) => note >= 0)
    .sort((a, b) => b.note - a.note || a.rang - b.rang)
    .map(({ element, noms }) => ({ element, noms }));
}
