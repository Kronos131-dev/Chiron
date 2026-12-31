/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { Corps, decoder } from './corps';
import { Deroule, Moment, harmoniserLeGeste } from './deroule';
import { MouvementCompte } from './geste';
import { MOUVEMENTS, NomDeGeste } from './mouvements';
import { CorpsPose, Cote, Pose, Squelette } from './pose';

const COTES: Cote[] = ['G', 'D'];
const IMAGES = 24;
const IMAGES_PAR_SECONDE = 4;
const CENTIMETRE = 0.01;
const LONGUEUR_DES_ORTEILS = 0.078;
const EPAISSEUR_DE_LA_CUISSE = 0.165;
const QUINZE_DEGRES = Math.PI / 12;

interface Image {
  instant: number;
  brute: Pose;
  posee: CorpsPose;
}

describe('la justesse des gestes', () => {
  let squelette: Squelette;

  beforeAll(() => {
    const octets = readFileSync('public/images/achille/achille-v4.bin');
    const corps: Corps = decoder(new Uint8Array(octets).buffer);
    squelette = new Squelette(corps);
  });

  const rejouer = (nom: NomDeGeste): Image[] => {
    const deroule = new Deroule(harmoniserLeGeste(MOUVEMENTS[nom], squelette));
    const nombre = Math.max(IMAGES, Math.ceil(deroule.duree * IMAGES_PAR_SECONDE));
    return Array.from({ length: nombre }, (_, rang) => {
      const instant = (rang * deroule.duree) / nombre;
      const brute = deroule.poseA(instant);
      return { instant, brute, posee: squelette.poser(brute) };
    });
  };

  const barre = ({ posee: { mains } }: Image) =>
    mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
  const os = ({ posee }: Image, nom: string) => posee.os.get(nom)!.position;
  const devantLaHanche = (image: Image) => barre(image).z - os(image, 'cuisseHautG').z;
  const sousLaHanche = (image: Image) => os(image, 'cuisseHautG').y - barre(image).y;
  const boutDuPied = (image: Image) => {
    const orteils = os(image, 'orteilsG');
    const axe = orteils.clone().sub(image.posee.chevilles.G).setY(0);
    return orteils.z + axe.setLength(LONGUEUR_DES_ORTEILS).z;
  };
  const etendue = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);
  const plusBas = (images: Image[]) =>
    images.reduce((bas, image) => (barre(image).y < barre(bas).y ? image : bas));
  const plusHaut = (images: Image[]) =>
    images.reduce((haut, image) => (barre(image).y > barre(haut).y ? image : haut));
  const flexionDuGenou = (image: Image, cote: Cote) => {
    const genou = os(image, `jambe${cote}`);
    const cuisse = genou.clone().sub(os(image, `cuisseHaut${cote}`));
    const tibia = image.posee.chevilles[cote].clone().sub(genou);
    return (cuisse.angleTo(tibia) * 180) / Math.PI;
  };

  describe('au développé couché', () => {
    let images: Image[];
    beforeAll(() => (images = rejouer('developpeCouche')));

    it('pousse la barre vers le haut et vers les épaules, pas à la verticale', () => {
      const [bas, haut] = [barre(plusBas(images)), barre(plusHaut(images))];
      expect(haut.y - bas.y).toBeGreaterThan(20 * CENTIMETRE);
      expect(bas.z - haut.z).toBeGreaterThan(5 * CENTIMETRE);
    });

    it('verrouille la barre au-dessus des épaules', () => {
      const haut = plusHaut(images);
      expect(Math.abs(barre(haut).z - os(haut, 'brasHautG').z)).toBeLessThan(5 * CENTIMETRE);
    });

    // WHY: à une prise de 1,4 fois les épaules et bras ouverts à 50°, les coudes mesurés sur des athlètes
    // sont plus écartés que les mains : c'est de profil, et non de face, qu'ils se tiennent sous la barre.
    it('garde les coudes sous la barre, vus de profil, quand elle touche la poitrine', () => {
      const bas = plusBas(images);
      const avantBras = bas.posee.mains.G.prise.clone().sub(os(bas, 'avantHautG')).setX(0);
      expect(avantBras.angleTo(new Vector3(0, 1, 0))).toBeLessThan(QUINZE_DEGRES);
    });

    it('creuse le dos sans décoller les fesses ni bouger les pieds', () => {
      expect(etendue(images.map((image) => os(image, 'bassin').y))).toBeLessThan(CENTIMETRE);
      expect(Math.min(...images.map(({ brute }) => brute.dos ?? 0))).toBeLessThan(-15);
      for (const cote of COTES) {
        const pieds = images.map(({ posee }) => posee.chevilles[cote]);
        expect(etendue(pieds.map(({ z }) => z))).toBeLessThan(CENTIMETRE);
        expect(etendue(pieds.map(({ y }) => y))).toBeLessThan(CENTIMETRE);
      }
    });

    it.each(['bassin', 'cou', 'tete', 'brasHautG', 'brasHautD'])(
      'pousse la barre sans déplacer le corps : %s',
      (nom) => {
        const lieux = images.map((image) => os(image, nom));
        for (const axe of ['x', 'y', 'z'] as const) {
          expect(etendue(lieux.map((lieu) => lieu[axe])), axe).toBeLessThan(1.2 * CENTIMETRE);
        }
      },
    );

    it('garde les jambes parallèles, chaque genou au-dessus de son pied', () => {
      for (const image of images) {
        for (const cote of COTES) {
          const deport = os(image, `jambe${cote}`).x - image.posee.chevilles[cote].x;
          expect(Math.abs(deport)).toBeLessThan(4 * CENTIMETRE);
        }
      }
    });
  });

  it.each([
    'developpeCoucheGuide',
    'developpeCoucheSerreGuide',
    'developpeInclineGuide',
    'developpeDeclineGuide',
    'developpeAssisGuide',
    'rowingGuide',
    'tirageMentonGuide',
    'souleveJambesTenduesGuide',
    'molletsGuide',
    'shrugBarre',
    'shrugArriere',
    'squat',
    'squatAvant',
  ] as const)('monte la barre droit sur les rails dans %s', (nom) => {
    const course = rejouer(nom).map((image) => barre(image).z);
    expect(etendue(course)).toBeLessThan(2 * CENTIMETRE);
  });

  const milieuDuPied = (image: Image) => (image.posee.chevilles.G.z + os(image, 'orteilsG').z) / 2;

  it.each(['squat', 'squatAvant'] as const)(
    "garde la barre à l'aplomb du milieu du pied dans %s",
    (nom) => {
      for (const image of rejouer(nom)) {
        expect(Math.abs(barre(image).z - milieuDuPied(image))).toBeLessThan(6 * CENTIMETRE);
      }
    },
  );

  it.each(['souleveDeTerre', 'souleveDeTerreSumo'] as const)(
    'tire la barre depuis le milieu du pied jusque contre les cuisses dans %s',
    (nom) => {
      const images = rejouer(nom);
      const [depart, fin] = [plusBas(images), plusHaut(images)];
      expect(Math.abs(barre(depart).z - milieuDuPied(depart))).toBeLessThan(4 * CENTIMETRE);
      expect(devantLaHanche(fin)).toBeLessThan(EPAISSEUR_DE_LA_CUISSE + 3 * CENTIMETRE);
      for (const image of images) {
        expect(barre(image).z).toBeGreaterThan(image.posee.chevilles.G.z);
        expect(barre(image).z).toBeLessThan(boutDuPied(image) + CENTIMETRE);
      }
    },
  );

  it.each([
    'souleveDeTerre',
    'souleveDeTerreSumo',
    'souleveArrache',
    'souleveRoumain',
    'souleveJambesTendues',
    'shrugBarre',
    'curlBarre',
    'elevationFrontale',
    'tirageMenton',
  ] as const)("pose la barre sur les cuisses sans qu'elle y entre dans %s", (nom) => {
    const debout = rejouer(nom).filter(
      (image) => flexionDuGenou(image, 'G') < 20 && Math.abs(sousLaHanche(image)) < 0.12,
    );
    expect(debout.length).toBeGreaterThan(0);
    for (const image of debout) {
      expect(devantLaHanche(image)).toBeGreaterThan(EPAISSEUR_DE_LA_CUISSE - CENTIMETRE);
    }
  });

  it.each(['traction', 'tractionSupination', 'tractionLarge', 'tractionNeutre'] as const)(
    'laisse les mains en place sur la barre fixe dans %s',
    (nom) => {
      const images = rejouer(nom);
      expect(etendue(images.map((image) => barre(image).y))).toBeLessThan(1.5 * CENTIMETRE);
      expect(etendue(images.map((image) => os(image, 'tete').y))).toBeGreaterThan(0.25);
    },
  );

  it.each(['planche', 'plancheBrasTendus', 'pompe', 'pompeDeclinee', 'pompeSuspendue'] as const)(
    'tient les jambes tendues dans %s',
    (nom) => {
      for (const image of rejouer(nom)) {
        for (const cote of COTES) expect(flexionDuGenou(image, cote)).toBeLessThan(10);
      }
    },
  );

  it.each(['pompe', 'pompeSerree', 'pompeInclinee', 'pompeDeclinee'] as const)(
    "recule les coudes le long du corps en bas d'une %s",
    (nom) => {
      const bas = rejouer(nom).reduce((min, image) =>
        os(image, 'brasHautG').y < os(min, 'brasHautG').y ? image : min,
      );
      expect(os(bas, 'avantHautG').z).toBeLessThan(os(bas, 'brasHautG').z - 10 * CENTIMETRE);
    },
  );

  const flexionDuCoude = (image: Image) => {
    const coude = os(image, 'avantHautG');
    const bras = coude.clone().sub(os(image, 'brasHautG'));
    return (bras.angleTo(image.posee.mains.G.poignet.clone().sub(coude)) * 180) / Math.PI;
  };
  const entreLesMains = ({ posee: { mains } }: Image) => mains.G.prise.distanceTo(mains.D.prise);

  it('étire le triceps derrière la nuque avant de tendre les bras à la corde', () => {
    const images = rejouer('extensionNuqueCorde');
    const flexions = images.map(flexionDuCoude);
    const etiree = images[flexions.indexOf(Math.max(...flexions))];

    expect(Math.max(...flexions)).toBeGreaterThan(125);
    expect(Math.min(...flexions)).toBeLessThan(12);
    expect(etiree.posee.mains.G.prise.z).toBeLessThan(os(etiree, 'tete').z);
  });

  it('écarte la corde en bas du pushdown, là où la barre en V garde les mains en place', () => {
    const ecart = (nom: NomDeGeste) => etendue(rejouer(nom).map(entreLesMains));

    expect(ecart('extensionPoulieCorde')).toBeGreaterThan(20 * CENTIMETRE);
    expect(ecart('extensionPoulieEtrier')).toBeLessThan(3 * CENTIMETRE);
  });

  describe('dans Cindy', () => {
    let ronde: (Image & Pick<Moment, 'compte' | 'travail'>)[];
    beforeAll(() => {
      const deroule = new Deroule(MOUVEMENTS.tractionPompeSquat);
      ronde = rejouer('tractionPompeSquat').map((image) => {
        const { compte, travail } = deroule.momentA(image.instant);
        return { ...image, compte, travail };
      });
    });

    const repetitions = (mouvement: MouvementCompte) =>
      new Set(
        ronde
          .filter(({ compte }) => compte?.mouvement === mouvement && compte.repetition > 0)
          .map(({ compte }) => compte!.repetition),
      );

    it.each([
      ['traction', 5],
      ['pompe', 10],
      ['squat', 15],
    ] as const)('compte chaque %s jusqu’à %i', (mouvement, total) => {
      expect([...repetitions(mouvement)]).toEqual(
        Array.from({ length: total }, (_, rang) => rang + 1),
      );
    });

    it.each([
      ['traction', 'DOS'],
      ['pompe', 'PECTORAUX'],
      ['squat', 'QUADRICEPS'],
    ] as const)('n’allume à fond pendant chaque %s que le muscle %s', (mouvement, muscle) => {
      for (const { compte, travail } of ronde) {
        if (compte?.mouvement !== mouvement) continue;
        const aFond = Object.entries(travail!).filter(([, chaleur]) => chaleur === 1);
        expect(aFond).toEqual([[muscle, 1]]);
      }
    });

    it('descend la hanche sous le genou à chacun des quinze squats', () => {
      for (const repetition of repetitions('squat')) {
        const profondeur = Math.max(
          ...ronde
            .filter(
              ({ compte }) => compte?.mouvement === 'squat' && compte.repetition === repetition,
            )
            .map((image) => os(image, 'jambeG').y - os(image, 'cuisseHautG').y),
        );
        expect(profondeur, `squat ${repetition}`).toBeGreaterThan(0);
      }
    });
  });

  describe('dans tout le catalogue', () => {
    let images: Image[];

    // WHY: rejouer le catalogue coûte une quinzaine de secondes sur la machine d'intégration. Chaque
    // geste n'est donc rejoué qu'une fois, pour toutes les vérifications qui le regardent.
    describe.each(Object.keys(MOUVEMENTS) as NomDeGeste[])('%s', (nom) => {
      beforeAll(() => {
        images = rejouer(nom);
      });

      it('pose les mains là où le geste les demande', () => {
        for (const { brute, posee } of images) {
          for (const cote of COTES) {
            const bras = cote === 'G' ? brute.bras : (brute.brasDroit ?? brute.bras);
            if (!bras.main || bras.avecLeBuste || bras.poignet) continue;
            const [x, y, z] = bras.main;
            const { prise, poignet } = posee.mains[cote];
            const tenue = bras.auPoignet ? poignet : prise;
            const manque = tenue.distanceTo(new Vector3(cote === 'G' ? x : -x, y, z));
            expect(manque, cote).toBeLessThan(4 * CENTIMETRE);
          }
        }
      });

      it('prend appui au sol sur la paume, jamais sur le dos de la main', () => {
        const surLeDosDeLaMain = images.some((image) =>
          COTES.some((cote) => {
            const { poignet, orientation, aPlat } = image.posee.mains[cote];
            const enAppui = poignet.y < 0.06 && os(image, `brasHaut${cote}`).y > 0.3;
            const dosDeLaMain = new Vector3(0, 0, 1).applyQuaternion(orientation);
            return aPlat && enAppui && dosDeLaMain.y < -0.3;
          }),
        );
        expect(surLeDosDeLaMain).toBe(false);
      });

      it('ne traverse jamais le sol', () => {
        for (const image of images) {
          for (const cote of COTES) {
            const plancher = Math.min(
              os(image, `jambe${cote}`).y,
              image.posee.chevilles[cote].y,
              os(image, `orteils${cote}`).y,
              os(image, `avantHaut${cote}`).y,
              image.posee.mains[cote].prise.y,
            );
            expect(plancher, cote).toBeGreaterThan(-3 * CENTIMETRE);
          }
        }
      });
    });
  });
});
