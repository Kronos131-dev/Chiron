/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { MathUtils, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Deroule, harmoniserLeGeste } from './deroule';
import { estUnAppui, RAYON_DE_LA_BARRE } from './contours';
import { decoder } from './corps';
import type { Exigence, Geste } from './geste';
import { BancDeMesure } from './mesures';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { CONTACTS, EXIGENCES } from './mouvements/contacts';
import { COUDES_FIXES } from './mouvements/coudes-fixes';
import type { CorpsPose, Cote } from './pose';

const COTES: Cote[] = ['G', 'D'];
const IMAGES_PAR_SECONDE = 6;
const CENTIMETRE = 0.01;
const DANS_LA_CHAIR = -1.6 * CENTIMETRE;
const AU_CONTACT = 1.6 * CENTIMETRE;
const LE_LONG_DES_JAMBES = 2.5 * CENTIMETRE;
const EPAISSEUR_DES_MAINS = 3.2 * CENTIMETRE;
const DANS_LES_DOIGTS = 0.8 * CENTIMETRE;
const PRES_DU_SOL = 1.5 * CENTIMETRE;
const LARGEUR_DU_BUSTE = 0.2;
const LARGEUR_DES_JAMBES = 0.33;
const LARGEUR_JAMBES_ECARTEES = 0.55;
const UN_SOMMET_SUR = 5;
const TOUT_UN_GESTE_MS = 20_000;

const BUSTE = /^(thorax|cotes|lombes|bassin|hanche|clavicule|cou)/;
const POITRINE = /^(thorax|cotes)/;
const JAMBES = /^(bassin|hanche|cuisse|genou|jambe)/;

const SQUATS_PROFONDS = [
  'squat',
  'squatAvant',
  'squatGobelet',
  'squatLibre',
  'squatLarge',
  'squatSerre',
] satisfies NomDeGeste[];

// WHY: jambes écartées, les mains descendent devant les cuisses et non à côté : ce sont les doigts qui les
// frôlent, et la barre reste à une épaisseur de main.
const MAINS_ENTRE_LES_JAMBES: NomDeGeste[] = ['souleveJambesEcartees', 'souleveDeTerreSumo'];

const PRISES_A_PLEINE_MAIN = [
  'developpeCouche',
  'souleveDeTerre',
  'traction',
  'developpeMilitaire',
] satisfies NomDeGeste[];

const COUDES_IMMOBILES = Object.keys(COUDES_FIXES) as NomDeGeste[];

const TENUS_A_DEUX_MAINS = [
  'curlBarre',
  'curlBarreCoudee',
  'curlLarge',
  'extensionPoulie',
  'extensionPoulieEtrier',
  'extensionNuque',
  'barreAuFront',
  'landmineDemiTour',
] satisfies NomDeGeste[];

const etendue = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);

const gestesOu = (convient: (geste: Geste) => boolean) =>
  (Object.keys(MOUVEMENTS) as NomDeGeste[]).filter((nom) => convient(MOUVEMENTS[nom]));
const exigent = (type: Exigence['type']) => gestesOu(({ exigence }) => exigence?.type === type);

const milieuDesMains = ({ mains }: CorpsPose) =>
  mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);

function mesurer(statue: string) {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  const corps = decoder(new Uint8Array(octets).buffer);
  const banc = new BancDeMesure(corps);
  const { squelette } = banc;
  const { position, skinIndex, skinWeight } = corps.peau.attributes;
  const pivots = corps.os.map((nom) => squelette.pivot(nom));

  const osDominant = (sommet: number) => {
    const poids = [0, 1, 2, 3].map((rang) => skinWeight.getComponent(sommet, rang));
    return corps.os[skinIndex.getComponent(sommet, poids.indexOf(Math.max(...poids)))];
  };
  const sommetsDe = (region: RegExp) =>
    Array.from({ length: position.count }, (_, sommet) => sommet).filter((sommet) =>
      region.test(osDominant(sommet)),
    );
  const regions = {
    buste: sommetsDe(BUSTE),
    poitrine: sommetsDe(POITRINE),
    jambes: sommetsDe(JAMBES),
  };

  const point = new Vector3();
  const peauPosee = ({ os }: CorpsPose, sommet: number): Vector3 => {
    const lieu = new Vector3();
    for (let rang = 0; rang < 4; rang++) {
      const poids = skinWeight.getComponent(sommet, rang);
      if (!poids) continue;
      const numero = skinIndex.getComponent(sommet, rang);
      const place = os.get(corps.os[numero])!;
      point.fromBufferAttribute(position, sommet).sub(pivots[numero]);
      lieu.addScaledVector(point.applyQuaternion(place.rotation).add(place.position), poids);
    }
    return lieu;
  };

  const jusquALaPeau = (
    posee: CorpsPose,
    barre: Vector3,
    region: keyof typeof regions,
    demiLargeur: number,
    pas = 1,
  ) => {
    let distance = Infinity;
    for (let rang = 0; rang < regions[region].length; rang += pas) {
      const { x, y, z } = peauPosee(posee, regions[region][rang]).sub(barre);
      if (Math.abs(x) < demiLargeur) distance = Math.min(distance, Math.hypot(y, z));
    }
    return distance - RAYON_DE_LA_BARRE;
  };

  const rejouer = (nom: NomDeGeste) =>
    banc.rejouer(MOUVEMENTS[nom], IMAGES_PAR_SECONDE).map(({ posee }) => posee);

  return {
    squelette,
    rejouer,
    jusquALaPeau,
    plusPresDuBuste: (nom: NomDeGeste) => {
      const approches = rejouer(nom).map((posee) => {
        const barre = milieuDesMains(posee);
        return {
          posee,
          barre,
          distance: jusquALaPeau(posee, barre, 'buste', LARGEUR_DU_BUSTE, UN_SOMMET_SUR),
        };
      });
      const { posee, barre } = approches.reduce((a, b) => (b.distance < a.distance ? b : a));
      return jusquALaPeau(posee, barre, 'buste', LARGEUR_DU_BUSTE);
    },
    basDeLaPoitrine: (posee: CorpsPose) =>
      Math.min(...regions.poitrine.map((sommet) => peauPosee(posee, sommet).y)),
    menton: ({ os }: CorpsPose) => {
      const [hauteur, devant] = corps.contours!.menton;
      const { position: lieu, rotation } = os.get('tete')!;
      return new Vector3(0, hauteur, devant)
        .sub(squelette.pivot('tete'))
        .applyQuaternion(rotation)
        .add(lieu);
    },
  };
}

describe.each(['achille-v4', 'atalante-v2'])('les répétitions valides de %s', (statue) => {
  const { squelette, rejouer, jusquALaPeau, plusPresDuBuste, basDeLaPoitrine, menton } =
    mesurer(statue);

  it.each(Object.keys(CONTACTS) as NomDeGeste[])(
    'amène la barre au contact du corps dans %s',
    (nom) => {
      const distance = plusPresDuBuste(nom);
      expect(distance).toBeGreaterThan(DANS_LA_CHAIR);
      expect(distance).toBeLessThan(AU_CONTACT);
    },
    TOUT_UN_GESTE_MS,
  );

  it.each(gestesOu(({ porte }) => estUnAppui(porte)))(
    'pose la barre sur le corps, sans qu’elle flotte ni s’enfonce, dans %s',
    (nom) => {
      const { porte } = MOUVEMENTS[nom];
      for (const posee of rejouer(nom).filter((_, rang) => rang % 3 === 0)) {
        if (!estUnAppui(porte)) continue;
        const barre = squelette.barrePortee(porte, posee);
        const region = porte === 'hanches' ? 'jambes' : 'buste';
        const distance = jusquALaPeau(posee, barre, region, LARGEUR_DU_BUSTE, 2);
        expect(distance).toBeGreaterThan(DANS_LA_CHAIR);
        expect(distance).toBeLessThan(AU_CONTACT);
      }
    },
    TOUT_UN_GESTE_MS,
  );

  it.each(exigent('mentonAuDessus'))('passe le menton au-dessus de la barre dans %s', (nom) => {
    const depassements = rejouer(nom).map(
      (posee) => menton(posee).y - milieuDesMains(posee).y - RAYON_DE_LA_BARRE,
    );
    expect(Math.max(...depassements)).toBeGreaterThan(2 * CENTIMETRE);
  });

  it.each(exigent('poitrineAuSol'))('descend la poitrine au ras du sol dans %s', (nom) => {
    const { exigence } = MOUVEMENTS[nom] as Geste;
    const garde = exigence?.type === 'poitrineAuSol' ? exigence.garde : 0;
    const plusBas = Math.min(...rejouer(nom).map(basDeLaPoitrine));
    expect(Math.abs(plusBas - garde)).toBeLessThan(PRES_DU_SOL);
  });

  it.each(exigent('barreAuxJambes'))(
    'garde la barre contre les jambes dans %s',
    (nom) => {
      const entreLesJambes = MAINS_ENTRE_LES_JAMBES.includes(nom);
      const largeur = entreLesJambes ? LARGEUR_JAMBES_ECARTEES : LARGEUR_DES_JAMBES;
      const auPlusLoin = entreLesJambes ? EPAISSEUR_DES_MAINS : LE_LONG_DES_JAMBES;
      const { exigence } = MOUVEMENTS[nom];
      const jusquAuxGenoux = exigence?.type === 'barreAuxJambes' && !!exigence.jusquAuxGenoux;
      for (const posee of rejouer(nom)) {
        const barre = milieuDesMains(posee);
        if (jusquAuxGenoux && barre.y < posee.os.get('jambeG')!.position.y + 0.25) {
          expect(barre.z).toBeGreaterThan(posee.chevilles.G.z);
          expect(barre.z).toBeLessThan(posee.os.get('orteilsG')!.position.z);
          continue;
        }
        const distance = jusquALaPeau(posee, barre, 'jambes', largeur, 2);
        expect(distance).toBeGreaterThan(DANS_LA_CHAIR);
        expect(distance).toBeLessThan(auPlusLoin);
      }
    },
    TOUT_UN_GESTE_MS,
  );

  it.each(PRISES_A_PLEINE_MAIN)('loge la barre dans les doigts dans %s', (nom) => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    for (let instant = 0; instant < deroule.duree; instant += 1 / IMAGES_PAR_SECONDE) {
      const brute = deroule.poseA(instant);
      const { mains } = squelette.poser(brute);
      const demandee = brute.bras.main!;
      expect(mains.G.prise.distanceTo(new Vector3(...demandee))).toBeLessThan(DANS_LES_DOIGTS);
    }
  });

  it.each(TENUS_A_DEUX_MAINS)('garde l’écart des deux mains dans %s', (nom) => {
    const ecarts = rejouer(nom).map(({ mains }) => mains.G.prise.distanceTo(mains.D.prise));
    expect(etendue(ecarts)).toBeLessThan(2 * CENTIMETRE);
  });

  it('garde les coudes immobiles contre le buste quand seul l’avant-bras travaille', () => {
    const dAplomb = ({ os }: CorpsPose, cote: Cote) => {
      const { rotation } = os.get('thorax')!;
      const bras = os.get(`avantHaut${cote}`)!.position.clone();
      return bras
        .sub(os.get(`brasHaut${cote}`)!.position)
        .applyQuaternion(rotation.clone().invert())
        .normalize();
    };
    const quiBougent = COUDES_IMMOBILES.filter((nom) => {
      const posees = rejouer(nom);
      return COTES.some((cote) => {
        const bras = posees.map((posee) => dAplomb(posee, cote));
        const balayage = Math.max(...bras.map((direction) => direction.angleTo(bras[0])));
        return MathUtils.radToDeg(balayage) > 1;
      });
    });
    expect(quiBougent).toEqual([]);
  });

  it.each(SQUATS_PROFONDS)('descend les hanches sous les genoux dans %s', (nom) => {
    const plusBas = Math.min(
      ...rejouer(nom).flatMap(({ os }) =>
        COTES.map(
          (cote) => os.get(`cuisseHaut${cote}`)!.position.y - os.get(`jambe${cote}`)!.position.y,
        ),
      ),
    );
    expect(plusBas).toBeLessThan(0);
  });

  it.each(Object.keys(EXIGENCES) as NomDeGeste[])('applique son exigence à %s', (nom) => {
    expect((MOUVEMENTS[nom] as Geste).exigence).toEqual(EXIGENCES[nom as keyof typeof EXIGENCES]);
  });
});
