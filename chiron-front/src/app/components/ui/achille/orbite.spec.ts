import { PerspectiveCamera, Vector3 } from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { Orbite } from './orbite';

const CORPS = [-0.4, 0.4].flatMap((x) => [0, 1.8].map((y) => new Vector3(x, y, 0)));

describe('Orbite', () => {
  let camera: PerspectiveCamera;
  let orbite: Orbite;

  beforeEach(() => {
    camera = new PerspectiveCamera(30, 1, 0.1, 30);
    orbite = new Orbite(camera);
    orbite.ajuster(400, 400, { haut: 0, bas: 0 });
    orbite.encadrer(new Vector3(0, 0.9, 0), CORPS, 1);
    orbite.viser(0);
    orbite.placer();
  });

  const recul = () => camera.position.distanceTo(orbite.centre);
  const laisserFaire = (secondes: number) => {
    for (let i = 0; i < secondes * 60; i++) orbite.suivre(1 / 60);
    orbite.placer();
  };
  const alEcran = (point: Vector3) => {
    camera.updateMatrixWorld();
    return point.clone().project(camera);
  };

  it('fait un tour complet sans butée', () => {
    orbite.tourner(Math.PI, 0);
    orbite.placer();
    expect(camera.position.z).toBeLessThan(0);

    orbite.tourner(Math.PI, 0);
    orbite.placer();
    expect(camera.position.z).toBeGreaterThan(0);
  });

  it('monte presque à la verticale et descend au ras du sol sans passer dessous', () => {
    orbite.tourner(0, 10);
    orbite.placer();
    expect(camera.position.y).toBeGreaterThan(recul() * 0.95);

    orbite.tourner(0, -10);
    orbite.placer();
    expect(camera.position.y).toBeGreaterThan(0);
  });

  it('garde tout le corps dans la partie libre de l’image, sous tous les angles', () => {
    orbite.ajuster(400, 800, { haut: 120, bas: 200 });
    for (const [azimut, elevation] of [
      [0.4, 0.2],
      [1.1, 0.5],
      [1.6, 0.6],
    ]) {
      orbite.tourner(azimut, elevation);
      orbite.placer();
      for (const point of CORPS) {
        const { x, y } = alEcran(point);
        expect(Math.abs(x)).toBeLessThan(1);
        expect(y).toBeLessThan(1 - (2 * 120) / 800);
        expect(y).toBeGreaterThan(-1 + (2 * 200) / 800);
      }
    }
  });

  it('zoome vers le point visé, dans des bornes', () => {
    const avant = recul();
    orbite.zoomer(2);
    orbite.placer();
    expect(recul()).toBeCloseTo(avant / 2, 1);

    orbite.zoomer(1000);
    orbite.placer();
    expect(recul()).toBeGreaterThan(avant / 5);
  });

  it('laisse sous les doigts le point que l’on zoome', () => {
    const epaule = new Vector3(0.3, 1.5, 0);
    const avant = alEcran(epaule);

    orbite.zoomer(1.5, avant.x, avant.y);
    orbite.placer();
    const apres = alEcran(epaule);

    expect(apres.x).toBeCloseTo(avant.x, 1);
    expect(apres.y).toBeCloseTo(avant.y, 1);
  });

  it('continue sur sa lancée puis s’arrête', () => {
    orbite.lancer(3, 0);
    laisserFaire(0.2);
    expect(orbite.azimut).toBeGreaterThan(0.3);

    laisserFaire(4);
    expect(orbite.enMouvement).toBe(false);
  });

  it('revient à la vue conseillée par le plus court chemin', () => {
    orbite.tourner(2 * Math.PI - 0.5, 0.4);
    const depart = orbite.azimut;
    orbite.regarderDepuis('conseillee');
    laisserFaire(2);

    expect(Math.abs(orbite.azimut - depart)).toBeCloseTo(0.5);
    expect(orbite.azimut % (2 * Math.PI)).toBeCloseTo(0);
  });

  it('tourne d’elle-même jusqu’à ce qu’on la reprenne en main', () => {
    orbite.faireLeTour(true);
    laisserFaire(1);
    expect(orbite.azimut).toBeGreaterThan(0.2);

    orbite.tourner(0.01, 0);
    expect(orbite.enMouvement).toBe(false);
  });

  it('avance avec l’athlète sans changer ni l’angle ni la taille à l’écran', () => {
    const [hanche, distance] = [new Vector3(0, 0.9, 0), recul()];
    const avant = alEcran(hanche);

    orbite.accompagner(new Vector3(0, 0, 2.4));
    orbite.placer();

    const apres = alEcran(hanche.clone().setZ(2.4));
    expect(recul()).toBeCloseTo(distance);
    expect(apres.x).toBeCloseTo(avant.x);
    expect(apres.y).toBeCloseTo(avant.y);
  });
});
