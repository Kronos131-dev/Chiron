import { differer } from '../differe';
import { Cle } from '../geste';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EN_DEGRES, melanger } from './appuis';
import {
  Tronc,
  aDeuxMains,
  ajouter,
  contracterPuisCeder,
  coudeAuPlafond,
  epauleDe,
  etirer,
  genouDe,
  hancheDe,
  jambeJusqua,
  normer,
  plante,
  poserLaMain,
  sangleAuPied,
  surLaSangle,
} from './etirements-communs';
import { melangerLesAxes, paumeAuSol } from './membres';
import { TABOURET, assis, chaise, mainsDerriereLaTete } from './postures';

const AU_SOL: Triplet = [0, 0.115, 0];
const CHEVILLE_AU_SOL = 0.0889;

const tendue = (ecart = 0.06, orteils = 1, versant = 0): Jambe => ({
  cuisse: [ecart, -0.015, 1],
  tibia: [ecart - 0.02, -0.05, 1],
  genou: [ecart * 0.4, 1, 0],
  pointe: melangerLesAxes([0.03, 0.6, 0.9], [0.03, 1, -0.16], orteils),
  versant,
});
const piedAPlat = (ecart: number, devant: number): Jambe => ({
  pied: [ecart, 0, devant],
  genou: [0.1, 1, 0.2],
});
const PIED_CONTRE_LA_CUISSE = jambeJusqua(
  hancheDe({ bassin: AU_SOL }),
  [0.03, 0.068, 0.37],
  [1, 0.12, 0.2],
  [-0.12, 0.1, 1],
);
const PLANTES_JOINTES = jambeJusqua(
  hancheDe({ bassin: AU_SOL }),
  [0.086, 0.075, 0.3],
  [1, 0.2, 0.1],
  [0.12, 0.2, 1],
);

const seDresserPuisSePencher = (
  part: number,
  [de, a]: [number, number],
  dos: number,
  jambes: Pick<Pose, 'jambe' | 'jambeDroite'>,
): Tronc => ({
  bassin: AU_SOL,
  penche: melanger(de, a, part),
  dos: melanger(-3, dos, part),
  tete: melanger(0, -6, part),
  ...jambes,
});
const LE_LONG_DU_TIBIA: Omit<Bras, 'main'> = {
  coude: [1, 0.15, -0.4],
  paume: [-0.25, -0.12, 1],
};
const glisserLesMains = (
  pose: Tronc,
  part: number,
  { x = 0.09, ecart = 0.075, de = 0.36, a = 0.8, haut = 0.19 } = {},
): Pose => ({
  ...pose,
  ...aDeuxMains(pose, [x, haut, melanger(de, a, part)], ecart, LE_LONG_DU_TIBIA),
});

const uneJambeTendue = (part: number): Pose =>
  glisserLesMains(
    seDresserPuisSePencher(part, [6, 50], 14, {
      jambe: tendue(),
      jambeDroite: PIED_CONTRE_LA_CUISSE,
    }),
    part,
  );
const deuxJambesTendues = (part: number): Pose => {
  const pose = seDresserPuisSePencher(part, [30, 56], 16, { jambe: tendue(0.02), jambeDroite: {} });
  return {
    ...pose,
    jambeDroite: pose.jambe,
    bras: poserLaMain(pose, [0.13, 0.2, melanger(0.6, 0.82, part)], LE_LONG_DU_TIBIA),
  };
};

const TIRER_LA_SANGLE: Omit<Bras, 'main'> = { coude: [0.9, -0.5, -0.8], prise: [0, 1, 0.3] };
const tenirLaSangleDuPied = (pose: Tronc, longueur: number, ecart = 0.055): Pose => {
  const [, haut, devant] = epauleDe(pose);
  const main = surLaSangle(
    plante(hancheDe(pose), pose.jambe),
    [0.06, haut - 0.12, devant],
    longueur,
  );
  return { ...pose, ...aDeuxMains(pose, main, ecart, TIRER_LA_SANGLE) };
};
const sePencherALaSangle = (part: number): Pose =>
  tenirLaSangleDuPied(
    seDresserPuisSePencher(part, [2, 34], 8, {
      jambe: tendue(0.05, part),
      jambeDroite: tendue(0.05, 0.75),
    }),
    0.42,
  );
const ramenerLesOrteils =
  (versant: number) =>
  (part: number): Pose =>
    tenirLaSangleDuPied(
      seDresserPuisSePencher(part, [8, 4], -4, {
        jambe: tendue(
          0.05,
          versant ? melanger(0.5, 0.75, part) : melanger(-0.1, 1.15, part),
          versant * part,
        ),
        jambeDroite: piedAPlat(0.15, 0.46),
      }),
      melanger(0.46, 0.42, part),
    );

const arrondirSousLesCuisses = (part: number): Pose => {
  const pose: Tronc = {
    bassin: AU_SOL,
    penche: melanger(26, 16, part),
    dos: melanger(18, 52, part),
    tete: melanger(0, 20, part),
    omoplates: melanger(-4, -20, part),
    jambe: { pied: [0.09, 0, 0.56], genou: [0, 1, 0.2] },
  };
  const sousLesCuisses = (sens: 1 | -1): Triplet => [
    -0.13 * sens,
    0.205 + 0.03 * sens,
    0.22 + 0.02 * sens,
  ];
  const croiser = { coude: [1, -0.5, 0] as Triplet, prise: [0, 1, 0.3] as Triplet };
  return {
    ...pose,
    bras: poserLaMain(pose, sousLesCuisses(1), croiser),
    brasDroit: poserLaMain(pose, sousLesCuisses(-1), croiser, -1),
  };
};

const JAMBES_EN_V: Jambe = {
  cuisse: [0.78, -0.015, 0.68],
  tibia: [0.76, -0.05, 0.68],
  genou: [0, 1, 0],
  pointe: [0.1, 1, 0.1],
};
const avancerLesMains = (part: number): Pose => {
  const pose = seDresserPuisSePencher(part, [6, 56], 12, { jambe: JAMBES_EN_V });
  return {
    ...pose,
    bras: poserLaMain(pose, [0.15, 0.045, melanger(0.36, 0.82, part)], {
      coude: [1, 0.3, -0.4],
      paume: [0, 0, 1],
    }),
  };
};

const enroulerVersLesPieds = (part: number): Pose => ({
  bassin: AU_SOL,
  penche: melanger(2, 26, part),
  dos: melanger(-4, 44, part),
  tete: melanger(0, 22, part),
  bras: mainsDerriereLaTete(melangerLesAxes([1, 0.1, 0.1], [0.75, 0, 1], part)),
  jambe: PLANTES_JOINTES,
});

const chevilleSurLaCuisse = (part: number): Pose => {
  const pose: Tronc = assis({
    penche: melanger(12, 40, part),
    dos: melanger(-4, 4, part),
    tete: melanger(0, -10, part),
    jambeDroite: { pied: [0.1, 0, 0.42], genou: [0, 1, 0.2] },
  });
  const hanche = hancheDe({ bassin: pose.bassin });
  const jambe = jambeJusqua(hanche, [-0.12, 0.6, 0.36], [1, 0.1, 0.2], [-0.35, 0.3, 1]);
  const genou = genouDe(hanche, jambe.cuisse!);
  return {
    ...pose,
    jambe,
    bras: poserLaMain(pose, ajouter(genou, [-0.04, 0.09, -0.02]), {
      coude: [1, 0.2, -0.5],
      paume: [0.1, -0.2, 1],
    }),
    brasDroit: poserLaMain(
      pose,
      [-0.13, 0.665, 0.34],
      { coude: [1, 0.2, -0.5], paume: [-0.7, -0.1, 0.8] },
      -1,
    ),
  };
};

const tournerVersLaJambeCroisee = (part: number): Pose => {
  const pose: Tronc = {
    bassin: AU_SOL,
    penche: 4,
    dos: -4,
    torsion: melanger(8, 44, part),
    regard: melanger(0, 38, part),
    jambe: jambeJusqua(
      hancheDe({ bassin: AU_SOL }),
      [-0.13, CHEVILLE_AU_SOL, 0.42],
      [0.25, 1, 0.1],
      [-0.15, 0, 1],
    ),
    jambeDroite: tendue(),
  };
  const genou = genouDe(hancheDe(pose), pose.jambe.cuisse!);
  return {
    ...pose,
    bras: poserLaMain(pose, [melanger(0.34, 0.24, part), 0.045, melanger(-0.16, -0.32, part)], {
      coude: [1, 0.2, -0.6],
      ...paumeAuSol([0.5, -1]),
    }),
    brasDroit: poserLaMain(
      pose,
      ajouter(genou, [0.085, melanger(0.04, -0.04, part), -0.03]),
      { coude: [0.6, -0.5, 1], paume: [-0.6, -0.6, -0.5], pouce: [0, 1, -0.3] },
      -1,
    ),
  };
};

const GENOUX_PLIES_ASSIS = piedAPlat(0.17, 0.5);
const MAIN_SUR_LE_GENOU: Bras = {
  main: [0.17, 0.44, 0.24],
  coude: [1, 0, -0.4],
  paume: [-0.1, -0.2, 1],
};
const ASSIS_FACE_AU_PARTENAIRE: Tronc = {
  bassin: AU_SOL,
  penche: 4,
  dos: -4,
  tete: 0,
  jambe: GENOUX_PLIES_ASSIS,
};
const contreLePartenaire =
  (de: [number, number], a: [number, number], flanc: number) =>
  (part: number): Pose => ({
    ...ASSIS_FACE_AU_PARTENAIRE,
    ...coudeAuPlafond(melanger(de[0], a[0], part), melanger(de[1], a[1], part)),
    flanc: flanc * part,
    haussement: melanger(4, 12, part),
    brasDroit: MAIN_SUR_LE_GENOU,
  });

const brasTendusVers =
  (de: Triplet, a: Triplet, prise: Triplet, omoplates: [number, number]) =>
  (part: number): Pose => {
    const vers = melangerLesAxes(de, a, part);
    return {
      ...ASSIS_FACE_AU_PARTENAIRE,
      omoplates: melanger(...omoplates, part),
      dos: melanger(-3, -9, part),
      bras: { bras: vers, avant: vers, coude: [0, -0.4, -1], tendue: true, prise },
    };
  };

const reculerLesCoudes = (part: number): Pose => ({
  ...ASSIS_FACE_AU_PARTENAIRE,
  dos: melanger(-3, -10, part),
  omoplates: melanger(4, 24, part),
  bras: mainsDerriereLaTete(melangerLesAxes([1, 0.05, 0.25], [1, 0.12, -0.5], part)),
});

const flancEnPapillon = (part: number): Pose => ({
  bassin: AU_SOL,
  penche: 2,
  dos: -4,
  flanc: melanger(9, 32, part),
  oreille: melanger(0, 8, part),
  jambe: PLANTES_JOINTES,
  bras: mainsDerriereLaTete(melangerLesAxes([1, 0.1, 0], [0.7, 1, 0], part)),
  brasDroit: {
    main: [melanger(0.36, 0.52, part), melanger(0.06, 0.045, part), 0.04],
    coude: [0.3, 0.3, -1],
    paume: [0.8, 0, 0.6],
  },
});

const PIEDS_SOUS_LES_GENOUX = piedAPlat(0.15, 0.42);
const sagementAssis = (reste: Partial<Pose>): Tronc =>
  assis({ penche: 2, dos: -3, jambe: PIEDS_SOUS_LES_GENOUX, ...reste });
const TENIR_L_ASSISE: Bras = {
  main: [0.235, 0.45, 0.04],
  coude: [0.6, 0.2, -1],
  prise: [0, 0, 1],
};

const ouvrirLaJambe = (part: number): Pose => {
  const vers = melangerLesAxes([0.05, -0.1, 1], [0.72, -0.1, 0.72], part);
  return {
    ...sagementAssis({ bassin: [0, 0.518, 0.06] }),
    bras: TENIR_L_ASSISE,
    jambe: {
      cuisse: vers,
      tibia: ajouter(vers, [0, -0.06, 0]),
      genou: [0, 1, 0],
      pointe: [0.05, 1, 0.05],
    },
    jambeDroite: piedAPlat(0.14, 0.46),
  };
};

const inclinerSurLaChaise = (part: number): Pose => ({
  ...sagementAssis({ flanc: melanger(-1, 27, part), oreille: melanger(0, 6, part) }),
  haussement: 4,
  bras: {
    bras: [0.12, 1, 0.04],
    avant: [-0.16, 1, 0.02],
    coude: [1, 0, 0.2],
    paume: [-0.3, 1, 0],
    pouce: [0, 0, -1],
    avecLeBuste: true,
  },
  brasDroit: TENIR_L_ASSISE,
});

const DOSSIER = { z: -0.29, haut: 0.66 };
const avancerLaPoitrine = (part: number): Pose => {
  const pose = sagementAssis({
    bassin: [0, 0.518, 0.12],
    penche: melanger(6, 20, part),
    dos: melanger(0, -20, part),
    tete: melanger(0, -6, part),
    omoplates: melanger(6, 24, part),
    haussement: -4,
  });
  return {
    ...pose,
    bras: poserLaMain(pose, [0.2, DOSSIER.haut, DOSSIER.z], {
      coude: [0.5, -0.2, -1],
      prise: [0, 1, 0],
    }),
  };
};

const torsionAssise = (torsion: number, reste: Partial<Pose> = {}): Pose => ({
  ...sagementAssis({ torsion, regard: torsion * 0.35 }),
  bras: mainsDerriereLaTete([1, 0.08, -0.05]),
  ...reste,
});
const coudeVersLeGenouOppose = torsionAssise(44, {
  penche: 36,
  dos: 30,
  tete: 14,
  bras: mainsDerriereLaTete([1, 0.05, 0.35]),
});
const TORSIONS: Cle[] = [
  ...[1, 2, 3].flatMap((): Cle[] => [
    { pose: torsionAssise(42), duree: 1.1, pause: 0.25, effort: 'passage' },
    { pose: torsionAssise(14), duree: 0.9, effort: 'passage' },
  ]),
  { pose: coudeVersLeGenouOppose, duree: 1.8, pause: 1.4, effort: 'etirement' },
  { pose: torsionAssise(0), duree: 1.6, pause: 0.4, effort: 'relachement' },
];

const descendreLeMenton = (part: number): Pose => ({
  ...sagementAssis({ tete: melanger(0, 46, part), dos: melanger(-3, 8, part) }),
  bras: mainsDerriereLaTete([0.7, melanger(0.1, -0.2, part), 1]),
});

const OREILLE_SUR_L_EPAULE = 36;
const pencherLOreille = (part: number): Pose => ({
  ...sagementAssis({ oreille: OREILLE_SUR_L_EPAULE * part }),
  bras: TENIR_L_ASSISE,
  brasDroit: {
    main: [0.1, 1.785, 0.01],
    coude: [1, 0.35, 0.2],
    avecLeBuste: true,
    avecLaTete: true,
    paume: [-1, -0.12, 0],
    pouce: [0, 0, -1],
  },
});

const BRAS_DEVANT = normer([-0.42, -0.08, 1]);
const EPAISSEUR_DES_MAINS = 0.036;
const plierLePoignet =
  (paumeVersLeHaut: boolean) =>
  (part: number): Pose => {
    const pose = sagementAssis({ omoplates: -6, torsion: 14, regard: -10 });
    const angle = melanger(12, 82, part) / EN_DEGRES;
    const doigts: Triplet = [0, -Math.sin(angle), Math.cos(angle)];
    const surLaMain: Triplet = [0, Math.cos(angle), Math.sin(angle)];
    const poignet = ajouter(epauleDe(pose), BRAS_DEVANT, 0.5);
    const autreMain = ajouter(
      ajouter(ajouter(poignet, doigts, 0.125), surLaMain, EPAISSEUR_DES_MAINS),
      [-0.085, 0, 0],
    );
    return {
      ...pose,
      bras: {
        bras: BRAS_DEVANT,
        avant: BRAS_DEVANT,
        coude: [0.3, -1, 0],
        paume: doigts,
        pouce: [paumeVersLeHaut ? 1 : -1, 0, 0],
      },
      brasDroit: poserLaMain(
        pose,
        autreMain,
        {
          coude: [1, -0.5, 0.1],
          paume: [-1, 0, 0],
          pouce: [0, Math.sin(angle), -Math.cos(angle)],
        },
        -1,
      ),
    };
  };

export const ETIREMENTS_ASSIS = differer({
  ischiosAssisUneJambe: () => ({ azimut: 66, cles: etirer(uneJambeTendue) }),
  ischiosAssisALaSangle: () => ({
    azimut: 66,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(sePencherALaSangle),
  }),
  ischiosAssisContracteRelache: () => ({
    azimut: 66,
    cles: contracterPuisCeder(deuxJambesTendues, { ISCHIO_JAMBIERS: 1, LOMBAIRES: 0.6 }),
  }),
  dosArrondiSousLesCuisses: () => ({ azimut: 62, cles: etirer(arrondirSousLesCuisses) }),
  ecartAssis: () => ({ azimut: 40, cles: etirer(avancerLesMains) }),
  papillonEnroule: () => ({ azimut: 44, cles: etirer(enroulerVersLesPieds, { enHaut: 1 }) }),
  fessierAssisContracteRelache: () => ({
    azimut: 44,
    decor: [TABOURET],
    cles: contracterPuisCeder(chevilleSurLaCuisse, { FESSIERS: 1, LOMBAIRES: 0.5 }),
  }),
  torsionJambeCroisee: () => ({ azimut: 34, cles: etirer(tournerVersLaJambeCroisee) }),
  molletALaServiette: () => ({
    azimut: 66,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(ramenerLesOrteils(0)),
  }),
  peroniersALaSangle: () => ({
    azimut: 34,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(ramenerLesOrteils(32)),
  }),
  tibialPosterieurALaSangle: () => ({
    azimut: 34,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(ramenerLesOrteils(-26)),
  }),
  dorsalContracteRelache: () => ({
    azimut: 40,
    cles: contracterPuisCeder(contreLePartenaire([146, 104], [176, 112], 14), { DOS: 1 }),
  }),
  tricepsContracteRelache: () => ({
    azimut: 62,
    cles: contracterPuisCeder(contreLePartenaire([168, 92], [174, 138], 3), { TRICEPS: 1 }),
  }),
  bicepsContracteRelache: () => ({
    azimut: 74,
    cles: contracterPuisCeder(
      brasTendusVers([0.2, -0.86, -0.6], [0.16, -0.36, -1], [0, 1, -0.4], [6, 16]),
      { BICEPS: 1, EPAULES: 0.6 },
    ),
  }),
  deltoidesContracteRelache: () => ({
    azimut: 34,
    cles: contracterPuisCeder(
      brasTendusVers([1, -0.02, 0.02], [0.86, -0.02, -0.56], [0, 0, 1], [2, 22]),
      { EPAULES: 1, PECTORAUX: 0.7 },
    ),
  }),
  pectorauxMainsDerriereLaTete: () => ({
    azimut: 34,
    cles: contracterPuisCeder(reculerLesCoudes, { PECTORAUX: 1 }),
  }),
  flancEnPapillon: () => ({ azimut: 14, cles: etirer(flancEnPapillon) }),
  jambeTendueSurChaise: () => ({
    azimut: 34,
    decor: chaise(0, -0.02),
    cles: etirer(ouvrirLaJambe, { enHaut: 1 }),
  }),
  flancSurChaise: () => ({
    azimut: 14,
    decor: chaise(0, -0.02),
    cles: etirer(inclinerSurLaChaise),
  }),
  poitrineAuDossier: () => ({
    azimut: 62,
    decor: chaise(0, DOSSIER.z + 0.2),
    cles: etirer(avancerLaPoitrine),
  }),
  torsionsSurChaise: () => ({ azimut: 28, decor: chaise(0, -0.02), cles: TORSIONS }),
  mentonPoitrine: () => ({ azimut: 62, decor: chaise(0, -0.02), cles: etirer(descendreLeMenton) }),
  oreilleEpaule: () => ({ azimut: 12, decor: chaise(0, -0.02), cles: etirer(pencherLOreille) }),
  poignetPaumeVersLeHaut: () => ({
    azimut: -30,
    decor: chaise(0, -0.02),
    cles: etirer(plierLePoignet(true)),
  }),
  poignetPaumeVersLeBas: () => ({
    azimut: -30,
    decor: chaise(0, -0.02),
    cles: etirer(plierLePoignet(false)),
  }),
});
