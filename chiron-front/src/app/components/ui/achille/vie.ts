import { MathUtils } from 'three';

import { Deroule } from './deroule';
import { Effort } from './geste';
import { Bras, Pose } from './pose';

const TOUR = 2 * Math.PI;
const POINTS_DU_CYCLE = 96;
const UN_SOUFFLE_AU_REPOS = 4.2;
const TENUE_QUI_LAISSE_RESPIRER = 4.5;
const LISSAGE_DU_SOUFFLE = 0.16;
const BALANCEMENT = { deCote: 0.0032, devant: 0.0042 };
const ONDULATION = { torsion: 0.8, flanc: 0.6, souffle: 0.9 };
const BUSTE_COUCHE = 45;
const DEBOUT_AU_DESSUS_DE = 0.7;
const RETARD_DE_LA_TETE = 0.07;
const RETARD_DES_BRAS_LIBRES = 0.045;
const PART_DU_RETARD = 0.45;
const TETE_FIGEE = 1;
const ASSIS_AU_SOL = 0.35;
const BUSTE_QUI_BOUGE = 8;
const BUSTE_QUI_TOURNE = 15;
const REDRESSEMENT_DU_REGARD = { hauteur: 0.3, cote: 0.25, borne: 14 };

// WHY: on inspire en freinant la charge, on souffle en la poussant : c'est la consigne donnée en salle,
// et ce que la cage thoracique montre. Un passage se fait en inspirant.
const DEBIT: Record<Effort, number> = {
  excentrique: 1,
  relachement: 1,
  passage: 0.6,
  concentrique: -1,
  explosif: -1,
  tenue: 0,
  etirement: 0,
};

const inclinaison = ({ penche = 0, dos = 0 }: Pose) => penche + dos;
const orientation = ({ lacet = 0, torsion = 0 }: Pose) => lacet + torsion;
const etendue = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);
const estLibre = ({ main, avecLeBuste, tendue, vide }: Bras) =>
  !main && !avecLeBuste && !!(tendue || vide);
const estPlante = ({ jambe, jambeDroite = jambe, bassin }: Pose) =>
  !!jambe.pied && !!jambeDroite.pied && bassin[1] > DEBOUT_AU_DESSUS_DE;

export interface Maniere {
  hanches: number;
}

export const MANIERE_D_ACHILLE: Maniere = { hanches: 1 };
export const MANIERE_D_ATALANTE: Maniere = { hanches: 1.25 };

// WHY: entre deux poses justes, un corps vivant n'est jamais tout à fait immobile. Il respire, son poids
// se promène de quelques millimètres au-dessus des pieds, sa tête arrive un peu après le buste. Rien de
// tout cela ne change le geste : c'est ce qui sépare une statue qui bouge d'une statue déplacée.
export class Vie {
  private readonly volumes: number[] | null;
  private readonly redresse: { hauteur: number; cote: number };
  private readonly aplomb: number;

  constructor(
    private readonly deroule: Deroule,
    private readonly maniere: Maniere = MANIERE_D_ACHILLE,
  ) {
    const instants = Array.from(
      { length: POINTS_DU_CYCLE },
      (_, rang) => (rang * deroule.duree) / POINTS_DU_CYCLE,
    );
    const poses = instants.map((instant) => deroule.poseA(instant));
    const pentes = poses.map(inclinaison);
    const parTerre = poses.some(({ bassin }) => bassin[1] < ASSIS_AU_SOL);
    const libre = (valeurs: number[]) => etendue(valeurs) < TETE_FIGEE;
    this.aplomb = pentes.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    this.redresse = {
      hauteur:
        !parTerre && libre(poses.map(({ tete = 0 }) => tete)) && etendue(pentes) > BUSTE_QUI_BOUGE
          ? REDRESSEMENT_DU_REGARD.hauteur
          : 0,
      cote:
        libre(poses.map(({ regard = 0 }) => regard)) &&
        etendue(poses.map(orientation)) > BUSTE_QUI_TOURNE
          ? REDRESSEMENT_DU_REGARD.cote
          : 0,
    };
    this.volumes = this.respirerAvecLEffort(instants);
  }

  souffle(instant: number): number {
    if (!this.volumes) return Math.sin((TOUR * instant) / UN_SOUFFLE_AU_REPOS);
    const lieu = MathUtils.euclideanModulo(instant / this.deroule.duree, 1) * this.volumes.length;
    const rang = Math.floor(lieu);
    const [a, b] = [rang, rang + 1].map((point) => this.volumes![point % this.volumes!.length]);
    return MathUtils.lerp(a, b, lieu - rang);
  }

  poseA(instant: number): Pose {
    const pose = this.deroule.poseA(instant);
    if (this.deroule.momentA(instant).voile) return pose;
    const souffle = this.souffle(instant);
    const { deCote, devant } = this.balancer(pose, instant);
    const [x, y, z] = pose.bassin;
    return this.marquerLesHanches({
      ...pose,
      ...this.onduler(pose, instant, souffle),
      bassin: [x + deCote, y, z + devant],
      haussement: (pose.haussement ?? 0) + 0.9 * souffle,
      ...this.porterLaTete(pose, instant, souffle),
      ...this.laisserTrainerLesBras(pose, instant),
    });
  }

  private respirerAvecLEffort(instants: number[]): number[] | null {
    const moments = instants.map((instant) => this.deroule.momentA(instant));
    const pas = this.deroule.duree / instants.length;
    const immobiles = moments.map(({ enPause, effort }) => enPause || !DEBIT[effort]);
    const debits = moments.map(({ effort }, rang) => (immobiles[rang] ? 0 : DEBIT[effort]));
    const [inspire, expire] = [1, -1].map((sens) =>
      debits.reduce((somme, debit) => somme + Math.max(0, debit * sens), 0),
    );
    if (!inspire || !expire || plusLongueSuite(immobiles) * pas > TENUE_QUI_LAISSE_RESPIRER)
      return null;
    let volume = 0;
    const bruts = debits.map((debit) => (volume += debit > 0 ? debit / inspire : debit / expire));
    const [bas, haut] = [Math.min(...bruts), Math.max(...bruts)];
    const largeur = Math.ceil(LISSAGE_DU_SOUFFLE / pas);
    return lisserEnBoucle(
      bruts.map((brut) => (2 * (brut - bas)) / (haut - bas) - 1),
      largeur,
    );
  }

  private balancer(pose: Pose, instant: number): { deCote: number; devant: number } {
    if (!estPlante(pose)) return { deCote: 0, devant: 0 };
    return {
      deCote: BALANCEMENT.deCote * Math.sin(TOUR * 0.21 * instant + 0.6),
      devant:
        BALANCEMENT.devant *
        (0.7 * Math.sin(TOUR * 0.27 * instant) + 0.3 * Math.sin(TOUR * 0.61 * instant + 1.3)),
    };
  }

  // WHY: une colonne vivante ne se tient jamais raide. Elle se redresse un peu à chaque inspiration et
  // revient sans cesse chercher son équilibre, d'un degré à peine, à gauche puis à droite. Couché ou
  // penché sous une charge, le tronc est bloqué exprès : il ne bouge plus.
  private onduler(
    pose: Pose,
    instant: number,
    souffle: number,
  ): Partial<Pick<Pose, 'dos' | 'flanc' | 'torsion'>> {
    if (Math.abs(inclinaison(pose)) > BUSTE_COUCHE) return {};
    const debout = estPlante(pose) ? 1 : 0;
    return {
      dos: (pose.dos ?? 0) - ONDULATION.souffle * souffle,
      flanc: (pose.flanc ?? 0) + debout * ONDULATION.flanc * Math.sin(TOUR * 0.21 * instant),
      torsion: (pose.torsion ?? 0) + debout * ONDULATION.torsion * Math.sin(TOUR * 0.13 * instant),
    };
  }

  private porterLaTete(
    pose: Pose,
    instant: number,
    souffle: number,
  ): Pick<Pose, 'tete' | 'regard'> {
    const veille = this.passe(instant, RETARD_DE_LA_TETE);
    const traine = (angle: (pose: Pose) => number) =>
      veille ? -PART_DU_RETARD * (angle(pose) - angle(veille)) : 0;
    const borner = (angle: number, borne: number) => MathUtils.clamp(angle, -borne, borne);
    const { hauteur, cote } = this.redresse;
    const { borne } = REDRESSEMENT_DU_REGARD;
    return {
      tete:
        (pose.tete ?? 0) +
        borner(-hauteur * (inclinaison(pose) - this.aplomb), borne) +
        borner(traine(inclinaison), 5) -
        0.5 * souffle,
      regard:
        (pose.regard ?? 0) +
        borner(-cote * orientation(pose), borne) +
        borner(traine(orientation), 6),
    };
  }

  // WHY: un bras libre est entraîné par l'épaule, il ne la devance pas. Le décaler de trois images suffit
  // pour qu'il suive et finisse sa course après le corps. Dans un saut, c'est lui qui mène.
  private laisserTrainerLesBras(
    pose: Pose,
    instant: number,
  ): Partial<Pick<Pose, 'bras' | 'brasDroit'>> {
    const veille = this.deroule.decolle ? null : this.passe(instant, RETARD_DES_BRAS_LIBRES);
    if (!veille) return {};
    const suivre = (bras: Bras, avant: Bras) => (estLibre(bras) && estLibre(avant) ? avant : bras);
    return {
      bras: suivre(pose.bras, veille.bras),
      ...(pose.brasDroit && {
        brasDroit: suivre(pose.brasDroit, veille.brasDroit ?? veille.bras),
      }),
    };
  }

  // WHY: à foulée égale, le bassin des femmes tourne et bascule davantage, en marchant comme en courant.
  // Les épaules et la tête rattrapent la différence, sinon tout le buste se dandinerait.
  private marquerLesHanches(pose: Pose): Pose {
    const { hanches } = this.maniere;
    if (hanches === 1 || !this.deroule.alterne) return pose;
    const [roulis, lacet] = [pose.roulis ?? 0, pose.lacet ?? 0].map(
      (angle) => angle * (hanches - 1),
    );
    return {
      ...pose,
      roulis: (pose.roulis ?? 0) + roulis,
      lacet: (pose.lacet ?? 0) + lacet,
      flanc: (pose.flanc ?? 0) - roulis,
      torsion: (pose.torsion ?? 0) - lacet,
    };
  }

  private passe(instant: number, retard: number): Pose | null {
    const avant = instant - retard;
    return this.deroule.momentA(avant).voile ? null : this.deroule.poseA(avant);
  }
}

function plusLongueSuite(immobiles: boolean[]): number {
  let [suite, longue] = [0, 0];
  for (const immobile of [...immobiles, ...immobiles]) {
    suite = immobile ? suite + 1 : 0;
    longue = Math.max(longue, suite);
  }
  return Math.min(longue, immobiles.length);
}

function lisserEnBoucle(valeurs: number[], largeur: number): number[] {
  const total = 2 * largeur + 1;
  return valeurs.map((_, rang) => {
    const voisines = Array.from(
      { length: total },
      (_vide, pas) => valeurs[(rang + pas - largeur + total * valeurs.length) % valeurs.length],
    );
    return voisines.reduce((somme, valeur) => somme + valeur, 0) / total;
  });
}
