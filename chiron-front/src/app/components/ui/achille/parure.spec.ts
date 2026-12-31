/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { MathUtils, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { mesurerLaCeinture, plafondSousLaCeinture } from './ceinture';
import { decoder } from './corps';
import { Deroule, harmoniserLeGeste } from './deroule';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { Parure } from './parure';
import { Squelette } from './pose';
import { type Banc, type Plan, planDe } from './sellerie';

const SHORT = 6;
const IMAGES = 40;
const CENTIMETRE = 0.01;
const DEMI_SIEGE = 0.15;
const TOUT_UN_GESTE_MS = 20_000;
const LARGEUR_DU_DEVANT = 0.18;
const PENTE_D_UNE_POINTE = 45;
const PAS_DES_CHEVEUX = 1 / 30;
const QUEUE_A_L_HORIZONTALE = 75;
const VERS_LE_BAS = new Vector3(0, -1, 0);

describe.each(['achille-v4', 'atalante-v2'])('la jupe de %s', (statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const corps = decoder(new Uint8Array(octets).buffer);
  const squelette = new Squelette(corps);
  const jupe = corps.parures.find(({ os }) => os.some((nom) => nom.startsWith('pan')))!;
  const ceinture = mesurerLaCeinture(corps.peau)!;

  const basDuShort = () => {
    const { position, matiere } = corps.peau.attributes;
    let bas = Infinity;
    for (let sommet = 0; sommet < position.count; sommet++) {
      if (Math.round(matiere.getX(sommet)) === SHORT) bas = Math.min(bas, position.getY(sommet));
    }
    return bas;
  };

  const jouer = (nom: NomDeGeste, sieges: Plan[] = []) => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    const intervalle = deroule.duree / IMAGES;
    const poses = Array.from({ length: IMAGES }, (_, rang) =>
      squelette.poser(deroule.poseA(rang * intervalle)),
    );
    const parure = new Parure(jupe, squelette, ceinture);
    parure.asseoirSur(sieges);
    parure.installer([poses[0]], 0, [null]);
    return poses.map((pose) => {
      parure.suivre(pose, intervalle);
      return { pose, pans: parure.os.map(({ matrixWorld }) => matrixWorld.clone()) };
    });
  };

  const lieu = (pan: Matrix4) => new Vector3().setFromMatrixPosition(pan);
  const nomsDesPans = Object.keys(jupe.chaines);
  const bouts = (pans: Matrix4[]) =>
    nomsDesPans.map((nom) => {
      const [ceinture, ourlet] = [0, 3].map((rang) => lieu(pans[jupe.os.indexOf(`${nom}${rang}`)]));
      return ourlet.sub(ceinture).normalize();
    });

  it.each<NomDeGeste>(['rowingMachine', 'tirageVertical', 'developpeMachine'])(
    'reste sous les fesses au lieu de glisser par le côté du siège, dans %s',
    (nom) => {
      const { z: milieu } = squelette.pivot('bassin');
      const auMilieuDuDos = nomsDesPans.filter((pan) => {
        const [[x, , z]] = jupe.chaines[pan];
        return z < milieu && Math.abs(x) < LARGEUR_DU_DEVANT / 3;
      });
      const sieges = MOUVEMENTS[nom].decor!.filter(({ type }) => type === 'banc') as Banc[];
      expect(auMilieuDuDos.length).toBeGreaterThan(1);
      for (const { pans } of jouer(nom, sieges.map(planDe))) {
        for (const pan of auMilieuDuDos) {
          const maillons = [1, 2, 3].map((rang) => lieu(pans[jupe.os.indexOf(`${pan}${rang}`)]));
          for (const { x } of maillons) expect(Math.abs(x), pan).toBeLessThan(DEMI_SIEGE);
        }
      }
    },
  );

  it('porte un short opaque dessous', () => {
    expect(basDuShort()).toBeLessThan(0.8);
  });

  it.each<NomDeGeste>(['developpeMachine', 'ecarteMachine', 'developpeMilitaire'])(
    'reste sous la ceinture, dans %s, même quand la cuisse remonte plus haut qu’elle',
    (nom) => {
      for (const { pose, pans } of jouer(nom)) {
        const { position, rotation } = pose.os.get('bassin')!;
        const versLeRepos = rotation.clone().invert();
        jupe.os.forEach((os, rang) => {
          if (!/^pan\d+_[1-3]$/.test(os)) return;
          const { x, y, z } = lieu(pans[rang])
            .sub(position)
            .applyQuaternion(versLeRepos)
            .add(squelette.pivot('bassin'));
          const depasse = y - plafondSousLaCeinture(ceinture, x, z);
          expect(depasse, os).toBeLessThan(CENTIMETRE);
        });
      }
    },
  );

  it('descend plus bas que le short', () => {
    jupe.geometrie.computeBoundingBox();
    const basDeLaJupe = jupe.geometrie.boundingBox!.min.y;
    expect(basDuShort() - basDeLaJupe).toBeGreaterThan(2 * CENTIMETRE);
  });

  it.each<[NomDeGeste, number]>([
    ['souleveRoumain', 12],
    ['rowingBarre', 8],
    ['oiseau', 12],
    ['swingUnBras', 32],
    ['squat', 40],
  ])(
    'retombe derrière au lieu de se dresser, buste penché, dans %s',
    (nom, ecartAuPlus) => {
      const { z: milieu } = squelette.pivot('bassin');
      const derriere = nomsDesPans.filter((pan) => {
        const [[x, , z]] = jupe.chaines[pan];
        return z < milieu && Math.abs(x) < LARGEUR_DU_DEVANT / 2;
      });
      expect(derriere.length).toBeGreaterThan(1);
      const images = jouer(nom);
      const inclinaison = ({ pose }: (typeof images)[number]) =>
        new Vector3(0, -1, 0).applyQuaternion(pose.os.get('bassin')!.rotation).angleTo(VERS_LE_BAS);
      const { pans } = images.reduce((a, b) => (inclinaison(b) > inclinaison(a) ? b : a));
      for (const pan of derriere) {
        const [attache, ourlet] = jupe.chaines[pan].slice(-2).map((point) => new Vector3(...point));
        const tombee = ourlet
          .sub(attache)
          .transformDirection(pans[jupe.os.indexOf(`${pan}3`)])
          .angleTo(VERS_LE_BAS);
        expect(MathUtils.radToDeg(tombee)).toBeLessThan(ecartAuPlus);
      }
    },
    TOUT_UN_GESTE_MS,
  );

  it(
    'ne se retourne jamais, même la tête en bas',
    () => {
      for (const { pose, pans } of jouer('pompePoirier')) {
        const { rotation } = pose.os.get('bassin')!;
        const versLesPieds = new Vector3(0, -1, 0).applyQuaternion(rotation);
        for (const pan of bouts(pans)) expect(pan.dot(versLesPieds)).toBeGreaterThan(0);
      }
    },
    TOUT_UN_GESTE_MS,
  );

  it(
    'se pose sur les cuisses au plus bas du squat',
    () => {
      const images = jouer('squat');
      const { pose, pans } = images[Math.floor(IMAGES / 2)];
      const hanche = pose.os.get('cuisseHautG')!.position;
      const genou = pose.os.get('jambeG')!.position;
      const tissuLibre = pans.filter((_, rang) => /^pan\d+_[1-9]$/.test(jupe.os[rang]));
      const surLaCuisse = tissuLibre.map(lieu).flatMap((point) => {
        const part = (point.z - hanche.z) / (genou.z - hanche.z);
        const axe = hanche.clone().lerp(genou, part);
        const dessus = part > 0.3 && part < 1 && Math.abs(point.x - axe.x) < 5 * CENTIMETRE;
        return dessus ? [point.y - axe.y] : [];
      });
      expect(surLaCuisse.length).toBeGreaterThan(0);
      expect(Math.min(...surLaCuisse)).toBeGreaterThan(5 * CENTIMETRE);
    },
    TOUT_UN_GESTE_MS,
  );

  it.each<NomDeGeste>(['squat', 'squatAvant', 'squatGobelet', 'squatLarge'])(
    'garde un ourlet sans pointe devant, au plus bas de %s',
    (nom) => {
      const { pans } = jouer(nom)[Math.floor(IMAGES / 2)];
      const ourlet = nomsDesPans
        .map((pan) => lieu(pans[jupe.os.indexOf(`${pan}3`)]))
        .filter(({ x, z }) => z > 0 && Math.abs(x) < LARGEUR_DU_DEVANT)
        .sort((a, b) => a.x - b.x);
      expect(ourlet.length).toBeGreaterThan(2);
      const milieu = ourlet.reduce((a, b) => (Math.abs(b.x) < Math.abs(a.x) ? b : a));
      for (const bord of [ourlet[0], ourlet[ourlet.length - 1]]) {
        const pente = Math.atan2(bord.y - milieu.y, Math.abs(bord.x - milieu.x));
        expect(MathUtils.radToDeg(pente)).toBeLessThan(PENTE_D_UNE_POINTE);
      }
    },
    TOUT_UN_GESTE_MS,
  );
});

describe('la queue de cheval d’Atalante', () => {
  const corps = decoder(
    new Uint8Array(readFileSync('public/images/achille/atalante-v2.bin')).buffer,
  );
  const squelette = new Squelette(corps);
  const cheveux = corps.parures.find(({ chaines }) => 'queue' in chaines)!;
  const maillons = cheveux.os
    .map((nom, rang) => ({ nom, rang }))
    .filter(({ nom }) => /^queue\d/.test(nom))
    .map(({ rang }) => rang);

  const plusGrandEcart = (nom: NomDeGeste) => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    const parure = new Parure(cheveux, squelette);
    parure.installer([squelette.poser(deroule.poseA(0))], 0, [null]);
    const direction = () => {
      const [racine, pointe] = [maillons[0], maillons[maillons.length - 1]].map((rang) =>
        new Vector3().setFromMatrixPosition(parure.os[rang].matrixWorld),
      );
      return pointe.sub(racine).normalize();
    };
    let ecart = 0;
    for (let instant = 0; instant < deroule.duree; instant += PAS_DES_CHEVEUX) {
      const pose = squelette.poser(deroule.poseA(instant));
      parure.suivre(pose, PAS_DES_CHEVEUX);
      const teteDroite = new Vector3(0, 1, 0).applyQuaternion(pose.os.get('tete')!.rotation).y;
      if (teteDroite > 0.6) ecart = Math.max(ecart, direction().angleTo(VERS_LE_BAS));
    }
    return MathUtils.radToDeg(ecart);
  };

  it.each<NomDeGeste>(['squat', 'burpee', 'jumpingJack', 'course', 'souleveDeTerre', 'traction'])(
    'retombe toujours dans %s, sans jamais partir en l’air',
    (nom) => {
      expect(plusGrandEcart(nom)).toBeLessThan(QUEUE_A_L_HORIZONTALE);
    },
    TOUT_UN_GESTE_MS,
  );
});
