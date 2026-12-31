import { Vector3 } from 'three';
import { type Accessoire, piecesTenues } from '../accessoires';
import type { AuFilDuGeste } from '../developper';
import { jourDevantSoi } from '../devant-soi';
import type { SurLaStatue } from '../geste';
import { type Installer, assisSur } from '../installer';
import { adosseLaTetePosee, caleContreLeDossier, droit } from '../lever-les-bras';
import type { Bloc } from '../peau-d-appui';
import { type ReleveDuCoude, plierLesCoudes } from '../plier-les-bras';
import type { Squelette, Triplet } from '../pose';
import { coudeDe, epauleDe } from '../reperes';
import { type Banc, planDe } from '../sellerie';
import { type ReleveDuCorps, chercher, enPose } from '../sur-le-banc';
import { type Repetition, repeter } from './appuis';
import { type Dossier, sellerieDe } from './bancs';
import { DEBOUT_GENOUX_SOUPLES, UN_PIED_DEVANT } from './leves';
import { DOS_AU_DOSSIER, POITRINE_OUVERTE } from './releves';

export const A_CINQUANTE_DU_SOL: Dossier = {
  penche: 40,
  pied: [0, 0.42, -0.13],
  longueur: 0.9,
  largeur: 0.26,
};
export const ADOSSE_PRESQUE_DROIT: Dossier = {
  penche: 12,
  pied: [0, 0.42, -0.13],
  longueur: 0.86,
  largeur: 0.26,
};

const BUSTE_DROIT = 0;
const ECART_ADMIS = 4.8;
const OMOPLATES_ECARTEES = -20;
const CREUX_DE_LA_BARRE_COUDEE = 0.034;
// WHY: une barre écrase la jupe contre les cuisses, une corde la laisse tomber devant elles, et les poings refermés
// sur le V s'appuient dessus jusqu'à faire céder la chair.
const JUPE_SOUS_LA_CHARGE: Partial<Record<Accessoire, number>> = {
  barre: 0.004,
  corde: 0.02,
  etrier: -0.004,
};
const DEVANT_DU_BASSIN: Bloc[] = ['bassin', 'reins', 'flancs'];
const DEVANT_DU_VISAGE: Bloc[] = ['tete', 'nuque', 'haut', 'poitrine', 'flancs', 'reins'];
const CABLE_HORS_DU_VISAGE = 0.03;
const CABLE_PENCHE = 0.5;
const FACE_A_LA_POULIE_HAUTE = -12;
const DOS_A_LA_POULIE_BASSE = -15;
const CONTRE_LE_PUPITRE = -12;
// WHY: l'aisselle vient s'accrocher en haut du coussin. Épaules en arrière, une cage épaisse l'en empêche : la
// poitrine buterait sur le pupitre avant que le bras ne s'y couche.
const PAR_DESSUS_LE_PUPITRE = { omoplates: -14, dos: 8 };
const HAUTEUR_DE_LA_POULIE = { basse: 0.12, haute: 2.1 };
const AXE_HORS_DU_COUDE = 0.17;

// WHY: genoux ouverts, les cuisses arrêteraient les haltères au passage. Pieds sous les hanches, elles passent.
const ADOSSE_PIEDS_SOUS_LES_HANCHES: ReleveDuCorps = { ...DOS_AU_DOSSIER, ecartDesPieds: 0.6 };

const auPlusPetit = (
  jour: (essai: number) => number,
  [bas, haut]: [bas: number, haut: number],
): number => (jour(bas) >= 0 ? bas : chercher(jour, bas, haut, 8));

interface Poulie {
  hauteur: number;
  avance: [auPlusPres: number, auPlusLoin: number];
}

interface Poste {
  buste: number;
  installer: Installer;
  tenue: Accessoire;
  poulie?: Poulie;
}

export const DEBOUT: Poste = {
  buste: BUSTE_DROIT,
  installer: DEBOUT_GENOUX_SOUPLES,
  tenue: 'barre',
};
export const FACE_A_LA_POULIE_AU_SOL: Poste = {
  ...DEBOUT,
  poulie: { hauteur: HAUTEUR_DE_LA_POULIE.basse, avance: [0.72, 0.72] },
};
export const SOUS_LA_POULIE_HAUTE: Poste = {
  ...DEBOUT,
  buste: FACE_A_LA_POULIE_HAUTE,
  poulie: { hauteur: HAUTEUR_DE_LA_POULIE.haute, avance: [0.3, 0.9] },
};
export const DOS_A_LA_POULIE: Poste = {
  buste: DOS_A_LA_POULIE_BASSE,
  installer: UN_PIED_DEVANT,
  tenue: 'corde',
  poulie: { hauteur: HAUTEUR_DE_LA_POULIE.basse, avance: [-1.12, -1.12] },
};
export const avecLaCorde = (poste: Poste): Poste => ({ ...poste, tenue: 'corde' });
export const avecLEtrier = (poste: Poste): Poste => ({ ...poste, tenue: 'etrier' });

// WHY: on recule d'un pas pour que le câble descende devant le visage et la poitrine sans les frôler. Une cage
// épaisse demande de reculer davantage, et le câble se penche alors un peu plus.
const reculer = (
  { hauteur, avance }: Poulie,
  tenue: Accessoire,
  poser: AuFilDuGeste,
  squelette: Squelette,
): Triplet => {
  const posees = [0, 0.5, 1].map((part) => squelette.poser(poser(part)));
  const depuis = epauleDe(posees[0]).z;
  const jourDuCable = (essai: number): number => {
    const ancre = new Vector3(0, hauteur, depuis + essai);
    const jours = posees.map((posee) => {
      const cable = piecesTenues(tenue, posee.mains, ancre).at(-1)!;
      return jourDevantSoi(squelette, posee, [cable], DEVANT_DU_VISAGE);
    });
    return Math.min(...jours) - CABLE_HORS_DU_VISAGE;
  };
  return [0, hauteur, depuis + auPlusPetit(jourDuCable, avance)];
};

const enGeste = (
  poser: AuFilDuGeste,
  { tenue, poulie }: Poste,
  tempo: Repetition,
  squelette: Squelette,
) => ({
  cles: repeter(poser, tempo),
  ...(poulie && { ancre: reculer(poulie, tenue, poser, squelette) }),
});

export const selonLesCoudes =
  (releve: ReleveDuCoude, poste: Poste, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const corps = droit(poste.buste, poste.installer, squelette);
    return enGeste(plierLesCoudes(releve, corps, squelette), poste, tempo, squelette);
  };

// WHY: debout et droit, l'épaule est à l'aplomb de la hanche : c'est le repère des kinés. Des omoplates trop
// serrées la laisseraient en arrière, et une barre tenue devant soi entrerait dans les cuisses.
const epaulesAuDessusDesHanches = (squelette: Squelette) => {
  const enRetrait = (omoplates: number) => {
    const { tronc, jambe } = droit(BUSTE_DROIT, DEBOUT_GENOUX_SOUPLES, squelette, { omoplates });
    const posee = squelette.poser(enPose(tronc, jambe));
    return posee.os.get('cuisseHautG')!.position.z - epauleDe(posee).z;
  };
  return { omoplates: chercher(enRetrait, OMOPLATES_ECARTEES, 0, 7) };
};

// WHY: des cuisses épaisses arrêtent la charge avant que les bras soient à l'angle relevé. Le corps rend la
// place qui manque comme le ferait un athlète : le buste avance à peine, puis le bras, et la charge les frôle.
export const selonLesCoudesDevantLesCuisses =
  (releve: ReleveDuCoude, poste: Poste, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const { buste, installer, tenue, poulie } = poste;
    const allure = epaulesAuDessusDesHanches(squelette);
    const creux = releve.mains.type === 'barreCoudee' ? CREUX_DE_LA_BARRE_COUDEE : 0;
    const etoffe = JUPE_SOUS_LA_CHARGE[tenue] ?? 0;
    const brasTendus = releve.flexion[0] < releve.flexion[1] ? 0 : 1;
    const essayer = (penche: number, bras: number) =>
      plierLesCoudes(
        { ...releve, bras },
        droit(buste - penche, installer, squelette, allure),
        squelette,
      );
    const jour = (penche: number, bras: number) => {
      const posee = squelette.poser(essayer(penche, bras)(brasTendus));
      const ancre = new Vector3(0, poulie?.hauteur ?? 0, epauleDe(posee).z + CABLE_PENCHE);
      const pieces = piecesTenues(tenue, posee.mains, ancre).slice(0, -1);
      return jourDevantSoi(squelette, posee, pieces, DEVANT_DU_BASSIN) - creux - etoffe;
    };
    const penche = auPlusPetit((essai) => jour(essai, releve.bras + ECART_ADMIS), [0, ECART_ADMIS]);
    const bras = auPlusPetit(
      (essai) => jour(penche, essai),
      [releve.bras, releve.bras + 2 * ECART_ADMIS],
    );
    return enGeste(essayer(penche, bras), poste, tempo, squelette);
  };

export const selonLesCoudesAdosse =
  (releve: ReleveDuCoude, dossier: Dossier, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const sellerie = sellerieDe(dossier);
    const { dossier: plan } = sellerie;
    const adosse = adosseLaTetePosee(
      ADOSSE_PIEDS_SOUS_LES_HANCHES,
      POITRINE_OUVERTE,
      sellerie,
      squelette,
    );
    const plier = plierLesCoudes(releve, adosse, squelette, plan);
    const bassin = caleContreLeDossier(plier(0), plan, squelette);
    return { cles: repeter((part) => ({ ...plier(part), bassin }), tempo) };
  };

export const selonLesCoudesAuPupitre =
  (releve: ReleveDuCoude, assise: Banc, tempo: Repetition): SurLaStatue =>
  (squelette) => {
    const corps = droit(
      CONTRE_LE_PUPITRE,
      assisSur(planDe(assise), { tibia: 3, ecartDesPieds: 1.1 }),
      squelette,
      PAR_DESSUS_LE_PUPITRE,
    );
    const poser = plierLesCoudes(releve, corps, squelette);
    const { x, y, z } = coudeDe(squelette.poser(poser(0)));
    return { cles: repeter(poser, tempo), pivot: [x + AXE_HORS_DU_COUDE, y, z] };
  };
