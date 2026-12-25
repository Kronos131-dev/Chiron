import { differer } from '../differe';
import { Cle } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, melanger, resoudre, selon } from './appuis';
import { Tronc, ajouter, etirer, longueur } from './etirements-communs';
import { lEpaule } from './membres';
import { debout, enPlanche, surLesOrteils } from './postures';
import { enMiroir } from './variantes';

const PAUME_AU_SOL = 0.045;
const BRAS_POSE = 0.509;
const mainAuSol = (x: number, z: number, y = PAUME_AU_SOL): Bras => ({
  main: [x, y, z],
  coude: [0.8, 0.2, -0.8],
  paume: [0, 0, 1],
});

// WHY: mains et pieds plantés, il ne reste qu'une inclinaison du buste qui laisse l'épaule à une
// longueur de bras de la main. La chercher évite un bras qui s'étire ou une paume qui décolle.
const buste = (appui: Tronc, main: Triplet, entre: [number, number]): Tronc => ({
  ...appui,
  penche: resoudre(
    (degres) => BRAS_POSE - longueur(ajouter(lEpaule({ ...appui, penche: degres }), main, -1)),
    ...entre,
  ),
});

const DE_CHAQUE_COTE_DU_PIED = { devant: 0.3, dedans: 0.06, z: 0.4 };
const tendreLaJambeAvant = (part: number): Pose => {
  const milieu: Triplet = [0.26, PAUME_AU_SOL, DE_CHAQUE_COTE_DU_PIED.z];
  const appui: Tronc = {
    bassin: [0, melanger(0.47, 0.72, part), melanger(0.0, -0.13, part)],
    dos: melanger(6, 14, part),
    tete: melanger(-16, -4, part),
    jambe: { pied: [0.13, 0, 0.4], ouverture: 4, genou: [0.08, 0.4, 1] },
    jambeDroite: { pied: [0.1, 0, -0.73], talon: melanger(60, 42, part), genou: [0.05, -0.4, 1] },
  };
  return {
    ...buste(appui, milieu, [140, 40]),
    bras: mainAuSol(DE_CHAQUE_COTE_DU_PIED.devant, DE_CHAQUE_COTE_DU_PIED.z),
    brasDroit: mainAuSol(DE_CHAQUE_COTE_DU_PIED.dedans, DE_CHAQUE_COTE_DU_PIED.z),
  };
};

const MAINS_DE_LA_PLANCHE = { x: 0.23, z: 0.48 };
const PLANCHE: Pose = {
  ...enPlanche(0.553, { ecart: MAINS_DE_LA_PLANCHE.x }),
  omoplates: -6,
};
const PIED_LEVE_VERS_LA_MAIN: Pose = {
  ...PLANCHE,
  bassin: [0, 0.52, -0.02],
  penche: 82,
  tete: -20,
  jambe: { pied: [0.3, 0.14, 0.1], talon: 16, genou: [0.7, 0.4, 0.8] },
  jambeDroite: PLANCHE.jambe,
};
const HANCHES_BASSES: Pose = {
  ...buste(
    {
      bassin: [0, 0.35, 0.03],
      dos: -12,
      tete: -30,
      omoplates: 6,
      jambe: { pied: [0.36, 0, 0.42], ouverture: 12, genou: [0.7, 0.7, 0.6] },
      jambeDroite: { ...PLANCHE.jambe, talon: 62 },
    },
    [MAINS_DE_LA_PLANCHE.x, PAUME_AU_SOL, MAINS_DE_LA_PLANCHE.z],
    [100, 40],
  ),
  bras: PLANCHE.bras,
};
const avancerUnPied: Cle[] = [
  {
    pose: HANCHES_BASSES,
    duree: 1.5,
    pause: 3,
    effort: 'etirement',
    par: [{ part: 0.45, pose: PIED_LEVE_VERS_LA_MAIN }],
  },
  {
    pose: PLANCHE,
    duree: 1.3,
    pause: 0.4,
    effort: 'relachement',
    par: [{ part: 0.55, pose: PIED_LEVE_VERS_LA_MAIN }],
  },
];

const ACCROUPI_ENTRE_LES_MAINS: Pose = {
  ...buste(
    {
      bassin: [0, 0.35, 0.02],
      dos: -8,
      tete: -34,
      omoplates: 4,
      jambe: { pied: [0.36, 0, 0.4], ouverture: 22, genou: [0.8, 0.6, 0.6] },
    },
    [MAINS_DE_LA_PLANCHE.x, PAUME_AU_SOL, MAINS_DE_LA_PLANCHE.z],
    [100, 40],
  ),
  bras: PLANCHE.bras,
};
const PIEDS_EN_VOL: Pose = {
  ...PLANCHE,
  bassin: [0, 0.6, -0.06],
  penche: 94,
  jambe: { pied: [0.28, 0.12, -0.16], talon: 40, genou: [0.6, 0, 1] },
};
const sauterVersLesMains: Cle[] = [
  {
    pose: ACCROUPI_ENTRE_LES_MAINS,
    duree: 0.45,
    pause: 0.7,
    effort: 'explosif',
    par: [{ part: 0.5, pose: PIEDS_EN_VOL }],
  },
  {
    pose: PLANCHE,
    duree: 0.45,
    pause: 0.35,
    effort: 'explosif',
    par: [{ part: 0.5, pose: PIEDS_EN_VOL }],
  },
];

const JAMBE = 0.818;
const DE_LA_HANCHE_A_L_EPAULE = 0.499;
const DEPART_DES_ORTEILS = -0.62;
const DE_LA_CHEVILLE_AUX_ORTEILS = 0.14;
const ECART = { repliee: 0.2, planche: 1.29 };

type Sagittal = readonly [y: number, z: number];
const surLesDeuxCercles = (
  [ay, az]: Sagittal,
  ra: number,
  [by, bz]: Sagittal,
  rb: number,
): Sagittal => {
  const [dy, dz] = [by - ay, bz - az];
  const corde = Math.hypot(dy, dz);
  const le = (ra ** 2 - rb ** 2 + corde ** 2) / (2 * corde);
  const large = Math.sqrt(Math.max(0, ra ** 2 - le ** 2));
  return [ay + (le * dy + large * dz) / corde, az + (le * dz - large * dy) / corde];
};

interface Appuis {
  mains: [gauche: number, droite: number];
  orteils: [gauche: number, droite: number];
  enLAir?: 'mainG' | 'mainD' | 'piedG' | 'piedD';
}

// WHY: jambes et bras tendus, le corps est un compas à quatre pointes. L'écart entre les mains et les
// pieds fixe la hauteur des hanches, puis celle des épaules : du pli complet jusqu'à la planche.
const enChenille = ({ mains, orteils, enLAir }: Appuis): Pose => {
  const arriere = Math.min(...orteils);
  const milieu = (mains[0] + mains[1]) / 2;
  const part = (milieu - arriere - ECART.repliee) / (ECART.planche - ECART.repliee);
  const talon = selon(part, 0, 0, 14, 42, 75);
  const { cheville } = surLesOrteils(arriere, talon);
  const main: Sagittal = [PAUME_AU_SOL, milieu];
  const hanche = surLesDeuxCercles(
    [cheville.y, cheville.z],
    JAMBE,
    main,
    selon(part, 0.9, 0.955, 0.985, 0.93, 0.725),
  );
  const epaule = surLesDeuxCercles(hanche, DE_LA_HANCHE_A_L_EPAULE, main, 0.5);
  const pied = (z: number, leve: boolean): Jambe => ({
    pied: [0.09, leve ? 0.05 : 0, z - DE_LA_CHEVILLE_AUX_ORTEILS],
    talon: talon + (leve ? 10 : 0),
    genou: [0, 0.3, 1],
  });
  return {
    bassin: [0, hanche[0] + 0.004, hanche[1]],
    penche: Math.atan2(epaule[1] - hanche[1], epaule[0] - hanche[0]) * EN_DEGRES,
    dos: selon(part, 16, 8, 0, 0, 0),
    tete: selon(part, 10, 6, 0, -10, -18),
    bras: mainAuSol(0.22, mains[0], enLAir === 'mainG' ? 0.1 : PAUME_AU_SOL),
    brasDroit: mainAuSol(0.22, mains[1], enLAir === 'mainD' ? 0.1 : PAUME_AU_SOL),
    jambe: pied(orteils[0], enLAir === 'piedG'),
    jambeDroite: pied(orteils[1], enLAir === 'piedD'),
  };
};

const enPas = (nombre: number, trajet: number): [number, number][] => {
  const apres = (pas: number) => Math.min(trajet, (pas * trajet) / (nombre - 1));
  return Array.from({ length: nombre + 1 }, (_, pas): [number, number] =>
    pas % 2 ? [apres(pas), apres(pas - 1)] : [apres(Math.max(0, pas - 1)), apres(pas)],
  );
};

const TRAJET = ECART.planche - ECART.repliee;
const moyenne = (a: [number, number], b: [number, number]): [number, number] => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
];
const marcher = (
  pas: [number, number][],
  appuis: (positions: [number, number]) => Pick<Appuis, 'mains' | 'orteils'>,
  membres: [Appuis['enLAir'], Appuis['enLAir']],
  duree: number,
): Cle[] =>
  pas.slice(1).map((positions, rang): Cle => {
    const entre = moyenne(pas[rang], positions);
    return {
      pose: enChenille(appuis(positions)),
      duree,
      effort: 'passage',
      par: [{ part: 0.5, pose: enChenille({ ...appuis(entre), enLAir: membres[rang % 2] }) }],
    };
  });

const versLAvant = (z: number, [a, b]: [number, number]): [number, number] => [z + a, z + b];
const PIEDS_AU_DEPART = versLAvant(DEPART_DES_ORTEILS, [0, 0]);
const MAINS_AU_BOUT = versLAvant(DEPART_DES_ORTEILS + ECART.planche, [0, 0]);
const deboutSur = (orteils: number): Pose => {
  const z = orteils - DE_LA_CHEVILLE_AUX_ORTEILS;
  return debout({
    bassin: [0, 0.914, z],
    tete: 0,
    jambe: { pied: [0.09, 0, z], genou: [0.05, 0, 1] },
  });
};
const deroulerLaChenille = (): Cle[] => {
  const mains = enPas(7, TRAJET);
  const pieds = enPas(9, TRAJET);
  const plie = (orteils: [number, number]) =>
    enChenille({ mains: versLAvant(Math.min(...orteils) + ECART.repliee, [0, 0]), orteils });
  const arrivee = versLAvant(DEPART_DES_ORTEILS + TRAJET, [0, 0]);
  const enDescendant = (orteils: number): Pose => {
    const { bassin, jambe } = deboutSur(orteils);
    return {
      bassin: [0, 0.9, bassin[2] - 0.09],
      penche: 62,
      dos: 26,
      tete: 14,
      jambe,
      bras: { bras: [0.06, -1, 0.1], avant: [0, -1, 0.16], paume: [0, -0.9, 0.5] },
    };
  };
  return [
    { pose: deboutSur(DEPART_DES_ORTEILS), duree: 0.3, coupe: true, pause: 0.5 },
    {
      pose: plie(PIEDS_AU_DEPART),
      duree: 1.6,
      pause: 0.3,
      effort: 'passage',
      par: [{ part: 0.55, pose: enDescendant(DEPART_DES_ORTEILS) }],
    },
    ...marcher(
      mains,
      (pas) => ({
        mains: versLAvant(DEPART_DES_ORTEILS + ECART.repliee, pas),
        orteils: PIEDS_AU_DEPART,
      }),
      ['mainG', 'mainD'],
      0.4,
    ),
    {
      pose: enChenille({ mains: MAINS_AU_BOUT, orteils: PIEDS_AU_DEPART }),
      duree: 1,
      effort: 'tenue',
      renfort: { ABDOMINAUX: 0.9, FESSIERS: 0.7 },
    },
    ...marcher(
      pieds,
      (pas) => ({ mains: MAINS_AU_BOUT, orteils: versLAvant(DEPART_DES_ORTEILS, pas) }),
      ['piedG', 'piedD'],
      0.36,
    ),
    {
      pose: deboutSur(arrivee[0]),
      duree: 1.8,
      pause: 0.6,
      effort: 'passage',
      par: [{ part: 0.45, pose: enDescendant(arrivee[0]) }],
    },
  ];
};

export const ETIREMENTS_EN_FENTE = differer({
  fenteDuCoureur: () => ({ azimut: 72, cles: etirer(tendreLaJambeAvant) }),
  fenteSpiderman: () => ({
    azimut: 60,
    cles: [
      ...avancerUnPied,
      ...avancerUnPied.map(
        ({ pose, par, ...cle }): Cle => ({
          ...cle,
          pose: enMiroir(pose),
          par: par?.map((passage) => ({ ...passage, pose: enMiroir(passage.pose) })),
        }),
      ),
    ],
  }),
  sautPiedsAuxMains: () => ({ azimut: 60, cles: sauterVersLesMains }),
  chenille: () => ({ azimut: 78, cles: deroulerLaChenille() }),
});
