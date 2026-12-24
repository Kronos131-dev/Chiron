export interface SerieDite {
  poids: number | null;
  reps: number | null;
}

export type CommandeLocale =
  | ({ nature: 'faites'; nombre: number } & SerieDite)
  | ({ nature: 'correction' } & SerieDite)
  | { nature: 'annuler' };

const NOMBRES: Record<string, number> = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  vingt: 20,
  vingts: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
  cent: 100,
  cents: 100,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

const REPS_MAX = 50;
const POIDS_MAX = 500;
const SERIES_MAX = 10;

const NB = '(\\d+(?:\\.\\d+)?)';
const REPS = `${NB}(?: (?:reps?|repetitions?))?`;
const KG = '(?: ?(?:kg|kilos?|kilogrammes?))';
const CHARGE = `(?:${NB}${KG}?|(poids du corps|au poids du corps|bodyweight|body weight))`;
const A = '(?:a|at|x|avec|with|@)';
const DEBUT =
  '(?:(?:ok|alors|voila|c est bon|chiron|hey chiron) )*(?:(?:j ai fait|je viens de faire|j en ai fait|fait|i did|i just did|did) )?';
const FIN = '(?: (?:c est fait|c est bon|fait|done))?';
const SERIES = `(?:${NB} (?:series?|sets?|fois|x|times)(?: (?:de|of))? )?`;
const PAREIL =
  '(?:la meme(?: chose| serie)?|le meme|les memes|pareil|idem|comme (?:la derniere|avant)|same(?: again| thing)?|again)';

const REPS_ET_CHARGE = motif(`${DEBUT}${SERIES}${REPS} ${A} ${CHARGE}${FIN}`);
const CHARGE_ET_REPS = motif(`${DEBUT}${NB}${KG} (?:(?:pour|x|for|fois) )?${REPS}${FIN}`);
const REPS_SEULES = motif(
  `${DEBUT}${SERIES}${NB} (?:reps?|repetitions?)(?: (au poids du corps|bodyweight))?${FIN}`,
);
const SERIES_SANS_CHARGE = motif(`${DEBUT}${NB} (?:series?|sets?) (?:de|of) ${NB}${FIN}`);
const PAREILLE = motif(`${DEBUT}${PAREIL}(?: (?:mais |but )?${NB} (?:reps?|repetitions?))?${FIN}`);
const CORRECTION = motif(
  `(?:non |en fait |no |actually )*(?:c etait|c est|plutot|it was) (?:plutot )?${REPS} ${A} ${CHARGE}`,
);
const CORRECTION_REPS = motif(
  `(?:non |en fait |no |actually )*(?:c etait|c est|plutot|it was) (?:plutot )?${NB} (?:reps?|repetitions?)`,
);
const CORRECTION_CHARGE = motif(
  `(?:non |en fait |no |actually )*(?:c etait|c est|plutot|it was) (?:plutot )?(?:a )?${NB}${KG}`,
);
const ANNULER = motif('(?:non )?(?:annule[rz]?|annule ca|undo|undo that|cancel|cancel that)');

function motif(texte: string): RegExp {
  return new RegExp(`^${texte}$`);
}

// WHY: une salle en sous-sol n'a pas de réseau, et la plupart des phrases dites pendant une séance se
// ressemblent. Seule une phrase entièrement reconnue est traitée ici : au moindre mot de trop, le
// modèle décide. Deviner à moitié écrirait une fausse série.
export function lireCommande(phrase: string, derniere: SerieDite | null): CommandeLocale | null {
  const texte = enChiffres(phrase);
  if (ANNULER.test(texte)) return { nature: 'annuler' };
  return (
    faites(REPS_ET_CHARGE.exec(texte), ([series, reps, poids, corps]) => [
      series,
      reps,
      corps ? 0 : poids,
    ]) ??
    faites(CHARGE_ET_REPS.exec(texte), ([poids, reps]) => [1, reps, poids]) ??
    faites(REPS_SEULES.exec(texte), ([series, reps, corps]) => [series, reps, corps ? 0 : null]) ??
    faites(SERIES_SANS_CHARGE.exec(texte), ([series, reps]) => [series, reps, null]) ??
    pareille(PAREILLE.exec(texte), derniere) ??
    correction(CORRECTION.exec(texte), ([reps, poids, corps]) => [reps, corps ? 0 : poids]) ??
    correction(CORRECTION_REPS.exec(texte), ([reps]) => [reps, null]) ??
    correction(CORRECTION_CHARGE.exec(texte), ([poids]) => [null, poids])
  );
}

type Lu = number | null | undefined;

function groupes(trouve: RegExpExecArray): Lu[] {
  return trouve
    .slice(1)
    .map((texte) => (texte === undefined ? undefined : Number.isNaN(+texte) ? 1 : +texte));
}

function faites(
  trouve: RegExpExecArray | null,
  ranger: (lus: Lu[]) => [Lu, Lu, Lu],
): CommandeLocale | null {
  if (!trouve) return null;
  const [nombre = 1, reps, poids = null] = ranger(groupes(trouve));
  if (!estUnCompte(nombre, SERIES_MAX) || !estUnCompte(reps, REPS_MAX) || !estUneCharge(poids)) {
    return null;
  }
  return { nature: 'faites', nombre: nombre!, reps: reps!, poids };
}

function pareille(
  trouve: RegExpExecArray | null,
  derniere: SerieDite | null,
): CommandeLocale | null {
  if (!trouve || !derniere?.reps) return null;
  const [reps = derniere.reps] = groupes(trouve);
  if (!estUnCompte(reps, REPS_MAX)) return null;
  return { nature: 'faites', nombre: 1, reps: reps!, poids: derniere.poids };
}

function correction(
  trouve: RegExpExecArray | null,
  ranger: (lus: Lu[]) => [Lu, Lu],
): CommandeLocale | null {
  if (!trouve) return null;
  const [reps = null, poids = null] = ranger(groupes(trouve));
  if ((reps !== null && !estUnCompte(reps, REPS_MAX)) || !estUneCharge(poids)) return null;
  return { nature: 'correction', reps, poids };
}

function estUnCompte(valeur: Lu, max: number): boolean {
  return Number.isInteger(valeur) && valeur! >= 1 && valeur! <= max;
}

function estUneCharge(valeur: Lu): valeur is number | null {
  return valeur === null || (valeur !== undefined && valeur >= 0 && valeur <= POIDS_MAX);
}

function enChiffres(phrase: string): string {
  const texte = phrase
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/×/g, ' x ')
    .replace(/(\d)\s*[,.]\s*(\d)/g, '$1.$2')
    .replace(/(\d)(?=[a-z@])/g, '$1 ')
    .replace(/[^a-z0-9.@]+|\.(?!\d)/g, ' ')
    .replace(/\ba hundred\b/g, 'hundred')
    .trim();
  return assembler(texte.split(/\s+/))
    .replace(/(\d) (?:virgule|point) (\d+)\b/g, '$1.$2')
    .replace(/(\d) et demie?\b/g, '$1.5')
    .replace(/(\d) and a half\b/g, '$1.5');
}

// WHY: selon le téléphone, la dictée rend « 80 » ou « quatre-vingts ». Deux nombres qui ne
// s'assemblent pas en français, comme « huit dix », restent séparés.
function assembler(mots: string[]): string {
  const suite: string[] = [];
  let enCours: number | null = null;
  const poser = () => {
    if (enCours !== null) suite.push(String(enCours));
    enCours = null;
  };
  mots.forEach((mot, rang) => {
    const valeur = NOMBRES[mot];
    if (valeur === undefined) {
      const liaison =
        mot === 'et' && enCours !== null && ['un', 'une', 'onze'].includes(mots[rang + 1]);
      if (liaison) return;
      poser();
      suite.push(mot);
      return;
    }
    const reuni: number | null = enCours === null ? null : reunir(enCours, valeur);
    if (reuni === null) poser();
    enCours = reuni ?? valeur;
  });
  poser();
  return suite.join(' ');
}

function reunir(avant: number, valeur: number): number | null {
  if (valeur === 100) return avant < 10 ? avant * 100 : null;
  const dizaines = avant % 100;
  if (valeur === 20 && dizaines === 4) return avant + 76;
  if (avant >= 100 && dizaines === 0) return avant + valeur;
  if (valeur < 10 && dizaines >= 10 && dizaines % 10 === 0) return avant + valeur;
  const vaJusquADixNeuf = dizaines === 60 || dizaines === 80;
  if (valeur < 20 && vaJusquADixNeuf) return avant + valeur;
  return valeur < 10 && [70, 90].includes(dizaines) ? avant + valeur : null;
}
