import { Decor, Geste } from '../geste';
import { Bras, Jambe, Pose } from '../pose';
import { DEBOUT, LE_LONG, assis, debout, entre, penche, surLeBuste, suspendu } from './postures';

export const BARRE_FIXE: Decor[] = [{ type: 'barreFixe', hauteur: 2.32, z: 0.02 }];
const SUPINATION: Bras['prise'] = [1, 0, 0];
const NEUTRE: Bras['prise'] = [0, 0, 1];
const SUMO: Jambe = { pied: [0.4, 0, -0.02], ouverture: 34, genou: [0.9, 0, 0.8] };

export function traction(ecart: number, prise?: Bras['prise']): Geste['cles'] {
  const bras: Bras = { main: [ecart, 2.32, 0.02], coude: [0.75, -1, 0.1], prise };
  return entre(
    suspendu({ bras: { ...bras, coude: [1, -0.3, 0.2] } }),
    suspendu({ bassin: [0, 1.56, -0.12], penche: 12, dos: -10, tete: -14, bras }),
    { aller: 1.2, retour: 1.8 },
  );
}

export function rowing(ecart: number, prise?: Bras['prise']): Geste['cles'] {
  return entre(
    penche({ bras: { main: [ecart, 0.42, 0.24], coude: [0.8, 0.3, -1], prise } }),
    penche({ bras: { main: [ecart, 0.8, 0.13], coude: [0.7, 1, -0.6], prise } }),
    { enHaut: 0.35 },
  );
}

const roumain = (bras: Bras): Geste['cles'] =>
  entre(
    debout({ bras: { ...bras, main: [0.27, 0.8, 0.13] } }),
    {
      bassin: [0, 0.84, -0.24],
      penche: 72,
      dos: -6,
      tete: -24,
      bras: { ...bras, main: [0.27, 0.4, 0.12] },
      jambe: DEBOUT,
    },
    { aller: 1.8, retour: 1.3 },
  );

const surUnGenou = (bras: Bras): Pose => ({
  bassin: [0, 0.79, -0.24],
  penche: 74,
  tete: -20,
  bras: { main: [0.2, 0.47, 0.36], coude: [0.6, 0.2, -1], paume: [0, 0, 1] },
  brasDroit: bras,
  jambe: { cuisse: [0.02, -1, 0.1], tibia: [0, 0.05, -1], genou: [0, 0, 1] },
  jambeDroite: { pied: [0.26, 0, -0.18], genou: [0.2, 0, 1] },
});

export const tireurAssis = (bras: Bras, buste: number): Pose => ({
  bassin: [0, 0.5, -0.1],
  penche: buste,
  tete: -buste / 2,
  bras,
  jambe: { pied: [0.17, 0.2, 0.5], talon: -28, genou: [0.2, 1, 0.2] },
});

const sousLaBarre = (hauteur: number, buste: number): Pose => ({
  bassin: [0, hauteur, 0],
  penche: -buste,
  tete: 8,
  bras: { main: [0.36, 0.93, -0.42], coude: [1, -0.8, 0.3] },
  jambe: { pied: [0.12, 0, 0.72], talon: -40, genou: [0, 1, 0] },
});

export const TIRAGE = {
  traction: { azimut: 150, decor: BARRE_FIXE, cles: traction(0.42) },
  tractionLarge: { azimut: 150, decor: BARRE_FIXE, cles: traction(0.55) },
  tractionSupination: { azimut: 150, decor: BARRE_FIXE, cles: traction(0.24, SUPINATION) },
  tirageVertical: {
    porte: 'mains',
    azimut: 145,
    ancre: [0, 2.35, 0.24],
    decor: [
      { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.22] },
      { type: 'boudin', membre: 'cuisses', devant: 0.15 },
    ],
    cles: entre(
      assis({ penche: -4, bras: { main: [0.42, 1.68, 0.1], coude: [1, -0.4, 0] } }),
      assis({
        penche: -16,
        dos: -8,
        tete: 4,
        bras: { main: [0.42, 1.08, 0.14], coude: [0.7, -1, -0.3] },
      }),
    ),
  },
  tirageVerticalSerre: {
    porte: 'mains',
    azimut: 145,
    ancre: [0, 2.35, 0.24],
    decor: [
      { type: 'banc', de: [0, 0.4, 0.2], a: [0, 0.4, -0.22] },
      { type: 'boudin', membre: 'cuisses', devant: 0.15 },
    ],
    cles: entre(
      assis({
        penche: -4,
        bras: { main: [0.16, 1.68, 0.12], coude: [1, -0.4, 0.4], prise: [1, 0, 0] },
      }),
      assis({
        penche: -16,
        dos: -8,
        tete: 4,
        bras: { main: [0.16, 1.06, 0.2], coude: [0.5, -1, -0.4], prise: [1, 0, 0] },
      }),
    ),
  },
  tirageHorizontal: {
    porte: 'mains',
    azimut: 60,
    ancre: [0, 0.62, 1.35],
    decor: [
      { type: 'banc', de: [0, 0.35, 0.24], a: [0, 0.35, -0.4] },
      { type: 'caisson', lieu: [0, 0.2, 0.76], taille: [0.56, 0.4, 0.05] },
    ],
    cles: entre(
      tireurAssis({ main: [0.07, 0.86, 0.66], coude: [0.8, -0.5, 0], prise: [0, 1, 0] }, 18),
      tireurAssis({ main: [0.09, 0.8, 0.12], coude: [0.5, -0.3, -1], prise: [0, 1, 0] }, -6),
      { enHaut: 0.4 },
    ),
  },
  rowingBarre: { porte: 'mains', azimut: 58, cles: rowing(0.34) },
  rowingSupination: { porte: 'mains', azimut: 58, cles: rowing(0.26, SUPINATION) },
  rowingHalteres: { porte: 'mains', azimut: 58, cles: rowing(0.24, NEUTRE) },
  rowingUnBras: {
    porte: 'mains',
    azimut: -48,
    decor: [{ type: 'banc', de: [0.14, 0.38, 0.5], a: [0.14, 0.38, -0.72], largeur: 0.28 }],
    cles: entre(
      surUnGenou({ main: [0.27, 0.4, 0.27], coude: [0.4, 0.3, -1], prise: NEUTRE }),
      surUnGenou({ main: [0.25, 0.83, 0.02], coude: [0.3, 1, -0.7], prise: NEUTRE }),
      { enHaut: 0.35 },
    ),
  },
  rowingInverse: {
    azimut: 62,
    decor: [{ type: 'barreFixe', hauteur: 0.93, z: -0.42 }],
    cles: entre(sousLaBarre(0.37, 88), sousLaBarre(0.6, 68), { enHaut: 0.35 }),
  },
  rowingSuspendu: {
    porte: 'jointes',
    azimut: 62,
    ancre: [0, 2.25, 0.75],
    cles: ([0, 1] as const).map((tire) => ({
      duree: tire ? 1.2 : 1.6,
      pause: 0.3,
      pose: {
        bassin: [0, tire ? 0.84 : 0.72, tire ? -0.3 : -0.52],
        penche: tire ? -22 : -40,
        tete: 10,
        bras: tire
          ? { main: [0.24, 1.2, -0.28], coude: [0.4, -0.6, -1], prise: [0, 1, 0] }
          : { main: [0.18, 1.42, -0.22], coude: [0.8, -0.6, 0], prise: [0, 1, 0] },
        jambe: { pied: [0.13, 0, 0], talon: tire ? -14 : -26, genou: [0.1, 0.4, 1] },
      },
    })),
  },
  pulloverPoulie: {
    porte: 'mains',
    azimut: 60,
    ancre: [0, 2.1, 0.95],
    cles: entre(
      debout({
        penche: 28,
        bassin: [0, 0.87, -0.12],
        tete: -12,
        bras: { main: [0.22, 1.62, 0.6], coude: [1, 0.2, 0] },
      }),
      debout({
        penche: 14,
        bassin: [0, 0.88, -0.06],
        tete: -6,
        bras: { main: [0.22, 0.86, 0.22], coude: [1, 0, -0.5] },
      }),
      { enHaut: 0.35 },
    ),
  },
  shrug: {
    porte: 'mains',
    sousLesPieds: true,
    ancre: [0, 0.1, 0.4],
    azimut: 35,
    cles: entre(
      debout({ bras: { ...LE_LONG, prise: [-1, 0, 0.2] }, haussement: -3 }),
      debout({ bras: { ...LE_LONG, prise: [-1, 0, 0.2] }, haussement: 15 }),
      { aller: 0.8, retour: 1.2, enHaut: 0.5 },
    ),
  },
  souleveDeTerre: {
    porte: 'mains',
    azimut: 50,
    cles: entre(
      {
        bassin: [0, 0.54, -0.3],
        penche: 58,
        dos: -4,
        tete: -20,
        bras: { main: [0.3, 0.235, 0.1], coude: [0.5, 0, -1] },
        jambe: DEBOUT,
      },
      debout({ bras: { main: [0.3, 0.81, 0.13], coude: [0.5, 0, -1] } }),
      { aller: 1.5, retour: 1.6, enHaut: 0.45 },
    ),
  },
  souleveDeTerreSumo: {
    porte: 'mains',
    azimut: 35,
    cles: entre(
      {
        bassin: [0, 0.52, -0.2],
        penche: 44,
        dos: -4,
        tete: -14,
        bras: { main: [0.16, 0.235, 0.08], coude: [0.6, 0, -1] },
        jambe: SUMO,
      },
      debout({
        bassin: [0, 0.8, 0],
        bras: { main: [0.18, 0.74, 0.13], coude: [0.6, 0, -1] },
        jambe: SUMO,
      }),
      { aller: 1.5, retour: 1.6, enHaut: 0.45 },
    ),
  },
  souleveRoumain: {
    porte: 'mains',
    ancre: [0.13, 0.03, 0.05],
    azimut: 62,
    cles: roumain({ coude: [0.5, 0, -1] }),
  },
  souleveUneJambe: {
    porte: 'mains',
    azimut: 62,
    cles: entre(
      debout({
        jambe: { pied: [0.05, 0, 0], genou: [0.1, 0, 1] },
        jambeDroite: { cuisse: [0.02, -1, -0.06], tibia: [0, -1, -0.12] },
      }),
      {
        bassin: [0, 0.84, -0.12],
        penche: 76,
        tete: -24,
        bras: { main: [0.22, 0.44, 0.24], coude: [0.5, 0, -1] },
        jambe: { pied: [0.05, 0, 0], genou: [0.1, 0, 1] },
        jambeDroite: { cuisse: [0.02, 0.12, -1], tibia: [0, 0.06, -1], genou: [0, -1, 0] },
      },
      { aller: 1.8, retour: 1.4 },
    ),
  },
  goodMorning: {
    porte: 'dos',
    azimut: 62,
    cles: entre(
      debout({ bras: surLeBuste([0.44, 1.475, -0.15], [0.3, -1, -0.45]) }),
      {
        bassin: [0, 0.86, -0.22],
        penche: 74,
        dos: -4,
        tete: -26,
        bras: surLeBuste([0.44, 1.475, -0.15], [0.3, -1, -0.45]),
        jambe: DEBOUT,
      },
      { aller: 1.8, retour: 1.3 },
    ),
  },
  swing: {
    porte: 'jointes',
    azimut: 60,
    cles: [
      {
        duree: 0.75,
        pose: {
          bassin: [0, 0.76, -0.24],
          penche: 62,
          tete: -24,
          bras: { main: [0.045, 0.62, -0.1], coude: [1, 0, 0], prise: [-1, 0, 0] },
          jambe: { pied: [0.24, 0, 0], ouverture: 18, genou: [0.4, 0, 1] },
        },
      },
      {
        duree: 0.7,
        pause: 0.08,
        pose: debout({
          bassin: [0, 0.87, 0.02],
          penche: -4,
          bras: { main: [0.045, 1.36, 0.52], coude: [1, -0.4, 0], prise: [-1, 0, 0] },
          jambe: { pied: [0.24, 0, 0], ouverture: 18, genou: [0.4, 0, 1] },
        }),
      },
    ],
  },
  extensionLombaire: {
    azimut: 66,
    decor: [
      { type: 'banc', de: [0, 0.78, 0.08], a: [0, 0.6, -0.2], largeur: 0.42 },
      { type: 'boudin', membre: 'chevilles', devant: -0.09 },
    ],
    cles: ([128, 58] as const).map((buste) => ({
      duree: 1.6,
      pause: 0.3,
      pose: {
        bassin: [0, 0.94, 0.04],
        penche: buste,
        bras: surLeBuste([0.12, 1.28, 0.17], [1, -0.6, -0.2], [0, 1, 0]),
        jambe: {
          cuisse: [0.05, -0.6, -0.8],
          tibia: [0, -0.62, -0.78],
          genou: [0, -0.8, 0.6],
          pointe: [0, -0.9, 0.3],
        },
      },
    })),
  },
  superman: {
    azimut: 66,
    cles: ([0, 1] as const).map((leve) => ({
      duree: 1.1,
      pause: 0.4,
      pose: {
        bassin: [0, 0.15, 0],
        penche: leve ? 80 : 90,
        dos: leve ? -24 : 0,
        tete: leve ? -20 : -8,
        bras: {
          bras: [0.25, leve ? 0.3 : -0.12, 1],
          avant: [0, leve ? 0.25 : -0.05, 1],
          paume: [0, 0, 1],
        },
        jambe: {
          cuisse: [0.1, leve ? 0.3 : -0.08, -1],
          tibia: [0, leve ? 0.26 : 0, -1],
          genou: [0, -1, 0],
        },
      },
    })),
  },
} satisfies Record<string, Geste>;
