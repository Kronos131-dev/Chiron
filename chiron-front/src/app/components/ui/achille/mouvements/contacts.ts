import type { Contact, Exigence, Geste } from '../geste';
import { COUDES_FIXES } from './coudes-fixes';
import { SOUPLESSES } from './souplesse';

// WHY: ce sont les répétitions qu'un juge ou un entraîneur refuserait si la barre s'arrêtait avant de
// toucher. Tout geste absent de la liste garde simplement sa distance au corps, quelle que soit la statue.
export const CONTACTS = {
  developpeCouche: 'basDesPectoraux',
  developpeCoucheLarge: 'basDesPectoraux',
  developpeCoucheSerre: 'basDesPectoraux',
  developpeCoucheGuide: 'basDesPectoraux',
  developpeCoucheSerreGuide: 'basDesPectoraux',
  developpeCoucheChaines: 'basDesPectoraux',
  developpeCoucheBandesInversees: 'basDesPectoraux',
  developpeInverse: 'basDesPectoraux',
  serrePuisBarreAuFront: 'basDesPectoraux',
  releveDeveloppe: 'basDesPectoraux',
  developpeDecline: 'basDesPectoraux',
  developpeDeclineLarge: 'basDesPectoraux',
  developpeDeclineGuide: 'basDesPectoraux',
  developpeIncline: 'hautDesPectoraux',
  developpeInclineRaide: 'hautDesPectoraux',
  developpeInclineGuide: 'hautDesPectoraux',
  developpeALaGorge: 'clavicules',
  developpeMilitaire: 'clavicules',
  developpeAssisBarre: 'clavicules',
  developpeAssisGuide: 'clavicules',
  developpeNuque: 'nuque',
  pousseeDeJambesNuque: 'nuque',
  tirageNuque: 'nuque',
  tirageVertical: 'hautDesPectoraux',
  tirageVerticalSerre: 'hautDesPectoraux',
  tirageSerre: 'hautDesPectoraux',
  tirageMachineLarge: 'hautDesPectoraux',
  rowingBarre: 'nombril',
  rowingSupination: 'nombril',
  rowingYates: 'nombril',
  rowingDeboutSurBanc: 'nombril',
  rowingPendlay: 'basDesPectoraux',
  rowingArriereDEpaule: 'milieuDesPectoraux',
  tirageHorizontalLarge: 'nombril',
} as const satisfies Record<string, Contact>;

const MENTON_PASSE: Exigence = { type: 'mentonAuDessus', marge: 0.055 };
const POITRINE_CONTRE_LE_SOL: Exigence = { type: 'poitrineAuSol', garde: 0 };
const POITRINE_AU_SOL: Exigence = { type: 'poitrineAuSol', garde: 0.03 };
const POITRINE_PRES_DU_SOL: Exigence = { type: 'poitrineAuSol', garde: 0.08 };
const POITRINE_SUR_LA_BARRE: Exigence = { type: 'poitrineAuxMains', garde: 0 };
const POITRINE_SUR_LES_MAINS: Exigence = { type: 'poitrineAuxMains', garde: 0.012 };
const TETE_AU_SOL: Exigence = { type: 'teteAuSol', garde: 0.01 };
const POITRINE_ENTRE_LES_MAINS: Exigence = { type: 'poitrineAuxMains', garde: -0.045 };
const BARRE_AUX_JAMBES: Exigence = { type: 'barreAuxJambes' };
const BARRE_AUX_CUISSES: Exigence = { type: 'barreAuxJambes', jusquAuxGenoux: true };

export const EXIGENCES = {
  traction: MENTON_PASSE,
  tractionAssistee: MENTON_PASSE,
  tractionMachineAssistee: MENTON_PASSE,
  tractionLestee: MENTON_PASSE,
  tractionLarge: MENTON_PASSE,
  tractionSupination: MENTON_PASSE,
  tractionNeutre: MENTON_PASSE,
  tractionPriseMixte: MENTON_PASSE,
  tractionPriseV: MENTON_PASSE,
  tractionGroupee: MENTON_PASSE,
  tractionEquerre: MENTON_PASSE,
  tractionGironda: { type: 'corpsALaBarre', endroit: 'basDesPectoraux' },
  tractionNuque: { type: 'corpsALaBarre', endroit: 'nuque' },
  rowingInverse: { type: 'corpsALaBarre', endroit: 'milieuDesPectoraux' },
  pompe: POITRINE_CONTRE_LE_SOL,
  pompeGenoux: POITRINE_CONTRE_LE_SOL,
  pompeLarge: POITRINE_AU_SOL,
  pompeSerree: POITRINE_AU_SOL,
  pompeArcher: POITRINE_AU_SOL,
  pompeUnBras: POITRINE_AU_SOL,
  pompeExplosive: POITRINE_AU_SOL,
  pompeHorloge: POITRINE_AU_SOL,
  pompeChute: POITRINE_AU_SOL,
  pompeGlissee: POITRINE_AU_SOL,
  pompeVersPlancheLaterale: POITRINE_AU_SOL,
  pompeProfonde: POITRINE_PRES_DU_SOL,
  pompeDeclinee: POITRINE_PRES_DU_SOL,
  pompeAtomique: POITRINE_PRES_DU_SOL,
  pompePiedsSuspendus: POITRINE_PRES_DU_SOL,
  pompeSurBallon: POITRINE_PRES_DU_SOL,
  pompeSuspendue: POITRINE_ENTRE_LES_MAINS,
  pompeSuspendueUneJambe: POITRINE_ENTRE_LES_MAINS,
  pompeSuspendueHorloge: POITRINE_ENTRE_LES_MAINS,
  pompePique: TETE_AU_SOL,
  pompePoirier: TETE_AU_SOL,
  pompeInclinee: POITRINE_SUR_LES_MAINS,
  pompeSautInclinee: POITRINE_SUR_LES_MAINS,
  pompeSurHaltere: POITRINE_SUR_LES_MAINS,
  pompeInclineeLarge: POITRINE_SUR_LA_BARRE,
  pompeInclineeSerree: POITRINE_SUR_LA_BARRE,
  pompeInclineeSupination: POITRINE_SUR_LA_BARRE,
  souleveDeTerre: BARRE_AUX_JAMBES,
  souleveEnDeficit: BARRE_AUX_JAMBES,
  souleveDuRatelier: BARRE_AUX_JAMBES,
  souleveDeTerreSumo: BARRE_AUX_JAMBES,
  souleveRoumain: BARRE_AUX_JAMBES,
  souleveRoumainEnDeficit: BARRE_AUX_JAMBES,
  souleveJambesTendues: BARRE_AUX_CUISSES,
  souleveJambesEcartees: BARRE_AUX_CUISSES,
  souleveArrache: BARRE_AUX_JAMBES,
} as const satisfies Record<string, Exigence>;

export function exigerLesContacts<Nom extends string>(
  mouvements: Record<Nom, Geste>,
): Record<Nom, Geste> {
  const exigeants = {} as Record<Nom, Geste>;
  for (const nom of Object.keys(mouvements) as Nom[]) {
    const contact = (CONTACTS as Partial<Record<string, Contact>>)[nom];
    const exigence = (EXIGENCES as Partial<Record<string, Exigence>>)[nom];
    let geste: Geste | undefined;
    const coudesFixes = COUDES_FIXES[nom];
    const souplesse = SOUPLESSES[nom];
    const lire = () =>
      (geste ??=
        contact || exigence || coudesFixes || souplesse
          ? {
              ...mouvements[nom],
              ...(contact && { contact }),
              ...(exigence && { exigence }),
              ...(coudesFixes && { coudesFixes }),
              ...(souplesse && { souplesse }),
            }
          : mouvements[nom]);
    Object.defineProperty(exigeants, nom, { enumerable: true, get: lire });
  }
  return exigeants;
}
