/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { centreDeMasse } from '../a-la-barre';
import { RAYON_DE_LA_BARRE, RAYON_DE_LA_BARRE_FIXE } from '../contours';
import { decoder } from '../corps';
import type { Banc } from '../sellerie';
import { DEMI_EPAISSEUR, planDe, toucher } from '../sellerie';
import { creuxDeLaNuque } from '../sur-le-banc';
import { BancDeMesure, Image, enDegres, etendue, flexionDuCoude, flexionDuGenou } from '../mesures';
import type { Bloc } from '../peau-d-appui';
import type { Cote } from '../pose';
import {
  Lecture,
  Phase,
  Plage,
  RELEVE_DE_LA_TRACTION,
  RELEVE_DU_COUCHE,
  Releve,
  TRACTION_EN_PRONATION,
} from './releves';
import { MOUVEMENTS } from '.';

const MILLIMETRE = 0.001;
const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const COTES: Cote[] = ['G', 'D'];
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;
const ENTRE_LES_INDEX = 0.81;
const LARGEUR_DE_LA_PAUME = 0.08;
const JEU_DE_LA_PRISE = 0.01;

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

const os = ({ posee }: Image, nom: string) => posee.os.get(nom)!.position;
const barre = ({ posee: { mains } }: Image) =>
  mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
const pente = (de: Vector3, a: Vector3) => enDegres(Math.atan2(a.y - de.y, a.z - de.z));

const versLeHaut = ({ posee }: Image) => {
  const regard = new Vector3(0, 0, 1).applyQuaternion(posee.os.get('tete')!.rotation);
  return enDegres(Math.asin(regard.y));
};

const laPlusProche = (images: Image[], ecart: (image: Image) => number) =>
  images.reduce((retenue, image) =>
    Math.abs(ecart(image)) < Math.abs(ecart(retenue)) ? image : retenue,
  );

describe.each(STATUES)('$statue suit ses relevés', ({ banc }) => {
  const { squelette } = banc;
  const { jalons, menton } = squelette.contours!;
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;

  const peauDe = (image: Image, bloc: Bloc) => {
    const peau: { lieu: Vector3; auRepos: Vector3 }[] = [];
    squelette.parcourirLaPeau(image.posee, bloc, (lieu, auRepos) =>
      peau.push({ lieu: lieu.clone(), auRepos: auRepos.clone() }),
    );
    return peau;
  };

  const brasDansLeBuste = (image: Image) =>
    os(image, 'avantHautG')
      .clone()
      .sub(os(image, 'brasHautG'))
      .applyQuaternion(image.posee.os.get('thorax')!.rotation.clone().invert())
      .normalize();

  const LIRE: Record<Lecture, (image: Image) => number> = {
    hautDuDos: (image) => pente(os(image, 'cou'), os(image, 'cotes')),
    cuisse: (image) => pente(os(image, 'cuisseHautG'), os(image, 'jambeG')),
    tibia: (image) => {
      const os1 = os(image, 'jambeG').clone().sub(image.posee.chevilles.G);
      return enDegres(Math.atan2(os1.z, os1.y));
    },
    ouvertureDuBras: (image) => {
      const bras = os(image, 'avantHautG').clone().sub(os(image, 'brasHautG'));
      return enDegres(Math.atan2(Math.abs(bras.x), bras.z));
    },
    flexionDuCoude: ({ posee }) => flexionDuCoude(posee, 'G'),
    elevationDuBras: (image) => enDegres(Math.acos(-brasDansLeBuste(image).y)),
    planDuBras: (image) => {
      const { x, z } = brasDansLeBuste(image);
      return enDegres(Math.atan2(z, x));
    },
    ligneDuBuste: (image) => {
      const ligne = os(image, 'cou').clone().sub(os(image, 'bassin'));
      return enDegres(Math.atan2(-ligne.z, ligne.y));
    },
  };

  const suivre = (releve: Releve, phases: Record<Phase, Image>) => {
    for (const [lecture, plages] of Object.entries(releve.lectures) as [
      Lecture,
      Partial<Record<Phase, Plage>>,
    ][]) {
      for (const [phase, [auMoins, auPlus]] of Object.entries(plages) as [Phase, Plage][]) {
        const lu = LIRE[lecture](phases[phase]);
        const ecart = Math.max(auMoins - lu, lu - auPlus, 0);
        expect(ecart, `${lecture}, ${phase} : ${lu.toFixed(1)}`).toBeLessThan(JEU_EN_DEGRES);
      }
    }
  };

  const mainsPosees = (images: Image[], releve: Releve) => {
    for (const image of images) {
      const { G, D } = image.posee.mains;
      const [auMoins, auPlus] = releve.priseEnCarrures;
      expect(G.prise.x / carrure).toBeGreaterThan(auMoins - JEU_DE_LA_PRISE);
      expect(G.prise.x / carrure).toBeLessThan(auPlus + JEU_DE_LA_PRISE);
      expect(G.prise.x + D.prise.x).toBeCloseTo(0, 3);
      expect(G.prise.y).toBeCloseTo(D.prise.y, 3);
    }
  };

  describe('au développé couché', () => {
    const images = banc.rejouer(MOUVEMENTS.developpeCouche);
    const hauteurs = images.map((image) => barre(image).y);
    const [auPlusBas, auPlusHaut] = [Math.min(...hauteurs), Math.max(...hauteurs)];
    const enBas = laPlusProche(images, (image) => barre(image).y - auPlusBas);
    const enHaut = laPlusProche(images, (image) => barre(image).y - auPlusHaut);
    const aMiCourse = laPlusProche(
      images.filter(({ instant }) => instant < enHaut.instant),
      (image) => barre(image).y - (auPlusBas + auPlusHaut) / 2,
    );
    const plan = planDe(
      MOUVEMENTS.developpeCouche.decor!.find(({ type }) => type === 'banc') as Banc,
    );
    const jusquALaBarre = (image: Image, { y, z }: Vector3) =>
      Math.hypot(y - barre(image).y, z - barre(image).z) - RAYON_DE_LA_BARRE;

    it('pose la barre sur le bas des pectoraux, et nulle part ailleurs', () => {
      const touches = peauDe(enBas, 'poitrine').filter(
        ({ lieu }) => jusquALaBarre(enBas, lieu) < 0,
      );
      expect(touches.length).toBeGreaterThan(0);
      for (const { lieu, auRepos } of touches) {
        expect(jusquALaBarre(enBas, lieu)).toBeGreaterThan(-5 * MILLIMETRE);
        expect(auRepos.y).toBeGreaterThan(jalons.basDesPectoraux - 1.5 * CENTIMETRE);
        expect(auRepos.y).toBeLessThan(jalons.milieuDesPectoraux);
      }
    });

    it('marque l’arrêt sur la poitrine', () => {
      const poses = images.filter((image) => barre(image).y - auPlusBas < MILLIMETRE);
      expect(etendue(poses.map(({ instant }) => instant))).toBeGreaterThan(0.2);
    });

    it('suit les angles relevés sur les athlètes', () => {
      suivre(RELEVE_DU_COUCHE, { depart: enBas, milieu: aMiCourse, fin: enHaut });
    });

    it('verrouille la barre au-dessus des épaules', () => {
      expect(Math.abs(barre(enHaut).z - os(enHaut, 'brasHautG').z)).toBeLessThan(CENTIMETRE);
    });

    it('descend les coudes sous les épaules, sinon la répétition est refusée', () => {
      for (const cote of COTES) {
        expect(os(enBas, `avantHaut${cote}`).y).toBeLessThan(os(enBas, `brasHaut${cote}`).y);
      }
    });

    it('tient la barre à la largeur relevée, dans la limite du règlement', () => {
      mainsPosees(images, RELEVE_DU_COUCHE);
      const { G, D } = enBas.posee.mains;
      expect(G.prise.x - D.prise.x - LARGEUR_DE_LA_PAUME).toBeLessThan(ENTRE_LES_INDEX);
    });

    it.each<[string, Bloc]>([
      ['la tête', 'tete'],
      ['le haut du dos', 'haut'],
      ['les fessiers', 'bassin'],
    ])('garde %s sur le banc', (_, bloc) => {
      for (const image of images.filter((_, rang) => rang % 6 === 0)) {
        const { ecart } = toucher(squelette, image.posee, plan, bloc)!;
        expect(ecart).toBeLessThan(0);
        expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
      }
    });

    it('ne bouge que les bras', () => {
      for (const nom of ['bassin', 'cou', 'tete', 'brasHautG', 'brasHautD', 'jambeG', 'piedG']) {
        for (const axe of ['x', 'y', 'z'] as const) {
          expect(etendue(images.map((image) => os(image, nom)[axe])), nom).toBeLessThan(MILLIMETRE);
        }
      }
    });

    it('rentre le menton pour ancrer la nuque dans le banc, le regard au plafond', () => {
      expect(creuxDeLaNuque(squelette, enBas.posee, plan)).toBeLessThan(CENTIMETRE);
      expect(versLeHaut(enBas)).toBeGreaterThan(90 - 25);
    });

    it('garde les deux épaules basses, plaquées au banc', () => {
      const dessus = plan.origine.y + DEMI_EPAISSEUR;
      for (const sens of [1, -1]) {
        const omoplate = peauDe(enBas, 'haut').filter(({ auRepos: { x } }) => x * sens > 0.1);
        expect(Math.min(...omoplate.map(({ lieu }) => lieu.y - dessus))).toBeLessThan(0);
      }
      expect(enBas.brute.haussement).toBeLessThan(0);
    });

    it('garde au cou sa longueur naturelle', () => {
      const auRepos = squelette.auRepos('tete').distanceTo(squelette.auRepos('cou'));
      expect(os(enBas, 'tete').distanceTo(os(enBas, 'cou'))).toBeCloseTo(auRepos, 2);
    });
  });

  describe('à la traction', () => {
    const images = banc.rejouer(MOUVEMENTS.traction);
    const epaules = images.map((image) => os(image, 'brasHautG').y);
    const enBas = laPlusProche(images, (image) => os(image, 'brasHautG').y - Math.min(...epaules));
    const enHaut = laPlusProche(images, (image) => os(image, 'brasHautG').y - Math.max(...epaules));
    const montee = images.filter(
      ({ instant }) => instant >= enBas.instant && instant <= enHaut.instant,
    );
    const milieu = laPlusProche(montee, (image) => LIRE.elevationDuBras(image) - 60);
    const { hauteur, z } = MOUVEMENTS.traction.decor!.find(({ type }) => type === 'barreFixe') as {
      hauteur: number;
      z: number;
    };
    const jusquALaBarre = (lieu: Vector3) =>
      Math.hypot(lieu.y - hauteur, lieu.z - z) - RAYON_DE_LA_BARRE_FIXE;

    it('garde les deux mains sur la barre, à la largeur relevée', () => {
      mainsPosees(images, RELEVE_DE_LA_TRACTION);
      for (const { posee } of images) {
        for (const cote of COTES) {
          const { y, z: devant } = posee.mains[cote].prise;
          expect(Math.hypot(y - hauteur, devant - z)).toBeLessThan(3 * MILLIMETRE);
        }
      }
    });

    it('suit les angles relevés sur les athlètes', () => {
      suivre(RELEVE_DE_LA_TRACTION, { depart: enBas, milieu, fin: enHaut });
    });

    it('ouvre les bras comme les athlètes mesurés, du premier au dernier dixième', () => {
      const { elevation, plan } = TRACTION_EN_PRONATION;
      const instants = montee.filter((image) => {
        const leve = LIRE.elevationDuBras(image);
        return leve < elevation[0] && leve > 34;
      });
      expect(instants.length).toBeGreaterThan(3);
      for (const image of instants) {
        const leve = LIRE.elevationDuBras(image);
        const rang = elevation.findIndex((valeur) => valeur <= leve);
        const lieu = (elevation[rang - 1] - leve) / (elevation[rang - 1] - elevation[rang]);
        const attendu = plan[rang - 1] + (plan[rang] - plan[rang - 1]) * lieu;
        expect(Math.abs(LIRE.planDuBras(image) - attendu)).toBeLessThan(JEU_EN_DEGRES);
      }
    });

    const basDuMenton = ({ posee }: Image) => {
      const { position, rotation } = posee.os.get('tete')!;
      return new Vector3(0, ...menton)
        .sub(squelette.pivot('tete'))
        .applyQuaternion(rotation)
        .add(position);
    };

    it('monte le menton au-dessus de la barre', () => {
      expect(basDuMenton(enHaut).y).toBeGreaterThan(hauteur + RAYON_DE_LA_BARRE_FIXE);
    });

    it('envoie la tête en arrière, puis jette le menton par-dessus la barre', () => {
      const auPassage = laPlusProche(montee, (image) => basDuMenton(image).y - hauteur);
      expect(versLeHaut(auPassage)).toBeGreaterThan(versLeHaut(enBas) + 15);
      expect(basDuMenton(enHaut).z).toBeGreaterThan(basDuMenton(auPassage).z + CENTIMETRE);
      expect(z - basDuMenton(enHaut).z).toBeLessThan(6 * CENTIMETRE);
    });

    it('passe la barre devant le visage et la poitrine sans la traverser', () => {
      for (const image of images) {
        for (const bloc of ['tete', 'poitrine'] as const) {
          const vides = peauDe(image, bloc).map(({ lieu }) => jusquALaBarre(lieu));
          expect(Math.min(...vides), bloc).toBeGreaterThan(0);
        }
      }
    });

    it('garde les jambes tendues, serrées, les pieds vers le bas', () => {
      for (const image of images) {
        expect(flexionDuGenou(image.posee, 'G')).toBeLessThan(JEU_EN_DEGRES);
        const gauches = peauDe(image, 'jambes').filter(({ auRepos }) => auRepos.x > 0);
        const entreElles = 2 * Math.min(...gauches.map(({ lieu }) => lieu.x));
        expect(Math.abs(entreElles)).toBeLessThan(5 * MILLIMETRE);
        const pied = os(image, 'orteilsG').clone().sub(image.posee.chevilles.G).normalize();
        expect(pied.y).toBeLessThan(-0.8);
      }
    });

    it('monte sans élan, le poids sous la barre', () => {
      for (const { posee } of images) {
        expect(Math.abs(centreDeMasse(posee).z - z)).toBeLessThan(3 * CENTIMETRE);
      }
    });
  });
});
