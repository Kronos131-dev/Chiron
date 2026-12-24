import { Cle, Passage } from '../geste';
import { Jambe, Pose, Triplet } from '../pose';
import { melanger, surLesPieds } from './appuis';
import { coudeSous, lEpaule, melangerLesAxes } from './membres';

export type Appui = Omit<Pose, 'bras'>;
export type Tenue = (appui: Appui) => Pose;

export interface Placement {
  ecart: number;
  ouverture: number;
}

export const PIEDS_DE_RECEPTION: Placement = { ecart: 0.19, ouverture: 20 };
export const PIEDS_SOUS_LES_HANCHES: Placement = { ecart: 0.13, ouverture: 12 };

export const FENTE_DU_JETE: Appui = {
  bassin: [0, 0.715, -0.07],
  penche: 0,
  tete: 0,
  jambe: { pied: [0.14, 0, 0.33], ouverture: 4, genou: [0.08, 0, 1] },
  jambeDroite: { pied: [0.14, 0, -0.5], talon: 46, genou: [0.05, -0.25, 1] },
};
export const FENTE_PROFONDE: Appui = {
  ...FENTE_DU_JETE,
  bassin: [0, 0.6, -0.04],
  penche: 2,
  jambe: { pied: [0.14, 0, 0.36], ouverture: 4, genou: [0.08, 0, 1] },
  jambeDroite: { pied: [0.13, 0, -0.56], talon: 52, genou: [0.05, -0.3, 1] },
};
export const PIEDS_RASSEMBLES: Appui = {
  ...surLesPieds({ ...PIEDS_DE_RECEPTION, tibia: 1, cuisse: 2 }),
  penche: 0,
};

// WHY: l'appel d'un jeté est vertical. Le buste ne penche pas et les hanches ne reculent pas : la
// moindre inclinaison enverrait la charge devant au lieu de l'envoyer en haut.
export const flechirAvantLElan = (part: number, pieds: Placement = PIEDS_DE_RECEPTION): Appui => ({
  ...surLesPieds({ ...pieds, tibia: 24 * part + 2, cuisse: 34 * part + 2 }),
  penche: 0,
  dos: -3,
});

const surLaPointeDesPieds = (pieds: Placement): Appui => ({
  ...surLesPieds({ ...pieds, tibia: 0, cuisse: 0, talon: 26 }),
  penche: 0,
  dos: -2,
});

const deposer = (de: Jambe, a: Jambe, part: number, leve: number): Jambe => {
  const [x, y, z] = melangerLesAxes(de.pied!, a.pied!, part);
  return {
    pied: [x, y + leve, z],
    talon: melanger(de.talon ?? 0, a.talon ?? 0, part) + 220 * leve,
    ouverture: melanger(de.ouverture ?? 0, a.ouverture ?? 0, part),
    genou: melangerLesAxes(de.genou ?? [0, 0, 1], a.genou ?? [0, 0, 1], part),
  };
};

export interface Elan {
  enBas: Tenue;
  enHaut: Tenue;
  reception: Appui;
  charge?: (appui: Appui) => Triplet;
  pieds?: Placement;
  devant?: number;
}

const memeAppui = (a: Jambe, b: Jambe): boolean =>
  Math.hypot(...a.pied!.map((axe, rang) => axe - b.pied![rang])) < 0.01;

const EXTENSION = 0.3;
const SOUS_LA_CHARGE = [
  { part: 0.5, chute: 0.18, montee: 0.42, chemin: 0.45, leve: 0.035 },
  { part: 0.75, chute: 0.66, montee: 0.8, chemin: 0.95, leve: 0.008 },
];

// WHY: les jambes lancent, puis le corps passe dessous. La charge quitte les épaules quand les
// chevilles finissent de s'ouvrir, et les pieds ne se déplacent que pendant qu'elle ne pèse rien.
export function lancerDesJambes({
  enBas,
  enHaut,
  reception,
  charge = (appui) => enBas(appui).bras.main!,
  pieds = PIEDS_DE_RECEPTION,
  devant = 0.1,
}: Elan): Passage[] {
  const extension = surLaPointeDesPieds(pieds);
  const depart = charge(extension);
  const arrivee = enHaut(reception).bras;
  const surPlace = !reception.jambeDroite && memeAppui(extension.jambe, reception.jambe);
  return [
    { part: EXTENSION, pose: enBas(extension) },
    ...SOUS_LA_CHARGE.map(({ part, chute, montee, chemin, leve }) => {
      const vol = surPlace ? 0 : leve;
      const appui: Appui = {
        ...reception,
        bassin: melangerLesAxes(extension.bassin, reception.bassin, chute),
        penche: melanger(0, reception.penche ?? 0, chute),
        haussement: melanger(4, 9, part),
        tete: -16 * Math.sin(Math.PI * montee),
        jambe: deposer(extension.jambe, reception.jambe, chemin, vol),
        ...(reception.jambeDroite && {
          jambeDroite: deposer(extension.jambe, reception.jambeDroite, chemin, vol),
        }),
      };
      const main = melangerLesAxes(depart, arrivee.main!, montee);
      main[2] += devant * Math.sin(Math.PI * montee);
      const { prise } = arrivee;
      const coude = coudeSous(main, lEpaule(appui, melanger(-0.5, 1, montee)), [0, 1, 0.1]);
      return { part, pose: { ...appui, bras: { main, coude, prise } } };
    }),
  ];
}

export interface Jete extends Elan {
  appel?: number;
  chute?: number;
  pause?: number;
}

export const jeter = ({ appel = 0.45, chute = 0.5, pause = 0.45, ...elan }: Jete): Cle[] => {
  const flechir = (part: number) => elan.enBas(flechirAvantLElan(part, elan.pieds));
  return [
    {
      duree: appel,
      effort: 'excentrique',
      par: [{ part: 0.5, pose: flechir(0.5) }],
      pose: flechir(1),
    },
    {
      duree: chute,
      pause,
      effort: 'explosif',
      suite: true,
      par: lancerDesJambes(elan),
      pose: elan.enHaut(elan.reception),
    },
  ];
};

// WHY: on sort d'une fente par le pied de devant, d'un demi-pas, puis le pied arrière rejoint. Partir
// du pied arrière ferait avancer le corps sous une charge qui, elle, ne bouge pas.
export const rassembler = (
  fente: Appui,
  tenir: Tenue,
  { duree = 1.3, pause = 0.5, arrivee = PIEDS_RASSEMBLES } = {},
): Cle => {
  const { jambe: devant, jambeDroite: derriere = devant } = fente;
  const { jambe: enPlace } = arrivee;
  const etape = (
    monte: number,
    [avance, leveDevant]: [number, number],
    [rejoint, leveDerriere]: [number, number],
  ): Pose =>
    tenir({
      ...arrivee,
      bassin: melangerLesAxes(fente.bassin, arrivee.bassin, monte),
      penche: melanger(fente.penche ?? 0, arrivee.penche ?? 0, monte),
      jambe: deposer(devant, enPlace, avance, leveDevant),
      jambeDroite: deposer(derriere, enPlace, rejoint, leveDerriere),
    });
  return {
    duree,
    pause,
    effort: 'concentrique',
    par: [
      { part: 0.24, pose: etape(0.42, [0.3, 0.03], [0, 0]) },
      { part: 0.46, pose: etape(0.72, [0.7, 0], [0, 0]) },
      { part: 0.6, pose: etape(0.84, [0.7, 0], [0.3, 0.02]) },
      { part: 0.76, pose: etape(0.93, [0.7, 0], [0.7, 0.035]) },
      { part: 0.88, pose: etape(0.98, [0.85, 0.02], [1, 0]) },
    ],
    pose: etape(1, [1, 0], [1, 0]),
  };
};
