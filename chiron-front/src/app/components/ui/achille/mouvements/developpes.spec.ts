/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { RAYON_DE_LA_BARRE } from '../contours';
import { decoder } from '../corps';
import { TETE_D_HALTERE } from '../accessoires';
import { type ReleveDeLEcarte, devantDeLaPoitrine } from '../developper';
import { type Endroit, niveauDe } from '../developper-la-barre';
import { BancDeMesure, Image, etendue } from '../mesures';
import { type Banc, planDe, toucher, versLeDessus } from '../sellerie';
import { creuxDeLaNuque } from '../sur-le-banc';
import {
  ecartsAuReleve,
  lieuDeLOs as os,
  milieuDeLaCharge as charge,
  troisPhases,
} from './lectures';
import {
  COUCHE_AUX_HALTERES,
  DECLINE_GUIDE,
  ECARTE_AUX_HALTERES,
  ECARTE_A_LA_MACHINE,
  ECARTE_A_LA_POULIE,
  INCLINE_AUX_HALTERES,
  INCLINE_GUIDE,
  MACHINE_ASSISE,
  MACHINE_COUCHEE,
  MACHINE_INCLINEE,
  RELEVES_DES_DEVELOPPES,
  Releve,
} from './releves';
import { MOUVEMENTS } from '.';

const CENTIMETRE = 0.01;
const JEU_EN_DEGRES = 5;
const DOSSIER_QUI_PORTE_LA_TETE = 45;
const DE_L_ARTICULATION_A_L_ACROMION = 0.022;

const STATUES = ['achille-v4', 'atalante-v2'].map((statue) => {
  const octets = readFileSync(`public/images/achille/${statue}.bin`);
  return { statue, banc: new BancDeMesure(decoder(new Uint8Array(octets).buffer)) };
});

type Exercice = keyof typeof RELEVES_DES_DEVELOPPES;

const A_LA_BARRE: [Exercice, Endroit][] = [
  ['developpeInclineGuide', INCLINE_GUIDE.touche],
  ['developpeDeclineGuide', DECLINE_GUIDE.touche],
];
const AUX_HALTERES: [Exercice, Endroit][] = [
  ['developpeCoucheHalteres', COUCHE_AUX_HALTERES.hauteurDesMains],
  ['developpeInclineHalteres', INCLINE_AUX_HALTERES.hauteurDesMains],
];
const A_LA_MACHINE: [Exercice, Endroit][] = [
  ['developpeMachine', MACHINE_ASSISE.hauteurDesMains],
  ['developpeMachineIncline', MACHINE_INCLINEE.hauteurDesMains],
  ['developpeMachineCouche', MACHINE_COUCHEE.hauteurDesMains],
];
const ECARTES: [Exercice, ReleveDeLEcarte][] = [
  ['ecarteCouche', ECARTE_AUX_HALTERES],
  ['ecarteIncline', ECARTE_A_LA_POULIE],
  ['ecarteMachine', ECARTE_A_LA_MACHINE],
];

const dansLeSensDeLaPoussee = ({ poussee = 90 }: Releve) => {
  const angle = (poussee * Math.PI) / 180;
  return new Vector3(0, Math.sin(angle), Math.cos(angle));
};

describe.each(STATUES)('$statue, développés et écartés', ({ banc }) => {
  const { squelette } = banc;
  const { jalons } = squelette.contours!;
  const carrure = squelette.auRepos('epaule', 'G').x + DE_L_ARTICULATION_A_L_ACROMION;
  const passages = new Map<Exercice, ReturnType<typeof passer>>();

  function passer(exercice: Exercice) {
    const releve: Releve = RELEVES_DES_DEVELOPPES[exercice];
    const ecarte = exercice.startsWith('ecarte');
    const versLaFin = dansLeSensDeLaPoussee(releve);
    const images = banc.rejouer(MOUVEMENTS[exercice]);
    const avancee = (image: Image) =>
      ecarte ? -image.posee.mains.G.prise.x : charge(image).dot(versLaFin);
    const phases = troisPhases(images, avancee);
    const bancs = MOUVEMENTS[exercice].decor!.filter(({ type }) => type === 'banc') as Banc[];
    const dossier = planDe(bancs.at(-1)!);
    const assise = planDe(bancs[0]);
    return { releve, versLaFin, images, phases, dossier, assise };
  }

  const jouer = (exercice: Exercice) => {
    if (!passages.has(exercice)) passages.set(exercice, passer(exercice));
    return passages.get(exercice)!;
  };

  const peau = ({ posee }: Image, bloc: Parameters<typeof squelette.parcourirLaPeau>[1]) => {
    const points: { lieu: Vector3; auRepos: Vector3 }[] = [];
    squelette.parcourirLaPeau(posee, bloc, (lieu, auRepos) =>
      points.push({ lieu: lieu.clone(), auRepos: auRepos.clone() }),
    );
    return points;
  };

  const auReposDuBuste = ({ posee }: Image, lieu: Vector3) => {
    const { position, rotation } = posee.os.get('thorax')!;
    return lieu
      .clone()
      .sub(position)
      .applyQuaternion(rotation.clone().invert())
      .add(squelette.pivot('thorax'));
  };

  describe.each(Object.keys(RELEVES_DES_DEVELOPPES) as Exercice[])('%s', (exercice) => {
    it('suit les angles relevés dans les sources', () => {
      const { releve, phases } = jouer(exercice);
      for (const { ou, lu, ecart } of ecartsAuReleve(releve, phases)) {
        expect(ecart, `${ou} : ${lu.toFixed(1)}`).toBeLessThan(JEU_EN_DEGRES);
      }
    });

    it('garde le haut du dos sur le dossier et les fessiers sur l’assise', () => {
      const { images, dossier, assise } = jouer(exercice);
      for (const { posee } of images.filter((_, rang) => rang % 8 === 0)) {
        for (const { ecart } of [
          toucher(squelette, posee, dossier, 'haut')!,
          toucher(squelette, posee, assise, 'bassin')!,
        ]) {
          expect(ecart).toBeLessThan(0);
          expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
        }
      }
    });

    it('ne bouge que les bras', () => {
      const { images } = jouer(exercice);
      for (const nom of ['bassin', 'cou', 'tete', 'brasHautG', 'brasHautD', 'jambeG', 'piedG']) {
        for (const axe of ['x', 'y', 'z'] as const) {
          expect(etendue(images.map((image) => os(image, nom)[axe])), nom).toBeLessThan(0.001);
        }
      }
    });

    it('serre et abaisse les omoplates du début à la fin', () => {
      const { images } = jouer(exercice);
      const deLOmoplate = ({ posee }: Image) =>
        auReposDuBuste({ posee } as Image, posee.os.get('brasHautG')!.position);
      const auRepos = squelette.auRepos('epaule', 'G');
      for (const image of images) {
        expect(deLOmoplate(image).z).toBeLessThan(auRepos.z - 3 * CENTIMETRE);
        expect(deLOmoplate(image).y).toBeLessThan(auRepos.y);
      }
    });

    it('ancre la tête et la nuque quand le dossier les porte', () => {
      const { releve, phases, dossier } = jouer(exercice);
      if (releve.pente! > DOSSIER_QUI_PORTE_LA_TETE) return;
      const { posee } = phases.depart;
      expect(creuxDeLaNuque(squelette, posee, dossier)).toBeLessThan(CENTIMETRE);
      const { ecart } = toucher(squelette, posee, dossier, 'tete')!;
      expect(ecart).toBeLessThan(0);
      expect(ecart).toBeGreaterThan(-2.2 * CENTIMETRE);
    });

    it('garde les deux mains à la même hauteur et de part et d’autre du buste', () => {
      for (const { posee } of jouer(exercice).images) {
        const { G, D } = posee.mains;
        expect(G.prise.x + D.prise.x).toBeCloseTo(0, 3);
        expect(G.prise.y).toBeCloseTo(D.prise.y, 3);
        expect(G.prise.z).toBeCloseTo(D.prise.z, 3);
      }
    });
  });

  describe.each(A_LA_BARRE)('%s', (exercice, endroit) => {
    it('pose la barre à l’endroit relevé de la poitrine, et nulle part ailleurs', () => {
      const { depart } = jouer(exercice).phases;
      const vise = niveauDe(jalons, endroit);
      const touches = peau(depart, 'poitrine').filter(
        ({ lieu: { y, z } }) =>
          Math.hypot(y - charge(depart).y, z - charge(depart).z) < RAYON_DE_LA_BARRE,
      );
      expect(touches.length).toBeGreaterThan(0);
      for (const { lieu, auRepos } of touches) {
        const { y, z } = charge(depart);
        expect(Math.hypot(lieu.y - y, lieu.z - z)).toBeGreaterThan(RAYON_DE_LA_BARRE - 0.005);
        expect(Math.abs(auRepos.y - vise)).toBeLessThan(2.5 * CENTIMETRE);
      }
    });

    it('monte la barre droit sur les rails', () => {
      const { images } = jouer(exercice);
      expect(etendue(images.map((image) => charge(image).z))).toBeLessThan(0.002);
    });

    it('tient la barre à la largeur relevée', () => {
      const { images, releve } = jouer(exercice);
      const [auMoins, auPlus] = releve.priseEnCarrures!;
      for (const { posee } of images) {
        expect(posee.mains.G.prise.x / carrure).toBeGreaterThan(auMoins - 0.01);
        expect(posee.mains.G.prise.x / carrure).toBeLessThan(auPlus + 0.01);
      }
    });
  });

  describe.each(AUX_HALTERES)('%s', (exercice, endroit) => {
    it('amène les haltères contre les côtés de la poitrine, à la hauteur relevée', () => {
      const { depart } = jouer(exercice).phases;
      const { prise, axe } = depart.posee.mains.G;
      const { rayon, demiLongueur, ecartDeLaMain } = TETE_D_HALTERE;
      const versLeCorps = axe.clone().multiplyScalar(-Math.sign(axe.x));
      const tete = prise.clone().addScaledVector(versLeCorps, ecartDeLaMain);
      const jours = peau(depart, 'flancs')
        .filter(({ lieu }) => lieu.x > 0)
        .map(({ lieu, auRepos }) => {
          const depuis = lieu.clone().sub(tete);
          const long = depuis.dot(axe);
          const deCote = depuis.addScaledVector(axe, -long).length() - rayon;
          return { jour: Math.max(deCote, Math.abs(long) - demiLongueur), auRepos };
        });
      const contact = jours.reduce((a, b) => (b.jour < a.jour ? b : a));
      expect(contact.jour).toBeLessThan(0);
      expect(contact.jour).toBeGreaterThan(-CENTIMETRE);
      expect(Math.abs(contact.auRepos.y - niveauDe(jalons, endroit))).toBeLessThan(
        rayon + CENTIMETRE,
      );
    });

    it('finit les haltères au-dessus des épaules, sans qu’ils se touchent', () => {
      const { fin } = jouer(exercice).phases;
      const { G } = fin.posee.mains;
      const epaule = os(fin, 'brasHautG');
      expect(Math.abs(G.prise.z - epaule.z)).toBeLessThan(3 * CENTIMETRE);
      expect(Math.abs(G.prise.x - epaule.x)).toBeLessThan(3 * CENTIMETRE);
      const versLInterieur = TETE_D_HALTERE.ecartDeLaMain + TETE_D_HALTERE.demiLongueur;
      expect(G.prise.x).toBeGreaterThan(versLInterieur);
    });
  });

  describe.each(A_LA_MACHINE)('%s', (exercice, endroit) => {
    it('part des poignées au niveau relevé de la poitrine, sans passer derrière elle', () => {
      const { phases, dossier, versLaFin } = jouer(exercice);
      const { depart } = phases;
      const { normale } = versLeDessus(dossier);
      const devant = devantDeLaPoitrine(squelette, depart.brute, normale, endroit)!;
      const ecart = depart.posee.mains.G.prise.clone().sub(devant).setX(0);
      const lelongDeLaPoitrine = ecart.clone().projectOnPlane(versLaFin).length();
      expect(lelongDeLaPoitrine).toBeLessThan(2 * CENTIMETRE);
      expect(ecart.dot(normale)).toBeGreaterThan(-CENTIMETRE);
    });

    it('finit bras tendus dans l’axe de la poussée', () => {
      const { phases, versLaFin } = jouer(exercice);
      const { fin } = phases;
      const bras = fin.posee.mains.G.prise.clone().sub(os(fin, 'brasHautG'));
      bras.x = 0;
      expect((bras.angleTo(versLaFin) * 180) / Math.PI).toBeLessThan(JEU_EN_DEGRES);
    });

    it('rapproche les mains en poussant', () => {
      const { depart, fin } = jouer(exercice).phases;
      expect(fin.posee.mains.G.prise.x).toBeLessThan(depart.posee.mains.G.prise.x - 0.05);
    });
  });

  describe.each(ECARTES)('%s', (exercice, { demiCharge, jourEntreLesCharges }) => {
    it('rejoint les charges sans les entrechoquer', () => {
      const { fin } = jouer(exercice).phases;
      const jour = 2 * (fin.posee.mains.G.prise.x - demiCharge);
      expect(jour).toBeGreaterThan(jourEntreLesCharges / 2);
      expect(jour).toBeLessThan(jourEntreLesCharges * 2);
    });

    it('garde les bras à hauteur des épaules du début à la fin', () => {
      const { images, dossier } = jouer(exercice);
      const versLaTete = dossier.axe;
      for (const image of images) {
        const monte = os(image, 'avantHautG').clone().sub(os(image, 'brasHautG')).dot(versLaTete);
        expect(Math.abs(monte)).toBeLessThan(2 * CENTIMETRE);
      }
    });
  });
});
