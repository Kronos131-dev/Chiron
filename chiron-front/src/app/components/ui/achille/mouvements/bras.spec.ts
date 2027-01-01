/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { centreDeMasse } from '../a-la-barre';
import { type Accessoire, jourAutourDe, piecesTenues } from '../accessoires';
import { decoder } from '../corps';
import { Deroule, harmoniserLeGeste } from '../deroule';
import { jourDevantSoi } from '../devant-soi';
import type { Geste } from '../geste';
import { BancDeMesure, Image, enDegres, etendue } from '../mesures';
import type { Bloc } from '../peau-d-appui';
import { sellerieDe, toucher } from '../sellerie';
import { LIRE, ecartsAuReleve, lieuDeLOs as os, troisPhases } from './lectures';
import { RELEVES_DES_BRAS } from './releves-des-bras';
import type { Releve } from './releves';
import { MOUVEMENTS } from '.';

const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const UNE_IMAGE_SUR = 6;

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

type Exercice = keyof typeof RELEVES_DES_BRAS;
const EXERCICES = Object.keys(RELEVES_DES_BRAS) as Exercice[];
const PORTES_PAR_LES_BRAS: Exercice[] = ['dips', 'dipsTriceps', 'dipsMachine', 'pompe'];
const COUDES_FIXES = EXERCICES.filter((exercice) => !PORTES_PAR_LES_BRAS.includes(exercice));
const AUX_HALTERES: Exercice[] = [
  'curl',
  'curlMarteau',
  'curlIncline',
  'curlInclineMarteau',
  'curlInclineInterieur',
  'curlInterieurAssis',
];
const ADOSSES: Exercice[] = [
  'curlIncline',
  'curlInclineMarteau',
  'curlInclineInterieur',
  'curlInterieurAssis',
  'dipsMachine',
];
const DEVANT_LES_CUISSES: [Exercice, Accessoire][] = [
  ['curlBarreCoudee', 'barre'],
  ['curlPoulie', 'barre'],
  ['curlMarteauCorde', 'corde'],
  ['extensionPoulieCorde', 'corde'],
  ['extensionPoulieEtrier', 'etrier'],
];
const SOUS_LA_POULIE: [Exercice, Accessoire][] = [
  ['extensionPoulieCorde', 'corde'],
  ['extensionPoulieEtrier', 'etrier'],
];
const AUX_BARRES: Exercice[] = ['dips', 'dipsTriceps'];
const LE_BASSIN: Bloc[] = ['bassin', 'reins', 'flancs'];
const LE_DEVANT: Bloc[] = ['tete', 'nuque', 'haut', 'poitrine', 'flancs', 'reins'];

const mainG = ({ posee }: Image) => posee.mains.G.prise;

describe.each(STATUES)('$statue, bras', ({ banc }) => {
  const { squelette } = banc;
  const passages = new Map<Exercice, ReturnType<typeof passer>>();

  function passer(exercice: Exercice) {
    const releve: Releve = RELEVES_DES_BRAS[exercice];
    const images = banc.rejouer(MOUVEMENTS[exercice]);
    const repere = AUX_BARRES.includes(exercice) || exercice === 'pompe' ? epaule : mainG;
    const auDepart = repere(images[0]);
    const phases = troisPhases(images, (image) => repere(image).distanceTo(auDepart));
    const geste: Geste = harmoniserLeGeste(MOUVEMENTS[exercice], squelette);
    return { releve, images, phases, geste };
  }

  const epaule = (image: Image) => os(image, 'brasHautG');
  const coude = (image: Image) => os(image, 'avantHautG');

  const jouer = (exercice: Exercice) => {
    if (!passages.has(exercice)) passages.set(exercice, passer(exercice));
    return passages.get(exercice)!;
  };
  const quelquesImages = (exercice: Exercice) =>
    jouer(exercice).images.filter((_, rang) => !(rang % UNE_IMAGE_SUR));

  const plusBasDe = (image: Image, blocs: Bloc[]) => {
    let plusBas = Infinity;
    for (const bloc of blocs) {
      squelette.parcourirLaPeau(image.posee, bloc, ({ y }) => (plusBas = Math.min(plusBas, y)));
    }
    return plusBas;
  };

  const neBougePas = (exercice: Exercice, noms: string[]) => {
    const { images } = jouer(exercice);
    for (const nom of noms) {
      for (const axe of ['x', 'y', 'z'] as const) {
        expect(etendue(images.map((image) => os(image, nom)[axe])), `${nom}, ${axe}`).toBeLessThan(
          CENTIMETRE / 2,
        );
      }
    }
  };

  describe.each(EXERCICES)('%s', (exercice) => {
    it('suit les angles relevés dans les sources', () => {
      const { releve, phases } = jouer(exercice);
      for (const { ou, lu, ecart } of ecartsAuReleve(releve, phases)) {
        expect(ecart, `${ou} : ${lu.toFixed(1)}`).toBeLessThan(JEU_EN_DEGRES);
      }
    });

    it('bouge les deux bras ensemble', () => {
      for (const { posee } of jouer(exercice).images) {
        const { G, D } = posee.mains;
        expect(G.prise.x + D.prise.x).toBeCloseTo(0, 3);
        expect(G.prise.y).toBeCloseTo(D.prise.y, 3);
        expect(G.prise.z).toBeCloseTo(D.prise.z, 3);
      }
    });
  });

  it.each(COUDES_FIXES)('%s garde les coudes et tout le corps immobiles', (exercice) => {
    neBougePas(exercice, ['avantHautG', 'avantHautD', 'brasHautG', 'bassin', 'cou', 'tete']);
    neBougePas(exercice, ['jambeG', 'jambeD', 'piedG', 'piedD']);
  });

  it.each(AUX_HALTERES)('%s ne fait pas passer l’haltère dans les cuisses', (exercice) => {
    for (const { posee } of quelquesImages(exercice)) {
      const jours = piecesTenues('halteres', posee.mains).map(jourAutourDe);
      let jour = Infinity;
      for (const bloc of ['bassin', 'jambes'] as const) {
        squelette.parcourirLaPeau(posee, bloc, (lieu) => {
          for (const jourDe of jours) jour = Math.min(jour, jourDe(lieu));
        });
      }
      expect(jour).toBeGreaterThan(-1.5 * CENTIMETRE);
    }
  });

  it.each(DEVANT_LES_CUISSES)('%s passe devant les cuisses, sans y entrer', (exercice, tenue) => {
    const { images, geste } = jouer(exercice);
    const ancre = geste.ancre && new Vector3(...geste.ancre);
    const jours = images.map(({ posee }) =>
      jourDevantSoi(squelette, posee, piecesTenues(tenue, posee.mains, ancre), LE_BASSIN),
    );
    expect(Math.min(...jours)).toBeGreaterThan(-0.5 * CENTIMETRE);
  });

  it.each(SOUS_LA_POULIE)('%s garde le câble devant le visage', (exercice, tenue) => {
    const { geste } = jouer(exercice);
    for (const { posee } of quelquesImages(exercice)) {
      const cable = piecesTenues(tenue, posee.mains, new Vector3(...geste.ancre!)).at(-1)!;
      expect(jourDevantSoi(squelette, posee, [cable], LE_DEVANT)).toBeGreaterThan(CENTIMETRE);
    }
  });

  it.each(ADOSSES)('%s garde le dos et les fessiers sur le siège', (exercice) => {
    const [assise, dossier] = sellerieDe(MOUVEMENTS[exercice]);
    for (const { posee } of quelquesImages(exercice)) {
      for (const { ecart } of [
        toucher(squelette, posee, dossier, 'haut')!,
        toucher(squelette, posee, assise, 'bassin')!,
      ]) {
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
      }
    }
  });

  describe.each(AUX_BARRES)('%s', (exercice) => {
    it('garde les mains sur les barres et le corps en équilibre au-dessus d’elles', () => {
      const { images, geste } = jouer(exercice);
      const barres = geste.decor!.find(({ type }) => type === 'paralleles')!;
      for (const image of images) {
        const main = mainG(image);
        expect(main.y).toBeCloseTo(1.18, 2);
        expect(Math.abs(main.z)).toBeLessThan(CENTIMETRE / 2);
        if ('ecart' in barres) expect(main.x).toBeCloseTo((barres.ecart as number) / 2, 2);
        const appui = centreDeMasse(image.posee).z;
        expect(appui).toBeGreaterThan(-CENTIMETRE);
        expect(appui).toBeLessThan(5 * CENTIMETRE);
      }
    });

    it('garde les barres hors du bassin', () => {
      for (const { posee } of quelquesImages(exercice)) {
        const main = posee.mains.G.prise;
        let large = 0;
        for (const bloc of ['bassin', 'jambes', 'flancs'] as const) {
          squelette.parcourirLaPeau(posee, bloc, ({ x, y, z }) => {
            if (Math.abs(y - main.y) < 0.018 && Math.abs(z) < 0.34)
              large = Math.max(large, Math.abs(x));
          });
        }
        expect(main.x - 0.018 - large).toBeGreaterThan(CENTIMETRE);
      }
    });
  });

  it('descend l’épaule juste sous le coude aux dips poitrine, à sa hauteur aux dips triceps', () => {
    const sousLeCoude = (exercice: Exercice) => {
      const { fin } = jouer(exercice).phases;
      return coude(fin).y - epaule(fin).y;
    };
    expect(sousLeCoude('dips')).toBeGreaterThan(2 * CENTIMETRE);
    expect(sousLeCoude('dips')).toBeLessThan(3 * CENTIMETRE);
    expect(Math.abs(sousLeCoude('dipsTriceps'))).toBeLessThan(CENTIMETRE / 2);
  });

  it('garde le levier de la machine à dips à sa longueur', () => {
    const { geste, images } = jouer('dipsMachine');
    const [, y, z] = geste.pivot!;
    const longueurs = images.map((image) => Math.hypot(mainG(image).y - y, mainG(image).z - z));
    expect(etendue(longueurs)).toBeLessThan(CENTIMETRE);
  });

  describe('à la pompe', () => {
    const exercice = 'pompe';

    it('garde le corps droit, des chevilles aux épaules et à la nuque', () => {
      for (const image of jouer(exercice).images) {
        const pente = (de: Vector3, a: Vector3) => enDegres(Math.atan2(a.y - de.y, a.z - de.z));
        const hanche = os(image, 'cuisseHautG');
        const jambes = pente(image.posee.chevilles.G, hanche);
        expect(Math.abs(pente(hanche, epaule(image)) - jambes)).toBeLessThan(2);
        const tete = pente(os(image, 'cou'), os(image, 'tete'));
        const buste = pente(hanche, os(image, 'cou'));
        expect(Math.abs(tete - buste)).toBeLessThan(5);
      }
    });

    it('effleure le sol de la poitrine en bas, sans y poser autre chose', () => {
      const { fin } = jouer(exercice).phases;
      const poitrine = plusBasDe(fin, ['poitrine', 'haut', 'flancs']);
      expect(poitrine).toBeGreaterThan(-0.5 * CENTIMETRE);
      expect(poitrine).toBeLessThan(CENTIMETRE);
      expect(plusBasDe(fin, ['tete'])).toBeGreaterThan(2 * CENTIMETRE);
      expect(plusBasDe(fin, ['bassin'])).toBeGreaterThan(0);
    });

    it('garde les mains et les pieds à leur place, épaules au-dessus des mains en haut', () => {
      const { images, phases } = jouer(exercice);
      for (const axe of ['x', 'y', 'z'] as const) {
        expect(etendue(images.map((image) => mainG(image)[axe]))).toBeLessThan(CENTIMETRE / 2);
        expect(etendue(images.map((image) => os(image, 'orteilsG')[axe]))).toBeLessThan(CENTIMETRE);
      }
      const { depart } = phases;
      expect(Math.abs(LIRE.brasDeProfil(depart, {}))).toBeLessThan(10);
      expect(Math.abs(epaule(depart).z - mainG(depart).z)).toBeLessThan(5 * CENTIMETRE);
    });

    it('pose les mains à une fois et demie la largeur des épaules', () => {
      const [auMoins, auPlus] = RELEVES_DES_BRAS.pompe.priseEnCarrures;
      const carrures =
        mainG(jouer(exercice).phases.fin).x / (squelette.auRepos('epaule', 'G').x + 0.022);
      expect(carrures).toBeGreaterThan(auMoins);
      expect(carrures).toBeLessThan(auPlus);
    });

    it('descend et remonte en trois secondes environ', () => {
      const { duree } = new Deroule(jouer(exercice).geste);
      expect(duree).toBeCloseTo(3.3, 1);
    });
  });

  describe('à la pompe sur les genoux', () => {
    const images = () => banc.rejouer(MOUVEMENTS.pompeGenoux);
    const enBas = (jouees: Image[]) => jouees.reduce((a, b) => (epaule(b).y < epaule(a).y ? b : a));

    it('effleure le sol de la poitrine, sans que le bassin y entre', () => {
      const fin = enBas(images());
      expect(plusBasDe(fin, ['poitrine', 'haut', 'flancs'])).toBeGreaterThan(-0.5 * CENTIMETRE);
      expect(plusBasDe(fin, ['poitrine', 'haut', 'flancs'])).toBeLessThan(CENTIMETRE);
      expect(plusBasDe(fin, ['bassin'])).toBeGreaterThan(-0.5 * CENTIMETRE);
    });

    it('garde les genoux posés et les mains à leur place', () => {
      const jouees = images();
      for (const image of jouees.filter((_, rang) => rang % UNE_IMAGE_SUR === 0)) {
        expect(Math.abs(plusBasDe(image, ['genoux', 'jambes']))).toBeLessThan(CENTIMETRE);
      }
      expect(etendue(jouees.map((image) => os(image, 'jambeG').z))).toBeLessThan(CENTIMETRE);
      for (const axe of ['x', 'y', 'z'] as const) {
        expect(etendue(jouees.map((image) => mainG(image)[axe]))).toBeLessThan(CENTIMETRE / 2);
      }
    });
  });
});
