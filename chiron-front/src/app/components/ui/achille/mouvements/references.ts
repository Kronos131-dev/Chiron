import { NomDeGeste } from '.';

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
}

const MADSEN = 'https://pubmed.ncbi.nlm.nih.gov/6493018/';
const DUFFEY = 'https://doi.org/10.1519/R-19885.1';
const MAUSEHUND = 'https://doi.org/10.1519/JSC.0000000000004191';
const SILVER = 'https://doi.org/10.1519/JSC.0b013e3181918949';
const TREBS = 'https://doi.org/10.1519/JSC.0b013e3181ddfae7';
const CORATELLA_COUCHES = 'https://doi.org/10.1080/17461391.2019.1655101';
const CORATELLA_ELEVATIONS = 'https://doi.org/10.3390/ijerph17176015';
const DONKERS = 'https://doi.org/10.1016/0021-9290(93)90026-b';
const MCKENZIE = 'https://doi.org/10.3390/ijerph192013211';
const MAEO_TRICEPS = 'https://doi.org/10.1080/17461391.2022.2100279';
const MAEO_ISCHIOS = 'https://doi.org/10.1249/MSS.0000000000002523';
const ANDERSEN = 'https://doi.org/10.1097/JSC.0000000000000232';
const LUSK = 'https://doi.org/10.1519/JSC.0b013e3181ddb0ab';
const PRINOLD = 'https://doi.org/10.1016/j.jsams.2015.08.002';
const POULY = 'https://doi.org/10.1080/14763141.2026.2743113';
const FENWICK = 'https://doi.org/10.1519/JSC.0b013e3181942019';
const SCHOENFELD_OISEAU = 'https://doi.org/10.1519/JSC.0b013e318281e1e9';
const SCHOENFELD_SQUAT = 'https://doi.org/10.1519/JSC.0b013e3181bac2d7';
const ZABALETA = 'https://doi.org/10.5114/jhk/163561';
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
const HUMAN_KINETICS_CORDE =
  'https://shop.humankinetics.com/blogs/excerpt/rope-triceps-pressdown-exercise';
const BARBEND_TRICEPS = 'https://barbend.com/triceps-pushdown/';
const REP_TRICEPS =
  'https://repfitness.com/blogs/training/cable-tricep-overhead-extensions-mastering-form-benefits-and-variations';
const REP_LEG_CURL = 'https://repfitness.com/blogs/training/seated-leg-curls';
const REP_CRUNCH = 'https://repfitness.com/blogs/training/cable-crunches';
const ACE_EPAULES =
  'https://www.acefitness.org/resources/everyone/exercise-library/187/seated-machine-close-grip-shoulder-press/';
const ACE_TIRAGE =
  'https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/';
const ACE_ROWING = 'https://www.acefitness.org/exerciselibrary/48/seated-row';
const NASM_LEG_CURL = 'https://www.nasm.org/resource-center/exercise-library/seated-leg-curl';
const GYMSHARK_HACK = 'https://www.gymshark.com/blog/article/the-ultimate-guide-to-hack-squats';
const EXRX_ABDUCTEURS = 'https://exrx.net/WeightExercises/HipAbductor/LVSeatedHipAbduction';
const PUREGYM_ADDUCTEURS =
  'https://www.puregym.com/exercises/legs/inner-outer-thigh/seated-hip-adduction/';
const BARBEND_OISEAU = 'https://barbend.com/reverse-pec-deck/';
const CONCEPT2_RAMEUR = 'https://www.concept2.com/technique';
const CONCEPT2_SKI = 'https://www.concept2.com/training/skierg-technique';
const CROSSFIT_CINDY = 'https://www.crossfit.com/cindy';

const EXRX_TIRAGE_AUX_LEVIERS =
  'https://exrx.net/WeightExercises/LatissimusDorsi/LVFrontPulldownPL';
const HAMMER_TIRAGE_DEVANT =
  'https://www.lifefitness.com/en-eu/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-front-lat-pulldown';
const HAMMER_ROWING_BAS =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-low-row';
const HAMMER_DY =
  'https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-d-y-row';
const NIKOS_DY = 'https://nikostrainer.com/exercises/hammer-strength-iso-lateral-d-y-row/';
const STRONGER_ROWING_BAS = 'https://www.strongermobileapp.com/exercises/iso-lateral-low-row';
const TECHNOGYM_TRACTION =
  'https://www.technogym.com/en-GB/product/selection-700-vertical-traction_MNGC.html';
const INTERVAL_TRACTION = 'https://www.interval.fr/machine/vertical-traction/';
const SPODI_ROWING_LARGE = 'https://spodi.ru/en/exercises/wide-grip-chest-supported-machine-row';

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

const BANC: Repere[] = ['bassin', 'tete', 'pied'];
const TOUT_LE_CORPS: Repere[] = ['bassin', 'epaule', 'tete', 'pied'];

const SANS_CHIFFRE = 'Aucune source ne chiffre cette amplitude. Fin de course : ';

export const REFERENCES = {
  developpeCouche: {
    exercices: ['Barbell Bench Press - Medium Grip'],
    depart:
      'Omoplates serrées et basses, fessiers posés, pieds à plat, barre au-dessus des épaules.',
    trajet: 'La barre descend sur le bas des pectoraux puis remonte vers les épaules, en arc.',
    prise: 'Pronation, avant-bras verticaux en bas.',
    erreur: 'Glisser sur le banc : le leg drive tend le corps, il ne le déplace pas.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 111] },
    sources: [MADSEN, DUFFEY, MAUSEHUND, SILVER, BARBELL_LOGIC, HUMAN_KINETICS_COUCHE],
    choix: 'La flexion du coude vient du contact entre la barre et la poitrine de la statue.',
  },
  developpeCoucheHalteres: {
    exercices: ['Dumbbell Bench Press'],
    depart: 'Même appui que le couché à la barre, un haltère au-dessus de chaque épaule.',
    trajet: 'Les haltères descendent de chaque côté de la poitrine puis se rapprochent en haut.',
    prise: 'Pronation légèrement tournée.',
    erreur: 'Entrechoquer les haltères ou perdre le serrage des omoplates.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 113] },
    sources: [MADSEN, CORATELLA_COUCHES],
    choix: SANS_CHIFFRE + 'haltères à hauteur de poitrine.',
  },
  developpeInclineHalteres: {
    exercices: ['Incline Dumbbell Press'],
    depart: 'Dossier à 36°, dos et bassin plaqués, haltères au-dessus du haut des pectoraux.',
    trajet: 'Descente au niveau du haut de la poitrine, remontée jusqu’aux bras tendus.',
    prise: 'Pronation.',
    erreur: 'S’arrêter à mi-course ou décoller le bassin.',
    immobile: BANC,
    amplitude: { coude: [5, 121], tronc: [54, 54] },
    sources: [TREBS, CORATELLA_COUCHES],
    choix: 'Les études testent 28, 44 et 56° : 36° reste dans la plage efficace.',
  },
  developpeInclineGuide: {
    exercices: ['Smith Machine Incline Bench Press'],
    depart: 'Dossier à 36°, barre guidée au-dessus du haut des pectoraux.',
    trajet: 'La barre suit les rails, sans avancer ni reculer.',
    prise: 'Pronation, avant-bras verticaux en bas.',
    erreur: 'Placer le banc trop loin : la barre descendrait sur le cou ou le ventre.',
    immobile: BANC,
    amplitude: { coude: [5, 120], tronc: [54, 54] },
    sources: [TREBS, CORATELLA_COUCHES],
    choix: 'La flexion du coude vient du contact entre la barre et la poitrine de la statue.',
  },
  developpeDeclineGuide: {
    exercices: ['Decline Smith Press'],
    depart: 'Banc décliné d’environ 11°, chevilles calées, barre au-dessus du bas des pectoraux.',
    trajet: 'La barre suit les rails jusqu’au bas de la poitrine.',
    prise: 'Pronation.',
    erreur: 'Laisser le corps glisser vers la tête.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 110], tronc: [101, 101] },
    sources: [CORATELLA_COUCHES],
  },
  developpeMachine: {
    exercices: ['Machine Bench Press', 'Leverage Chest Press'],
    depart: 'Assis, dos plaqué, poignées à hauteur du milieu de la poitrine.',
    trajet: 'Poussée horizontale jusqu’aux bras tendus, les leviers convergent.',
    prise: 'Pronation.',
    erreur: 'Décoller le dos du dossier pour finir la poussée.',
    immobile: BANC,
    amplitude: { coude: [5, 105] },
    sources: [CORATELLA_COUCHES],
    choix: 'Les machines varient d’une marque à l’autre : le modèle retenu est à leviers hauts.',
  },
  developpeMachineIncline: {
    exercices: ['Leverage Incline Chest Press'],
    depart: 'Assis, dos plaqué, poignées à hauteur du haut des pectoraux.',
    trajet: 'Poussée vers le haut et l’avant, au-dessus de la ligne des épaules.',
    prise: 'Pronation.',
    erreur: 'Hausser les épaules en fin de poussée.',
    immobile: BANC,
    amplitude: { coude: [15, 116] },
    sources: [TREBS],
    choix: 'Le levier de la machine s’arrête juste avant le verrouillage du coude.',
  },
  developpeMachineCouche: {
    exercices: ['Lever Lying Chest Press (plate loaded)'],
    depart: 'Allongé, pieds à plat, poignées au niveau du bas des pectoraux.',
    trajet: 'Poussée verticale le long de l’arc des leviers.',
    prise: 'Pronation.',
    erreur: 'Décoller le bassin du banc.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 108] },
    sources: [CORATELLA_COUCHES],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  ecarteCouche: {
    exercices: ['Dumbbell Flyes'],
    depart: 'Allongé, bras au-dessus de la poitrine, coudes déverrouillés.',
    trajet: 'Grand arc de côté jusqu’aux bras à hauteur du buste, coude presque fixe.',
    prise: 'Paumes face à face.',
    erreur: 'Plier les coudes : l’écarté devient un développé.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [20, 32] },
    sources: [CORATELLA_COUCHES],
    choix: 'L’angle du coude est un choix : les guides demandent seulement une légère flexion.',
  },
  ecarteIncline: {
    exercices: ['Incline Cable Flye'],
    depart: 'Dossier à 35°, poulies basses de chaque côté.',
    trajet: 'Les mains montent en arc et se rejoignent au-dessus du haut des pectoraux.',
    prise: 'Paumes face à face.',
    erreur: 'Finir le geste en pliant les coudes.',
    immobile: BANC,
    amplitude: { coude: [20, 32], tronc: [55, 55] },
    sources: [TREBS],
    choix: 'L’angle du coude est un choix.',
  },
  ecarteMachine: {
    exercices: ['Butterfly'],
    depart: 'Assis, dos plaqué, mains à hauteur des épaules, coudes légèrement pliés.',
    trajet: 'Arc horizontal jusqu’à ce que les poignées se touchent presque.',
    prise: 'Paumes face à face.',
    erreur: 'Avancer les épaules pour finir le geste.',
    immobile: BANC,
    amplitude: { coude: [25, 25], bras: [84, 84] },
    sources: ['https://www.yourhousefitness.com/blog/exercise-tutorial-pec-fly'],
    choix: 'L’angle du coude est un choix.',
  },
  pompe: {
    exercices: ['Pushups'],
    depart: 'Corps aligné des talons à la tête, mains sous les épaules.',
    trajet: 'Le corps descend d’un bloc jusqu’à frôler le sol, coudes à 45°.',
    prise: 'Paumes à plat, un peu plus larges que les épaules.',
    erreur: 'Creuser les reins ou écarter les coudes à l’équerre.',
    immobile: ['pied', 'main'],
    amplitude: { coude: [10, 104], genou: [5, 6], hanche: [3, 3] },
    sources: [DONKERS],
    choix: SANS_CHIFFRE + 'la poitrine près du sol.',
  },
  dips: {
    exercices: ['Dips - Chest Version'],
    depart: 'Bras tendus sur les barres, buste penché en avant.',
    trajet: 'Descente jusqu’au bras à l’horizontale, le bassin parcourt environ 39 cm.',
    prise: 'Neutre, sur barres parallèles.',
    erreur: 'Descendre plus bas que l’épaule ne le permet.',
    immobile: ['main'],
    amplitude: { coude: [8, 127], bras: [17, 81], tronc: [23, 37] },
    sources: [MCKENZIE],
  },
  dipsTriceps: {
    exercices: ['Dips - Triceps Version'],
    depart: 'Bras tendus sur les barres, buste presque droit.',
    trajet: 'Descente coudes vers l’arrière, sans dépasser l’extension d’épaule mesurée (89°).',
    prise: 'Neutre, sur barres parallèles.',
    erreur: 'Écarter les coudes ou s’effondrer dans les épaules.',
    immobile: ['main'],
    amplitude: { coude: [5, 122], bras: [6, 83], tronc: [6, 19] },
    sources: [MCKENZIE],
  },
  dipsMachine: {
    exercices: ['Dip Machine'],
    depart: 'Assis, dos plaqué, mains à hauteur du bas de la poitrine.',
    trajet: 'Poussée vers le bas jusqu’aux bras tendus.',
    prise: 'Neutre.',
    erreur: 'Se pencher pour pousser avec le poids du corps.',
    immobile: BANC,
    amplitude: { coude: [9, 116] },
    sources: [MCKENZIE],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  developpeAssisMachine: {
    exercices: ['Machine Shoulder (Military) Press', 'Leverage Shoulder Press'],
    depart: 'Assis, dos plaqué, poignées à hauteur des oreilles.',
    trajet: 'Poussée verticale jusqu’aux bras tendus au-dessus de la tête.',
    prise: 'Pronation, coudes sous les poignets.',
    erreur: 'Creuser le bas du dos pour finir la poussée.',
    immobile: BANC,
    amplitude: { coude: [5, 138], bras: [34, 161] },
    sources: [ACE_EPAULES],
    choix: SANS_CHIFFRE + 'poignées au niveau des épaules.',
  },
  elevationLaterale: {
    exercices: ['Side Lateral Raise'],
    depart: 'Debout, buste à peine penché, haltères le long des cuisses.',
    trajet: 'Les bras montent de côté jusqu’à l’horizontale.',
    prise: 'Neutre : le deltoïde moyen y travaille plus qu’en rotation externe.',
    erreur: 'Prendre de l’élan avec le buste ou hausser les épaules.',
    immobile: ['bassin', 'tete', 'pied'],
    amplitude: { coude: [15, 15], bras: [13, 91] },
    sources: [CORATELLA_ELEVATIONS],
  },
  elevationLateraleMachine: {
    exercices: ['Machine Lateral Raise'],
    depart: 'Assis, coudes pliés contre les coussins.',
    trajet: 'Les coudes poussent les coussins jusqu’à la hauteur des épaules.',
    prise: 'Mains relâchées sur les poignées.',
    erreur: 'Tirer avec les mains au lieu de pousser avec les coudes.',
    immobile: BANC,
    amplitude: { coude: [88, 88], bras: [16, 86] },
    sources: [CORATELLA_ELEVATIONS],
    choix: 'Le coude à angle droit suit les machines à coussins, les plus courantes.',
  },
  oiseauPoulie: {
    exercices: ['Cable Rear Delt Fly'],
    depart: 'Debout entre deux poulies, câbles croisés, bras devant soi.',
    trajet: 'Les bras s’ouvrent à l’horizontale, coude presque tendu.',
    prise: 'Neutre.',
    erreur: 'Tirer avec les coudes, comme un rowing.',
    immobile: ['bassin', 'tete', 'pied'],
    amplitude: { coude: [12, 12], bras: [84, 88] },
    sources: [SCHOENFELD_OISEAU],
    choix: 'L’ouverture finale est un choix : bras dans le plan des épaules.',
  },
  oiseauMachine: {
    exercices: ['Reverse Machine Flyes'],
    depart: 'Assis face au dossier, poitrine contre le coussin, bras à hauteur d’épaules.',
    trajet: 'Les bras s’ouvrent à l’horizontale jusqu’au plan du dos.',
    prise: 'Neutre : le deltoïde postérieur y travaille plus qu’en pronation.',
    erreur: 'Décoller la poitrine du coussin pour prendre de l’élan.',
    immobile: BANC,
    amplitude: { coude: [14, 14], bras: [87, 90] },
    sources: [SCHOENFELD_OISEAU, BARBEND_OISEAU],
  },
  traction: {
    exercices: ['Pullups'],
    depart: 'Suspendu bras tendus, omoplates relâchées vers le haut.',
    trajet: 'Les omoplates s’abaissent d’abord, puis le menton passe la barre.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'S’arrêter avant l’extension complète des bras.',
    immobile: ['main'],
    amplitude: { coude: [9, 122], bras: [30, 156] },
    sources: [PRINOLD, POULY],
  },
  tractionLestee: {
    exercices: ['Weighted Pull Ups'],
    depart: 'Suspendu bras tendus, le disque pend devant les cuisses.',
    trajet: 'Même course que la traction, sans balancer la charge.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'Laisser la charge osciller et tirer avec l’élan.',
    immobile: ['main'],
    amplitude: { coude: [9, 122], bras: [30, 156] },
    sources: [PRINOLD, POULY],
  },
  tirageVertical: {
    exercices: ['Wide-Grip Lat Pulldown'],
    depart: 'Assis, cuisses calées, bras tendus, buste à peine incliné vers l’arrière.',
    trajet: 'La barre descend devant le visage jusqu’au haut de la poitrine.',
    prise: 'Pronation, une fois et demie la largeur des épaules.',
    erreur: 'Se coucher en arrière pour finir le tirage.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [5, 106], tronc: [12, 17] },
    sources: [ANDERSEN, LUSK, ACE_TIRAGE],
    choix: 'Aucune source ne chiffre l’inclinaison du buste : 17° au plus.',
  },
  tirageNeutre: {
    exercices: ['Shoulder-Width Neutral-Grip Bar Lat Pulldown'],
    depart: 'Assis, cuisses calées, bras tendus.',
    trajet: 'Les coudes descendent devant le corps, la barre arrive au haut de la poitrine.',
    prise: 'Neutre, mains à la largeur des épaules.',
    erreur: 'Se coucher en arrière pour finir le tirage.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [5, 114], tronc: [12, 17] },
    sources: [ANDERSEN, LUSK, ACE_TIRAGE],
    choix: 'Aucune source ne chiffre l’inclinaison du buste : 17° au plus.',
  },
  tirageTriangle: {
    exercices: ['V-Bar Pulldown'],
    depart: 'Assis, cuisses calées, bras tendus, mains jointes sur le triangle.',
    trajet: 'Le triangle descend jusqu’au haut de la poitrine, coudes le long du corps.',
    prise: 'Neutre, mains serrées.',
    erreur: 'Se coucher en arrière pour finir le tirage.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [5, 94], tronc: [12, 17] },
    sources: [ANDERSEN, LUSK, ACE_TIRAGE],
    choix: 'Le triangle s’arrête contre la poitrine de la statue, d’où un coude moins fléchi.',
  },
  tirageHorizontal: {
    exercices: ['Seated Cable Rows'],
    depart: 'Assis, genoux à peine pliés, bras tendus, buste droit.',
    trajet: 'Le buste ne bouge pas, le triangle vient contre le bas des côtes.',
    prise: 'Neutre, mains serrées sur le triangle.',
    erreur: 'Se pencher en arrière pour finir la traction.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [5, 84], genou: [13, 15], tronc: [0, 5] },
    sources: [ACE_ROWING, FENWICK],
    choix:
      'Certains avancent le buste au départ ; ici il reste droit, comme le demande la consigne.',
  },
  rowingHautMachine: {
    exercices: ['Leverage High Row'],
    depart: 'Assis face au coussin, bras tendus en haut et devant.',
    trajet: 'Les coudes descendent vers les hanches en suivant l’arc du levier.',
    prise: 'Pronation.',
    erreur: 'Décoller la poitrine du coussin.',
    immobile: BANC,
    amplitude: { coude: [7, 121] },
    sources: [ACE_ROWING, ANDERSEN],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  rowingMachine: {
    exercices: ['Leverage Iso Row'],
    depart: 'Assis, poitrine contre le coussin, bras tendus devant.',
    trajet: 'Les coudes passent derrière le buste, omoplates serrées.',
    prise: 'Neutre.',
    erreur: 'Décoller la poitrine du coussin.',
    immobile: BANC,
    amplitude: { coude: [5, 114] },
    sources: [ACE_ROWING, FENWICK],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  tirageMachineDevant: {
    exercices: ['Iso-Lateral Front Lat Pulldown', 'Machine Lat Pulldown'],
    depart: 'Assis face à la machine, cuisses sous les boudins, bras tendus vers le haut.',
    trajet: 'Les coudes descendent devant puis le long du buste, poignées à hauteur de clavicules.',
    prise: 'Pronation, un peu plus large que les épaules.',
    erreur: 'Se pencher en arrière pour finir la traction.',
    immobile: ['bassin', 'pied'],
    amplitude: { coude: [5, 118], bras: [13, 140] },
    sources: [EXRX_TIRAGE_AUX_LEVIERS, HAMMER_TIRAGE_DEVANT, ANDERSEN],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  tirageMachineAdosse: {
    exercices: ['Machine Vertical Traction'],
    depart: 'Assis dos contre le dossier, bras tendus vers les poignées au-dessus de la tête.',
    trajet: 'Les coudes descendent sur les côtés jusqu’aux flancs, poignées à hauteur d’épaules.',
    prise: 'Pronation large ; certaines machines offrent aussi une prise neutre.',
    erreur: 'Décoller le dos du dossier.',
    immobile: BANC,
    amplitude: { coude: [5, 127], bras: [12, 148] },
    sources: [TECHNOGYM_TRACTION, INTERVAL_TRACTION, LUSK],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  rowingBasMachine: {
    exercices: ['Iso-Lateral Low Row'],
    depart: 'Assis, poitrine contre le coussin, bras tendus vers le bas et l’avant.',
    trajet: 'Les coudes remontent le long du corps, poignées vers le bas des côtes.',
    prise: 'Neutre.',
    erreur: 'Décoller la poitrine du coussin.',
    immobile: BANC,
    amplitude: { coude: [6, 118], bras: [2, 52] },
    sources: [HAMMER_ROWING_BAS, STRONGER_ROWING_BAS, FENWICK],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  rowingYatesMachine: {
    exercices: ['Iso-Lateral D.Y. Row'],
    depart: 'Assis, poitrine contre le coussin, bras tendus devant, paumes vers le haut.',
    trajet: 'Les poignées descendent vers le nombril en arc, coudes serrés derrière le buste.',
    prise: 'Supination.',
    erreur: 'Finir le mouvement avec les biceps, coudes devant le buste.',
    immobile: BANC,
    amplitude: { coude: [5, 106], bras: [3, 72] },
    sources: [HAMMER_DY, NIKOS_DY, FENWICK],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  rowingLargeMachine: {
    exercices: ['Machine Wide-Grip Row'],
    depart:
      'Assis, poitrine contre le coussin, bras tendus devant, mains plus larges que les épaules.',
    trajet: 'Les coudes s’ouvrent et reculent presque à hauteur d’épaules.',
    prise: 'Pronation.',
    erreur: 'Décoller la poitrine du coussin ou hausser les épaules.',
    immobile: BANC,
    amplitude: { coude: [5, 119], bras: [70, 87] },
    sources: [SPODI_ROWING_LARGE, ANDERSEN],
    choix: 'Les machines varient d’une marque à l’autre.',
  },
  rowingTBarAllonge: {
    exercices: ['Lying T-Bar Row'],
    depart: 'Poitrine sur le banc incliné, bras tendus sous les épaules.',
    trajet: 'La barre monte vers le bas de la poitrine, coudes au-dessus du dos.',
    prise: 'Pronation.',
    erreur: 'Redresser le buste pour finir la traction.',
    immobile: BANC,
    amplitude: { coude: [5, 84] },
    sources: [FENWICK],
    choix: SANS_CHIFFRE + 'la barre contre le banc.',
  },
  rowingHalteres: {
    exercices: ['Bent Over Two-Dumbbell Row'],
    depart: 'Buste penché, dos plat, genoux fléchis, haltères pendants.',
    trajet: 'Les coudes montent au-dessus du dos, haltères vers les hanches.',
    prise: 'Neutre.',
    erreur: 'Redresser le buste à chaque répétition.',
    immobile: BANC,
    amplitude: { coude: [5, 90], tronc: [61, 61] },
    sources: [FENWICK],
    choix: 'L’inclinaison du buste est un choix : 60°, entre 45° et l’horizontale.',
  },
  curl: {
    exercices: ['Dumbbell Bicep Curl'],
    depart: 'Debout, bras tendus le long du corps.',
    trajet: 'L’avant-bras tourne en montant, le coude ne bouge pas.',
    prise: 'Neutre en bas, supination en haut.',
    erreur: 'Avancer le coude ou balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138], bras: [9, 9] },
    sources: [ZABALETA],
    choix: SANS_CHIFFRE + 'l’avant-bras contre le biceps.',
  },
  curlMarteau: {
    exercices: ['Hammer Curls'],
    depart: 'Debout, bras tendus, paumes face aux cuisses.',
    trajet: 'L’avant-bras monte sans tourner, le coude ne bouge pas.',
    prise: 'Neutre, du début à la fin.',
    erreur: 'Balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138], bras: [9, 9] },
    sources: [ZABALETA],
    choix: SANS_CHIFFRE + 'l’avant-bras contre le biceps.',
  },
  curlMarteauCorde: {
    exercices: ['Cable Hammer Curls - Rope Attachment'],
    depart: 'Debout face à la poulie basse, bras tendus devant les cuisses.',
    trajet: 'La corde monte vers les épaules, coudes fixes.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Reculer pour tirer avec le poids du corps.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 137], bras: [25, 25] },
    sources: [ZABALETA],
    choix: 'Le coude part un peu devant le buste pour que la corde passe devant les cuisses.',
  },
  curlPoulie: {
    exercices: ['Standing Biceps Cable Curl'],
    depart: 'Debout face à la poulie basse, bras tendus devant les cuisses.',
    trajet: 'La barre monte en arc jusqu’aux épaules, coudes fixes.',
    prise: 'Supination.',
    erreur: 'Avancer les coudes en fin de montée.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138], bras: [25, 25] },
    sources: [ZABALETA],
    choix: 'Le coude part un peu devant le buste pour que la barre passe devant les cuisses.',
  },
  curlBarreCoudee: {
    exercices: ['EZ-Bar Curl'],
    depart: 'Debout, barre coudée contre les cuisses, bras tendus.',
    trajet: 'La barre monte en arc jusqu’aux épaules, coudes fixes.',
    prise: 'Demi-supination sur les coudes de la barre.',
    erreur: 'Balancer le buste.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138], bras: [25, 25] },
    sources: [ZABALETA],
    choix: 'Le coude part un peu devant le buste pour que la barre passe devant les cuisses.',
  },
  curlIncline: {
    exercices: ['Incline Dumbbell Curl'],
    depart: 'Allongé sur un dossier à 53°, bras pendants derrière le buste.',
    trajet: 'Seul l’avant-bras monte, le bras reste vertical.',
    prise: 'Neutre en bas, supination en haut.',
    erreur: 'Avancer le coude : le biceps perd son étirement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 132], bras: [41, 41] },
    sources: [ZABALETA],
    choix: 'La montée s’arrête avant que l’haltère n’entre dans la poitrine de la statue.',
  },
  curlInclineMarteau: {
    exercices: ['Incline Hammer Curls'],
    depart: 'Allongé sur un dossier à 53°, bras pendants, paumes face à face.',
    trajet: 'Seul l’avant-bras monte, sans tourner.',
    prise: 'Neutre.',
    erreur: 'Avancer le coude : le biceps perd son étirement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 132], bras: [41, 41] },
    sources: [ZABALETA],
    choix: 'La montée s’arrête avant que l’haltère n’entre dans la poitrine de la statue.',
  },
  curlInclineInterieur: {
    exercices: ['Incline Inner Biceps Curl'],
    depart: 'Allongé sur un dossier à 53°, bras tournés vers l’extérieur.',
    trajet: 'Les avant-bras montent de chaque côté du corps.',
    prise: 'Supination, paumes vers l’extérieur.',
    erreur: 'Ramener les mains devant la poitrine.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138] },
    sources: [ZABALETA],
    choix: SANS_CHIFFRE + 'l’avant-bras contre le biceps.',
  },
  curlInterieurAssis: {
    exercices: ['Seated Dumbbell Inner Biceps Curl'],
    depart: 'Assis, dos droit, bras tournés vers l’extérieur.',
    trajet: 'Les avant-bras montent de chaque côté du corps.',
    prise: 'Supination, paumes vers l’extérieur.',
    erreur: 'Ramener les mains devant la poitrine.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [7, 138] },
    sources: [ZABALETA],
    choix: SANS_CHIFFRE + 'l’avant-bras contre le biceps.',
  },
  curlPupitre: {
    exercices: ['Machine Preacher Curls'],
    depart: 'Assis, bras posés à plat sur le pupitre, coudes dans l’axe de la machine.',
    trajet: 'L’avant-bras tourne autour du coude, de presque tendu jusque sous le menton.',
    prise: 'Supination.',
    erreur: 'Décoller les coudes ou raccourcir le bas du mouvement.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [8, 126], bras: [67, 67] },
    sources: [ZABALETA],
    choix: 'Le bas du mouvement compte le plus : c’est là que le pupitre charge le biceps.',
  },
  extensionPoulieCorde: {
    exercices: ['Triceps Pushdown - Rope Attachment'],
    depart: 'Debout, buste à peine penché, coudes au corps, corde à hauteur de poitrine.',
    trajet: 'Les avant-bras descendent, les mains s’écartent en bas.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Laisser les coudes avancer ou s’ouvrir.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 112], bras: [21, 21] },
    sources: [BARBEND_TRICEPS, HUMAN_KINETICS_CORDE],
    choix: 'L’écartement de la corde en bas est un choix : aucune source ne le confirme.',
  },
  extensionPoulieEtrier: {
    exercices: ['Triceps Pushdown - V-Bar Attachment'],
    depart: 'Debout, buste à peine penché, coudes au corps, mains sur le V.',
    trajet: 'Les avant-bras descendent jusqu’à ce que le V arrive aux cuisses.',
    prise: 'Demi-pronation, pouces vers le haut.',
    erreur: 'Pousser avec les épaules.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [5, 101], bras: [30, 30] },
    sources: [BARBEND_TRICEPS],
    choix:
      'Le V s’arrête sous la poitrine : plus haut, l’avant-bras de la statue buterait contre elle.',
  },
  extensionNuqueCorde: {
    exercices: ['Triceps Overhead Extension with Rope'],
    depart: 'Dos à la poulie, un pied devant, bras levés, mains derrière la nuque.',
    trajet: 'Les avant-bras se déplient vers l’avant et le haut, coudes fixes.',
    prise: 'Neutre, un bout de corde par main.',
    erreur: 'Raccourcir l’étirement ou laisser les coudes s’ouvrir.',
    immobile: TOUT_LE_CORPS,
    amplitude: { coude: [8, 136], bras: [168, 168] },
    sources: [MAEO_TRICEPS, REP_TRICEPS],
    choix: 'L’étude va de 90 à 0° ; au-delà, la flexion s’arrête quand la main frôle la nuque.',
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
    immobile: BANC,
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
    immobile: BANC,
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
    immobile: BANC,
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
    immobile: BANC,
    amplitude: { coude: [6, 137], bras: [19, 130] },
    sources: [HAMMER_TRES_INCLINE],
    choix: 'Les angles sont relevés sur les photos du constructeur.',
  },
} satisfies Partial<Record<NomDeGeste, Fiche>>;
