import { Cle } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';

const TOUR = 2 * Math.PI;
const DEMI_BASSIN = 0.0937;
const LONGUEUR_DE_JAMBE = 0.83;
const HANCHE_SOUS_LE_BASSIN = 0.0044;
const PIED_VERS_L_EXTERIEUR = 0.1;
const TETE_DANS_LE_REBOND = 55;

const enRadians = (degres: number) => (degres * Math.PI) / 180;
const surLeTour = (phase: number) => ((phase % 1) + 1) % 1;
const onde = (phase: number, sommet: number) => Math.cos(TOUR * (phase - sommet));

export interface Foulee {
  duree: number;
  appui: number;
  cuisse: readonly number[];
  genou: readonly number[];
  talon: readonly number[];
  bassin: readonly number[];
}

// WHY: angles et hauteurs viennent des mesures publiées de coureurs et de marcheurs, ajustées aux os de
// la statue pour que le pied au sol recule à vitesse constante sans s'enfoncer. Un tour va d'une pose
// du pied gauche à la suivante, en parts égales ; le bassin, lui, se répète à chaque pas.
export const COURSE: Foulee = {
  duree: 0.71,
  appui: 0.35,
  cuisse: [
    26.3, 28.9, 22.8, 15.6, 6.2, -3.7, -13.8, -21.3, -22.8, -16.4, -8.1, 3.1, 14.3, 24.2, 32.3,
    37.9, 40.7, 40.8, 39.7, 31.2,
  ],
  genou: [
    16.5, 35.2, 40.2, 42.4, 39.5, 34.7, 28.3, 19.7, 22.2, 36.3, 55.9, 76.8, 94.4, 105.7, 108.2,
    100.7, 83.3, 58.1, 32, 15.4,
  ],
  talon: [
    -11.3, 0.4, -0.2, 3.1, 8.7, 16.3, 27.4, 52.7, 69.9, 68.1, 72.3, 74.6, 76.6, 75.7, 69.6, 56.9,
    37.5, 12.3, -10.3, -24.2,
  ],
  bassin: [0.877, 0.862, 0.863, 0.862, 0.865, 0.86, 0.852, 0.87, 0.884, 0.887],
};

export const SPRINT: Foulee = {
  duree: 0.47,
  appui: 0.25,
  cuisse: [
    34.7, 32.4, 21, 3.6, -13.4, -25.7, -29.7, -25.5, -17.8, -2.8, 15.7, 34.8, 50.8, 61.8, 67.8,
    69.2, 66.5, 60.3, 53.4, 42.6,
  ],
  genou: [
    26.1, 43.3, 50.1, 41.9, 31.6, 20.7, 23.1, 42.4, 69.5, 98.1, 118.7, 127.4, 126.8, 119.3, 106.2,
    89.1, 70.5, 51.8, 37, 21.5,
  ],
  talon: [
    -19.3, 0.4, -4.2, 1.5, 16.9, 53.2, 78.5, 83.7, 96.1, 100.8, 97.1, 83.7, 65.5, 45.9, 26.2, 7.8,
    -7.7, -19.6, -24.9, -29.8,
  ],
  bassin: [0.854, 0.844, 0.838, 0.829, 0.821, 0.834, 0.849, 0.858, 0.862, 0.861],
};

export const MARCHE: Foulee = {
  duree: 1.08,
  appui: 0.62,
  cuisse: [
    24.8, 23.6, 24.1, 20.7, 13.1, 7.3, 1.1, -5.5, -10.8, -15.5, -18.3, -16.8, -14.9, -9.5, 0.6,
    15.7, 20.1, 24.1, 24.5, 26.4,
  ],
  genou: [
    3, 7.2, 16.3, 19.7, 14.9, 13.4, 11.2, 8.1, 7.2, 8.5, 12, 20.2, 26.3, 37.8, 62.7, 59.3, 52.4,
    36.2, 18.3, 3.9,
  ],
  talon: [
    -19.4, -9.4, -1.2, -0, -0.2, -0, -0.1, 0.6, 3, 3, 10.6, 28.9, 51.8, 75.2, 59.3, 48.2, 29.9, 8.5,
    -8.3, -20.2,
  ],
  bassin: [0.862, 0.871, 0.875, 0.888, 0.904, 0.909, 0.908, 0.902, 0.894, 0.871],
};

export const MARCHE_EN_COTE: Foulee = {
  duree: 1.12,
  appui: 0.63,
  cuisse: [
    37.4, 36.4, 34.9, 30.3, 18.5, 8, 2.4, -3.7, -8.8, -12.8, -15.5, -13.4, -10.1, -7.2, 3.4, 19.4,
    26.6, 32.5, 35.4, 36.2,
  ],
  genou: [
    24.9, 31, 37, 37.8, 24.4, 12.7, 10.5, 6.9, 5, 5.2, 8, 16.9, 24.4, 32.1, 62.9, 58.9, 51.1, 41.8,
    31.7, 20.5,
  ],
  talon: [
    -13.6, -9.2, -8, -8.1, -7.5, -6.9, -5.7, -2.2, 3.1, 7.7, 13.4, 29.3, 52.4, 72.7, 55.5, 40.8, 19,
    2.1, -10.7, -23.7,
  ],
  bassin: [0.873, 0.874, 0.872, 0.877, 0.905, 0.916, 0.911, 0.907, 0.902, 0.889],
};

export const GENOUX_HAUTS: Foulee = {
  duree: 0.62,
  appui: 0.32,
  cuisse: [
    5.6, 9.4, 12.3, 10.2, 6.6, 3.5, 2.4, 5.5, 12.9, 23.8, 45.2, 63.3, 78, 87.4, 90.3, 85.8, 73.9,
    55.8, 36, 12.3,
  ],
  genou: [
    12.6, 22.5, 29.9, 25.9, 17.4, 8.8, 3.6, 8.3, 27.6, 57.1, 81.8, 99.7, 108, 107.4, 100.9, 90.5,
    76.8, 59.2, 36.7, 18,
  ],
  talon: [
    15.2, 7.6, 1.2, 0.4, 5.4, 14.1, 23.5, 28.5, 28.6, 30.1, 30.9, 27.8, 20, 9.8, 0.9, -3.7, -3.4,
    0.4, 3.6, 16.3,
  ],
  bassin: [0.945, 0.916, 0.888, 0.894, 0.917, 0.944, 0.963, 0.973, 0.973, 0.963],
};

export const PETITS_PAS: Foulee = {
  duree: 0.4,
  appui: 0.34,
  cuisse: [
    9.3, 14.2, 14.9, 10.9, 7, 3.3, 0.2, 0.5, 2.4, 4.5, 22.6, 36.1, 48, 55.8, 58.1, 55, 49.1, 41.2,
    35.4, 18.4,
  ],
  genou: [
    21.3, 33.1, 35.8, 30.5, 25.1, 20.4, 16.9, 20.2, 29.8, 44.5, 63.8, 77.3, 84, 85.7, 81.5, 72.2,
    60.8, 48.8, 34.5, 28.4,
  ],
  talon: [
    -0.9, 4.4, 10.8, 12.4, 13.9, 14.9, 15.6, 17.8, 24.9, 41.8, 37.3, 34.2, 28, 21.6, 15.7, 10.8,
    7.2, 4.6, 1.9, 4,
  ],
  bassin: [0.902, 0.89, 0.898, 0.912, 0.922, 0.929, 0.932, 0.93, 0.925, 0.915],
};

// WHY: une statue qui court sans que son buste réponde a l'air montée sur des rails. Le bassin avance du
// côté de la jambe qui passe devant, les épaules lui répondent en sens inverse, le côté sans appui descend
// de quelques degrés, et le poids glisse au-dessus du pied posé.
export interface Allant {
  largeur: number;
  lacet: number;
  contre: number;
  bascule: number;
  balance: number;
  penche: number;
  tangage: number;
  milieuDAppui: number;
  jambeDevant: number;
  bras: Balancier;
}

export interface Balancier {
  repos: number;
  elan: number;
  coude: number;
  pli: number;
  ecart: number;
  rentre: number;
}

export const EN_COURANT: Allant = {
  largeur: 0.09,
  lacet: 6,
  contre: 8,
  bascule: 5,
  balance: 0.012,
  penche: 7,
  tangage: 1.5,
  milieuDAppui: 0.17,
  jambeDevant: 0.87,
  bras: { repos: -14, elan: 32, coude: 96, pli: 8, ecart: 0.24, rentre: 0.34 },
};

export const EN_SPRINTANT: Allant = {
  largeur: 0.08,
  lacet: 8,
  contre: 9,
  bascule: 5,
  balance: 0.006,
  penche: 9,
  tangage: 1,
  milieuDAppui: 0.12,
  jambeDevant: 0.8,
  bras: { repos: -8, elan: 52, coude: 92, pli: 16, ecart: 0.22, rentre: 0.24 },
};

export const EN_MARCHANT: Allant = {
  largeur: 0.1,
  lacet: 5,
  contre: 4,
  bascule: 4.5,
  balance: 0.02,
  penche: 2.5,
  tangage: 1,
  milieuDAppui: 0.2,
  jambeDevant: 0.97,
  bras: { repos: -5, elan: 20, coude: 24, pli: 9, ecart: 0.17, rentre: 0.1 },
};

export const EN_MONTANT: Allant = {
  ...EN_MARCHANT,
  penche: 8,
  lacet: 6,
  bras: { ...EN_MARCHANT.bras, repos: -2, elan: 24, coude: 38, pli: 14 },
};

export const SOUS_LA_CHARGE: Allant = {
  ...EN_MARCHANT,
  lacet: 4,
  contre: 1,
  bascule: 3,
  balance: 0.026,
  penche: 3,
};

// WHY: les bras chargés pendent de l'épaule comme deux fils à plomb. Ils suivent le tour des épaules et le
// rebond du pas, avec un léger retard, mais ne balancent pas.
export const porter =
  (bras: Bras, brasDroit: Bras = bras) =>
  (phase: number): Partial<Pose> => {
    const elan = 0.045 * onde(2 * phase, 0.1);
    const traine = (membre: Bras): Bras => ({
      ...membre,
      bras: [membre.bras![0], membre.bras![1], membre.bras![2] + elan],
      avant: [membre.avant![0], membre.avant![1], membre.avant![2] + elan],
    });
    return { bras: traine(bras), brasDroit: traine(brasDroit) };
  };

const lisser = (valeurs: readonly number[], tour: number, phase: number): number => {
  const lieu = (surLeTour(phase / tour) * valeurs.length) % valeurs.length;
  const rang = Math.floor(lieu);
  const part = lieu - rang;
  const [veille, a, b, lendemain] = [-1, 0, 1, 2].map(
    (pas) => valeurs[(rang + pas + valeurs.length) % valeurs.length],
  );
  return (
    a +
    0.5 *
      part *
      (b -
        veille +
        part * (2 * veille - 5 * a + 4 * b - lendemain + part * (3 * (a - b) + lendemain - veille)))
  );
};

const ORTEILS_AU_REPOS = 6;
const RETOUR_DES_ORTEILS = 0.12;
const orteilsPlies = ({ appui }: Foulee, phase: number, talon: number): number => {
  const lieu = surLeTour(phase);
  if (lieu <= appui) return Math.min(58, Math.max(0, talon));
  const lache = Math.min(1, (lieu - appui) / RETOUR_DES_ORTEILS);
  return (
    ORTEILS_AU_REPOS + (Math.min(58, Math.max(0, talon)) - ORTEILS_AU_REPOS) * (1 - lache) ** 2
  );
};

const jambeA = (foulee: Foulee, phase: number, versLeDedans: number): Jambe => {
  const [cuisse, genou, talon] = [foulee.cuisse, foulee.genou, foulee.talon].map((angles) =>
    lisser(angles, 1, phase),
  );
  const [haut, bas, pied] = [cuisse, cuisse - genou, talon].map(enRadians);
  return {
    cuisse: [versLeDedans, -Math.cos(haut), Math.sin(haut)],
    tibia: [versLeDedans, -Math.cos(bas), Math.sin(bas)],
    genou: [0.04, Math.sin(haut), Math.cos(haut)],
    pointe: [PIED_VERS_L_EXTERIEUR * Math.cos(pied), -Math.sin(pied), Math.cos(pied)],
    orteils: orteilsPlies(foulee, phase, talon),
  };
};

export const balancer = (
  devant: number,
  { repos, elan, coude, pli, ecart, rentre }: Balancier,
): Bras => {
  const epaule = repos + elan * devant;
  const [haut, bas] = [epaule, epaule + coude + pli * devant].map(enRadians);
  return {
    avecLeBuste: true,
    bras: [ecart, -Math.cos(haut), Math.sin(haut)],
    avant: [0.06 - rentre * (0.5 + 0.5 * devant), -Math.cos(bas), Math.sin(bas)],
    pronation: 85,
    vide: true,
  };
};

export interface Parcours {
  allant?: Allant;
  duree?: number;
  images?: number;
  sol?: number;
  reste?: (phase: number, pose: Pose) => Partial<Pose>;
}

export const enFoulees = (
  foulee: Foulee,
  { allant = EN_COURANT, duree = foulee.duree, images = 20, sol = 0, reste }: Parcours = {},
): Cle[] =>
  Array.from({ length: images }, (_, rang) => {
    const phase = (rang + 1) / images;
    const pose = poseDeFoulee(foulee, phase, allant, sol);
    return { duree: duree / images, pose: { ...pose, ...reste?.(phase, pose) } };
  });

export const corpsEnFoulee = (
  phase: number,
  allant: Allant,
  hauteurDeHanche: number,
  rebond = 0,
): Omit<Pose, 'jambe' | 'jambeDroite'> => {
  const { lacet, contre, bascule, balance, penche, tangage, milieuDAppui, jambeDevant } = allant;
  const appuiAGauche = onde(phase, milieuDAppui);
  const jambeGaucheDevant = onde(phase, jambeDevant);
  const roulis = bascule * appuiAGauche * Math.abs(appuiAGauche);
  const buste = penche + tangage * onde(2 * phase, 2 * milieuDAppui + 0.15);
  const descente = DEMI_BASSIN * Math.sin(enRadians(Math.abs(roulis)));
  return {
    bassin: [balance * appuiAGauche, hauteurDeHanche + HANCHE_SOUS_LE_BASSIN - descente, 0],
    lacet: -lacet * jambeGaucheDevant,
    roulis,
    penche: buste,
    torsion: (lacet + contre) * jambeGaucheDevant,
    flanc: -0.8 * roulis,
    regard: -contre * jambeGaucheDevant,
    oreille: -0.2 * roulis,
    tete: -0.8 * buste + TETE_DANS_LE_REBOND * rebond,
    bras: balancer(-jambeGaucheDevant, allant.bras),
    brasDroit: balancer(jambeGaucheDevant, allant.bras),
  };
};

export const versLeDedans = (
  phase: number,
  { largeur, balance, milieuDAppui }: Allant,
  cote: 1 | -1,
): number =>
  (largeur / 2 - DEMI_BASSIN - cote * balance * onde(phase, milieuDAppui)) / LONGUEUR_DE_JAMBE;

export const poseDeFoulee = (foulee: Foulee, phase: number, allant: Allant, sol = 0): Pose => {
  const hauteur = lisser(foulee.bassin, 0.5, phase);
  const moyenne = foulee.bassin.reduce((somme, valeur) => somme + valeur, 0) / foulee.bassin.length;
  return {
    ...corpsEnFoulee(phase, allant, sol + hauteur, hauteur - moyenne),
    jambe: jambeA(foulee, phase, versLeDedans(phase, allant, 1)),
    jambeDroite: jambeA(foulee, phase + 0.5, versLeDedans(phase, allant, -1)),
  };
};
