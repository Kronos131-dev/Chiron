import { Effort } from '../components/ui/achille/geste';

const PHRASE = /(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u;
const ENCHAINEMENT = /, puis | : /;
const TEMPS_RAPPROCHABLES = 2;

type Allure = 'pousser' | 'freiner' | 'tenir';

const ALLURE: Record<Effort, Allure | null> = {
  concentrique: 'pousser',
  explosif: 'pousser',
  excentrique: 'freiner',
  tenue: 'tenir',
  passage: null,
  etirement: null,
  relachement: null,
};

const INDICES: Record<Allure, [RegExp, number][]> = {
  pousser: [
    [/^(?!termine|verrouille|finis).*en soufflant/, 3],
    [/^(termine|verrouille|finis)\b/, 1],
    [/d un coup|le plus (vite|loin|haut|fort)|toutes tes forces|accelere\b|souffle en/, 2],
    [
      /^(re)?(pousse (?!les genoux dans)|avance les hanches|tire|monte|leve|tend|enroule|souleve|decolle|dresse|saute|lance|ecarte|rapproche|tourne|plie|ouvre|amene|hausse|ferme|frappe|roule)/,
      1.5,
    ],
  ],
  freiner: [
    [/^inspire(?!.*(sous tension|pousse|releve|serre l anse))|en inspirant/, 3],
    [/en (deux|trois|quatre|cinq|dix|\d+)( ou \w+| a \w+)? secondes/, 3],
    [/^(redescends|descends|laisse|freine|reviens|rallonge|resiste|relache|retiens|retends)\b/, 3],
    [/lentement|en controle|doucement/, 1],
    [/^(ramene|recule|flechis|baisse|repose|deplie|assieds|rouvre|replie|penche)\b/, 2],
  ],
  tenir: [
    [/^(tiens|marque|reste|stabilise|maintiens|garde|arrete|va|respire|serre)\b/, 3],
    [/(?<!en )(une|deux) secondes?|immobile/, 2],
  ],
};

export function lignes(texte: string): string[] {
  return texte.split('\n').flatMap((ligne) => ligne.trim() || []);
}

export function etapesDeLExecution(texte: string): string[] {
  const separees = lignes(texte);
  return separees.length > 1 ? separees : texte.trim().split(PHRASE).filter(Boolean);
}

function poids(proposition: string, allure: Allure): number {
  return INDICES[allure].reduce(
    (somme, [indice, valeur]) => somme + (indice.test(proposition) ? valeur : 0),
    0,
  );
}

function depouiller(consigne: string): string {
  return consigne
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['-]/g, ' ');
}

function affinite(consigne: string, allure: Allure): number {
  const contraires = (Object.keys(INDICES) as Allure[]).filter((autre) => autre !== allure);
  const propositions = depouiller(consigne).split(ENCHAINEMENT);
  return Math.max(
    ...propositions.map(
      (proposition) =>
        poids(proposition, allure) -
        Math.max(...contraires.map((autre) => poids(proposition, autre))),
    ),
  );
}

function meilleurRang(notes: number[]): number | null {
  const meilleure = Math.max(...notes);
  return meilleure > 0 ? notes.indexOf(meilleure) : null;
}

const SANS_MOUVEMENT =
  /^(garde (?!.* et avance)|arrete|tiens|serre|marque|respire|change|fais|cale|grandis|pose (?!.* tire)|tends une jambe devant)/;
const RETOUR = /^(reviens|redresse|deroule)|et reviens|pour remonter/;
const CEDER = /^relache en soufflant/;

// WHY: une fiche d'étirement suit toujours le même ordre : aller chercher la tension, la tenir,
// revenir. Au contracté-relâché, on pousse d'abord contre le partenaire, puis on cède.
function consignesDUnEtirement(consignes: string[], efforts: Effort[]): (number | null)[] {
  const rangs = (garder: (consigne: string) => boolean) =>
    consignes.flatMap((consigne, rang) => (garder(depouiller(consigne)) ? rang : []));
  const [ceder] = rangs((consigne) => CEDER.test(consigne));
  const [retour = null] = rangs((consigne) => RETOUR.test(consigne));
  const [entree = null, etirer = entree] = rangs(
    (consigne) => !SANS_MOUVEMENT.test(consigne) && !RETOUR.test(consigne),
  );
  const entreAvant = efforts.some((effort) => effort === 'excentrique' || effort === 'passage');
  const lieux: Record<Effort, number | null> = {
    tenue: ceder ? ceder - 1 : null,
    etirement: ceder ?? (entreAvant ? etirer : entree),
    relachement: retour,
    concentrique: retour,
    excentrique: entree,
    passage: entree,
    explosif: null,
  };
  return efforts.map((effort) => lieux[effort]);
}

// WHY: la fiche vient du serveur et le geste de l'application : rien ne les relie. Au-delà de deux
// temps le rapprochement se décale d'une phase, et une consigne au mauvais moment est pire que rien.
export function consigneParTemps(executionFr: string, efforts: Effort[]): (number | null)[] {
  const muette = efforts.map(() => null);
  const consignes = etapesDeLExecution(executionFr);
  if (efforts.includes('etirement')) return consignesDUnEtirement(consignes, efforts);
  const allures = efforts.map((effort) => ALLURE[effort]);
  if (!consignes.length || efforts.length > TEMPS_RAPPROCHABLES || !allures[0]) return muette;
  const [premieres, secondes] = allures.map((allure) =>
    consignes.map((consigne) => (allure ? affinite(consigne, allure) : 0)),
  );
  if (new Set(allures).size === 1 || !allures[1]) {
    const rang = meilleurRang(premieres);
    return allures.map((allure) => (allure ? rang : null));
  }
  const paires = consignes.flatMap((_, premiere) =>
    consignes.map((_, seconde) =>
      premiere !== seconde && premieres[premiere] > 0 && secondes[seconde] > 0
        ? premieres[premiere] + secondes[seconde]
        : 0,
    ),
  );
  const paire = meilleurRang(paires);
  return paire === null ? muette : [Math.floor(paire / consignes.length), paire % consignes.length];
}
