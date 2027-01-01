import { NomDeGeste } from '.';
import {
  RELEVES_DES_DEVELOPPES as DEVELOPPES,
  RELEVES_DES_EPAULES as EPAULES,
  RELEVES_DES_TIRAGES as TIRAGES,
  RELEVE_DE_LA_TRACTION,
  RELEVE_DU_COUCHE,
  Releve,
} from './releves';
import { RELEVES_DES_BRAS as BRAS } from './releves-des-bras';

export type Angle = 'coude' | 'bras' | 'hanche' | 'genou' | 'cuisse' | 'tronc';
export type Repere = 'bassin' | 'epaule' | 'tete' | 'pied' | 'main';

export interface Fiche {
  exercices: string[];
  depart: string;
  trajet: string;
  prise: string;
  erreur: string;
  immobile: Repere[];
  amplitude: Partial<Record<Angle, [petit: number, grand: number]>>;
  sources: string[];
  choix?: string;
  releve?: Releve;
}

const MADSEN = 'https://pubmed.ncbi.nlm.nih.gov/6493018/';
const DUFFEY = 'https://doi.org/10.1519/R-19885.1';
const MAUSEHUND = 'https://doi.org/10.1519/JSC.0000000000004191';
const SILVER = 'https://doi.org/10.1519/JSC.0b013e3181918949';
const MCKENZIE = 'https://doi.org/10.3390/ijerph192013211';
const MAEO_ISCHIOS = 'https://doi.org/10.1249/MSS.0000000000002523';
const PRINOLD = 'https://doi.org/10.1016/j.jsams.2015.08.002';
const POULY = 'https://doi.org/10.1080/14763141.2026.2743113';
const SCHOENFELD_SQUAT = 'https://doi.org/10.1519/JSC.0b013e3181bac2d7';
const ESCAMILLA_PRESSE = 'https://doi.org/10.1097/00005768-200109000-00020';
const ESCAMILLA_SOULEVE = 'https://doi.org/10.1097/00005768-200007000-00013';
const LEE = 'https://doi.org/10.1016/j.jesf.2018.08.001';
const PEDROSA = 'https://doi.org/10.1080/17461391.2021.1927199';
const NETO = 'https://pubmed.ncbi.nlm.nih.gov/31191088/';
const MCGILL = 'https://doi.org/10.1080/02640414.2014.946437';
const NOVACHECK = 'https://doi.org/10.1016/s0966-6362(97)00038-6';
const HAMNER = 'https://doi.org/10.1016/j.jbiomech.2010.06.025';
const FRANZ = 'https://doi.org/10.1016/j.gaitpost.2011.08.025';
const RODRIGUEZ = 'https://pubmed.ncbi.nlm.nih.gov/2366528/';
const TURPIN = 'https://doi.org/10.1007/s00421-011-1928-x';
const HOLMBERG = 'https://doi.org/10.1249/01.mss.0000162615.47763.c8';
const HAGGERTY = 'https://doi.org/10.1016/j.gaitpost.2013.12.027';
const BARBELL_LOGIC = 'https://barbell-logic.com/how-to-use-leg-drive-for-bench-press/';
const HUMAN_KINETICS_COUCHE =
  'https://us.humankinetics.com/blogs/excerpt/the-right-way-to-do-the-bench-press';
const REP_LEG_CURL = 'https://repfitness.com/blogs/training/seated-leg-curls';
const REP_CRUNCH = 'https://repfitness.com/blogs/training/cable-crunches';
const NASM_LEG_CURL = 'https://www.nasm.org/resource-center/exercise-library/seated-leg-curl';
const GYMSHARK_HACK = 'https://www.gymshark.com/blog/article/the-ultimate-guide-to-hack-squats';
const EXRX_ABDUCTEURS = 'https://exrx.net/WeightExercises/HipAbductor/LVSeatedHipAbduction';
const PUREGYM_ADDUCTEURS =
  'https://www.puregym.com/exercises/legs/inner-outer-thigh/seated-hip-adduction/';
const CONCEPT2_RAMEUR = 'https://www.concept2.com/technique';
const CONCEPT2_SKI = 'https://www.concept2.com/training/skierg-technique';
const CROSSFIT_CINDY = 'https://www.crossfit.com/cindy';

const HAMMER_LEG_CURL_A_GENOUX =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-kneeling-leg-curl';
const HAMMER_V_SQUAT =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-v-squat';
const HAMMER_PRISE_LARGE =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-wide-chest';
const HAMMER_TRES_INCLINE =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-super-incline-press';
const HAMMER_TIBIAL =
  'https://www.lifefitness.com/en-eu/catalog/strength-training/plate-loaded/plate-loaded-tibia-dorsi-flexion';
const FITNESS_VOLT_LEG_CURL = 'https://fitnessvolt.com/24005/kneeling-leg-curl/';
const FITNESS_VOLT_TIBIAL =
  'https://fitnessvolt.com/tibialis-raise-guide-muscles-worked-how-to-benefits-and-alternatives/';
const FITNESS_VOLT_VIKING = 'https://fitnessvolt.com/viking-press/';
const FITNESS_VOLT_DIPS = 'https://fitnessvolt.com/assisted-triceps-dip-kneeling-guide/';
const BOOTY_HIP_THRUST = 'https://bootybuilder.com/product/booty-builder-standing-hip-thrust/';
const BOOTY_ABDUCTION = 'https://bootybuilder.com/product/booty-builder-standing-abductor/';
const STRENGTHLOG_PRESSE = 'https://www.strengthlog.com/vertical-leg-press/';
const STRENGTHLOG_EPAULES = 'https://www.strengthlog.com/machine-shoulder-press/';
const STRENGTHLOG_DIPS = 'https://www.strengthlog.com/assisted-dips/';
const GARAGE_VIKING = 'https://www.garagegymreviews.com/viking-press';
const GARAGE_PECTORAUX = 'https://www.garagegymreviews.com/how-to-use-a-chest-press-machine';
const NASM_PECTORAUX = 'https://www.nasm.org/resource-center/exercise-library/chest-press-machine';
const INSPIRE_V_SQUAT = 'https://www.inspireusafoundation.org/v-squat/';
const BRAZIL = 'https://doi.org/10.1371/journal.pone.0249307';
const BERRY = 'https://doi.org/10.2519/jospt.2015.5888';
const KIM = 'https://doi.org/10.3390/jcm15103925';

const TOUT_SAUF_LES_EPAULES: Repere[] = ['bassin', 'tete', 'pied'];
const TOUT_LE_CORPS: Repere[] = ['bassin', 'epaule', 'tete', 'pied'];

const SANS_CHIFFRE = 'Aucune source ne chiffre cette amplitude. Fin de course : ';

export const REFERENCES = {
  developpeCouche: {
    exercices: ['Barbell Bench Press - Medium Grip'],
    depart:
      'Omoplates serrées et basses, fessiers posés, pieds à plat, barre au-dessus des épaules.',
    trajet: 'La barre descend sur le bas des pectoraux puis remonte vers les épaules, en arc.',
    prise: 'Pronation, 1,4 fois la largeur d’épaules, pouce refermé.',
    erreur: 'Glisser sur le banc : le leg drive tend le corps, il ne le déplace pas.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 111] },
    sources: [MADSEN, DUFFEY, MAUSEHUND, SILVER, BARBELL_LOGIC, HUMAN_KINETICS_COUCHE],
    choix: 'La flexion du coude vient du contact entre la barre et la poitrine de la statue.',
    releve: RELEVE_DU_COUCHE,
  },
  developpeCoucheHalteres: {
    exercices: ['Dumbbell Bench Press'],
    depart:
      'Allongé, omoplates serrées, nuque et haut du dos posés, un haltère au-dessus de chaque épaule.',
    trajet:
      'Les haltères descendent jusqu’à toucher les côtés de la poitrine, puis remontent au-dessus des épaules.',
    prise: 'Paumes vers les pieds, poignets droits, coudes sous les haltères.',
    erreur: 'S’arrêter avant la poitrine, ou écarter les coudes à l’équerre au lieu de 45 à 50°.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 138] },
    sources: DEVELOPPES.developpeCoucheHalteres.sources,
    choix: 'La flexion du coude vient du contact entre les haltères et la poitrine de la statue.',
    releve: DEVELOPPES.developpeCoucheHalteres,
  },
  developpeInclineHalteres: {
    exercices: ['Incline Dumbbell Press'],
    depart: 'Dossier à 30°, dos, tête et fessiers posés, un haltère au-dessus de chaque épaule.',
    trajet:
      'Les haltères descendent contre les côtés du haut de la poitrine, puis remontent bras tendus.',
    prise: 'Paumes vers les pieds, poignets droits, coudes à 45° du buste.',
    erreur: 'S’arrêter à mi-course ou décoller les fessiers.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 142], tronc: [63, 63] },
    sources: DEVELOPPES.developpeInclineHalteres.sources,
    choix: 'La flexion du coude vient du contact entre les haltères et la poitrine de la statue.',
    releve: DEVELOPPES.developpeInclineHalteres,
  },
  developpeInclineGuide: {
    exercices: ['Smith Machine Incline Bench Press'],
    depart: 'Dossier à 30°, barre guidée à l’aplomb du haut des pectoraux, bras tendus.',
    trajet:
      'La barre suit les rails, touche le haut des pectoraux sous les clavicules, puis remonte.',
    prise: 'Pronation, 1,5 fois la largeur d’épaules, pouce refermé, coudes à 45° du buste.',
    erreur: 'Placer le banc trop loin : la barre descendrait sur le cou ou le ventre.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 118], tronc: [63, 63] },
    sources: DEVELOPPES.developpeInclineGuide.sources,
    choix: 'La flexion du coude vient du contact entre la barre et la poitrine de la statue.',
    releve: DEVELOPPES.developpeInclineGuide,
  },
  developpeDeclineGuide: {
    exercices: ['Decline Smith Press'],
    depart: 'Banc décliné de 15°, chevilles calées, barre à l’aplomb du bas des pectoraux.',
    trajet: 'La barre suit les rails, touche le bas des pectoraux, puis remonte bras tendus.',
    prise: 'Pronation, 1,5 fois la largeur d’épaules, coudes à 65° du buste.',
    erreur: 'Laisser le corps glisser vers la tête.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 110], tronc: [109, 109] },
    sources: DEVELOPPES.developpeDeclineGuide.sources,
    choix: 'Les sources donnent 45 à 70° : à 65°, le coude reste sous la barre.',
    releve: DEVELOPPES.developpeDeclineGuide,
  },
  developpeMachine: {
    exercices: ['Machine Bench Press', 'Leverage Chest Press'],
    depart: 'Assis, dos et fessiers au dossier, poignées au milieu de la poitrine.',
    trajet: 'Poussée à l’horizontale jusqu’aux bras tendus, les mains se rapprochent.',
    prise: 'Pronation, poignets droits, coudes à 60 ou 65° du buste.',
    erreur: 'Décoller le dos du dossier pour finir la poussée.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 108] },
    sources: DEVELOPPES.developpeMachine.sources,
    choix: 'Les machines varient d’une marque à l’autre : le modèle retenu est à leviers hauts.',
    releve: DEVELOPPES.developpeMachine,
  },
  developpeMachineIncline: {
    exercices: ['Leverage Incline Chest Press'],
    depart: 'Assis, dos et fessiers au dossier, poignées au haut des pectoraux.',
    trajet: 'Poussée vers l’avant et le haut, à 40°, jusqu’aux mains devant le front.',
    prise: 'Pronation, poignets droits, coudes à 60° du buste.',
    erreur: 'Hausser les épaules en fin de poussée.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 113] },
    sources: DEVELOPPES.developpeMachineIncline.sources,
    choix: 'Les machines varient d’une marque à l’autre : la poussée monte ici de 40°.',
    releve: DEVELOPPES.developpeMachineIncline,
  },
  developpeMachineCouche: {
    exercices: ['Lever Lying Chest Press (plate loaded)'],
    depart: 'Allongé, omoplates serrées, pieds à plat, poignées au bas des pectoraux.',
    trajet: 'Poussée verticale, les leviers ramènent les mains au-dessus des épaules.',
    prise: 'Pronation, poignets droits, coudes à 45 ou 50° du buste.',
    erreur: 'Décoller les fessiers du banc.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [6, 109] },
    sources: DEVELOPPES.developpeMachineCouche.sources,
    choix: 'Les machines varient d’une marque à l’autre.',
    releve: DEVELOPPES.developpeMachineCouche,
  },
  ecarteCouche: {
    exercices: ['Dumbbell Flyes'],
    depart: 'Allongé, omoplates serrées, haltères réunis au-dessus de la poitrine.',
    trajet: 'Grand arc de côté jusqu’aux bras à l’horizontale, à hauteur des épaules, puis retour.',
    prise: 'Paumes face à face, coudes pliés de 15°, le même angle du début à la fin.',
    erreur: 'Plier les coudes : l’écarté devient un développé.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [15, 15] },
    sources: DEVELOPPES.ecarteCouche.sources,
    choix: 'Les guides demandent une légère flexion fixe, sans la chiffrer : 15°.',
    releve: DEVELOPPES.ecarteCouche,
  },
  ecarteIncline: {
    exercices: ['Incline Cable Flye'],
    depart: 'Dossier à 30°, poulies basses de chaque côté, bras ouverts à hauteur des épaules.',
    trajet: 'Les mains montent en arc et se rejoignent au-dessus du haut des pectoraux.',
    prise: 'Paumes face à face, coudes pliés de 15°, le même angle du début à la fin.',
    erreur: 'Finir le geste en pliant les coudes.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [15, 15], tronc: [63, 63] },
    sources: DEVELOPPES.ecarteIncline.sources,
    choix: 'Les guides demandent une légère flexion fixe, sans la chiffrer : 15°.',
    releve: DEVELOPPES.ecarteIncline,
  },
  ecarteMachine: {
    exercices: ['Butterfly'],
    depart: 'Assis, dos et fessiers au dossier, bras ouverts à hauteur des épaules.',
    trajet: 'Arc horizontal jusqu’à ce que les poignées se touchent presque devant la poitrine.',
    prise: 'Paumes face à face, coudes pliés de 15°, le même angle du début à la fin.',
    erreur: 'Avancer les épaules pour finir le geste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [15, 15] },
    sources: DEVELOPPES.ecarteMachine.sources,
    choix: 'Les guides demandent une légère flexion fixe, sans la chiffrer : 15°.',
    releve: DEVELOPPES.ecarteMachine,
  },
  pompe: {
    exercices: ['Pushups'],
    depart: 'Corps droit des talons à la tête, bras tendus, épaules au-dessus des mains.',
    trajet:
      'Le corps descend d’un bloc jusqu’à ce que la poitrine effleure le sol, coudes à 45° du buste.',
    prise: 'Paumes à plat, doigts vers l’avant, une fois et demie la largeur des épaules.',
    erreur: 'Creuser les reins, tendre le cou vers le sol ou écarter les coudes à l’équerre.',
    immobile: ['main'],
    amplitude: { coude: [6, 97], genou: [4, 4] },
    sources: BRAS.pompe.sources,
    choix:
      'Les sources placent les mains d’une fois à une fois et demie la largeur des épaules : ici une fois et demie.',
    releve: BRAS.pompe,
  },
  dips: {
    exercices: ['Dips - Chest Version'],
    depart: 'Bras tendus sur les barres, buste penché de 20°, genoux pliés.',
    trajet: 'Descente jusqu’à ce que l’épaule passe 2 à 3 cm sous le coude, buste penché de 32°.',
    prise: 'Neutre, barres un peu plus larges que les épaules.',
    erreur: 'Descendre plus bas que l’épaule ne le permet, ou hausser les épaules.',
    immobile: ['main'],
    amplitude: { coude: [5, 110], bras: [14, 69], tronc: [20, 32] },
    sources: BRAS.dips.sources,
    choix:
      'Les sources vont du bras à l’horizontale à l’épaule nettement sous le coude : ici juste sous le coude.',
    releve: BRAS.dips,
  },
  dipsTriceps: {
    exercices: ['Dips - Triceps Version'],
    depart: 'Bras tendus sur les barres, buste presque droit, jambes droites sous le corps.',
    trajet: 'Descente coudes vers l’arrière, près du corps, jusqu’au bras à l’horizontale.',
    prise: 'Neutre, barres à la largeur des épaules.',
    erreur: 'Écarter les coudes ou s’effondrer dans les épaules.',
    immobile: ['main'],
    amplitude: { coude: [5, 120], bras: [6, 75], tronc: [5, 16] },
    sources: BRAS.dipsTriceps.sources,
    choix:
      'Le coude plie plus que l’équerre : buste droit et bras à l’horizontale, le corps ne tient en équilibre sur les mains qu’ainsi.',
    releve: BRAS.dipsTriceps,
  },
  dipsMachine: {
    exercices: ['Dip Machine'],
    depart: 'Assis, dos contre le dossier, coudes en arrière et pliés à 90°.',
    trajet: 'Poussée vers le bas jusqu’aux bras tendus le long du corps.',
    prise: 'Neutre, poignées près du corps.',
    erreur: 'Se pencher pour pousser avec le poids du corps, ou écarter les coudes.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [8, 93] },
    sources: BRAS.dipsMachine.sources,
    choix: 'Les machines varient d’une marque à l’autre.',
    releve: BRAS.dipsMachine,
  },
  developpeAssisMachine: {
    exercices: ['Machine Shoulder (Military) Press', 'Leverage Shoulder Press'],
    depart: 'Assis, dos et tête contre le dossier, poignées juste au-dessus des épaules.',
    trajet: 'Poussée vers le haut jusqu’aux bras tendus, coudes un peu devant les épaules.',
    prise: 'Pronation, un peu plus large que les épaules, coudes sous les poignées.',
    erreur: 'Écarter les coudes en montant, ou creuser le bas du dos pour finir.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 140], bras: [34, 140] },
    sources: EPAULES.developpeAssisMachine.sources,
    choix: 'Bras tendus en haut, avec 5° gardés dans le coude. Dossier à 15°.',
    releve: EPAULES.developpeAssisMachine,
  },
  elevationLaterale: {
    exercices: ['Side Lateral Raise'],
    depart: 'Debout, buste à peine penché, haltères le long du corps.',
    trajet: 'Les bras montent de côté, un peu devant les épaules, jusqu’à l’horizontale.',
    prise: 'Paume vers le sol en haut, haltère horizontal.',
    erreur: 'Prendre de l’élan avec le buste, hausser les épaules ou monter plus haut.',
    immobile: ['bassin', 'tete', 'pied'],
    amplitude: { coude: [15, 15], bras: [8, 94] },
    sources: EPAULES.elevationLaterale.sources,
    choix: 'Les études lèvent pile sur le côté ; 20° devant ménage l’épaule.',
    releve: EPAULES.elevationLaterale,
  },
  elevationLateraleMachine: {
    exercices: ['Machine Lateral Raise'],
    depart: 'Assis, dos au dossier, coudes le long du buste contre les coussins.',
    trajet: 'Les coudes poussent les coussins jusqu’à la hauteur des épaules.',
    prise: 'Mains relâchées sur les poignées.',
    erreur: 'Tirer avec les mains au lieu de pousser avec les coudes.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [85, 85], bras: [10, 84] },
    sources: EPAULES.elevationLateraleMachine.sources,
    choix: 'Coude proche de l’angle droit, avant-bras à l’horizontale. Dossier à 15°.',
    releve: EPAULES.elevationLateraleMachine,
  },
  oiseauPoulie: {
    exercices: ['Cable Rear Delt Fly'],
    depart: 'Debout, un pied devant, câbles croisés, mains presque jointes devant soi.',
    trajet: 'Les bras s’ouvrent à l’horizontale, puis les omoplates se serrent.',
    prise: 'Pouces vers le haut.',
    erreur: 'Tirer avec les coudes, comme un rowing.',
    immobile: ['bassin', 'tete', 'pied'],
    amplitude: { coude: [15, 15], bras: [89, 90] },
    sources: EPAULES.oiseauPoulie.sources,
    choix: 'Poulies rapprochées, à hauteur d’épaules. Fin : bras dans la ligne des épaules.',
    releve: EPAULES.oiseauPoulie,
  },
  oiseauMachine: {
    exercices: ['Reverse Machine Flyes'],
    depart: 'Assis face au dossier, poitrine contre le coussin, bras à hauteur d’épaules.',
    trajet: 'Les bras s’ouvrent à l’horizontale, les coudes finissent juste derrière le dos.',
    prise: 'Neutre : le deltoïde postérieur y travaille plus qu’en pronation.',
    erreur: 'Décoller la poitrine du coussin pour prendre de l’élan.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [15, 15], bras: [90, 91] },
    sources: EPAULES.oiseauMachine.sources,
    releve: EPAULES.oiseauMachine,
  },
  traction: {
    exercices: ['Pullups'],
    depart: 'Suspendu bras tendus, omoplates relâchées vers le haut.',
    trajet: 'Les omoplates s’abaissent d’abord, puis le menton passe la barre.',
    prise: 'Pronation, juste en dehors des épaules, doigts et pouce refermés.',
    erreur: 'S’arrêter avant l’extension complète des bras.',
    immobile: ['main'],
    amplitude: { coude: [6, 137], bras: [32, 144] },
    sources: [PRINOLD, POULY],
    choix: 'La flexion du coude en haut vient du menton, qui doit passer la barre.',
    releve: RELEVE_DE_LA_TRACTION,
  },
  tractionLestee: {
    exercices: ['Weighted Pull Ups'],
    depart: 'Suspendu bras tendus, le disque pend devant les cuisses.',
    trajet: 'Même course que la traction, sans balancer la charge.',
    prise: 'Pronation, juste en dehors des épaules, doigts et pouce refermés.',
    erreur: 'Laisser la charge osciller et tirer avec l’élan.',
    immobile: ['main'],
    amplitude: { coude: [6, 137], bras: [32, 144] },
    sources: [PRINOLD, POULY],
    choix: 'La flexion du coude en haut vient du menton, qui doit passer la barre.',
    releve: RELEVE_DE_LA_TRACTION,
  },
  tirageVertical: {
    exercices: ['Wide-Grip Lat Pulldown'],
    depart:
      'Assis, cuisses calées sous les boudins, bras tendus, buste 15° en arrière, regard vers la barre.',
    trajet:
      'Les omoplates descendent, puis les coudes le long du buste, jusqu’à la barre au contact du haut de la poitrine.',
    prise: 'Pronation, une fois et demie la largeur des épaules.',
    erreur: 'Se balancer en arrière, ou arrêter la barre avant la poitrine.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 126] },
    sources: TIRAGES.tirageVertical.sources,
    choix: 'L’inclinaison du buste est un choix : 15°, au milieu de ce que montrent les guides.',
    releve: TIRAGES.tirageVertical,
  },
  tirageNeutre: {
    exercices: ['Shoulder-Width Neutral-Grip Bar Lat Pulldown'],
    depart:
      'Assis, cuisses calées sous les boudins, bras tendus, buste 15° en arrière, regard vers la barre.',
    trajet:
      'Les coudes descendent devant puis le long du buste, jusqu’à la barre au contact du haut de la poitrine.',
    prise: 'Paumes face à face, mains à la largeur des épaules.',
    erreur: 'Se balancer en arrière, ou arrêter la barre avant la poitrine.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 124] },
    sources: TIRAGES.tirageNeutre.sources,
    choix: 'L’inclinaison du buste est un choix : 15°, au milieu de ce que montrent les guides.',
    releve: TIRAGES.tirageNeutre,
  },
  tirageTriangle: {
    exercices: ['V-Bar Pulldown'],
    depart:
      'Assis, cuisses calées sous les boudins, bras tendus, buste 15° en arrière, mains jointes sur le triangle.',
    trajet:
      'Les coudes descendent près du corps, jusqu’au triangle au contact du haut de la poitrine.',
    prise: 'Paumes face à face, mains jointes sur le triangle.',
    erreur: 'Se balancer en arrière, ou arrêter le triangle avant la poitrine.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 104] },
    sources: TIRAGES.tirageTriangle.sources,
    choix: 'Le triangle s’arrête contre la poitrine de la statue, d’où un coude moins fléchi.',
    releve: TIRAGES.tirageTriangle,
  },
  rowingHautMachine: {
    exercices: ['Leverage High Row'],
    depart:
      'Assis, poitrine au coussin, cuisses calées, bras tendus vers les poignées à 40° au-dessus des épaules.',
    trajet:
      'Les omoplates se serrent, puis les coudes descendent jusque derrière le dos, mains devant la poitrine.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'Décoller la poitrine du coussin pour finir le tirage.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 140] },
    sources: TIRAGES.rowingHautMachine.sources,
    choix:
      'Les machines varient d’une marque à l’autre : le modèle retenu pivote derrière la tête.',
    releve: TIRAGES.rowingHautMachine,
  },
  rowingMachine: {
    exercices: ['Leverage Iso Row'],
    depart: 'Assis, poitrine contre le coussin, bras tendus devant, épaules étirées vers l’avant.',
    trajet:
      'Les omoplates se serrent, puis les coudes passent près du corps jusque derrière le dos.',
    prise: 'Paumes face à face.',
    erreur: 'Décoller la poitrine du coussin.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 134] },
    sources: TIRAGES.rowingMachine.sources,
    choix:
      'Les machines varient d’une marque à l’autre : le modèle retenu pivote au-dessus de la tête.',
    releve: TIRAGES.rowingMachine,
  },
  tirageMachineDevant: {
    exercices: ['Iso-Lateral Front Lat Pulldown'],
    depart:
      'Assis, poitrine au coussin, cuisses calées, bras tendus vers les poignées à 70° au-dessus des épaules.',
    trajet:
      'Les coudes descendent devant puis le long du buste, jusqu’aux mains devant les épaules.',
    prise: 'Supination, mains à la largeur des épaules.',
    erreur: 'Décoller la poitrine du coussin ou hausser les épaules.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 135] },
    sources: TIRAGES.tirageMachineDevant.sources,
    choix:
      'Les machines varient d’une marque à l’autre : le modèle retenu pivote derrière la tête.',
    releve: TIRAGES.tirageMachineDevant,
  },
  tirageMachine: {
    exercices: ['Machine Lat Pulldown'],
    depart:
      'Assis, cuisses calées sous les boudins, bras tendus, buste 15° en arrière, regard vers les poignées.',
    trajet:
      'Les coudes descendent le long du buste, jusqu’aux poignées sous le menton, au niveau du haut de la poitrine.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'Se balancer en arrière pour finir le tirage.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 143] },
    sources: TIRAGES.tirageMachine.sources,
    choix: 'Les machines varient d’une marque à l’autre.',
    releve: TIRAGES.tirageMachine,
  },
  tirageMachineAdosse: {
    exercices: ['Machine Vertical Traction'],
    depart: 'Assis dos contre le dossier, bras tendus vers les poignées au-dessus de la tête.',
    trajet: 'Les coudes descendent sur les côtés, jusqu’aux mains de chaque côté des épaules.',
    prise: 'Pronation, une fois et demie la largeur des épaules.',
    erreur: 'Décoller le dos du dossier.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 138] },
    sources: TIRAGES.tirageMachineAdosse.sources,
    choix:
      'Les machines varient d’une marque à l’autre : certaines offrent aussi une prise neutre.',
    releve: TIRAGES.tirageMachineAdosse,
  },
  tirageHorizontal: {
    exercices: ['Seated Cable Rows'],
    depart:
      'Assis, pieds sur la plateforme, genoux à peine pliés, buste droit, bras tendus, épaules étirées vers l’avant.',
    trajet:
      'Le buste ne bouge pas : les omoplates se serrent, puis le triangle vient toucher le ventre.',
    prise: 'Paumes face à face, mains rapprochées sur le triangle.',
    erreur: 'Se pencher en arrière pour finir le tirage.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 74], genou: [20, 20] },
    sources: TIRAGES.tirageHorizontal.sources,
    choix:
      'Certains avancent le buste au départ ; ici il reste droit, comme le demande la consigne.',
    releve: TIRAGES.tirageHorizontal,
  },
  tirageHorizontalSureleve: {
    exercices: ['Elevated Cable Rows'],
    depart:
      'Assis sur un siège rehaussé, genoux à peine pliés, buste droit, bras tendus vers le bas.',
    trajet:
      'Le buste ne bouge pas : les omoplates se serrent, puis le triangle vient toucher le ventre.',
    prise: 'Paumes face à face, mains rapprochées sur le triangle.',
    erreur: 'Se pencher en arrière pour finir le tirage.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 73], genou: [20, 20] },
    sources: TIRAGES.tirageHorizontalSureleve.sources,
    choix: 'Le même geste qu’au rowing assis, sur un siège plus haut de 12 cm.',
    releve: TIRAGES.tirageHorizontalSureleve,
  },
  rowingBasMachine: {
    exercices: ['Iso-Lateral Low Row'],
    depart:
      'Assis, poitrine contre le coussin, bras tendus vers les poignées à 30° sous les épaules.',
    trajet:
      'Les omoplates se serrent, puis les coudes remontent derrière le dos, poignées à la taille.',
    prise: 'Pronation.',
    erreur: 'Décoller la poitrine du coussin.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 107] },
    sources: TIRAGES.rowingBasMachine.sources,
    choix:
      'Les machines varient d’une marque à l’autre : la prise retenue est celle du modèle Hammer Strength.',
    releve: TIRAGES.rowingBasMachine,
  },
  rowingYatesMachine: {
    exercices: ['Iso-Lateral D.Y. Row'],
    depart: 'Assis, poitrine contre le coussin, bras tendus devant, paumes vers le haut.',
    trajet:
      'Les coudes passent serrés contre le corps jusque derrière le dos, mains au bas des côtes.',
    prise: 'Supination, mains à la largeur des épaules.',
    erreur: 'Finir le mouvement avec les biceps, coudes devant le buste.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 115] },
    sources: TIRAGES.rowingYatesMachine.sources,
    choix: 'Les machines varient d’une marque à l’autre.',
    releve: TIRAGES.rowingYatesMachine,
  },
  rowingLargeMachine: {
    exercices: ['Machine Wide-Grip Row'],
    depart:
      'Assis, poitrine contre le coussin, bras tendus devant, à hauteur des épaules, mains larges.',
    trajet:
      'Les omoplates se serrent, puis les coudes s’ouvrent à 75° et passent juste derrière les épaules.',
    prise: 'Pronation, plus large que les épaules.',
    erreur: 'Décoller la poitrine du coussin ou hausser les épaules.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 110] },
    sources: TIRAGES.rowingLargeMachine.sources,
    choix: 'Les machines varient d’une marque à l’autre.',
    releve: TIRAGES.rowingLargeMachine,
  },
  rowingTBarAllonge: {
    exercices: ['Lying T-Bar Row'],
    depart:
      'Bas de la poitrine sur le coussin à 45°, pieds sur les cale-pieds, bras tendus sous les épaules.',
    trajet: 'Les omoplates se serrent, puis les coudes montent juste au-dessus du dos.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'Décoller la poitrine du coussin ou relever la tête.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 131] },
    sources: TIRAGES.rowingTBarAllonge.sources,
    choix: 'Aucune source ne chiffre la hauteur des coudes : juste au-dessus du dos.',
    releve: TIRAGES.rowingTBarAllonge,
  },
  rowingHalteres: {
    exercices: ['Bent Over Two-Dumbbell Row'],
    depart:
      'Buste penché à 20° au-dessus de l’horizontale, dos plat, genoux à peine pliés, bras tendus sous les épaules.',
    trajet:
      'Les omoplates se serrent, puis les coudes montent juste au-dessus du dos, haltères le long du corps, vers la hanche.',
    prise: 'Paumes face à face.',
    erreur: 'Redresser le buste à chaque répétition.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 103], genou: [18, 18] },
    sources: TIRAGES.rowingHalteres.sources,
    choix: 'L’inclinaison du buste est un choix : les guides vont de 45° à l’horizontale.',
    releve: TIRAGES.rowingHalteres,
  },
  curl: {
    exercices: ['Dumbbell Bicep Curl'],
    depart: 'Debout, bras tendus le long du corps, paumes vers les cuisses.',
    trajet: 'La paume tourne vers le haut dans la première moitié, le coude ne bouge pas.',
    prise: 'Neutre en bas, supination dès le milieu.',
    erreur: 'Avancer le coude ou balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [6, 6] },
    sources: BRAS.curl.sources,
    choix: 'Fin de course : l’haltère devant l’épaule, l’avant-bras près du biceps.',
    releve: BRAS.curl,
  },
  curlMarteau: {
    exercices: ['Hammer Curls'],
    depart: 'Debout, bras tendus le long du corps, paumes face aux cuisses.',
    trajet: 'L’avant-bras monte sans tourner, le coude ne bouge pas.',
    prise: 'Neutre, du début à la fin.',
    erreur: 'Balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [6, 6] },
    sources: BRAS.curlMarteau.sources,
    choix: 'Fin de course : l’haltère devant l’épaule, l’avant-bras près du biceps.',
    releve: BRAS.curlMarteau,
  },
  curlMarteauCorde: {
    exercices: ['Cable Hammer Curls - Rope Attachment'],
    depart: 'Debout face à la poulie basse, bras tendus, corde devant les cuisses.',
    trajet: 'La corde monte vers les épaules, coudes fixes.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Reculer pour tirer avec le poids du corps.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [10, 10] },
    sources: BRAS.curlMarteauCorde.sources,
    choix: 'Le bras reste 10° devant le corps pour que la corde passe devant les cuisses.',
    releve: BRAS.curlMarteauCorde,
  },
  curlPoulie: {
    exercices: ['Standing Biceps Cable Curl'],
    depart: 'Debout face à la poulie basse, bras tendus, barre devant les cuisses.',
    trajet: 'La barre monte en arc jusque devant les épaules, coudes fixes.',
    prise: 'Supination, à la largeur des épaules.',
    erreur: 'Avancer les coudes en fin de montée.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [12, 12] },
    sources: BRAS.curlPoulie.sources,
    choix:
      'Le bras reste une dizaine de degrés devant le corps pour que la barre passe devant les cuisses.',
    releve: BRAS.curlPoulie,
  },
  curlBarreCoudee: {
    exercices: ['EZ-Bar Curl'],
    depart: 'Debout, bras tendus, barre coudée devant les cuisses.',
    trajet: 'La barre monte en arc jusque devant les épaules, coudes fixes.',
    prise: 'Demi-supination, sur les coudes de la barre.',
    erreur: 'Balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [14, 14] },
    sources: BRAS.curlBarreCoudee.sources,
    choix:
      'Le bras reste une dizaine de degrés devant le corps pour que la barre passe devant les cuisses.',
    releve: BRAS.curlBarreCoudee,
  },
  curlIncline: {
    exercices: ['Incline Dumbbell Curl'],
    depart: 'Adossé à 50° du sol, tête posée, bras tendus et verticaux.',
    trajet: 'Seul l’avant-bras monte, le bras reste vertical.',
    prise: 'Neutre en bas, supination dès le milieu.',
    erreur: 'Avancer le coude : le biceps perd son étirement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [55, 55] },
    sources: BRAS.curlIncline.sources,
    choix: 'Les sources inclinent le dossier entre 45 et 60° : ici 50°.',
    releve: BRAS.curlIncline,
  },
  curlInclineMarteau: {
    exercices: ['Incline Hammer Curls'],
    depart: 'Adossé à 50° du sol, tête posée, bras verticaux, paumes face à face.',
    trajet: 'Seul l’avant-bras monte, sans tourner.',
    prise: 'Neutre, du début à la fin.',
    erreur: 'Avancer le coude : le biceps perd son étirement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [55, 55] },
    sources: BRAS.curlInclineMarteau.sources,
    choix: 'Les sources inclinent le dossier entre 45 et 60° : ici 50°.',
    releve: BRAS.curlInclineMarteau,
  },
  curlInclineInterieur: {
    exercices: ['Incline Inner Biceps Curl'],
    depart: 'Adossé à 50° du sol, bras verticaux, tournés vers l’extérieur.',
    trajet: 'Les avant-bras montent de chaque côté du corps, ouverts à 60°.',
    prise: 'Supination, paumes vers l’extérieur.',
    erreur: 'Ramener les mains devant la poitrine ou décoller les coudes.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [55, 55] },
    sources: BRAS.curlInclineInterieur.sources,
    choix: 'Une seule source chiffre l’ouverture, à 60° : elle garde les coudes près du corps.',
    releve: BRAS.curlInclineInterieur,
  },
  curlInterieurAssis: {
    exercices: ['Seated Dumbbell Inner Biceps Curl'],
    depart: 'Assis, dos contre le dossier, bras tournés vers l’extérieur.',
    trajet: 'Les avant-bras montent de chaque côté du corps, ouverts à 60°.',
    prise: 'Supination, paumes vers l’extérieur.',
    erreur: 'Ramener les mains devant la poitrine ou décoller les coudes.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130] },
    sources: BRAS.curlInterieurAssis.sources,
    choix: 'Une seule source chiffre l’ouverture, à 60° : elle garde les coudes près du corps.',
    releve: BRAS.curlInterieurAssis,
  },
  curlPupitre: {
    exercices: ['Machine Preacher Curls'],
    depart: 'Assis, poitrine et bras contre le pupitre à 45°, coudes dans l’axe de la machine.',
    trajet: 'L’avant-bras tourne autour du coude, de presque tendu jusque devant l’épaule.',
    prise: 'Supination.',
    erreur: 'Décoller les bras ou raccourcir le bas du mouvement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [10, 130], bras: [59, 59] },
    sources: BRAS.curlPupitre.sources,
    choix: 'Le bas du mouvement compte le plus : c’est là que le pupitre charge le biceps.',
    releve: BRAS.curlPupitre,
  },
  extensionPoulieCorde: {
    exercices: ['Triceps Pushdown - Rope Attachment'],
    depart: 'Debout face à la poulie haute, buste penché de 12°, mains à hauteur de poitrine.',
    trajet: 'Les avant-bras descendent, les mains finissent de chaque côté des cuisses.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Laisser les coudes avancer ou s’ouvrir, ou pousser avec le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 120], bras: [15, 15] },
    sources: BRAS.extensionPoulieCorde.sources,
    choix:
      'Les sources font partir l’avant-bras de l’horizontale ou de plus haut : ici, mains à la poitrine.',
    releve: BRAS.extensionPoulieCorde,
  },
  extensionPoulieEtrier: {
    exercices: ['Triceps Pushdown - V-Bar Attachment'],
    depart:
      'Debout face à la poulie haute, buste penché, coudes au corps, V à hauteur de poitrine.',
    trajet: 'Les avant-bras descendent jusqu’à ce que le V arrive devant les cuisses.',
    prise: 'Demi-pronation, pouces vers le haut.',
    erreur: 'Pousser avec les épaules.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 120], bras: [20, 20] },
    sources: BRAS.extensionPoulieEtrier.sources,
    choix: 'Le bras reste à peine devant le corps pour que le V passe devant les cuisses.',
    releve: BRAS.extensionPoulieEtrier,
  },
  extensionNuqueCorde: {
    exercices: ['Triceps Overhead Extension with Rope'],
    depart: 'Dos à la poulie basse, un pied devant, buste penché de 15°, mains derrière la nuque.',
    trajet: 'Les avant-bras se déplient vers le haut et l’avant, coudes fixes près des oreilles.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Raccourcir l’étirement ou laisser les coudes s’ouvrir.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 130], bras: [168, 168] },
    sources: BRAS.extensionNuqueCorde.sources,
    choix: 'Les sources disent « un peu penché », sans chiffre : ici 15°.',
    releve: BRAS.extensionNuqueCorde,
  },
  squat: {
    exercices: ['Barbell Squat'],
    depart: 'Barre sur les trapèzes, pieds un peu plus larges que les hanches.',
    trajet: 'La barre reste à l’aplomb du milieu du pied, la hanche passe sous le genou.',
    prise: 'Pronation, coudes sous la barre.',
    erreur: 'Remonter les hanches avant les épaules.',
    immobile: ['pied'],
    amplitude: { genou: [4, 135], cuisse: [-11, 80], tronc: [11, 35] },
    sources: [SCHOENFELD_SQUAT, ESCAMILLA_PRESSE],
    choix: 'La profondeur est celle d’un squat complet, cuisse sous la parallèle.',
  },
  squatLibre: {
    exercices: ['Bodyweight Squat'],
    depart: 'Debout, pieds un peu plus larges que les hanches, bras devant soi.',
    trajet: 'La hanche passe sous le genou, les talons restent au sol.',
    prise: 'Bras tendus devant pour faire contrepoids.',
    erreur: 'S’arrêter au-dessus de la parallèle.',
    immobile: ['pied'],
    amplitude: { genou: [4, 135], cuisse: [-11, 81] },
    sources: [SCHOENFELD_SQUAT, CROSSFIT_CINDY],
  },
  hackSquat: {
    exercices: ['Hack Squat'],
    depart: 'Dos et bassin plaqués sur le chariot, pieds à plat sur le plateau.',
    trajet: 'Le chariot suit le rail jusqu’à la cuisse sous la parallèle.',
    prise: 'Mains sur les poignées des coussins d’épaule.',
    erreur: 'Décoller le bassin du dossier en bas.',
    immobile: ['pied'],
    amplitude: { genou: [4, 126], tronc: [29, 29] },
    sources: [GYMSHARK_HACK, ESCAMILLA_PRESSE],
    choix: 'La source demande au moins 90° de genou ; la statue va au bas de sa course.',
  },
  presseACuisses: {
    exercices: ['Leg Press'],
    depart: 'Dos et bassin plaqués, pieds à largeur d’épaules au milieu du plateau.',
    trajet: 'Le plateau descend jusqu’aux cuisses près du buste, puis repart sans verrouiller.',
    prise: 'Mains sur les poignées latérales.',
    erreur: 'Décoller le bassin en bas ou claquer les genoux en haut.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [4, 115], hanche: [83, 135] },
    sources: [ESCAMILLA_PRESSE, GYMSHARK_HACK],
    choix: 'La source demande au moins 90° de genou ; la limite est le bassin qui se décolle.',
  },
  presseSerree: {
    exercices: ['Narrow Stance Leg Press'],
    depart: 'Comme la presse à cuisses, pieds serrés.',
    trajet: 'Le plateau descend jusqu’aux cuisses près du buste.',
    prise: 'Mains sur les poignées latérales.',
    erreur: 'Décoller le bassin en bas.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [4, 115], hanche: [83, 135] },
    sources: [ESCAMILLA_PRESSE],
  },
  extensionJambes: {
    exercices: ['Leg Extensions'],
    depart: 'Assis, genoux dans l’axe de la machine, coussin au-dessus des chevilles.',
    trajet: 'La jambe tourne autour du genou, de plié à tendu.',
    prise: 'Mains sur les poignées du siège.',
    erreur: 'Raccourcir le départ : la partie étirée fait le plus grossir le quadriceps.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [5, 105] },
    sources: [PEDROSA],
  },
  legCurlAssis: {
    exercices: ['Seated Leg Curl'],
    depart: 'Assis, genoux dans l’axe, cuisses calées, coussin derrière les chevilles.',
    trajet: 'Les talons descendent sous le siège, les cuisses ne bougent pas.',
    prise: 'Mains sur les poignées.',
    erreur: 'Laisser les cuisses se soulever du siège.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [7, 115], hanche: [77, 77] },
    sources: [MAEO_ISCHIOS, REP_LEG_CURL, NASM_LEG_CURL],
    choix: 'L’étude va de 0 à 90° ; la machine laisse finir la flexion au-delà.',
  },
  legCurlAllonge: {
    exercices: ['Lying Leg Curls'],
    depart: 'Allongé sur le ventre, genoux au bord du banc, coussin sur les chevilles.',
    trajet: 'Les talons montent vers les fessiers, le bassin reste plaqué.',
    prise: 'Mains sur les poignées sous le banc.',
    erreur: 'Décoller les hanches pour finir la flexion.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [6, 122], hanche: [3, 3] },
    sources: [MAEO_ISCHIOS],
  },
  abducteurs: {
    exercices: ['Thigh Abductor'],
    depart: 'Assis, dos plaqué, coussins à l’extérieur des genoux, jambes serrées.',
    trajet: 'Les cuisses s’ouvrent le plus loin possible, puis reviennent freinées.',
    prise: 'Mains sur les poignées.',
    erreur: 'Laisser les charges retomber.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [87, 87] },
    sources: [EXRX_ABDUCTEURS],
    choix: 'Aucune source ne chiffre l’ouverture : 41° par jambe.',
  },
  adducteurs: {
    exercices: ['Thigh Adductor'],
    depart: 'Assis, dos plaqué, coussins à l’intérieur des genoux, jambes ouvertes.',
    trajet: 'Les cuisses se referment jusqu’à ce que les coussins se touchent.',
    prise: 'Mains sur les poignées.',
    erreur: 'Laisser les jambes s’ouvrir d’un coup.',
    immobile: TOUT_LE_CORPS.filter((repere) => repere !== 'pied'),
    amplitude: { genou: [87, 87] },
    sources: [PUREGYM_ADDUCTEURS],
    choix: 'Aucune source ne chiffre l’ouverture : 41° par jambe.',
  },
  hipThrust: {
    exercices: ['Barbell Hip Thrust'],
    depart: 'Omoplates au bord du banc, barre au pli de la hanche, bassin près du sol.',
    trajet: 'Le bassin monte jusqu’à l’alignement épaules, hanches, genoux.',
    prise: 'Mains sur la barre pour la tenir en place.',
    erreur: 'Creuser les reins en haut au lieu de serrer les fessiers.',
    immobile: ['pied'],
    amplitude: { genou: [88, 117], tronc: [49, 89] },
    sources: [NETO],
    choix: 'Tibias verticaux et buste à l’horizontale en haut.',
  },
  souleveDeTerre: {
    exercices: ['Barbell Deadlift'],
    depart: 'Pieds à 29 cm, barre au-dessus du milieu du pied, dos plat, bras tendus.',
    trajet: 'La barre monte droit le long des jambes jusqu’à la station debout.',
    prise: 'Pronation, mains juste à l’extérieur des genoux.',
    erreur: 'Laisser la barre s’éloigner des jambes ou arrondir le dos.',
    immobile: ['pied'],
    amplitude: { coude: [5, 6], genou: [4, 87], tronc: [1, 69] },
    sources: [ESCAMILLA_SOULEVE, LEE],
  },
  souleveRoumain: {
    exercices: ['Romanian Deadlift'],
    depart: 'Debout, barre contre les cuisses, genoux déverrouillés.',
    trajet: 'Les hanches reculent, la barre glisse le long des cuisses jusque sous les genoux.',
    prise: 'Pronation.',
    erreur: 'Plier les genoux comme un squat ou arrondir le dos.',
    immobile: ['pied'],
    amplitude: { coude: [5, 5], genou: [9, 20], tronc: [1, 67] },
    sources: [LEE],
    choix:
      'Les genoux restent déverrouillés, de 10 à 20° : ils ne se plient pas pendant la descente.',
  },
  crunchPoulie: {
    exercices: ['Cable Crunch'],
    depart: 'À genoux face à la poulie haute, corde tenue de chaque côté de la tête.',
    trajet: 'Le buste s’enroule vers les cuisses, les hanches ne reculent pas.',
    prise: 'Neutre, mains près des tempes.',
    erreur: 'S’asseoir sur les talons : ce sont les hanches qui tirent.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [114, 114], tronc: [17, 72] },
    sources: [REP_CRUNCH],
    choix: SANS_CHIFFRE + 'coudes près des cuisses.',
  },
  jambesSuspendues: {
    exercices: ['Hanging Leg Raise'],
    depart: 'Suspendu bras tendus, jambes verticales.',
    trajet: 'Les jambes montent tendues au-dessus de l’horizontale, le bassin s’enroule.',
    prise: 'Pronation, largeur d’épaules.',
    erreur: 'Se balancer pour lancer les jambes.',
    immobile: ['main'],
    amplitude: { coude: [5, 5], genou: [4, 6], cuisse: [-19, 86] },
    sources: [MCGILL],
  },
  crunchMachine: {
    exercices: ['Ab Crunch Machine'],
    depart: 'Assis, chevilles calées, coussin contre la poitrine.',
    trajet: 'Les côtes se rapprochent du bassin, les jambes ne bougent pas.',
    prise: 'Mains sur les poignées, sans tirer.',
    erreur: 'Tirer avec les bras ou soulever les jambes.',
    immobile: ['bassin', 'pied'],
    amplitude: { genou: [103, 103], tronc: [0, 29] },
    sources: [REP_CRUNCH],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  course: {
    exercices: ['Running', 'Outdoor Running'],
    depart: 'Buste à peine penché, regard loin devant, coudes à 90°.',
    trajet: 'Le pied se pose sous le bassin, le talon remonte vers la fesse.',
    prise: 'Mains relâchées.',
    erreur: 'Poser le pied loin devant : chaque foulée freine.',
    immobile: [],
    amplitude: { coude: [86, 106], genou: [14, 108], tronc: [6, 10] },
    sources: [NOVACHECK, HAMNER],
    choix: 'L’allure est un choix : environ 170 pas par minute.',
  },
  marcheInclinee: {
    exercices: ['Incline Walk'],
    depart: 'Debout sur le tapis incliné à 14 %, mains libres.',
    trajet: 'Pose du talon, déroulé du pied, bras opposés aux jambes.',
    prise: 'Mains libres, sans tenir la rampe.',
    erreur: 'Se retenir à la rampe : la pente ne travaille plus.',
    immobile: [],
    amplitude: { genou: [4, 66], tronc: [8, 8] },
    sources: [HAGGERTY, FRANZ],
  },
  rameur: {
    exercices: ['Rower'],
    depart: 'Tibias verticaux, buste avancé, bras tendus.',
    trajet: 'Les jambes poussent, puis le buste bascule, puis les bras tirent au bas des côtes.',
    prise: 'Pronation.',
    erreur: 'Tirer avec les bras avant d’avoir poussé avec les jambes.',
    immobile: ['pied'],
    amplitude: { coude: [5, 101], genou: [4, 113] },
    sources: [CONCEPT2_RAMEUR, RODRIGUEZ, TURPIN],
  },
  tirageDeSki: {
    exercices: ['SkiErg'],
    depart: 'Bras hauts, coudes à peine pliés, debout.',
    trajet: 'Le buste s’enroule et les bras descendent jusqu’aux cuisses.',
    prise: 'Neutre.',
    erreur: 'Faire un squat au lieu de tirer avec le tronc et les bras.',
    immobile: [],
    amplitude: { coude: [13, 82], genou: [22, 53], tronc: [1, 56] },
    sources: [CONCEPT2_SKI, HOLMBERG],
    choix: 'La source décrit la position sans la chiffrer.',
  },
  tractionPompeSquat: {
    exercices: ['Cindy'],
    depart: 'Suspendu à la barre.',
    trajet: 'Une ronde complète : 5 tractions, 10 pompes, 15 squats.',
    prise: 'Pronation à la barre, paumes à plat au sol.',
    erreur: 'Raccourcir les squats : la hanche passe sous le genou à chaque fois.',
    immobile: [],
    amplitude: { coude: [5, 122], genou: [4, 137], cuisse: [-11, 82] },
    sources: [CROSSFIT_CINDY],
  },
  legCurlAGenoux: {
    exercices: ['Machine Kneeling Leg Curl'],
    depart: 'Buste penché sur les avant-bras, un genou au repos, l’autre jambe tendue.',
    trajet: 'Le talon monte vers les fesses en arc, la cuisse reste contre le coussin.',
    prise: 'Poignées verticales, avant-bras posés.',
    erreur: 'Décoller la cuisse du coussin pour finir le mouvement.',
    immobile: ['bassin', 'epaule', 'tete'],
    amplitude: { genou: [0, 114], tronc: [53, 53] },
    sources: [HAMMER_LEG_CURL_A_GENOUX, FITNESS_VOLT_LEG_CURL, MAEO_ISCHIOS],
    choix: 'Les angles sont relevés sur les photos du constructeur.',
  },
  hipThrustDebout: {
    exercices: ['Machine Standing Hip Thrust'],
    depart: 'Assis au bord du banc, buste penché, rouleau dans le pli de la hanche.',
    trajet: 'On se lève en poussant le rouleau devant soi, jusqu’à la hanche ouverte.',
    prise: 'Poignées verticales devant soi.',
    erreur: 'Cambrer les reins pour finir la montée.',
    immobile: ['pied', 'main'],
    amplitude: { hanche: [6, 110], genou: [4, 83], tronc: [1, 27] },
    sources: [BOOTY_HIP_THRUST, BRAZIL],
    choix: 'Les angles sont relevés sur la vidéo du constructeur.',
  },
  abductionMachineDebout: {
    exercices: ['Machine Standing Hip Abduction'],
    depart: 'Debout sur les plateaux, buste penché, genoux fléchis contre les coussins.',
    trajet: 'Les genoux et les pieds s’écartent ensemble, tibias verticaux vus de face.',
    prise: 'Poignées verticales devant soi.',
    erreur: 'Redresser le buste ou revenir sans freiner.',
    immobile: ['main'],
    amplitude: { genou: [45, 56], tronc: [26, 26] },
    sources: [BOOTY_ABDUCTION, BERRY],
    choix: SANS_CHIFFRE + '35° de chaque côté.',
  },
  presseVerticale: {
    exercices: ['Vertical Leg Press'],
    depart: 'Couché sous le plateau, jambes tendues sans verrouiller, dos et hanches au tapis.',
    trajet:
      'Les genoux descendent vers la poitrine, puis les pieds poussent droit vers le plafond.',
    prise: 'Poignées de chaque côté du tapis.',
    erreur: 'Laisser le bassin décoller en bas.',
    immobile: ['bassin', 'epaule', 'tete', 'main'],
    amplitude: { genou: [6, 84], hanche: [96, 134] },
    sources: [STRENGTHLOG_PRESSE, ESCAMILLA_PRESSE],
    choix: SANS_CHIFFRE + 'le bassin au tapis, talons sur le plateau.',
  },
  releveDesPointesMachine: {
    exercices: ['Machine Tibialis Raise'],
    depart: 'Assis, genou à angle droit, coussin sur l’avant du pied, pointe basse.',
    trajet: 'La pointe du pied monte, seule la cheville bouge.',
    prise: 'Mains sur l’assise.',
    erreur: 'Lever le genou pour aider la pointe.',
    immobile: ['bassin', 'epaule', 'tete', 'pied', 'main'],
    amplitude: { genou: [90, 90] },
    sources: [HAMMER_TIBIAL, FITNESS_VOLT_TIBIAL],
    choix: SANS_CHIFFRE + '35° en tout.',
  },
  vikingPress: {
    exercices: ['Viking Press'],
    depart: 'Debout, poignées à hauteur d’épaules, genoux à peine débloqués.',
    trajet: 'Les mains montent en arc vers l’avant jusqu’aux bras tendus.',
    prise: 'Neutre.',
    erreur: 'S’aider des jambes ou partir en arrière.',
    immobile: ['bassin', 'tete', 'pied'],
    amplitude: { coude: [5, 145], bras: [32, 153], tronc: [0, 0] },
    sources: [FITNESS_VOLT_VIKING, GARAGE_VIKING],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  developpeMachineUnBras: {
    exercices: ['Single-Arm Machine Chest Press'],
    depart:
      'Assis, omoplates contre le dossier, une poignée à mi-poitrine, main libre sur la cuisse.',
    trajet: 'Le bras pousse devant sans verrouiller, le buste reste de face.',
    prise: 'Pronation.',
    erreur: 'Tourner le buste pour aider le bras.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [12, 121], bras: [41, 65] },
    sources: [GARAGE_PECTORAUX, NASM_PECTORAUX],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  developpeAssisMachineUnBras: {
    exercices: ['Single-Arm Machine Shoulder Press'],
    depart: 'Assis, une poignée à hauteur d’épaule, coude dessous, main libre sur la cuisse.',
    trajet: 'Le bras monte jusqu’à être tendu au-dessus de l’épaule.',
    prise: 'Pronation.',
    erreur: 'Pencher le buste du côté opposé.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 143], bras: [24, 157] },
    sources: [STRENGTHLOG_EPAULES, KIM],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  squatEnV: {
    exercices: ['V-Squat'],
    depart: 'Debout sur le plateau, épaules sous les coussins, dossier légèrement en arrière.',
    trajet:
      'Le dossier tourne autour de l’axe arrière et finit vertical, hanche juste sous le genou.',
    prise: 'Poignées à hauteur d’épaules.',
    erreur: 'Décoller les talons ou le bas du dos.',
    immobile: ['pied'],
    amplitude: { genou: [4, 86], hanche: [25, 101], tronc: [0, 15] },
    sources: [HAMMER_V_SQUAT, INSPIRE_V_SQUAT],
    choix: 'Les angles sont relevés sur les photos du constructeur.',
  },
  dipsAssistes: {
    exercices: ['Machine Assisted Dip'],
    depart: 'Genoux au milieu du coussin, bras tendus, buste presque droit.',
    trajet: 'Le corps descend jusqu’aux bras horizontaux, coudes près du corps.',
    prise: 'Neutre, un peu plus large que les épaules.',
    erreur: 'Ouvrir les coudes ou descendre épaules haussées.',
    immobile: ['main'],
    amplitude: { coude: [5, 89], tronc: [7, 24] },
    sources: [STRENGTHLOG_DIPS, FITNESS_VOLT_DIPS, MCKENZIE],
  },
  developpeIsoLateralLarge: {
    exercices: ['Wide-Grip Leverage Chest Press'],
    depart: 'Assis, dossier à 25°, mains larges au bas de la poitrine, coudes ouverts.',
    trajet: 'Les deux bras se rapprochent en poussant et finissent à l’horizontale.',
    prise: 'Pronation large.',
    erreur: 'Décoller les omoplates du dossier.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [5, 108], bras: [49, 70] },
    sources: [HAMMER_PRISE_LARGE],
    choix: 'Les angles sont relevés sur les photos du constructeur.',
  },
  developpeMachineTresIncline: {
    exercices: ['Super Incline Leverage Press'],
    depart: 'Assis, dossier à 27°, mains à hauteur d’épaules, coudes dessous.',
    trajet: 'Les mains montent presque à la verticale, un peu en avant de la tête.',
    prise: 'Pronation.',
    erreur: 'Creuser les reins pour finir la montée.',
    immobile: TOUT_SAUF_LES_EPAULES,
    amplitude: { coude: [6, 137], bras: [19, 130] },
    sources: [HAMMER_TRES_INCLINE],
    choix: 'Les angles sont relevés sur les photos du constructeur.',
  },
} satisfies Partial<Record<NomDeGeste, Fiche>>;
