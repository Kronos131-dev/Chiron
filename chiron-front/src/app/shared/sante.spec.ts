import { describe, expect, it } from 'vitest';
import type { SanteActiviteDto, SanteJour, SanteSommeil } from '../service/chiron-api';
import {
  CARTES,
  DISPOSITION_DORIGINE,
  DonneesSante,
  assemblerLesJours,
  carteARemplir,
  deplacerCarte,
  estFavorable,
  heureDepuisLaSoiree,
  minutesDepuisLaSoiree,
  moyenneDeReference,
  placerLesCartes,
  regularite,
  serie,
} from './sante';
import { decalerLeJour } from '../util/dates';

const JOUR = '2026-12-23';
const VIDE: DonneesSante = { jours: [], nuits: [], activites: [], formes: [] };

const mesures = (date: string, pas: number) => ({ date, pas }) as SanteJour;
const nuit = (date: string, debut: string, fin: string, reste: Partial<SanteSommeil> = {}) =>
  ({ date, debut, fin, sieste: false, minutesEndormi: 420, ...reste }) as SanteSommeil;

describe('santé', () => {
  it('garde la nuit la plus longue et met les siestes à part', () => {
    const jours = assemblerLesJours(
      {
        ...VIDE,
        nuits: [
          nuit(JOUR, `${JOUR}T00:10:00`, `${JOUR}T07:00:00`),
          nuit(JOUR, `${JOUR}T08:00:00`, `${JOUR}T09:00:00`, { minutesEndormi: 50 }),
          nuit(JOUR, `${JOUR}T14:00:00`, `${JOUR}T14:30:00`, { minutesEndormi: 25, sieste: true }),
        ],
      },
      JOUR,
      3,
    );

    expect(jours).toHaveLength(3);
    expect(jours[2].nuit?.minutesEndormi).toBe(420);
    expect(jours[2].siestes).toHaveLength(1);
  });

  it('compare un jour à ceux qui le précèdent, jamais à lui-même', () => {
    const donnees = {
      ...VIDE,
      jours: [0, 1, 2, 3, 4, 5].map((n) =>
        mesures(decalerLeJour(JOUR, -n), n === 0 ? 90_000 : 8000),
      ),
    };
    const jours = assemblerLesJours(donnees, JOUR, 40);

    expect(moyenneDeReference(jours, 'pas', JOUR)).toBe(8000);
    expect(moyenneDeReference(jours, 'pas', decalerLeJour(JOUR, -2))).toBeNull();
  });

  it('lit un cœur au repos plus bas comme une bonne nouvelle', () => {
    expect(estFavorable(-3, 'bas')).toBe(true);
    expect(estFavorable(-3, 'haut')).toBe(false);
    expect(estFavorable(-3, 'neutre')).toBeNull();
  });

  it('mesure les couchers de part et d’autre de minuit sur la même échelle', () => {
    expect(minutesDepuisLaSoiree('2026-12-22T23:30:00', JOUR)).toBe(330);
    expect(minutesDepuisLaSoiree('2026-12-23T00:30:00', JOUR)).toBe(390);
    expect(heureDepuisLaSoiree(360)).toBe('00:00');
    expect(heureDepuisLaSoiree(-30)).toBe('17:30');
  });

  it('attend quatre nuits avant de parler de régularité', () => {
    const nuits = [0, 1, 2, 3].map((n) => {
      const jour = decalerLeJour(JOUR, -n);
      return nuit(jour, `${jour}T00:${n % 2 ? '40' : '00'}:00`, `${jour}T07:00:00`);
    });

    expect(regularite(assemblerLesJours({ ...VIDE, nuits }, JOUR, 20), JOUR)?.ecart).toBe(10);
    expect(
      regularite(assemblerLesJours({ ...VIDE, nuits: nuits.slice(1) }, JOUR, 20), JOUR),
    ).toBeNull();
  });

  it("place chaque carte une seule fois à l'origine", () => {
    expect(DISPOSITION_DORIGINE.map(({ cle }) => cle).sort()).toEqual(Object.keys(CARTES).sort());
  });

  it('ignore une carte inconnue et ajoute les nouvelles à la fin', () => {
    const cartes = placerLesCartes([
      { cle: 'inventee', large: true, visible: true },
      { cle: 'pas', large: true, visible: false },
    ]);

    expect(cartes[0]).toEqual({ cle: 'pas', large: true, visible: false });
    expect(cartes).toHaveLength(DISPOSITION_DORIGINE.length);
  });

  it('déplace une carte sans bouger celles qui sont masquées', () => {
    const cartes = placerLesCartes([]).slice(0, 4);
    const [a, b, c, d] = cartes.map(({ cle }) => cle);

    expect(deplacerCarte(cartes, [a, c, d], 2, 0).map(({ cle }) => cle)).toEqual([d, b, a, c]);
  });

  it('laisse de côté une séance oubliée ouverte, sans compter zéro minute pour autant', () => {
    const seance = (dureeMin: number | null) =>
      ({ startTime: `${JOUR}T18:00:00`, dureeMin }) as SanteActiviteDto;
    const entrainement = (...activites: SanteActiviteDto[]) =>
      serie(assemblerLesJours({ ...VIDE, activites }, JOUR, 1), 'dureeActivites', JOUR, 1)[0]
        .valeur;

    expect(entrainement(seance(60), seance(null))).toBe(60);
    expect(entrainement(seance(null))).toBeNull();
  });

  it('ne propose pas de carte pour une mesure jamais reçue', () => {
    const jours = assemblerLesJours({ ...VIDE, jours: [mesures(JOUR, 100)] }, JOUR, 5);

    expect(carteARemplir(jours, 'pas')).toBe(true);
    expect(carteARemplir(jours, 'vfc')).toBe(false);
    expect(carteARemplir(jours, 'stades')).toBe(false);
  });
});
