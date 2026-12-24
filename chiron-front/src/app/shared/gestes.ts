import type { ExerciceDefinitionDto } from '../service/chiron-api';
import type { Charge } from '../components/ui/achille/geste';
import type { NomDeGeste } from '../components/ui/achille/mouvements';
import { VARIANTES } from './gestes-variantes';

export interface Demonstration {
  geste: NomDeGeste;
  charge: Charge;
}

export type ExerciceDemontrable = Pick<
  ExerciceDefinitionDto,
  'nomEn' | 'typeEquipement' | 'mouvement'
>;

type Regle = [motif: RegExp, geste: NomDeGeste, charges: Partial<Record<string, Charge>>];

const BARRE = { BARRE: 'barre' } as const;
const GUIDEE = { BARRE: 'guidee', MACHINE: 'guidee' } as const;
const HALTERES = { HALTERES: 'halteres', KETTLEBELL: 'kettlebells' } as const;
const LIBRES = { ...BARRE, ...HALTERES } as const;
const CORPS = { POIDS_DU_CORPS: 'aucune' } as const;
const CABLE = { POULIE: 'poulie', ELASTIQUE: 'elastique' } as const;
const MACHINE = { MACHINE: 'levier' } as const;
const APPAREIL = { MACHINE: 'aucune' } as const;
const GOBELET = { HALTERES: 'haltere', KETTLEBELL: 'kettlebell' } as const;
const SANGLES = { SANGLES: 'sangles' } as const;
const HEXAGONALE = { BARRE: 'hexagonale' } as const;
const LANDMINE = { BARRE: 'landmine' } as const;
const BALLON = { MEDECINE_BALL: 'ballon' } as const;
const CARDIO = { CARDIO: 'aucune' } as const;
const SUSPENDU = { BARRE_FIXE: 'aucune', BARRE: 'aucune', POIDS_DU_CORPS: 'aucune' } as const;

// WHY: une démonstration infidèle apprend un mauvais geste. Ces variantes changent la prise, l'appui
// ou l'amplitude d'une façon qu'aucun de nos mouvements ne montre : elles gardent leurs photos.
const SANS_GESTE_FIDELE = new RegExp(
  [
    'one[- ]arm(?!ed dumbbell row| dumbbell row)',
    'single[- ]arm',
    'one[- ]leg(?!ged deadlift)',
    'single[- ]leg(?! dumbbell romanian| kettlebell romanian)',
    'single[- ]legged(?! romanian)',
    'alternat(?!ing .*(lunge))',
    'archer|clock|clap|plyo|knee push|bosu|ball push|handstand|ring|guillotine|board press',
    'assist(ed)?|reverse band|chain|deficit|jefferson|zercher|sissy|hack|pendulum|belt squat',
    'behind the (neck|back)|landmine|(^|\\s)t[- ]bar|meadows|long bar|seal|renegade|figure|curtsy',
    'isometric|squeeze|stretch|smr|test|mobility|to skull|twist|circles|throw|jerk balance',
    'wide.*curl|drag|spider|zottman|cuban|bradford|arnold|gironda|rocky|jm press|palms? (up|down)',
    'lying cable curl|high cable|with a |kneeling|prone|side lying|lying .*(rear|face|cambered)',
    'elevated|step-down|plate movers|bench press to|pull-in|v-up|chair|donkey|smith.*(hip|leg press|clean)',
    'turkish|calf-machine|leg-over|reverse triceps|cross body|kickstand|sumo romanian|front rack|prying|leverage deadlift|machine (hip|romanian)|weighted bench dip|rear pull-up|push-up close|neutral|palms facing|underhand cable|inner|rocking|reverse lunge|rear lunge|walking|wide.*(seated cable|decline)|step.*knee|speed|(^|\\s)band seated',
    'drop push|incline push-up (reverse|depth)|suspend|exercise ball|physioball|weighted ball',
  ].join('|'),
  'i',
);

const nommes = (...noms: string[]) =>
  new RegExp(`^(${noms.map((nom) => nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$`, 'i');

const REGLES: Regle[] = [
  [nommes('Smith Machine Bench Press'), 'developpeCoucheGuide', GUIDEE],
  [nommes('Smith Machine Close-Grip Bench Press'), 'developpeCoucheSerreGuide', GUIDEE],
  [nommes('Smith Machine Incline Bench Press'), 'developpeInclineGuide', GUIDEE],
  [nommes('Decline Smith Press'), 'developpeDeclineGuide', GUIDEE],
  [nommes('Smith Machine Overhead Shoulder Press'), 'developpeAssisGuide', GUIDEE],
  [nommes('Smith Machine Bent Over Row'), 'rowingGuide', GUIDEE],
  [nommes('Smith Machine Upright Row'), 'tirageMentonGuide', GUIDEE],
  [nommes('Smith Machine Standing Shrugs'), 'shrugBarre', GUIDEE],
  [nommes('Smith Machine Behind the Back Shrug'), 'shrugArriere', GUIDEE],
  [nommes('Smith Machine Stiff-Legged Deadlift'), 'souleveJambesTenduesGuide', GUIDEE],
  [nommes('Smith Machine Squat'), 'squat', GUIDEE],
  [nommes('Smith Machine Front Squat'), 'squatAvant', GUIDEE],
  [nommes('Smith Machine Calf Raise'), 'molletsGuide', GUIDEE],

  [/one-arm dumbbell row/i, 'rowingUnBras', { HALTERES: 'haltere' }],
  [/single[- ]leg.* romanian|one-legged deadlift/i, 'souleveUneJambe', { ...HALTERES, ...CORPS }],
  [/inverted row with straps|suspended row/i, 'rowingSuspendu', SANGLES],
  [/bodyweight pistol|^pistol squat$/i, 'pistolet', CORPS],

  [nommes('Barbell Lunge', 'Barbell Forward Lunge'), 'fenteAvantBarre', BARRE],
  [
    nommes(
      'Dumbbell Lunges',
      'Forward Lunge',
      'Bodyweight Lunge',
      'Bodyweight Forward Lunge',
      'Dumbbell Forward Lunge',
    ),
    'fenteAvant',
    { ...HALTERES, ...CORPS },
  ],
  [/goblet forward lunge/i, 'fenteAvantGobelet', GOBELET],
  [nommes('Barbell Reverse Lunge'), 'fenteArriereBarre', BARRE],
  [
    nommes('Dumbbell Rear Lunge', 'Bodyweight Reverse Lunge'),
    'fenteArriere',
    { ...HALTERES, ...CORPS },
  ],
  [/goblet reverse lunge/i, 'fenteArriereGobelet', GOBELET],
  [nommes('Barbell Walking Lunge'), 'fenteMarcheeBarre', BARRE],
  [
    nommes('Dumbbell Walking Lunges', 'Kettlebell Walking Lunges', 'Bodyweight Walking Lunge'),
    'fenteMarchee',
    { ...HALTERES, ...CORPS },
  ],
  [/alternating curtsy lunge/i, 'fenteCroisee', GOBELET],
  [/goblet bulgarian/i, 'fenteBulgareGobelet', GOBELET],
  [nommes('Barbell Step Up Knee Drive'), 'monteeDeGenouBarre', BARRE],
  [nommes('Step-up with Knee Raise'), 'monteeDeGenou', CORPS],
  [nommes('Split Jump', 'Scissors Jump'), 'fenteSautee', CORPS],
  [/^(speed squats|squat with (bands|chains)|reverse band power squat)$/i, 'squat', BARRE],
  [/box squat/i, 'squatSurCaisseBarre', { BARRE: 'barre' }],
  [nommes('Bodyweight Box Squat'), 'squatSurCaisse', CORPS],
  [nommes('Dumbbell Squat To A Bench'), 'squatSurCaisseHalteres', HALTERES],
  [
    nommes('Dumbbell Front Squat', 'Front Squats With Two Kettlebells'),
    'squatChargesAuxEpaules',
    HALTERES,
  ],
  [nommes('Zercher Squats'), 'squatZercher', BARRE],
  [nommes('Hack Squat', 'Narrow Stance Hack Squats'), 'hackSquat', APPAREIL],
  [nommes('Weighted Sissy Squat'), 'squatSissy', { BARRE: 'disque' }],
  [nommes('Cossack Squat', 'Dumbbell Cossack Squat'), 'squatCosaque', { ...GOBELET, ...CORPS }],
  [nommes('Jefferson Squats'), 'squatJefferson', BARRE],
  [nommes('Plie Dumbbell Squat'), 'squatPlie', GOBELET],
  [nommes('Kettlebell Pistol Squat'), 'pistoletCharge', GOBELET],
  [nommes('Single-Leg Press', 'Single-Leg 45° Leg Press'), 'presseUneJambe', APPAREIL],
  [nommes('Calf Press', 'Calf Press On The Leg Press Machine'), 'molletsPresse', APPAREIL],
  [nommes('Standing Calf Raises'), 'molletsMachine', APPAREIL],
  [nommes('Seated Calf Raise'), 'molletsAssisMachine', APPAREIL],
  [nommes('Kettlebell Calf Raise'), 'molletsDebout', HALTERES],
  [nommes('Single-Leg Standing Calf Raise'), 'molletsUneJambe', HALTERES],
  [nommes('Single-Leg Leg Extension'), 'extensionUneJambe', APPAREIL],
  [nommes('Machine Single Leg Lying Leg Curl'), 'legCurlUneJambe', APPAREIL],
  [nommes('Standing Leg Curl'), 'legCurlDebout', APPAREIL],
  [nommes('Cable Hip Abduction', 'Band Hip Abduction'), 'abductionDebout', CABLE],
  [nommes('Cable Hip Adduction', 'Band Hip Adductions'), 'adductionDebout', CABLE],
  [nommes('One-Legged Cable Kickback'), 'kickbackDebout', CABLE],
  [nommes('Glute Kickback'), 'kickbackAuSol', CORPS],
  [nommes('Fire Hydrants'), 'ouvertureDeHanche', CORPS],
  [nommes('Single Leg Glute Bridge'), 'pontUneJambe', CORPS],
  [nommes('Barbell Glute Bridge'), 'pontFessierCharge', BARRE],
  [nommes('Dumbbell Single Leg Hip Thrust'), 'hipThrustUneJambe', GOBELET],
  [nommes('High-Knees Running'), 'monteesDeGenoux', CORPS],
  [nommes('Front Box Jump', 'Box Jump (Multiple Response)', 'Bench Jump'), 'sautSurCaisse', CORPS],
  [nommes('Knee Tuck Jump'), 'sautGroupe', CORPS],
  [nommes('Star Jump'), 'sautEtoile', CORPS],
  [nommes('Pogo Hops'), 'sautsDeCheville', CORPS],
  [nommes('Vertical Jump'), 'squatSaute', CORPS],

  [nommes('Trap Bar Deadlift'), 'souleveHexagonal', HEXAGONALE],
  [nommes('Trap Bar Shrug'), 'shrugHexagonal', HEXAGONALE],
  [nommes('Trap Bar Carry'), 'marcheHexagonale', HEXAGONALE],
  [/^(rack pulls|rack pull with bands)$/i, 'souleveDuRatelier', BARRE],
  [nommes('Deficit Deadlift'), 'souleveEnDeficit', BARRE],
  [nommes('Snatch Deadlift'), 'souleveArrache', BARRE],
  [nommes('Axle Deadlift'), 'souleveDeTerre', { AUTRE: 'barre' }],
  [/sumo deadlift( with (bands|chains))?$/i, 'souleveDeTerreSumo', BARRE],
  [/^(reverse band deadlift|deadlift with (bands|chains))$/i, 'souleveDeTerre', BARRE],
  [nommes('Kettlebell Sumo Deadlift'), 'souleveSumoKettlebell', GOBELET],
  [
    nommes(
      'Kettlebell Romanian Deadlift',
      'Band Romanian Deadlift',
      'Stiff-Legged Dumbbell Deadlift',
    ),
    'souleveRoumainHalteres',
    { ...HALTERES, ELASTIQUE: 'elastique' },
  ],
  [nommes('Stiff-Legged Barbell Deadlift'), 'souleveJambesTendues', BARRE],
  [nommes('Dumbbell Deadlift'), 'souleveHalteres', HALTERES],
  [/pull[- ]through\)?$/i, 'tirageEntreLesJambes', CABLE],
  [nommes('Floor Glute-Ham Raise'), 'curlNordique', { BARRE: 'aucune' }],
  [nommes('Good Mornings'), 'goodMorningLibre', CORPS],
  [/reverse hyperextension$/i, 'extensionInversee', { ...APPAREIL, ...CORPS }],
  [nommes('Flutter Kicks'), 'battementsSurLeVentre', CORPS],
  [nommes('One-Arm Kettlebell Swings'), 'swingUnBras', HALTERES],
  [/^barbell shrug behind/i, 'shrugArriere', BARRE],
  [nommes('Barbell Shrug', 'Cable Shrugs'), 'shrugBarre', { ...BARRE, ...CABLE }],
  [nommes('Kettlebell Shrug', 'Band Shrug'), 'shrug', { ...HALTERES, ...CABLE }],

  [nommes('Power Clean'), 'epaulePuissance', BARRE],
  [nommes('Hang Power Clean', 'Power Clean from Blocks'), 'epaulePuissanceDesHanches', BARRE],
  [/^hang clean( - below the knees)?$|^clean from blocks$/i, 'epauleDesHanches', BARRE],
  [nommes('Power Snatch'), 'arrachePuissance', BARRE],
  [/^hang (power )?snatch( - below knees)?$|snatch from blocks$/i, 'arracheDesHanches', BARRE],
  [nommes('Clean Pull'), 'tirageDEpaule', BARRE],
  [nommes('Snatch Pull'), 'tirageDArrache', BARRE],
  [nommes('Clean and Press'), 'epauleDeveloppeBarre', BARRE],
  [nommes('Split Jerk'), 'jeteFendu', BARRE],
  [nommes('Dumbbell Clean', 'Two-Arm Kettlebell Clean'), 'epauleCharges', HALTERES],
  [
    nommes('One-Arm Kettlebell Clean', 'Kettlebell Dead Clean', 'Kettlebell Hang Clean'),
    'epauleUnBras',
    HALTERES,
  ],
  [nommes('Kettlebell Clean & Press (Double)'), 'epauleDeveloppeCharges', HALTERES],
  [nommes('Dumbbell Single Arm Clean And Press'), 'epauleDeveloppeUnBras', HALTERES],
  [nommes('Single-Arm DB Snatch', 'One-Arm Kettlebell Snatch'), 'arracheUnBras', HALTERES],
  [nommes('Overhead Slam'), 'lancerAuSol', BALLON],
  [nommes('Wall Ball'), 'lancerAuMur', BALLON],

  [nommes('Leverage High Row'), 'rowingHautMachine', MACHINE],
  [nommes('Leverage Iso Row', 'Machine Neutral Row'), 'rowingMachine', MACHINE],
  [nommes('Single-Arm Hammer Strength Iso-Lateral Row'), 'rowingUnBrasMachine', MACHINE],
  [nommes('Reverse Machine Flyes'), 'oiseauMachine', MACHINE],
  [nommes('Band Assisted Pull-Up'), 'tractionAssistee', SUSPENDU],
  [nommes('Neutral-Grip Pull-Up'), 'tractionNeutre', SUSPENDU],
  [nommes('Scapular Pull-Up'), 'tractionScapulaire', SUSPENDU],
  [nommes('Dead Hang'), 'suspension', SUSPENDU],
  [nommes('Wide-Grip Pulldown Behind The Neck'), 'tirageNuque', CABLE],
  [nommes('Close-Grip Front Lat Pulldown'), 'tirageSerre', CABLE],
  [nommes('V-Bar Pulldown', 'Shoulder-Width Neutral-Grip Bar Lat Pulldown'), 'tirageNeutre', CABLE],
  [nommes('Underhand Cable Pulldowns'), 'tirageVerticalSerre', CABLE],
  [nommes('One Arm Lat Pulldown'), 'tirageUnBras', CABLE],
  [nommes('Seated One-arm Cable Pulley Rows'), 'tirageHorizontalUnBras', CABLE],
  [nommes('Elevated Cable Rows'), 'tirageHorizontal', CABLE],
  [nommes('Cable Row Bar Standing Row', 'Band Row'), 'rowingPoulieDebout', CABLE],
  [nommes('Cable Single Arm Neutral Grip Row', 'Shotgun Row'), 'rowingPoulieUnBras', CABLE],
  [nommes('Straight Bar Bench Mid Rows'), 'rowingDeboutSurBanc', BARRE],
  [nommes('Pendlay Row'), 'rowingPendlay', BARRE],
  [nommes('Yates Row'), 'rowingYates', BARRE],
  [nommes('Seal Row'), 'rowingSurBanc', BARRE],
  [nommes('T-Bar Row with Handle'), 'rowingLandmine', LANDMINE],
  [nommes('Dumbbell Incline Row'), 'rowingIncline', HALTERES],
  [nommes('Chest-Supported Dumbbell Rear-Delt Row'), 'rowingCoudesOuverts', HALTERES],
  [nommes('Alternating Renegade Row'), 'rowingEnPlanche', HALTERES],
  [nommes('One-Arm Kettlebell Row'), 'rowingUnBrasLibre', HALTERES],
  [nommes('Two-Arm Kettlebell Row'), 'rowingHalteres', HALTERES],
  [
    nommes(
      'Upright Cable Row',
      'Cable Rope Upright Row',
      'Upright Row - With Bands',
      'Dumbbell Raise',
    ),
    'tirageMenton',
    { ...HALTERES, ...CABLE },
  ],
  [nommes('Straight-Arm Dumbbell Pullover'), 'pullover', { HALTERES: 'haltere' }],

  [nommes('Barbell Guillotine Bench Press'), 'developpeALaGorge', BARRE],
  [nommes('Bench Press with Chains', 'Reverse Band Bench Press'), 'developpeCouche', BARRE],
  [nommes('Wide-Grip Barbell Bench Press'), 'developpeCoucheLarge', BARRE],
  [nommes('Barbell High Incline Bench Press'), 'developpeInclineRaide', BARRE],
  [nommes('Floor Press with Chains'), 'developpeAuSol', BARRE],
  [nommes('Close-Grip EZ-Bar Press'), 'developpeCoucheSerre', BARRE],
  [nommes('Wide-Grip Decline Barbell Bench Press'), 'developpeDecline', BARRE],
  [
    nommes('Dumbbell Bench Press with Neutral Grip', 'Close-Grip Dumbbell Press'),
    'developpeNeutre',
    HALTERES,
  ],
  [
    nommes(
      'Incline Dumbbell Bench With Palms Facing In',
      'Dumbbell Neutral High Incline Bench Press',
    ),
    'developpeInclineNeutre',
    HALTERES,
  ],
  [nommes('Leverage Incline Chest Press'), 'developpeIncline', MACHINE],
  [nommes('Incline Cable Chest Press'), 'developpeInclineHalteres', CABLE],
  [nommes('Leverage Decline Chest Press'), 'developpeDecline', MACHINE],
  [nommes('Cable Chest Press'), 'developpePoulieAssis', CABLE],
  [nommes('Arnold Dumbbell Press'), 'developpeArnold', HALTERES],
  [nommes('Standing Barbell Press Behind Neck'), 'developpeNuque', BARRE],
  [nommes('Seated Cable Shoulder Press'), 'developpeAssis', CABLE],
  [
    nommes('Standing Dumbbell Press', 'Cable Shoulder Press', 'Shoulder Press - With Bands'),
    'developpeMilitaireHalteres',
    { ...HALTERES, ...CABLE },
  ],
  [
    nommes('Standing Palms-In Dumbbell Press', 'Two-Arm Kettlebell Military Press'),
    'developpeMilitaireNeutre',
    HALTERES,
  ],
  [
    nommes(
      'Dumbbell One-Arm Shoulder Press',
      'Standing Palm-In One-Arm Dumbbell Press',
      'One-Arm Kettlebell Military Press To The Side',
      'Kettlebell Arnold Press',
    ),
    'developpeUnBras',
    HALTERES,
  ],
  [/^(see-saw|kettlebell seesaw) press/i, 'developpeAlterne', HALTERES],
  [nommes('Kettlebell Seated Press'), 'developpeAssisAuSol', HALTERES],
  [nommes('Landmine Press'), 'developpeLandmine', LANDMINE],
  [nommes('Single-Arm Landmine Press'), 'developpeLandmineUnBras', LANDMINE],
  [nommes('Bodyweight Knee Push Ups'), 'pompeGenoux', CORPS],
  [nommes('Push-Up Wide'), 'pompeLarge', CORPS],
  [nommes('Bodyweight Elevated Push Up'), 'pompeProfonde', CORPS],
  [nommes('Pike Push-Up'), 'pompePique', CORPS],
  [nommes('Handstand Push-Ups'), 'pompePoirier', CORPS],
  [nommes('Parallel Support Hold (chairs or parallel bars)'), 'appuiTendu', CORPS],
  [nommes('Ring Dips'), 'dipsAnneaux', { ANNEAUX: 'anneaux' }],
  [nommes('Dips - Triceps Version'), 'dipsTriceps', CORPS],
  [nommes('Cable Crossover'), 'ecartePoulie', CABLE],
  [nommes('Flat Bench Cable Flyes'), 'ecarteCouche', CABLE],
  [nommes('Incline Cable Flye'), 'ecarteIncline', CABLE],
  [nommes('Low Cable Crossover'), 'ecartePoulieBasse', CABLE],
  [nommes('Decline Dumbbell Flyes'), 'ecarteDecline', HALTERES],

  [nommes('Seated Side Lateral Raise'), 'elevationLateraleAssise', HALTERES],
  [nommes('Cable Seated Lateral Raise'), 'elevationLateraleAssise', CABLE],
  [nommes('Machine Lateral Raise'), 'elevationLateraleAssise', MACHINE],
  [
    nommes(
      'One-Arm Side Laterals',
      'Standing Low-Pulley Deltoid Raise',
      'Band Single Arm Lateral Raise',
    ),
    'elevationLateraleUnBras',
    { ...HALTERES, ...CABLE },
  ],
  [nommes('Lateral Raise - With Bands'), 'elevationLaterale', CABLE],
  [nommes('Dumbbell Scaption'), 'elevationDiagonale', HALTERES],
  [nommes('Front Cable Raise'), 'elevationFrontaleUnBras', CABLE],
  [
    nommes('Front Plate Raise', 'Single Dumbbell Raise', 'Kettlebell Front Raise'),
    'elevationFrontaleADeuxMains',
    { DISQUE: 'disque', ...GOBELET },
  ],
  [nommes('Seated Bent-Over Rear Delt Raise'), 'oiseauAssis', HALTERES],
  [nommes('Bent Over Dumbbell Rear Delt Raise With Head On Bench'), 'oiseauTeteAppuyee', HALTERES],
  [nommes('Cable Rear Delt Fly'), 'oiseauPoulie', CABLE],
  [nommes('Band Pull Apart'), 'ecarteElastique', CABLE],
  [/^external rotation with (cable|band)$/i, 'rotationExterne', CABLE],
  [/^(cable internal rotation|internal rotation with band)$/i, 'rotationInterne', CABLE],

  [nommes('Seated Dumbbell Curl'), 'curlAssis', HALTERES],
  [nommes('Seated Dumbbell Inner Biceps Curl'), 'curlInterieurAssis', HALTERES],
  [nommes('Standing Inner-Biceps Curl'), 'curlInterieur', HALTERES],
  [nommes('Concentration Curls'), 'curlConcentration', HALTERES],
  [nommes('Zottman Curl'), 'curlZottman', HALTERES],
  [
    nommes('Dumbbell Standing Single Arm Curl', 'Standing One-Arm Cable Curl'),
    'curlUnBras',
    { ...HALTERES, ...CABLE },
  ],
  [nommes('Dumbbell Standing Single Arm Hammer Curl'), 'curlMarteauUnBras', HALTERES],
  [nommes('Cross Body Hammer Curl'), 'curlMarteauCroise', HALTERES],
  [nommes('Cable Hammer Curls - Rope Attachment'), 'curlMarteauCorde', CABLE],
  [nommes('Incline Hammer Curls'), 'curlInclineMarteau', HALTERES],
  [nommes('Barbell Curl', 'EZ-Bar Curl'), 'curlBarre', BARRE],
  [nommes('Close-Grip Standing Barbell Curl', 'Close-Grip EZ Bar Curl'), 'curlSerre', BARRE],
  [
    nommes('Reverse Cable Curl', 'Standing Dumbbell Reverse Curl'),
    'curlInverse',
    { ...HALTERES, ...CABLE },
  ],
  [nommes('Overhead Cable Curl', 'High Cable Curls'), 'curlPouliesHautes', CABLE],
  [nommes('Bayesian Curl'), 'curlBayesien', CABLE],
  [nommes('Drag Curl'), 'curlTraine', BARRE],
  [nommes('Spider Curl'), 'curlAraignee', BARRE],
  [nommes('Dumbbell Prone Incline Curl'), 'curlInclineVentral', HALTERES],
  [nommes('Kettlebell Curl'), 'curl', HALTERES],
  [nommes('Machine Bicep Curl', 'Machine Preacher Curls'), 'curlPupitre', MACHINE],
  [
    nommes('Cable Preacher Curl', 'Two-Arm Dumbbell Preacher Curl'),
    'curlPupitre',
    { ...HALTERES, ...CABLE },
  ],
  [
    nommes(
      'Triceps Overhead Extension with Rope',
      'Cable Rope Overhead Tricep Extension',
      'Cable Overhead Straight Bar Extensions',
      'Speed Band Overhead Triceps',
    ),
    'extensionNuqueCorde',
    CABLE,
  ],
  [nommes('Seated Triceps Press'), 'extensionNuqueAssise', GOBELET],
  [
    nommes('Standing One-Arm Dumbbell Triceps Extension', 'Dumbbell One-Arm Triceps Extension'),
    'extensionNuqueUnBras',
    HALTERES,
  ],
  [nommes('Decline EZ Bar Triceps Extension'), 'barreAuFrontDecline', BARRE],
  [nommes('Incline Barbell Triceps Extension'), 'barreAuFrontIncline', BARRE],
  [nommes('Cable Incline Triceps Extension'), 'barreAuFrontIncline', CABLE],
  [nommes('Cable Lying Triceps Extension', 'Band Skull Crusher'), 'barreAuFront', CABLE],
  [nommes('Lying Dumbbell Tricep Extension'), 'haltereAuFront', HALTERES],
  [
    nommes('Cable One Arm Tricep Extension', 'Cable Single Arm Rope Pushdown'),
    'extensionPoulieUnBras',
    CABLE,
  ],
  [nommes('Reverse Grip Triceps Pushdown'), 'extensionPoulieInversee', CABLE],
  [nommes('Cable Tricep Kickback', 'Band Tricep Kickbacks'), 'kickback', CABLE],

  [nommes('Side Bridge'), 'plancheLaterale', CORPS],
  [nommes('RKC Plank'), 'planche', CORPS],
  [nommes('Hollow Body Hold'), 'gainageCreux', CORPS],
  [nommes('Jackknife Sit-Up'), 'couteau', CORPS],
  [nommes('Tuck Crunch', 'Cocoons'), 'crunchGroupe', CORPS],
  [nommes('Cross-Body Crunch'), 'crunchCroise', CORPS],
  [nommes('Bent-Knee Hip Raise'), 'crunchInverse', CORPS],
  [nommes('Alternate Heel Touchers'), 'touchesDeTalons', CORPS],
  [nommes('Seated Flat Bench Leg Pull-In'), 'jambesAuBanc', CORPS],
  [nommes('Decline Crunch'), 'crunchDecline', CORPS],
  [nommes('Decline Sit-Up'), 'releveDecline', CORPS],
  [nommes('Press Sit-Up'), 'releveDeveloppe', BARRE],
  [nommes('Butt-Ups'), 'hanchesHautes', CORPS],
  [nommes('Spider Crawl'), 'plancheAraignee', CORPS],
  [nommes('Dip-Bar Knee Raise', 'Knee/Hip Raise On Parallel Bars'), 'genouxAuxBarres', CORPS],
  [nommes('L-Sit Hold (parallel bars)'), 'equerre', CORPS],
  [nommes('Dumbbell Side Bend', 'Cable Side Bend'), 'flexionUnCote', { ...HALTERES, ...CABLE }],
  [nommes('Barbell Side Bend'), 'flexionLateraleBarre', BARRE],
  [nommes('Seated Barbell Twist'), 'rotationAssiseBarre', BARRE],
  [
    nommes('Russian Twist', 'Dumbbell Russian Twist', 'Plate Twist'),
    'rotationRusse',
    { ...CORPS, ...GOBELET, DISQUE: 'disque' },
  ],
  [nommes('Barbell Ab Rollout - On Knees'), 'rouleauBarre', BARRE],

  [nommes('Suspended Push-Up'), 'pompeSuspendue', SANGLES],
  [nommes('Suspension Feet-Elevated Push-Up'), 'pompePiedsSuspendus', SANGLES],
  [nommes('Suspension Chest Fly'), 'ecarteSuspendu', SANGLES],
  [nommes('Suspension Standing Triceps Extension'), 'extensionSuspendue', SANGLES],
  [nommes('Suspension Biceps Curl'), 'curlSuspendu', SANGLES],
  [nommes('Suspension Reverse Biceps Curl'), 'curlSuspenduPronation', SANGLES],
  [nommes('Suspension Face Pull'), 'tirageVisageSuspendu', SANGLES],
  [nommes('Suspension Y Raise'), 'leveesEnY', SANGLES],
  [nommes('Suspension T Fly'), 'leveesEnT', SANGLES],
  [nommes('Suspension W Fly'), 'leveesEnW', SANGLES],
  [nommes('Suspension Squat'), 'squatSuspendu', SANGLES],
  [nommes('Suspension Assisted Single-Leg Squat'), 'pistoletSuspendu', SANGLES],
  [nommes('Suspension Assisted Reverse Lunge'), 'fenteSuspendue', SANGLES],
  [nommes('Suspension Hamstring Curl'), 'legCurlSuspendu', SANGLES],
  [nommes('Suspension Hip Press'), 'pontSuspendu', SANGLES],
  [nommes('Suspension High Plank'), 'plancheSuspendue', SANGLES],
  [nommes('Suspended Reverse Crunch', 'Suspension Knee Tuck'), 'genouxRamenes', SANGLES],
  [nommes('Suspension Mountain Climber'), 'grimpeurSuspendu', SANGLES],
  [nommes('Suspension Pike'), 'carpeSuspendue', SANGLES],
  [nommes('Suspended Fallout'), 'chuteSuspendue', SANGLES],

  [nommes('Incline Walk'), 'marcheInclinee', CARDIO],
  [nommes('Walking, Treadmill'), 'marche', CARDIO],
  [nommes('Rower'), 'rameur', { CARDIO: 'poulie' }],
  [nommes('SkiErg'), 'tirageDeSki', { CARDIO: 'poulie' }],
  [nommes('Bear Crawl'), 'marcheDeLOurs', CORPS],
  [/suitcase carry$/i, 'marcheUnCote', HALTERES],
];

const REGLES_GENERALES: Regle[] = [
  [/thruster/i, 'thruster', BARRE],
  [/thruster/i, 'thrusterHalteres', HALTERES],
  [/clean and jerk/i, 'epauleJete', BARRE],
  [/^snatch$/i, 'arrache', BARRE],
  [/^clean$/i, 'epaule', BARRE],
  [/overhead squat/i, 'squatAuDessus', BARRE],
  [/jump squat/i, 'squatSaute', CORPS],
  [/goblet.*bulgarian/i, 'fenteBulgare', {}],
  [/bulgarian/i, 'fenteBulgareBarre', BARRE],
  [/bulgarian/i, 'fenteBulgare', { ...HALTERES, ...CORPS }],
  [/goblet (forward|reverse|split)/i, 'fenteGobelet', GOBELET],
  [/(lateral|side) lunge/i, 'fenteLaterale', { ...GOBELET, ...CORPS }],
  [/step[- ]ups?/i, 'monteeSurCaisseBarre', BARRE],
  [/step[- ]ups?/i, 'monteeSurCaisse', { ...HALTERES, ...CORPS }],
  [/side split|front rack|sprint|pass through|crossover/i, 'fente', {}],
  [/lunge|split squat/i, 'fenteBarre', BARRE],
  [/lunge|split squat/i, 'fente', { ...HALTERES, ...CORPS }],
  [/goblet squat/i, 'squatGobelet', GOBELET],
  [/front.*squat/i, 'squatAvant', BARRE],
  [/two kettlebells|plie|front squat|to a bench|box|turkish|cossack|bands/i, 'squat', {}],
  [/^(barbell|speed|narrow stance|wide stance barbell) squats?$/i, 'squat', BARRE],
  [/^dumbbell squat/i, 'squatHalteres', HALTERES],
  [/^(bodyweight|pause) squat$/i, 'squatLibre', CORPS],
  [/wall sit/i, 'chaise', CORPS],
  [/calf press/i, 'presseACuisses', {}],
  [/leg press/i, 'presseACuisses', APPAREIL],
  [/leg extensions?$/i, 'extensionJambes', APPAREIL],
  [/seated leg curl/i, 'legCurlAssis', APPAREIL],
  [/lying leg curls?/i, 'legCurlAllonge', APPAREIL],
  [/thigh abductor|hip abduct(ion|or) machine|machine hip abduct/i, 'abducteurs', APPAREIL],
  [/thigh adductor|hip adduct(ion|or) machine|machine hip adduct/i, 'adducteurs', APPAREIL],
  [/barbell seated calf/i, 'molletsAssis', BARRE],
  [/standing (barbell|dumbbell)? ?calf raises?/i, 'molletsBarre', { BARRE: 'barre' }],
  [/standing (dumbbell )?calf raises?/i, 'molletsDebout', { ...HALTERES, ...CORPS }],
  [/hip thrust/i, 'hipThrust', BARRE],
  [/glute bridge|butt lift/i, 'pontFessier', CORPS],
  [/nordic/i, 'curlNordique', CORPS],

  [/sumo deadlift$/i, 'souleveDeTerreSumo', BARRE],
  [/romanian/i, 'souleveRoumain', BARRE],
  [/^(barbell|axle|clean) deadlift$/i, 'souleveDeTerre', BARRE],
  [/^good mornings?$|stiff leg barbell good/i, 'goodMorning', { BARRE: 'barre' }],
  [/^kettlebell swing/i, 'swing', { KETTLEBELL: 'kettlebell' }],
  [/hyperextensions \(back/i, 'extensionLombaire', CORPS],
  [/^superman$/i, 'superman', CORPS],

  [/muscle up|l-sit|mixed|side to side|gorilla|towel|scapular|foot-/i, 'traction', {}],
  [/chin-?ups?$/i, 'tractionSupination', SUSPENDU],
  [/wide.*pull-?ups?/i, 'tractionLarge', SUSPENDU],
  [/^pull-?ups?$|weighted pull ups?/i, 'traction', { ...SUSPENDU, DISQUE: 'aucune' }],
  [/(close-grip|v-bar|underhand).*pull-?downs?/i, 'tirageVerticalSerre', CABLE],
  [/straight[- ]arm pull-?down/i, 'pulloverPoulie', CABLE],
  [/^(wide-grip|full range-of-motion|band seated).* pull-?down$/i, 'tirageVertical', CABLE],
  [/seated cable rows?/i, 'tirageHorizontal', CABLE],
  [/^inverted row$/i, 'rowingInverse', SUSPENDU],
  [/upright.*row/i, 'tirageMenton', { ...BARRE, HALTERES: 'halteres' }],
  [/underhand.*(barbell|bent).*row|reverse grip bent-over/i, 'rowingSupination', BARRE],
  [/^bent over barbell row$/i, 'rowingBarre', BARRE],
  [/bent over two-dumbbell row/i, 'rowingHalteres', HALTERES],
  [/face pull/i, 'tirageVisage', CABLE],
  [/^dumbbell shrug$/i, 'shrug', HALTERES],

  [/(close[- ]grip).*bench press/i, 'developpeCoucheSerre', BARRE],
  [/decline barbell bench press/i, 'developpeDecline', BARRE],
  [/decline dumbbell bench press/i, 'developpeDeclineHalteres', HALTERES],
  [/barbell incline bench press/i, 'developpeIncline', BARRE],
  [
    /^(incline dumbbell press|kettlebell incline bench press)$/i,
    'developpeInclineHalteres',
    HALTERES,
  ],
  [/floor press$/i, 'developpeAuSol', BARRE],
  [/floor press$/i, 'developpeAuSolHalteres', HALTERES],
  [/leverage chest press|^machine bench press/i, 'developpeMachine', { MACHINE: 'levier' }],
  [/standing cable chest press/i, 'developpePoulie', CABLE],
  [/bench press/i, 'developpeCouche', BARRE],
  [/bench press/i, 'developpeCoucheHalteres', HALTERES],
  [/close.*(push-?ups?)|push-?ups?.*close(?!.*off)/i, 'pompeSerree', CORPS],
  [/pike push|incline push-up (close|wide)/i, 'pompePique', {}],
  [/^incline push-?up$/i, 'pompeInclinee', CORPS],
  [/^decline push-?up$/i, 'pompeDeclinee', CORPS],
  [/^push-?ups?$/i, 'pompe', CORPS],
  [/bench dips?/i, 'dipsBanc', CORPS],
  [/^dips? - /i, 'dips', CORPS],
  [/incline dumbbell flyes?$/i, 'ecarteIncline', HALTERES],
  [/^dumbbell flyes?$/i, 'ecarteCouche', HALTERES],
  [/^cable crossover$|^cable pec fly$/i, 'ecartePoulie', { POULIE: 'poulie' }],
  [/^butterfly$/i, 'ecarteMachine', MACHINE],
  [/bent-arm dumbbell pullover/i, 'pullover', { HALTERES: 'haltere' }],
  [/push press$/i, 'pousseeDeJambes', LIBRES],
  [/leverage shoulder press|machine shoulder/i, 'developpeAssis', MACHINE],
  [/^barbell shoulder press$|seated.*(barbell|military).*press/i, 'developpeAssisBarre', BARRE],
  [/seated.*(dumbbell|kettlebell|overhead).*press/i, 'developpeAssis', HALTERES],
  [/^standing military press$/i, 'developpeMilitaire', BARRE],
  [/^dumbbell shoulder press$/i, 'developpeMilitaireHalteres', HALTERES],
  [/seated.*lateral|cross|low-pulley side|car drivers/i, 'elevationLaterale', {}],
  [/^(side lateral raise|power partials)$/i, 'elevationLaterale', HALTERES],
  [/^front dumbbell raise$/i, 'elevationFrontaleHalteres', HALTERES],
  [/^barbell front raise$/i, 'elevationFrontale', { BARRE: 'barre' }],
  [/^(bent over dumbbell rear delt raise|reverse flyes)$/i, 'oiseau', HALTERES],

  [/incline.*curl/i, 'curlIncline', { HALTERES: 'halteres' }],
  [/^(barbell |ez-?bar )?preacher curl$/i, 'curlPupitre', { BARRE: 'barre' }],
  [/^hammer curls?$/i, 'curlMarteau', HALTERES],
  [/reverse barbell curl/i, 'curlInverse', { BARRE: 'barre' }],
  [/^(standing biceps cable|band) curl$/i, 'curlPoulie', CABLE],
  [/^dumbbell bicep curl$/i, 'curl', HALTERES],
  [/kickback/i, 'kickback', { HALTERES: 'halteres' }],
  [/^triceps pushdown/i, 'extensionPoulie', CABLE],
  [/^(ez-bar skullcrusher|lying triceps press)$/i, 'barreAuFront', { BARRE: 'barre' }],
  [/standing overhead barbell triceps/i, 'extensionNuqueBarre', { BARRE: 'barre' }],
  [/standing dumbbell triceps extension/i, 'extensionNuque', { HALTERES: 'haltere' }],

  [/^crunches$/i, 'crunch', CORPS],
  [/^(sit-up|3\/4 sit-up)$/i, 'releveDeBuste', CORPS],
  [/^(air bike|elbow to knee)$/i, 'crunchCroise', CORPS],
  [/^flat bench lying leg raise$|^lying leg raise$/i, 'releveDeJambes', CORPS],
  [/^reverse crunch$/i, 'crunchInverse', CORPS],
  [/^hanging leg raise$/i, 'jambesSuspendues', SUSPENDU],
  [/^hanging knee raises?$/i, 'genouxSuspendus', SUSPENDU],
  [/^russian twist$/i, 'rotationRusse', CORPS],
  [/^hand plank$/i, 'plancheBrasTendus', CORPS],
  [/^plank$/i, 'planche', CORPS],
  [/^mountain climbers$/i, 'grimpeur', CORPS],
  [/^ab roller$/i, 'roueAbdos', { AUTRE: 'aucune' }],
  [/^cable crunch$/i, 'crunchPoulie', { POULIE: 'poulie' }],
  [/standing cable wood chop|(cable|band) wood chopper/i, 'bucheron', CABLE],
  [/^(band )?pallof press$/i, 'pallof', CABLE],
  [/^dead bug$/i, 'scarabee', CORPS],
  [/^bird dog$/i, 'chienOiseau', CORPS],
  [/^(outdoor )?running$/i, 'course', { CARDIO: 'aucune' }],
  [/^(farmer's walk|kettlebell farmers carry)$/i, 'marcheChargee', HALTERES],
  [/^jumping jack$/i, 'jumpingJack', CORPS],
  [/^burpee$/i, 'burpee', CORPS],
];

const SANS_DEMONSTRATION = new Set(['ETIREMENT', 'MOBILITE']);

export function demonstrationDe({
  nomEn,
  typeEquipement,
  mouvement,
}: ExerciceDemontrable): Demonstration | null {
  const variante = VARIANTES[nomEn];
  if (variante) return { geste: variante[0], charge: variante[1] };
  if (mouvement && SANS_DEMONSTRATION.has(mouvement)) return null;
  const chercher = (regles: Regle[]): Demonstration | null => {
    for (const [motif, geste, charges] of regles) {
      if (!motif.test(nomEn)) continue;
      const charge = charges[typeEquipement ?? ''];
      if (charge) return { geste, charge };
      if (!Object.keys(charges).length) return null;
    }
    return null;
  };
  const precise = chercher(REGLES);
  if (precise) return precise;
  return SANS_GESTE_FIDELE.test(nomEn) ? null : chercher(REGLES_GENERALES);
}

const JOUR_MS = 86_400_000;
const TETES_D_AFFICHE = 80;

export function mouvementDuJour<T extends ExerciceDemontrable>(
  exercices: T[],
  date: Date,
): T | null {
  const candidats = exercices
    .slice(0, TETES_D_AFFICHE)
    .filter((exercice) => exercice.mouvement !== 'CARDIO' && demonstrationDe(exercice));
  const jour = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / JOUR_MS);
  return candidats[jour % candidats.length] ?? null;
}
