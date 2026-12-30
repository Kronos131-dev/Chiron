/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import catalogue from '../../../../../../scripts/poses/catalogue.json';
import { demonstrationDe } from '../../../../shared/gestes';
import { decoder } from '../corps';
import {
  BancDeMesure,
  Contact,
  Image,
  elevationDuBras,
  etendue,
  flexionDeLaHanche,
  flexionDuCoude,
  flexionDuGenou,
  inclinaisonDeLaCuisse,
  inclinaisonDuTronc,
} from '../mesures';
import { Angle, Fiche, REFERENCES, Repere } from './references';
import { MOUVEMENTS, NomDeGeste } from '.';

const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const JEU_D_UN_REPERE = 2.5 * CENTIMETRE;
const UNE_IMAGE_SUR = 2;

const octets = readFileSync('public/images/achille/achille-v2.bin');
const banc = new BancDeMesure(decoder(new Uint8Array(octets).buffer));
const FICHES = Object.entries(REFERENCES) as [NomDeGeste, Fiche][];

const ANGLES: Record<Angle, (image: Image) => number> = {
  coude: ({ posee }) => flexionDuCoude(posee, 'G'),
  bras: ({ posee }) => elevationDuBras(posee, 'G'),
  hanche: ({ posee }) => flexionDeLaHanche(posee, 'G'),
  genou: ({ posee }) => flexionDuGenou(posee, 'G'),
  cuisse: ({ posee }) => inclinaisonDeLaCuisse(posee, 'G'),
  tronc: ({ posee }) => inclinaisonDuTronc(posee),
};

const lieuDe = ({ posee }: Image, repere: Repere) => {
  if (repere === 'main') return posee.mains.G.prise;
  const os = { bassin: 'bassin', epaule: 'brasHautG', tete: 'tete', pied: 'piedG' }[repere];
  return posee.os.get(os)!.position;
};

const deplacement = (images: Image[], repere: Repere): number =>
  Math.max(
    ...(['x', 'y', 'z'] as const).map((axe) =>
      etendue(images.map((image) => lieuDe(image, repere)[axe])),
    ),
  );

// WHY: la peau de l'épaule touche celle du cou dès que le bras se lève, sur la statue comme sur un
// athlète. Un coussin s'enfonce, et la cuisse vient contre le ventre en bas d'une flexion.
const tolere = ({ quoi, dans }: Contact): number => {
  if (/^bras[GD]$/.test(quoi) && dans === 'tete') return 5 * CENTIMETRE;
  if (quoi.startsWith('cuir') || quoi.startsWith('jambe')) return 4 * CENTIMETRE;
  return 2.7 * CENTIMETRE;
};

describe('les fiches de référence', () => {
  it.each(FICHES)('mène de chaque exercice au geste de sa fiche : %s', (geste, { exercices }) => {
    const trouves = exercices.map(
      (nom) => demonstrationDe(catalogue.find(({ nomEn }) => nomEn === nom)!)?.geste,
    );
    expect(trouves).toEqual(exercices.map(() => geste));
  });

  it('citent toutes au moins une source', () => {
    const sansSource = FICHES.filter(
      ([, { sources }]) => !sources.length || sources.some((lien) => !lien.startsWith('https://')),
    );
    expect(sansSource).toEqual([]);
  });

  describe.each(FICHES)('%s', (nom, { amplitude, immobile }) => {
    const images = banc.rejouer(MOUVEMENTS[nom]);

    it('va au bout de son amplitude, sans la dépasser', () => {
      for (const [angle, [petit, grand]] of Object.entries(amplitude) as [
        Angle,
        [number, number],
      ][]) {
        const valeurs = images.map(ANGLES[angle]);
        const [mini, maxi] = [Math.min(...valeurs), Math.max(...valeurs)];
        expect(Math.abs(mini - petit), `${angle} au plus petit : ${mini}`).toBeLessThan(
          JEU_EN_DEGRES,
        );
        expect(Math.abs(maxi - grand), `${angle} au plus grand : ${maxi}`).toBeLessThan(
          JEU_EN_DEGRES,
        );
      }
    });

    it('garde immobile ce qui doit l’être', () => {
      for (const repere of immobile) {
        expect(deplacement(images, repere), repere).toBeLessThan(JEU_D_UN_REPERE);
      }
    });

    it('ne fait entrer ni un membre ni un agrès dans le corps', () => {
      const exercice = REFERENCES[nom as keyof typeof REFERENCES].exercices[0];
      const { charge } = demonstrationDe(catalogue.find(({ nomEn }) => nomEn === exercice)!)!;
      const contacts = banc.contacts(
        MOUVEMENTS[nom],
        charge,
        images.filter((_, rang) => rang % UNE_IMAGE_SUR === 0),
      );
      const penetrations = contacts
        .filter((contact) => contact.profondeur > tolere(contact))
        .map(
          ({ quoi, dans, profondeur, instant }) =>
            `${quoi} > ${dans} : ${(profondeur * 100).toFixed(1)} cm à ${instant.toFixed(2)} s`,
        );
      expect(penetrations).toEqual([]);
    }, 20_000);
  });
});
