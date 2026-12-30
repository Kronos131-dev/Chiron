import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import catalogue from '../../../scripts/poses/catalogue.json';
import { imageDeLaPose, nomDeLaPose } from './poses';

const SQUAT = {
  nomEn: 'Barbell Squat',
  typeEquipement: 'BARRE',
  mouvement: 'SQUAT',
  musclePrincipal: 'QUADRICEPS',
  musclesSecondaires: [],
};

describe('imageDeLaPose', () => {
  it('trouve l’image du mouvement et du muscle travaillé', () => {
    expect(imageDeLaPose(SQUAT, 'achille')).toBe('/images/poses/squat-barre-quadriceps.webp');
  });

  it('montre la statue choisie', () => {
    expect(imageDeLaPose(SQUAT, 'atalante')).toBe(
      '/images/poses-atalante/squat-barre-quadriceps.webp',
    );
  });

  it('ne rend rien pour un exercice sans geste connu', () => {
    expect(imageDeLaPose({ ...SQUAT, nomEn: 'Unheard-of Lift' }, 'achille')).toBeNull();
  });

  it.each(['poses', 'poses-atalante'])(
    'a dans %s une image prête pour chaque exercice du catalogue, et aucune de trop',
    (dossier) => {
      const attendues = new Set(catalogue.map((exercice) => `${nomDeLaPose(exercice)}.webp`));

      expect(readdirSync(`public/images/${dossier}`).sort()).toEqual([...attendues].sort());
    },
  );
});
