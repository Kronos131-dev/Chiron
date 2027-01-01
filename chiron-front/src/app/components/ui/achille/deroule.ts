import { Chaleurs } from '../../../shared/statue';
import { assouplirLaColonne, contrebalancer } from './colonne';
import { finirSurLaPeau, mettreAuContact } from './contact';
import { garderLesCoudesFixes } from './coudes';
import { seCalerSurLesCuisses } from './cuisse';
import { mettreALaCarrure, mettreALaPortee, poserLaBarreSurLeCorps } from './envergure';
import { satisfaireLExigence } from './exigences';
import { tendreCommeLeModele, verrouillerLesCoudes } from './extension';
import { Cle, Compte, Effort, Geste } from './geste';
import { detaillerLesGrandsGestes } from './grands-gestes';
import { Jalon, Pose, Squelette, parcourir } from './pose';
import { reglerLePupitre } from './pupitre';
import { poserSurLaSellerie } from './sellerie';
import { leverDuSol } from './sol';

const PAS_DU_PROFIL = 96;
const REPRISES_LE_LONG_DES_JAMBES = 3;

export interface Etape {
  rang: number;
  effort: Effort;
  duree: number;
  debut: number;
  fin: number;
}

export interface Moment {
  etape: number;
  effort: Effort;
  enPause: boolean;
  part: number;
  renfort: Chaleurs;
  travail: Chaleurs | null;
  voile: number;
  compte: Compte | null;
}

interface Phase {
  depart: number;
  arrivee: number;
  pause: number;
  etape: number;
  effort: Effort;
  jalons: Jalon[];
  renfort: Chaleurs;
  travail: Chaleurs | null;
  balistique: boolean;
  coupe: boolean;
  compte: Compte | null;
  lancee: boolean;
  relayee: boolean;
}

type Vitesse = (part: number) => number;

function profil(vitesse: Vitesse): (part: number) => number {
  const cumul = [0];
  for (let i = 0; i < PAS_DU_PROFIL; i++) {
    cumul.push(cumul[i] + vitesse((i + 0.5) / PAS_DU_PROFIL));
  }
  return (part) => {
    const lieu = Math.max(0, Math.min(1, part)) * PAS_DU_PROFIL;
    const rang = Math.min(PAS_DU_PROFIL - 1, Math.floor(lieu));
    const valeur = cumul[rang] + (cumul[rang + 1] - cumul[rang]) * (lieu - rang);
    return valeur / cumul[PAS_DU_PROFIL];
  };
}

const adoucir = (x: number) => {
  const borne = Math.max(0, Math.min(1, x));
  return borne * borne * (3 - 2 * borne);
};

// WHY: une répétition n'avance pas à vitesse constante. La descente est freinée à allure régulière ;
// la montée part vite, ralentit au point de blocage vers 40 % du temps, puis réaccélère ; un geste
// explosif accélère presque jusqu'au bout ; un étirement ralentit sans cesse à l'approche de sa limite.
const VITESSES: Record<Effort, Vitesse> = {
  excentrique: (x) => adoucir(x / 0.2) * adoucir((1 - x) / 0.28),
  concentrique: (x) =>
    Math.sin(Math.PI * x) ** 0.75 * (1 - 0.34 * Math.exp(-(((x - 0.42) / 0.14) ** 2))),
  explosif: (x) => x ** 1.2 * (1 - x) ** 0.5,
  passage: (x) => Math.sin(Math.PI * x) ** 1.6,
  tenue: () => 1,
  etirement: (x) => adoucir(x / 0.22) * (1 - x) ** 1.3,
  relachement: (x) => Math.sin(Math.PI * x),
};

// WHY: en l'air, plus rien ne pousse ni ne freine : la pesanteur seule règle le temps, et la hauteur
// de chaque pose le dit déjà. Un profil d'effort ferait planer le corps au sommet du saut.
const EN_VOL: Vitesse = (x) => adoucir(x / 0.1) * adoucir((1 - x) / 0.1);

const ELAN_RECU = 0.4;
const ELAN_TRANSMIS = 0.75;
const ELAN_DU_VOL = 1;

// WHY: un tirage devient une extension, une impulsion devient un vol, un vol une réception, sans que
// rien s'arrête entre les deux. Un temps qui s'enchaîne reçoit donc sa vitesse du précédent et la passe
// au suivant ; repartir de zéro à chaque clé figeait la barre à mi-cuisse et le sauteur au décollage.
function allure({ effort, balistique, lancee, relayee }: Phase): (part: number) => number {
  const vitesse = balistique ? EN_VOL : VITESSES[effort];
  if (!lancee && !relayee) return profil(vitesse);
  const sommet = Math.max(
    ...Array.from({ length: PAS_DU_PROFIL }, (_, rang) => vitesse(rang / PAS_DU_PROFIL)),
  );
  const recu = lancee ? sommet * (balistique ? ELAN_DU_VOL : ELAN_RECU) : 0;
  const transmis = relayee ? sommet * (balistique ? ELAN_DU_VOL : ELAN_TRANSMIS) : 0;
  return profil((x) =>
    Math.max(vitesse(x), recu * (1 - adoucir(x / 0.6)), transmis * adoucir((x - 0.4) / 0.6)),
  );
}

const COURSE_FREINEE = 1.15;

function effortDe(cles: Cle[], rang: number): Effort {
  const { effort, duree } = cles[rang];
  if (effort) return effort;
  if (cles.length === 1) return 'tenue';
  const autres = cles.filter((_, autre) => autre !== rang).map((cle) => cle.duree);
  return duree > Math.max(...autres, 0) * COURSE_FREINEE ? 'excentrique' : 'concentrique';
}

const toutesLesPoses = ({ cles }: Geste): Pose[] =>
  cles.flatMap(({ pose, par = [] }) => [pose, ...par.map((jalon) => jalon.pose)]);

function avecLesPoses(geste: Geste, poses: Pose[]): Geste {
  let rang = 0;
  return {
    ...geste,
    cles: geste.cles.map((cle) => ({
      ...cle,
      pose: poses[rang++],
      ...(cle.par && { par: cle.par.map(({ part }) => ({ part, pose: poses[rang++] })) }),
    })),
  };
}

function tournerAutourDesCoudes(ecrit: Geste, geste: Geste, squelette: Squelette): Geste {
  const [poses, ecrites] = [geste, ecrit].map((source) =>
    poserSurLaSellerie(squelette.harmoniser(toutesLesPoses(source)), geste, squelette),
  );
  const { coudesFixes, coudesSurLaCuisse, souplesse } = geste;
  const calage = coudesSurLaCuisse && seCalerSurLesCuisses(poses, coudesSurLaCuisse, squelette);
  const fixees = garderLesCoudesFixes(
    calage?.poses ?? contrebalancer(poses, souplesse, squelette),
    ecrites,
    coudesFixes!,
    squelette,
    calage?.bras,
  );
  return avecLesPoses(geste, leverDuSol(fixees, squelette));
}

// WHY: ramener la barre contre les jambes la rapproche de l'épaule, et le coude se plie d'autant. Au soulevé
// de terre, c'est tirer avec les bras : on retend donc, puis on ramène, jusqu'à ce que les deux tiennent.
function longerPuisTendre(poses: Pose[], ecrit: Geste, geste: Geste, squelette: Squelette): Pose[] {
  let exactes = satisfaireLExigence(poses, geste, squelette);
  if (geste.exigence?.type !== 'barreAuxJambes') return exactes;
  for (let reprise = 0; reprise < REPRISES_LE_LONG_DES_JAMBES; reprise++) {
    const tendues = tendreCommeLeModele(exactes, toutesLesPoses(ecrit), geste, squelette);
    exactes = satisfaireLExigence(tendues, geste, squelette);
  }
  return exactes;
}

export const harmoniserLeGeste = (ecrit: Geste, squelette: Squelette): Geste =>
  reglerLePupitre(
    ecrit.pourLaStatue && squelette.aUnePeau
      ? { ...ecrit, ...ecrit.pourLaStatue(squelette) }
      : harmoniserLeCorps(ecrit, squelette),
    squelette,
  );

function harmoniserLeCorps(ecrit: Geste, squelette: Squelette): Geste {
  const aLaCarrure = mettreALaCarrure(ecrit, squelette);
  if (ecrit.coudesFixes) return tournerAutourDesCoudes(ecrit, aLaCarrure, squelette);
  const geste = poserLaBarreSurLeCorps(aLaCarrure, squelette);
  const souples = assouplirLaColonne(
    squelette.harmoniser(toutesLesPoses(geste)),
    geste.souplesse,
    squelette,
  );
  const harmonieuses = poserSurLaSellerie(leverDuSol(souples, squelette), geste, squelette);
  const auContact = finirSurLaPeau(
    mettreAuContact(harmonieuses, geste, squelette),
    geste,
    squelette,
  );
  const tendues = tendreCommeLeModele(auContact, toutesLesPoses(ecrit), geste, squelette);
  const exactes = longerPuisTendre(tendues, ecrit, geste, squelette);
  const accordees = verrouillerLesCoudes(
    mettreALaPortee(exactes, geste, squelette),
    toutesLesPoses(ecrit),
    squelette,
  );
  const detaille = detaillerLesGrandsGestes(avecLesPoses(geste, accordees), squelette);
  return avecLesPoses(detaille, leverDuSol(toutesLesPoses(detaille), squelette));
}

// WHY: une manivelle qui boucle passe de 360 à 30 degrés, comme un corps qui fait le tour d'un cône.
// Interpolée telle quelle, elle repartirait en arrière d'un tour presque entier entre la dernière image
// et la première.
const aUnTourPres = (pose: Pose, voisine: Pose): Pose =>
  (['bascule', 'lacet'] as const).reduce((reprise, angle) => {
    const tours = Math.round(((reprise[angle] ?? 0) - (voisine[angle] ?? 0)) / 360);
    return tours ? { ...reprise, [angle]: reprise[angle]! - 360 * tours } : reprise;
  }, pose);

export class Deroule {
  readonly duree: number;
  readonly etapes: Etape[];
  private readonly phases: Phase[];
  private readonly allures = new Map<Phase, (part: number) => number>();

  constructor(private readonly geste: Geste) {
    const { cles } = geste;
    let instant = 0;
    let etape = -1;
    this.phases = cles.map((depart, rang) => {
      const suivant = (rang + 1) % cles.length;
      const cle = cles[suivant];
      const pause = geste.continu ? 0 : (depart.pause ?? 0);
      if (!cle.suite || etape < 0) etape++;
      const phase: Phase = {
        depart: instant,
        arrivee: instant + pause + cle.duree,
        pause,
        etape,
        effort: geste.continu ? (cle.effort ?? 'passage') : effortDe(cles, suivant),
        renfort: cle.renfort ?? {},
        travail: cle.travail ?? null,
        balistique: !!cle.balistique,
        coupe: !!cle.coupe,
        compte: cle.compte ?? null,
        lancee: !pause && this.enchaine(depart, cle),
        relayee: !cle.pause && this.enchaine(cle, cles[(suivant + 1) % cles.length]),
        jalons: [
          { part: 0, pose: geste.continu ? aUnTourPres(depart.pose, cle.pose) : depart.pose },
          ...(cle.par ?? []),
          { part: 1, pose: cle.pose },
        ],
      };
      instant = phase.arrivee;
      return phase;
    });
    this.duree = instant;
    this.etapes = Array.from({ length: etape + 1 }, (_, numero) => {
      const phases = this.phases.filter((phase) => phase.etape === numero);
      return {
        rang: numero,
        effort: phases.at(-1)!.effort,
        duree: phases.reduce(
          (somme, { depart, arrivee, pause }) => somme + arrivee - depart - pause,
          0,
        ),
        debut: this.debutDe(numero) - this.origine,
        fin: numero < etape ? this.debutDe(numero + 1) - this.origine : this.duree,
      };
    });
  }

  get decolle(): boolean {
    return this.phases.some(({ balistique }) => balistique);
  }

  get alterne(): boolean {
    return !!this.geste.continu;
  }

  get origine(): number {
    return this.debutDe(0);
  }

  momentA(instant: number): Moment {
    const phase = this.phaseA(instant);
    const ecoule = this.modulo(instant) - phase.depart;
    const enPause = ecoule < phase.pause;
    const precedente = this.phases[(this.phases.indexOf(phase) || this.phases.length) - 1];
    const lieu = enPause ? precedente : phase;
    const part = enPause
      ? 1
      : (ecoule - phase.pause) / (phase.arrivee - phase.depart - phase.pause);
    return {
      etape: lieu.etape,
      effort: lieu.effort,
      enPause,
      part,
      renfort: lieu.renfort,
      travail: lieu.travail,
      voile: phase.coupe && !enPause ? 1 - Math.abs(2 * part - 1) : 0,
      compte: lieu.compte,
    };
  }

  poseA(instant: number): Pose {
    if (this.phases.length === 1) return this.geste.cles[0].pose;
    const phase = this.phaseA(instant);
    const ecoule = this.modulo(instant) - phase.depart - phase.pause;
    if (ecoule <= 0) return phase.jalons[0].pose;
    const part = ecoule / (phase.arrivee - phase.depart - phase.pause);
    if (phase.coupe) return phase.jalons.at(part < 0.5 ? 0 : -1)!.pose;
    if (this.geste.continu) return parcourir(this.jalonsContinus(phase), part);
    return parcourir(this.jalonsEnchaines(phase), this.allureDe(phase)(part));
  }

  private allureDe(phase: Phase): (part: number) => number {
    const connue = this.allures.get(phase) ?? allure(phase);
    this.allures.set(phase, connue);
    return connue;
  }

  private enchaine(avant: Cle, apres: Cle): boolean {
    if (this.geste.continu || avant.coupe || apres.coupe) return false;
    return !!(apres.suite || apres.balistique || avant.balistique);
  }

  private jalonsEnchaines(phase: Phase): Jalon[] {
    if (!phase.lancee && !phase.relayee) return phase.jalons;
    const rang = this.phases.indexOf(phase);
    const dureeDe = ({ depart, arrivee, pause }: Phase) => arrivee - depart - pause;
    const veille = this.phases[(rang + this.phases.length - 1) % this.phases.length];
    const lendemain = this.phases[(rang + 1) % this.phases.length];
    const avant = veille.jalons.at(-2)!;
    const apres = lendemain.jalons[1];
    return [
      ...(phase.lancee
        ? [{ part: ((avant.part - 1) * dureeDe(veille)) / dureeDe(phase), pose: avant.pose }]
        : []),
      ...phase.jalons,
      ...(phase.relayee
        ? [{ part: 1 + (apres.part * dureeDe(lendemain)) / dureeDe(phase), pose: apres.pose }]
        : []),
    ];
  }

  debutDe(etape: number): number {
    const { depart, pause } = this.phases.find((phase) => phase.etape === etape)!;
    return depart + pause;
  }

  private jalonsContinus(phase: Phase): Jalon[] {
    const rang = this.phases.indexOf(phase);
    const voisine = (pas: number) =>
      this.phases[(rang + pas + this.phases.length) % this.phases.length];
    const longueur = phase.arrivee - phase.depart;
    const [veille, lendemain] = [voisine(-1), voisine(1)];
    return [
      {
        part: -(veille.arrivee - veille.depart) / longueur,
        pose: aUnTourPres(veille.jalons[0].pose, phase.jalons[0].pose),
      },
      ...phase.jalons,
      {
        part: 1 + (lendemain.arrivee - lendemain.depart) / longueur,
        pose: aUnTourPres(lendemain.jalons.at(-1)!.pose, phase.jalons.at(-1)!.pose),
      },
    ];
  }

  private phaseA(instant: number): Phase {
    const lieu = this.modulo(instant);
    return this.phases.find(({ arrivee }) => lieu < arrivee) ?? this.phases.at(-1)!;
  }

  private modulo(instant: number): number {
    return ((instant % this.duree) + this.duree) % this.duree;
  }
}
