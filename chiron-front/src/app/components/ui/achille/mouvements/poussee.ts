import { differer } from '../differe';
import { Cle, Decor, Geste, SurLaStatue } from '../geste';
import { TETE_D_HALTERE } from '../accessoires';
import { ReleveDeLEcarte, ecarter } from '../developper';
import { Bras, Pose, Triplet } from '../pose';
import {
  Repetition,
  BARRE_SUR_LES_CLAVICULES,
  EN_DEGRES,
  MILIEU_DU_PIED,
  equilibrer,
  melanger,
  repeter,
  resoudre,
  selon,
  surLeThorax,
  surLesPieds,
} from './appuis';
import {
  Dossier,
  AU_SOL,
  DECLINE,
  INCLINE_A_TRENTE,
  PETITS_DISQUES,
  PLAT,
  dessiner,
  enPoussant,
  installer,
  presser,
  sellerieDe,
  selonLeDeveloppe,
} from './bancs';
import {
  Arc,
  BRAS_AU_ZENITH,
  BRAS_JUSQU_A_LA_PAUME,
  PAUMES_FACE_A_FACE,
  POUCES_DEVANT,
  POIGNET_SOUS_LA_CHARGE,
  POUCES_EN_HAUT,
  PRONATION,
  VERROUILLE,
  coudeSous,
  enArc,
  flechir,
  hauteurBrasTendus,
  lEpaule,
  melangerLesAxes,
  plierLeCoude,
} from './membres';
import { debout, enPlanche, entre } from './postures';
import { selonLaPompe, selonLeDip } from './appuis-du-corps';
import {
  DIPS_POITRINE,
  DIPS_TRICEPS,
  POMPE_AU_SOL,
  POMPE_SUR_LES_GENOUX,
} from './releves-des-bras';
import { ADOSSE_A_QUINZE, selonLElevationDebout, selonLeDeveloppeAssis } from './leves';
import {
  DEVELOPPE_ASSIS,
  ECARTE_A_LA_MACHINE,
  ECARTE_A_LA_POULIE,
  ECARTE_AUX_HALTERES,
  ELEVATION_AUX_HALTERES,
  MACHINE_ASSISE,
} from './releves';

const EPAULE_AU_REPOS: Triplet = [0.263, 1.4287, -0.041];
const VERS_LE_HAUT: Triplet = [0, 1, 0];

export const DESCENDRE = { aller: 1.7, retour: 1.1, enBas: 0.3, enHaut: 0.15 };
export const POUSSER: Repetition = { aller: 1.2, retour: 1.7, enHaut: 0.35, enBas: 0.25 };
export const LEVER: Repetition = { aller: 1.15, retour: 1.8, enHaut: 0.25, enBas: 0.2 };
export const LEVER_LENTEMENT: Repetition = { aller: 2, retour: 2, enHaut: 0.5, enBas: 0.5 };
export const OUVRIR: Repetition = { aller: 1.2, retour: 1.9, enHaut: 0.4, enBas: 0.25 };

export const BANC_DECLINE: Decor[] = dessiner(DECLINE);
const AXE_DU_DEVELOPPE_ASSIS: Triplet = [0.6, 1.2, -0.72];
export const ASSISE_DROITE: Dossier = { penche: 12, pied: [0, 0.42, -0.13], longueur: 0.86 };

export const decline = (bras: Bras): Pose => ({ ...installer(DECLINE, { pont: 6 }), bras });

export const elever = (depart: Bras, arrivee: Bras): Geste['cles'] =>
  entre(debout({ bras: depart }), debout({ bras: arrivee }), { aller: 1.1, retour: 1.6 });

export const EN_FENTE_COURTE: Pick<Pose, 'jambe' | 'jambeDroite'> = {
  jambe: { pied: [0.12, 0, 0.2], genou: [0.1, 0, 1] },
  jambeDroite: { pied: [0.12, 0, -0.32], talon: 24, genou: [0.1, 0, 1] },
};

export const fendu = (penche: number, surcharge: Partial<Pose> = {}): Omit<Pose, 'bras'> => ({
  bassin: [0, 0.872, -0.03],
  penche,
  tete: -penche * 0.5,
  ...EN_FENTE_COURTE,
  ...surcharge,
});

export const appuiePoulie = (bras: Bras): Pose => ({ ...fendu(12), bras });

interface Etreinte {
  dossier?: Dossier;
  ouvert?: number;
  ferme?: number;
  flexion?: [number, number];
}

const FLEXION_DE_L_ECARTE: [number, number] = [32, 20];

export function etreindre({
  dossier = PLAT,
  ouvert = 92,
  ferme = 3,
  flexion = FLEXION_DE_L_ECARTE,
}: Etreinte = {}): Cle[] {
  const pose = installer(dossier, { pont: dossier === DECLINE ? 6 : 14 });
  return repeter(
    (part) => {
      const angle = (melanger(ouvert, ferme, part) * Math.PI) / 180;
      const plie = (melanger(...flexion, part) * Math.PI) / 180;
      return {
        ...pose,
        bras: {
          bras: [Math.sin(angle), Math.cos(angle), 0.1 * Math.sin(angle)],
          avant: [Math.sin(angle - plie), Math.cos(angle - plie), 0.06 * Math.sin(angle)],
          coude: [Math.cos(angle), -Math.sin(angle), 0],
          prise: [0.25, 0, -1],
        },
      };
    },
    { ...OUVRIR, retour: 2 },
  );
}

export const selonLEcarte =
  (releve: ReleveDeLEcarte, dossier: Dossier): SurLaStatue =>
  (squelette) => ({
    cles: repeter(ecarter(releve, sellerieDe(dossier), squelette), { ...OUVRIR, retour: 2 }),
  });

export const ecarte = (etreinte: Etreinte, reste: Partial<Geste> = {}): Geste => ({
  porte: 'mains',
  azimut: 42,
  decor: dessiner(etreinte.dossier ?? PLAT),
  cles: etreindre(etreinte),
  ...reste,
});

interface Croisement {
  penche: number;
  ouvert: Triplet;
  ferme: Triplet;
  prise: Triplet | number;
}

const COUDES_SOUPLES = 18;
export function croiser({ penche, ouvert, ferme, prise }: Croisement): Cle[] {
  const pose = fendu(penche);
  return repeter((part) => {
    const angle = (part * Math.PI) / 2;
    const vers = (rang: number) => ouvert[rang] * Math.cos(angle) + ferme[rang] * Math.sin(angle);
    const bras: Triplet = [vers(0), vers(1), vers(2)];
    const devant: Triplet = [-0.25 - 0.35 * part, bras[1] * 0.6, 1 - 0.3 * part];
    return {
      ...pose,
      omoplates: melanger(12, -8, part),
      bras: {
        bras,
        avant: flechir(bras, COUDES_SOUPLES, devant),
        coude: [0.4, -0.3, -1],
        ...(typeof prise === 'number' ? { pronation: prise } : { prise }),
      },
    };
  }, OUVRIR);
}

interface PousseeDevant {
  pose: Omit<Pose, 'bras'>;
  depart: Triplet;
  arrivee: Triplet;
  prise?: Triplet;
  tempo?: Repetition;
}

const OMOPLATES_CONTRE_LE_DOSSIER: [number, number] = [14, 8];
const EPAULES_LOIN_DES_OREILLES = -5;

export function pousserDevant({
  pose,
  depart,
  arrivee,
  prise = PRONATION,
  tempo = POUSSER,
}: PousseeDevant): Cle[] {
  return repeter((part) => {
    const main = melangerLesAxes(depart, arrivee, part);
    main[0] = melanger(depart[0], arrivee[0], part ** 3);
    const versLAvant: Triplet = [0, (arrivee[1] - depart[1]) * 0.6, 1];
    return {
      ...pose,
      omoplates: melanger(...OMOPLATES_CONTRE_LE_DOSSIER, part),
      haussement: EPAULES_LOIN_DES_OREILLES,
      bras: {
        main,
        coude: melangerLesAxes(coudeSous(main, EPAULE_AU_REPOS, versLAvant), [1, -0.6, 0], part),
        avecLeBuste: true,
        prise,
        poignet: POIGNET_SOUS_LA_CHARGE,
        ...(part === 1 && VERROUILLE),
      },
    };
  }, tempo);
}

const EPAULE_EN_BAS = 0.235;
export const PAUME_AU_DESSUS_DU_SOL = 0.045;

const distance = (a: Triplet, b: Triplet) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export const brasVerrouilles = (corps: (hauteur: number) => Omit<Pose, 'bras'>, main: Triplet) =>
  resoudre(
    (hauteur) => BRAS_JUSQU_A_LA_PAUME - distance(lEpaule(corps(hauteur)), main),
    main[1] + 0.3,
    main[1] + 0.62,
  );

interface Pompe {
  ecart?: number;
  mains?: number;
  pieds?: number;
  bas?: number;
  decor?: Decor[];
  corps?: (epaule: number) => Omit<Pose, 'bras'>;
}

// WHY: en bas, les mains sont à hauteur du bas des pectoraux et l'avant-bras est vertical. L'épaule
// passe donc devant les mains, de la même distance que le corps soit à plat, incliné ou décliné.
const EPAULE_DEVANT_LES_MAINS = 0.14;
export const MAINS_EN_Z = 0.47;
const MAINS_SERREES = 0.25;

export const corpsGaine = ({
  mains,
  pieds,
  ecart,
  bas,
}: Required<Omit<Pompe, 'decor' | 'corps'>>) => {
  const auPlusBas = lEpaule(enPlanche(mains + bas, { mains, pieds, ecart }))[2];
  const avance = MAINS_EN_Z + EPAULE_DEVANT_LES_MAINS - auPlusBas;
  return (epaule: number): Omit<Pose, 'bras'> => enPlanche(epaule, { mains, pieds, ecart, avance });
};

export function enPompe({
  ecart = 0.35,
  mains = 0,
  pieds = 0,
  bas = EPAULE_EN_BAS,
  corps = corpsGaine({ mains, pieds, ecart, bas }),
}: Omit<Pompe, 'decor'> = {}): (part: number) => Pose {
  const main: Triplet = [ecart, mains + PAUME_AU_DESSUS_DU_SOL, MAINS_EN_Z];
  const [omoplatesEnBas, omoplatesEnHaut] = [9, -10];
  const haut = brasVerrouilles(
    (hauteur) => ({ ...corps(hauteur), omoplates: omoplatesEnHaut }),
    main,
  );
  return (part) => {
    const pose = {
      ...corps(melanger(mains + bas, haut, part)),
      omoplates: selon(part, omoplatesEnBas, 4, -1, omoplatesEnHaut),
      tete: -14,
    };
    const coude = coudeSous(main, lEpaule(pose), [ecart < MAINS_SERREES ? -0.32 : 0.04, -1, 0]);
    return { ...pose, bras: { main, coude, paume: [0, 0, 1] } };
  };
}

export function pomper({ decor, ...pompe }: Pompe = {}): Geste {
  return {
    azimut: 62,
    ...(decor && { decor }),
    cles: repeter(enPompe(pompe), { ...POUSSER, aller: 1, retour: 1.6, enBas: 0.2 }),
  };
}

const POMPE = pomper();
export const [{ pose: POITRINE_AU_SOL }, { pose: EN_APPUI_BRAS_TENDUS }] = POMPE.cles;

const surLesGenoux = (epaule: number): Omit<Pose, 'bras'> => {
  const pente = Math.asin((epaule - 0.05) / 0.944);
  const [haut, long] = [Math.sin(pente), Math.cos(pente)];
  return {
    bassin: [0, 0.06 + 0.414 * haut, -0.28 + 0.414 * long],
    penche: 90 - (pente * 180) / Math.PI,
    tete: -14,
    jambe: { cuisse: [0.03, -haut, -long], tibia: [0, 0.4, -1], genou: [0, -1, 0.2] },
  };
};

// WHY: en pompe piquée le corps garde son angle de hanche et bascule autour des orteils. La tête
// descend devant les mains, jamais entre elles : c'est ce triangle qui charge l'épaule.
const enPique = (part: number): Pose => {
  const bascule = melanger(21, -10, part);
  const [y, z] = [0.92, 0.3];
  const angle = (bascule * Math.PI) / 180;
  const pieds: Triplet = [0.12, 0, -0.52];
  const pose = {
    bassin: [
      0,
      y * Math.cos(angle) - z * Math.sin(angle) - 0.03,
      pieds[2] + 0.14 + y * Math.sin(angle) + z * Math.cos(angle),
    ] as Triplet,
    penche: 140 + bascule * 0.3,
    tete: melanger(-22, -8, part),
    omoplates: melanger(6, -8, part),
    jambe: { pied: pieds, talon: 34 + bascule, genou: [0.1, 0, 1] as Triplet },
  };
  return {
    ...pose,
    bras: { main: [0.32, 0.045, 0.48], coude: [0.75, 0.25, -1], paume: [0, 0, 1] },
  };
};

export const enPoirier = (part: number): Pose => ({
  bassin: [0, melanger(0.905, 1.218, part), 0.02],
  penche: 178,
  tete: -26,
  haussement: melanger(0, 12, part),
  bras: { main: [0.31, 0.045, 0.1], coude: [0.8, 0.1, -0.75], paume: [0, 0, 1] },
  jambe: { cuisse: [0.03, 1, -0.03], tibia: [0, 1, -0.06], genou: [0, 0, 1], pointe: [0, 0.8, 1] },
});

export const surParalleles = (hauteur: number, buste: number): Pose => ({
  bassin: [0, hauteur, -0.06],
  penche: buste,
  tete: -buste / 2,
  bras: { main: [0.3, 1.18, 0.02], coude: [0.35, 0.3, -1], prise: [0, 0, 1] },
  jambe: { cuisse: [0.06, -1, 0.16], tibia: [0.02, -0.6, -0.8] },
});

const BARRES_PARALLELES = 1.18;
const AUX_BARRES: Repetition = { ...POUSSER, aller: 1.15, retour: 1.7 };
const DESCENDRE_ET_POUSSER: Repetition = { aller: 1.5, retour: 1.5, enHaut: 0.2, enBas: 0.1 };

export function plonger(buste: [number, number], coude: Triplet, fond = 0.2): Cle[] {
  return repeter((part) => {
    const penche = melanger(...buste, part);
    const main: Triplet = [0.31, BARRES_PARALLELES, 0.02];
    const haussement = selon(part, 6, 0, -4, -10);
    const vide = { bassin: [0, 0, 0] as Triplet, penche, haussement };
    const [, epauleY, epauleZ] = lEpaule(vide);
    const hauteurDEpaule = selon(part, fond, 0.36, 0.5, hauteurBrasTendus([0.26, 0, 0], 0.31, 0));
    const devant = selon(part, 0.15, 0.1, 0.05, 0.0);
    return {
      ...vide,
      bassin: [0, main[1] + hauteurDEpaule - epauleY, main[2] + devant - epauleZ],
      tete: -penche * 0.55,
      omoplates: melanger(10, -2, part),
      bras: { main, coude, prise: POUCES_DEVANT },
      jambe: { cuisse: [0.05, -1, 0.02], tibia: [0.0, -0.55, -0.85] },
    };
  }, AUX_BARRES);
}

export const REBORD: Decor = { type: 'banc', de: [-0.5, 0.4, -0.06], a: [0.5, 0.4, -0.06] };
const MAIN_SUR_LE_REBORD: Triplet = [0.27, 0.48, 0];
const assisDansLeVide = (hauteur: number, part: number): Omit<Pose, 'bras'> => ({
  bassin: [0, hauteur, melanger(0.21, 0.19, part)],
  penche: melanger(2, -4, part),
  haussement: melanger(8, -8, part),
  tete: 2,
  jambe: { pied: [0.12, 0, 0.9], talon: -20, genou: [0.05, 1, 0] },
});
const REBORD_BRAS_TENDUS = brasVerrouilles(
  (hauteur) => assisDansLeVide(hauteur - 0.5, 1),
  MAIN_SUR_LE_REBORD,
);
export const surLeRebord = (part: number): Pose => ({
  ...assisDansLeVide(melanger(0.25, REBORD_BRAS_TENDUS - 0.5, part), part),
  bras: { main: MAIN_SUR_LE_REBORD, coude: [0.18, 0.3, -1], paume: [0, -0.25, 1] },
});

const TETE_CONTOURNEE = [-6, -18, -14, 1, 4];

// WHY: au développé militaire c'est le corps qui s'écarte de la barre, pas l'inverse. Le buste et
// la tête reculent au passage du visage, puis repassent dessous ; la barre, elle, ne quitte pas
// l'aplomb du milieu du pied.
export const SUR_LES_PIEDS = (flexion: number, talon = 0) =>
  surLesPieds({
    tibia: flexion,
    cuisse: flexion * 0.92,
    ecart: 0.13,
    z: -0.02,
    ouverture: 10,
    talon,
  });

const PRISE_DU_MILITAIRE = 0.34;

export function barreAuxClavicules(appui: Pick<Pose, 'bassin' | 'jambe'>): Pose {
  const pose = equilibrer(
    { ...appui, dos: -8, tete: -2, bras: {} },
    BARRE_SUR_LES_CLAVICULES,
    MILIEU_DU_PIED,
  );
  const [y, z] = surLeThorax(pose, BARRE_SUR_LES_CLAVICULES);
  const main: Triplet = [PRISE_DU_MILITAIRE, y + 0.012, z];
  return {
    ...pose,
    bras: { main, coude: coudeSous(main, lEpaule(pose), [0.02, 1, -0.06]), prise: PRONATION },
  };
}

export function militaire(part: number): Pose {
  const depart = barreAuxClavicules({ ...SUR_LES_PIEDS(0), bassin: [0, 0.912, 0.035] });
  const [ecart, basY, z] = depart.bras.main!;
  const enHaut: Omit<Pose, 'bras'> = {
    ...SUR_LES_PIEDS(0),
    bassin: [0, 0.912, 0],
    dos: -3,
    penche: 3.5,
    haussement: 14,
  };
  const pose: Omit<Pose, 'bras'> = {
    ...enHaut,
    bassin: [0, 0.912, selon(part, 0.035, 0.04, 0.02, 0.005, 0)],
    dos: selon(part, -8, -10, -6, -3, -3),
    penche: selon(part, depart.penche!, depart.penche! - 1, 0, 3, 3.5),
    tete: selon(part, ...TETE_CONTOURNEE),
    haussement: selon(part, 0, 0, 2, 7, 14),
  };
  const hautY = hauteurBrasTendus(lEpaule(enHaut, BRAS_AU_ZENITH), ecart, z) + 0.004;
  const main: Triplet = [ecart, melanger(basY, hautY, part), z];
  return {
    ...pose,
    bras: {
      main,
      coude: melangerLesAxes(
        coudeSous(main, lEpaule(pose), [0.02, 1, -0.06]),
        [1, -0.1, 0.35],
        part ** 2,
      ),
      prise: PRONATION,
    },
  };
}

const FLEXION_DE_L_ELAN = 25;

export function elanDesJambes(): Cle[] {
  const pousse = militaire(0.4);
  const surLaPointe = SUR_LES_PIEDS(0, 14);
  return [
    {
      duree: 1.5,
      pause: 0.35,
      effort: 'excentrique',
      par: [0.25, 0.5, 0.75].map((part) => ({ part, pose: militaire(1 - part) })),
      pose: militaire(0),
    },
    { duree: 0.4, effort: 'passage', pose: barreAuxClavicules(SUR_LES_PIEDS(FLEXION_DE_L_ELAN)) },
    {
      duree: 0.95,
      pause: 0.4,
      effort: 'explosif',
      renfort: { QUADRICEPS: 0.9, FESSIERS: 0.7, MOLLETS: 0.5 },
      par: [
        { part: 0.3, pose: barreAuxClavicules(SUR_LES_PIEDS(6)) },
        {
          part: 0.56,
          pose: {
            ...pousse,
            jambe: surLaPointe.jambe,
            bassin: [0, surLaPointe.bassin[1], pousse.bassin[2]],
          },
        },
        { part: 0.79, pose: militaire(0.72) },
      ],
      pose: militaire(1),
    },
  ];
}

export interface Halteres {
  bas?: number;
  haut?: number;
  plan?: number;
  prises?: [Triplet, Triplet];
  ecartEnHaut?: number;
}

export const auDessusDesEpaules = (
  pose: Omit<Pose, 'bras'>,
  part: number,
  { bas = 52, plan = 62, prises = [PRONATION, PRONATION], ecartEnHaut = 0.2 }: Halteres = {},
): Bras => {
  const buste = (pose.penche ?? 0) + (pose.dos ?? 0);
  const [epauleX, epauleY, epauleZ] = lEpaule(pose);
  const coude = enArc({ elevation: bas, plan, buste }).bras!;
  const depart: Triplet = [
    epauleX + 0.254 * coude[0],
    epauleY + 0.254 * coude[1] + 0.3375,
    epauleZ + 0.254 * coude[2],
  ];
  const enHaut = lEpaule({ ...pose, haussement: 10 }, BRAS_AU_ZENITH);
  const hautZ = enHaut[2] + 0.015;
  const arrivee: Triplet = [
    ecartEnHaut,
    hauteurBrasTendus(enHaut, ecartEnHaut, hautZ) + 0.004,
    hautZ,
  ];
  const main = melangerLesAxes(depart, arrivee, part);
  main[0] = melanger(depart[0], arrivee[0], part ** 3);
  return {
    main,
    coude: melangerLesAxes(coudeSous(main, lEpaule(pose), VERS_LE_HAUT), [1, 0, 0.4], part ** 2),
    prise: melangerLesAxes(prises[0], prises[1], part),
    poignet: POIGNET_SOUS_LA_CHARGE,
  };
};

export const DERRIERE_LA_BARRE: Omit<Pose, 'bras'> = {
  bassin: [0, 0.91, -0.06],
  penche: 2,
  dos: -3,
  tete: -2,
  jambe: { pied: [0.13, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] },
};
export const DEBOUT_GAINE: Omit<Pose, 'bras'> = {
  bassin: [0, 0.912, 0.01],
  penche: -1,
  dos: -3,
  jambe: { pied: [0.13, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] },
};
export const ASSIS_ADOSSE: Omit<Pose, 'bras'> = installer(ASSISE_DROITE, {
  pont: 8,
  omoplates: 4,
});

export const developperAuDessus = (
  appui: Omit<Pose, 'bras'>,
  halteres: Halteres = {},
  tempo: Repetition = POUSSER,
): Cle[] =>
  repeter((part) => {
    const pose = { ...appui, haussement: selon(part, 0, 2, 10), omoplates: melanger(6, 0, part) };
    const bras = auDessusDesEpaules(pose, part, halteres);
    return { ...pose, bras: part === 1 ? { ...bras, ...VERROUILLE } : bras };
  }, tempo);

function barreAssise(verticale: boolean): Cle[] {
  const pose = installer(ASSISE_DROITE, { pont: 12, omoplates: 4 });
  const [basY, basZ] = surLeThorax(pose, [0.2, 0.15]);
  const enHaut = lEpaule({ ...pose, haussement: 12 }, BRAS_AU_ZENITH);
  const hautZ = verticale ? basZ : enHaut[2] + 0.03;
  const hautY = hauteurBrasTendus(enHaut, 0.38, hautZ) + 0.004;
  return repeter((part) => {
    const assise = { ...pose, tete: selon(part, -8, -16, -10, 0), haussement: 12 * part ** 2 };
    const main: Triplet = [
      0.38,
      melanger(basY, hautY, part),
      melanger(basZ, hautZ, selon(part, 0, 0, 0.15, 0.7, 1)),
    ];
    const dessous = coudeSous(main, lEpaule(assise), [0, 1, -0.04]);
    return {
      ...assise,
      bras: {
        main,
        coude: melangerLesAxes(dessous, [1, -0.1, 0.3], part ** 2),
        prise: PRONATION,
        poignet: POIGNET_SOUS_LA_CHARGE,
        ...(part === 1 && VERROUILLE),
      },
    };
  }, POUSSER);
}

export const lateralement = (
  appui: Omit<Pose, 'bras'>,
  arc: (part: number) => Arc,
  tempo: Repetition = LEVER,
): Cle[] =>
  repeter(
    (part) => ({
      ...appui,
      haussement: selon(part, -4, -4, 0),
      bras: enArc(arc(part)),
    }),
    tempo,
  );

export const PENCHE_VERS_L_AVANT: Omit<Pose, 'bras'> = {
  bassin: [0, 0.908, -0.03],
  penche: 7,
  tete: -5,
  jambe: { pied: [0.12, 0, -0.02], ouverture: 10, genou: [0.2, 0, 1] },
};

export const LATERALE = (part: number): Arc => ({
  elevation: melanger(9, 88, part),
  plan: 66,
  flexion: melanger(16, 14, part),
  pli: [0, 0.1, 1],
  prise: melangerLesAxes(POUCES_DEVANT, [-0.25, 0, 1], part),
});
export const FRONTALE = (part: number): Arc => ({
  elevation: melanger(20, 90, part),
  plan: 8,
  flexion: 8,
  pli: [0, 1, 0.6],
  prise: PRONATION,
});

const PRISE_DE_L_ELEVATION = 0.3;
const COUDES_DEVERROUILLES = 0.5895;
const leverLaBarre = (part: number): Pose => {
  const pose = { ...DERRIERE_LA_BARRE, haussement: selon(part, -4, -4, 0) };
  const [large, haut, devant] = lEpaule(pose);
  const rayon = Math.sqrt(COUDES_DEVERROUILLES ** 2 - (PRISE_DE_L_ELEVATION - large) ** 2);
  const angle = melanger(22, 90, part) / EN_DEGRES;
  return {
    ...pose,
    bras: {
      main: [
        PRISE_DE_L_ELEVATION,
        haut - rayon * Math.cos(angle),
        devant + rayon * Math.sin(angle),
      ],
      coude: [1, -Math.sin(angle), -Math.cos(angle)],
      prise: PRONATION,
    },
  };
};

const POULIES_BASSES: Triplet = [0.52, 0.1, -0.5];

export const POUSSEE = differer({
  developpeAuSol: () => ({
    porte: 'mains',
    azimut: 62,
    cles: enPoussant(
      presser({
        dossier: AU_SOL,
        pont: 6,
        ecart: 0.4,
        touche: [0.02, 0.2],
        descendu: -0.075,
      }),
      { enBas: 0.5 },
    ),
  }),
  developpeAuSolHalteres: () => ({
    porte: 'mains',
    azimut: 62,
    cles: enPoussant(
      presser({
        dossier: AU_SOL,
        pont: 6,
        ecart: [0.42, 0.24],
        touche: [0.02, 0.2],
        descendu: -0.075,
        priseEnBas: [-1, 0, 0.6],
      }),
      { enBas: 0.5 },
    ),
  }),
  developpeMachine: () => ({
    porte: 'mains',
    pivot: [0.58, 2.02, 0.1],
    leviers: { forme: 'sagittal', colonne: -0.62 },
    azimut: 58,
    decor: dessiner(ASSISE_DROITE),
    cles: pousserDevant({
      pose: ASSIS_ADOSSE,
      depart: [0.43, 1.28, 0.21],
      arrivee: [0.3, 1.3, 0.57],
    }),
    pourLaStatue: selonLeDeveloppe(MACHINE_ASSISE, ASSISE_DROITE, POUSSER),
  }),
  developpePoulie: () => ({
    porte: 'jointes',
    azimut: 50,
    ancre: [0.75, 1.25, -0.85],
    cles: pousserDevant({
      pose: fendu(10),
      depart: [0.42, 1.3, 0.17],
      arrivee: [0.17, 1.36, 0.545],
    }),
  }),
  developpePoulieAssis: () => ({
    porte: 'jointes',
    azimut: 50,
    ancre: [0.75, 1.2, -0.85],
    decor: dessiner(ASSISE_DROITE),
    cles: pousserDevant({
      pose: ASSIS_ADOSSE,
      depart: [0.42, 1.3, 0.19],
      arrivee: [0.18, 1.36, 0.545],
    }),
  }),
  pompe: () => ({
    ...POMPE,
    pourLaStatue: selonLaPompe(POMPE_AU_SOL, DESCENDRE_ET_POUSSER),
  }),
  pompeSerree: () => pomper({ ecart: 0.17, bas: 0.25 }),
  pompeLarge: () => pomper({ ecart: 0.48 }),
  pompeInclinee: () =>
    pomper({
      mains: 0.43,
      bas: 0.25,
      decor: [{ type: 'banc', de: [-0.55, 0.39, 0.5], a: [0.55, 0.39, 0.5] }],
    }),
  pompeDeclinee: () =>
    pomper({
      pieds: 0.43,
      decor: [{ type: 'banc', de: [-0.42, 0.39, -0.8], a: [0.42, 0.39, -0.8] }],
    }),
  pompeProfonde: () =>
    pomper({
      mains: 0.18,
      ecart: 0.37,
      bas: 0.13,
      decor: [-0.37, 0.37].map((x) => ({
        type: 'caisson',
        lieu: [x, 0.09, 0.46],
        taille: [0.24, 0.18, 0.34],
      })),
    }),
  pompeGenoux: () => ({
    ...pomper({ corps: surLesGenoux, bas: 0.24 }),
    pourLaStatue: selonLaPompe(POMPE_SUR_LES_GENOUX, DESCENDRE_ET_POUSSER),
  }),
  pompePique: () => ({ azimut: 66, cles: repeter(enPique, POUSSER) }),
  pompePoirier: () => ({
    azimut: 48,
    decor: [{ type: 'caisson', lieu: [0, 1.15, -0.2], taille: [1.2, 2.3, 0.08] }],
    cles: repeter(enPoirier, POUSSER),
  }),
  ecarteCouche: () =>
    ecarte(
      {},
      {
        ancre: [1.15, 0.2, -0.45],
        disques: TETE_D_HALTERE.rayon,
        pourLaStatue: selonLEcarte(ECARTE_AUX_HALTERES, PLAT),
      },
    ),
  ecarteIncline: () =>
    ecarte(
      { dossier: INCLINE_A_TRENTE },
      {
        ancre: [1.15, 0.15, -0.35],
        pourLaStatue: selonLEcarte(ECARTE_A_LA_POULIE, INCLINE_A_TRENTE),
      },
    ),
  ecarteDecline: () => ecarte({ dossier: DECLINE }),
  ecartePoulie: () => ({
    porte: 'jointes',
    azimut: 24,
    ancre: [1.05, 1.95, -0.2],
    cles: croiser({
      penche: 14,
      ouvert: [1, 0.05, 0.02],
      ferme: [0.02, -0.72, 0.8],
      prise: PAUMES_FACE_A_FACE,
    }),
  }),
  ecartePoulieBasse: () => ({
    porte: 'jointes',
    azimut: 24,
    ancre: [1.05, 0.14, -0.25],
    cles: croiser({
      penche: 6,
      ouvert: [0.72, -0.85, -0.12],
      ferme: [0.02, 0.12, 1],
      prise: 25,
    }),
  }),
  ecarteMachine: () => ({
    porte: 'mains',
    pivot: [0.3, 1.98, 0.02],
    leviers: { forme: 'potence', colonne: -0.62 },
    azimut: 32,
    decor: dessiner(ASSISE_DROITE),
    cles: repeter((part) => {
      const buste = ASSIS_ADOSSE.penche! + ASSIS_ADOSSE.dos!;
      return {
        ...ASSIS_ADOSSE,
        omoplates: melanger(12, -8, part),
        bras: enArc({
          elevation: 84,
          plan: melanger(97, 4, part),
          flexion: melanger(24, 26, part),
          pli: [-0.5 * part, 0, 1 - part * 0.9],
          prise: POUCES_EN_HAUT,
          buste,
        }),
      };
    }, OUVRIR),
    pourLaStatue: selonLEcarte(ECARTE_A_LA_MACHINE, ASSISE_DROITE),
  }),
  dips: () => ({
    azimut: 62,
    decor: [{ type: 'paralleles', hauteur: BARRES_PARALLELES, z: 0, ecart: 0.62 }],
    cles: plonger([36, 22], [0.75, 0.25, -1]),
    pourLaStatue: selonLeDip(DIPS_POITRINE, BARRES_PARALLELES, AUX_BARRES),
  }),
  dipsTriceps: () => ({
    azimut: 62,
    decor: [{ type: 'paralleles', hauteur: BARRES_PARALLELES, z: 0, ecart: 0.62 }],
    cles: plonger([18, 5], [0.12, 0.25, -1], 0.25),
    pourLaStatue: selonLeDip(DIPS_TRICEPS, BARRES_PARALLELES, AUX_BARRES),
  }),
  dipsAnneaux: () => ({
    porte: 'jointes',
    azimut: 55,
    ancre: [0.31, 2.6, 0.02],
    cles: plonger([24, 8], [0.3, 0.25, -1]),
  }),
  dipsBanc: () => ({
    azimut: 66,
    decor: [REBORD],
    cles: repeter(surLeRebord, { ...POUSSER, retour: 1.6 }),
  }),
  pullover: () => ({
    porte: 'jointes',
    azimut: 70,
    decor: dessiner(PLAT),
    cles: repeter(
      (part) => {
        const pose = installer(PLAT, { pont: melanger(20, 14, part) });
        const angle = (melanger(98, 2, part) * Math.PI) / 180;
        return {
          ...pose,
          bras: plierLeCoude(pose, {
            bras: [-0.12, Math.cos(angle), -Math.sin(angle)],
            flexion: 12,
            vers: [0, Math.sin(angle), Math.cos(angle)],
            ecart: 0.06,
            prise: [0, Math.sin(angle), Math.cos(angle)],
          }),
        };
      },
      { ...POUSSER, retour: 2 },
    ),
  }),
  developpeMilitaire: () => ({
    porte: 'mains',
    azimut: 52,
    disques: PETITS_DISQUES,
    cles: repeter(militaire, { ...POUSSER, paliers: 7 }),
  }),
  developpeMilitaireHalteres: () => ({
    porte: 'mains',
    sousLesPieds: true,
    ancre: POULIES_BASSES,
    azimut: 35,
    cles: developperAuDessus(DEBOUT_GAINE),
  }),
  developpeMilitaireNeutre: () => ({
    porte: 'mains',
    azimut: 40,
    cles: developperAuDessus(DEBOUT_GAINE, {
      plan: 30,
      bas: 46,
      prises: [PAUMES_FACE_A_FACE, PAUMES_FACE_A_FACE],
    }),
  }),
  developpeAssis: () => ({
    porte: 'mains',
    pivot: [0.52, 1.25, -0.75],
    ancre: POULIES_BASSES,
    azimut: 38,
    decor: dessiner(ASSISE_DROITE),
    cles: developperAuDessus(ASSIS_ADOSSE),
  }),
  developpeAssisMachine: () => ({
    porte: 'mains',
    pivot: AXE_DU_DEVELOPPE_ASSIS,
    leviers: { forme: 'sagittal', colonne: AXE_DU_DEVELOPPE_ASSIS[2] },
    azimut: 38,
    decor: dessiner(ADOSSE_A_QUINZE),
    cles: developperAuDessus(installer(ADOSSE_A_QUINZE, { pont: 8, omoplates: 4 }), {
      bas: 34,
      ecartEnHaut: 0.33,
    }),
    pourLaStatue: selonLeDeveloppeAssis(DEVELOPPE_ASSIS, AXE_DU_DEVELOPPE_ASSIS),
  }),
  developpeAssisBarre: () => ({
    porte: 'mains',
    azimut: 52,
    disques: PETITS_DISQUES,
    decor: dessiner(ASSISE_DROITE),
    cles: barreAssise(false),
  }),
  developpeAssisGuide: () => ({
    porte: 'mains',
    azimut: 52,
    disques: PETITS_DISQUES,
    decor: dessiner(ASSISE_DROITE),
    cles: barreAssise(true),
  }),
  pousseeDeJambes: () => ({
    porte: 'mains',
    azimut: 45,
    disques: PETITS_DISQUES,
    cles: elanDesJambes(),
  }),
  elevationLaterale: () => ({
    porte: 'mains',
    ancre: [0.13, 0.03, 0],
    azimut: 20,
    cles: lateralement(PENCHE_VERS_L_AVANT, LATERALE),
    pourLaStatue: selonLElevationDebout(ELEVATION_AUX_HALTERES, LEVER_LENTEMENT),
  }),
  elevationFrontaleHalteres: () => ({
    porte: 'mains',
    ancre: [0, 0.12, -0.75],
    azimut: 60,
    cles: lateralement(DERRIERE_LA_BARRE, (part) => ({
      ...FRONTALE(part),
      prise: melangerLesAxes([-0.6, 0, 0.6], PRONATION, part),
    })),
  }),
  elevationFrontale: () => ({
    porte: 'mains',
    ancre: [0, 0.12, -0.75],
    azimut: 60,
    disques: PETITS_DISQUES,
    cles: repeter(leverLaBarre, LEVER),
  }),
});
