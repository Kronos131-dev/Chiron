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
    expect(imageDeLaPose(SQUAT)).toBe('/images/poses/squat-barre-quadriceps.webp');
  });

  it('ne rend rien pour un exercice sans geste connu', () => {
    expect(imageDeLaPose({ ...SQUAT, nomEn: 'Unheard-of Lift' })).toBeNull();
  });

  it('a une image prête pour chaque exercice du catalogue, et aucune de trop', () => {
    const attendues = new Set(catalogue.map((exercice) => `${nomDeLaPose(exercice)}.webp`));

    expect(readdirSync('public/images/poses').sort()).toEqual([...attendues].sort());
  });
});
