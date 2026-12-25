import { differer } from '../differe';
import { Bras, Jambe, Pose, Triplet } from '../pose';
import { EPAULE, melanger, repeter, selon, surLeThorax } from './appuis';
import {
  EN_RYTHME,
  aDeuxMains,
  ajouter,
  contracterPuisCeder,
  dUnCoteALAutre,
  enElevation,
  epauleDe,
  etirer,
  genouDe,
  hancheDe,
  jambeJusqua,
  jambeLevee,
  plante,
  poserLaMain,
  sangleAuPied,
  surLaSangle,
} from './etirements-communs';
import { melangerLesAxes } from './membres';
import { GENOUX_PLIES, auSol, enroule } from './tronc';

const ALLONGEE: Jambe = {
  cuisse: [0.05, -0.07, 1],
  tibia: [0.03, -0.06, 1],
  genou: [0.05, 1, 0],
  pointe: [0.18, 1, 0.3],
};
const EN_CROIX: Bras = {
  bras: [1, -0.06, 0.06],
  avant: [1, -0.03, 0.04],
  coude: [0, -1, 0],
  tendue: true,
  prise: [0, 0.2, -1],
};
const sansBras = (reste: Partial<Pose>): Omit<Pose, 'bras'> => {
  const { bras: _, ...pose } = auSol(reste);
  return pose;
};

const COUDES_AU_SOL: Omit<Bras, 'main'> = { coude: [1, -0.7, 0.2], prise: [0, 1, 0.3] };
const leverALaSangle = (part: number): Pose => {
  const pose = sansBras({ jambe: jambeLevee(melanger(38, 83, part)), jambeDroite: ALLONGEE });
  const epaule = epauleDe(pose);
  const main = surLaSangle(plante(hancheDe(pose), pose.jambe), [0, epaule[1], epaule[2]]);
  return { ...pose, ...aDeuxMains(pose, main, 0.05, COUDES_AU_SOL) };
};

const AUTOUR_DE_LA_CUISSE = (cuisse: Triplet): Omit<Bras, 'main'> => ({
  coude: [1, -0.5, 0.1],
  paume: [-0.75, -0.15, 0.6],
  pouce: cuisse,
});
const tenirLaCuisse = (
  pose: Omit<Pose, 'bras'>,
  cuisse: Triplet,
  { hanche = hancheDe(pose), haut = 0.27, ecart = 0.095 } = {},
): Pose => ({
  ...pose,
  ...aDeuxMains(pose, ajouter(hanche, cuisse, haut), ecart, AUTOUR_DE_LA_CUISSE(cuisse)),
});

const tendreLeGenou =
  (cuisse: number, pli: [number, number], jambeDroite: Jambe) => (part: number) =>
    tenirLaCuisse(
      sansBras({ omoplates: -14, jambe: jambeLevee(cuisse, melanger(...pli, part)), jambeDroite }),
      enElevation(cuisse),
    );

const jambeCedee =
  (de: number, a: number) =>
  (part: number): Pose =>
    auSol({ jambe: jambeLevee(melanger(de, a, part)), jambeDroite: ALLONGEE });

const versLeCote = (part: number): Pose => {
  const vers = melangerLesAxes([0.04, 1, 0.16], [0.82, 0.5, 0.34], part);
  const pose = sansBras({
    jambe: {
      cuisse: vers,
      tibia: ajouter(vers, [0, -0.04, 0.02]),
      genou: melangerLesAxes([0, 0.1, -1], [0.1, 0.45, -1], part),
      pointe: melangerLesAxes([0, 0.2, -1], [0.3, 0.5, -0.85], part),
    },
    jambeDroite: ALLONGEE,
  });
  const main = surLaSangle(plante(hancheDe(pose), pose.jambe), epauleDe(pose), 0.6);
  return {
    ...pose,
    bras: poserLaMain(pose, main, { coude: [1, -0.8, -0.2], prise: [0, 1, 0] }),
    brasDroit: EN_CROIX,
  };
};

const parDessusLeCorps = (part: number): Pose => {
  const bascule = 34 * part;
  const vers = melangerLesAxes([0.02, 1, 0.16], [-0.72, 0.62, 0.3], part);
  const pose = sansBras({
    bassin: [0, melanger(0.125, 0.14, part), 0],
    roule: -bascule,
    torsion: bascule * 0.9,
    regard: 20 * part,
    jambe: {
      cuisse: vers,
      tibia: ajouter(vers, [0, -0.03, 0.03]),
      genou: melangerLesAxes([0, 0.1, -1], [-0.2, 0.3, -1], part),
      pointe: melangerLesAxes([0, 0.2, -1], [-0.3, 0.35, -0.95], part),
    },
    jambeDroite: ALLONGEE,
  });
  const main = surLaSangle(plante(hancheDe(pose), pose.jambe), epauleDe(pose, -1), 0.6);
  return {
    ...pose,
    bras: EN_CROIX,
    brasDroit: poserLaMain(pose, main, { coude: [1, -0.8, -0.1], prise: [0, 1, 0] }, -1),
  };
};

const ouvrirEnCiseaux = (part: number): Pose => {
  const ecart = Math.sin(melanger(16, 41, part) / (180 / Math.PI));
  const vers: Triplet = [ecart, Math.sqrt(1 - ecart ** 2), 0.05];
  return auSol({
    jambe: { cuisse: vers, tibia: vers, genou: [0.15, 0, -1], pointe: [0.35, 0.1, -1] },
  });
};

const PLANTES_JOINTES = (hanche: Triplet, cheville: Triplet, haut: number): Jambe =>
  jambeJusqua(hanche, cheville, [1, haut, 0.1], [0.12, 0.25, 1]);
const papillon = (part: number): Pose => {
  const pose = auSol();
  return {
    ...pose,
    jambe: PLANTES_JOINTES(hancheDe(pose), [0.086, 0.075, 0.34], melanger(1.1, 0.32, part)),
  };
};

const traverser = (part: number): Pose => {
  const leve = Math.sin(Math.PI * Math.min(1, part * 1.05));
  const vers: Triplet = [
    melanger(0.05, -1, part ** 1.2),
    -0.07 + 0.85 * leve + 0.02 * part,
    melanger(1, 0.42, part),
  ];
  const bascule = 58 * Math.max(0, part - 0.15) * 1.18;
  return auSol({
    bassin: [0, melanger(0.125, 0.15, part), 0],
    roule: -bascule,
    torsion: bascule * 0.86,
    regard: 24 * part,
    bras: EN_CROIX,
    jambe: {
      cuisse: vers,
      tibia: vers,
      genou: melangerLesAxes([0.05, 1, 0], [-0.3, 0.5, -0.9], part),
      pointe: melangerLesAxes([0.18, 1, 0.3], [-0.3, 0.35, -1], part),
    },
    jambeDroite: ALLONGEE,
  });
};
const chevilleSurLeGenou = (part: number): Pose => {
  const angle = melanger(74, 112, part);
  const cuisse = enElevation(angle, -0.02);
  const pose = sansBras({
    omoplates: -8,
    dos: melanger(-2, 4, part),
    jambeDroite: jambeLevee(angle, melanger(88, 96, part), 0.02),
    jambe: {},
  });
  const genou = genouDe(hancheDe(pose, -1), cuisse);
  const surLaCuisse: Triplet = [0, Math.cos(angle / 57.3), -Math.sin(angle / 57.3)];
  const cheville = ajouter(ajouter(genou, cuisse, -0.055), surLaCuisse, 0.115);
  cheville[0] -= 0.03;
  return tenirLaCuisse(
    {
      ...pose,
      jambe: jambeJusqua(
        hancheDe(pose),
        cheville,
        [1, 0.1, 0.3],
        ajouter(ajouter([0, 0, 0], cuisse, 1), surLaCuisse, 0.4),
      ),
    },
    cuisse,
    { hanche: hancheDe(pose, -1), haut: 0.2 },
  );
};

const tibiaEnTravers = (part: number): Pose => {
  const angle = melanger(84, 112, part);
  const cuisse = enElevation(angle, 0.34);
  return auSol({
    dos: melanger(-2, 3, part),
    jambe: {
      cuisse,
      tibia: [-1, melanger(0.12, 0.22, part), melanger(0.14, -0.1, part)],
      genou: [0.6, 0.6, -0.3],
      pointe: [-0.35, 0.7, 0.6],
    },
    jambeDroite: ALLONGEE,
  });
};

const genouEnTravers = (part: number, bascule = melanger(0, 52, part)): Omit<Pose, 'bras'> =>
  sansBras({
    bassin: [0, melanger(0.125, 0.15, part), 0],
    roule: -bascule,
    torsion: bascule * 0.88,
    regard: 42 * part,
    jambe: {
      cuisse: melangerLesAxes([0.02, 1, 0.08], [-0.98, -0.02, 0.1], part),
      tibia: melangerLesAxes([0, -0.25, 1], [0.12, -0.12, 1], part),
      genou: melangerLesAxes([0, 0.5, -0.4], [-0.6, 0.3, -0.7], part),
      pointe: melangerLesAxes([0, 0.7, 0.7], [-0.7, 0.05, 0.8], part),
    },
    jambeDroite: ALLONGEE,
  });
const guiderLeGenou = (part: number): Pose => {
  const pose = genouEnTravers(part);
  const surLaCuisse = ajouter(genouDe(hancheDe(pose), pose.jambe.cuisse!), [0.09, 0.09, -0.02]);
  const main = melangerLesAxes([-0.02, 0.36, -0.06], surLaCuisse, part);
  return {
    ...pose,
    bras: EN_CROIX,
    brasDroit: poserLaMain(
      pose,
      main,
      {
        coude: [1, 0.2, 0.1],
        paume: [melanger(-0.8, -0.2, part), melanger(0.3, -0.1, part), 1],
        pouce: [-1, 0.2, 0],
      },
      -1,
    ),
  };
};

const TIBIA_REPLIE = 118;
const unGenouALaPoitrine = (part: number): Pose => {
  const angle = melanger(82, 124, part);
  return tenirLaCuisse(
    sansBras({
      omoplates: -6,
      jambe: jambeLevee(angle, melanger(84, TIBIA_REPLIE, part)),
      jambeDroite: ALLONGEE,
    }),
    enElevation(angle),
  );
};
const deuxGenouxALaPoitrine = (part: number): Pose => {
  const angle = melanger(80, 126, part);
  const bassin: Triplet = [0, melanger(0.125, 0.145, part), melanger(0, -0.02, part)];
  const pose = sansBras({
    bassin,
    penche: melanger(-88, -103, part),
    dos: melanger(-2, 26, part),
    omoplates: -6,
    jambe: jambeLevee(angle, melanger(84, TIBIA_REPLIE, part), 0.03),
  });
  return {
    ...pose,
    bras: poserLaMain(pose, ajouter(hancheDe(pose), enElevation(angle, 0.55), 0.23), {
      ...AUTOUR_DE_LA_CUISSE(enElevation(angle)),
      coude: [1, -0.6, 0.2],
    }),
  };
};

const EPAULES_POSEES = surLeThorax(auSol(), EPAULE);
const deroulerJusquAuPont = (part: number): Pose => {
  const pose = auSol({
    bassin: [0, 0, 0],
    penche: selon(part, -88, -101, -106, -111, -115),
    dos: selon(part, -2, 14, 14, 8, 0),
    tete: selon(part, 0, 6, 12, 19, 25),
  });
  const [haut, devant] = surLeThorax(pose, EPAULE);
  return {
    ...pose,
    bassin: [
      0,
      EPAULES_POSEES[0] - haut + selon(part, 0, 0, 0.005, 0.014, 0.022),
      EPAULES_POSEES[1] - devant,
    ],
  };
};

const JAMBES_AU_PLAFOND = jambeLevee(88, 8);
const toucherLesOrteils = (part: number): Pose => {
  const vers: Triplet = [melanger(0.06, -0.12, part), 1, melanger(-0.12, 0.42, part)];
  return auSol({
    ...enroule(part, -72, 42),
    omoplates: melanger(0, -14, part),
    jambe: JAMBES_AU_PLAFOND,
    bras: { bras: vers, avant: vers, coude: [1, 0, 0.3], tendue: true, prise: [-0.4, 0, -1] },
  });
};

const BATTRE = { bas: 9, haut: 40 };
const battre = (part: number): Pose =>
  auSol({
    tete: 4,
    jambe: {
      ...jambeLevee(melanger(BATTRE.bas, BATTRE.haut, part), 5),
      pointe: enElevation(20, 0.05),
    },
    jambeDroite: {
      ...jambeLevee(melanger(BATTRE.haut, BATTRE.bas, part), 5),
      pointe: enElevation(20, 0.05),
    },
  });

export const ETIREMENTS_SUR_LE_DOS = differer({
  ischiosALaSangle: () => ({
    azimut: 74,
    decor: sangleAuPied('mainG', 'mainD'),
    cles: etirer(leverALaSangle),
  }),
  ischiosGenouTendu: () => ({
    azimut: 74,
    cles: etirer(tendreLeGenou(102, [92, 18], ALLONGEE), { aller: 1.8, enHaut: 1 }),
  }),
  ischiosUneJambePliee: () => ({
    azimut: 74,
    cles: etirer(tendreLeGenou(104, [62, 10], GENOUX_PLIES)),
  }),
  ischiosContracteRelache: () => ({
    azimut: 74,
    cles: contracterPuisCeder(jambeCedee(60, 86), { ISCHIO_JAMBIERS: 1, FESSIERS: 0.7 }),
  }),
  adducteursALaSangle: () => ({
    azimut: 28,
    decor: sangleAuPied('mainG'),
    cles: etirer(versLeCote),
  }),
  bandeletteALaSangle: () => ({
    azimut: -28,
    decor: sangleAuPied('mainD'),
    cles: etirer(parDessusLeCorps),
  }),
  adducteursContracteRelache: () => ({
    azimut: 118,
    cles: contracterPuisCeder(ouvrirEnCiseaux, { ADDUCTEURS: 1 }),
  }),
  papillonAllonge: () => ({ azimut: 112, cles: contracterPuisCeder(papillon, { ADDUCTEURS: 1 }) }),
  jambeALaMainOpposee: () => ({ azimut: 18, cles: dUnCoteALAutre(traverser) }),
  chevilleSurLeGenou: () => ({ azimut: 58, cles: etirer(chevilleSurLeGenou) }),
  tibiaEnTraversContracteRelache: () => ({
    azimut: 50,
    cles: contracterPuisCeder(tibiaEnTravers, { FESSIERS: 1 }),
  }),
  genouEnTravers: () => ({ azimut: -38, cles: etirer(guiderLeGenou) }),
  genouEnTraversContracteRelache: () => ({
    azimut: -38,
    cles: contracterPuisCeder(
      (part) => ({ ...genouEnTravers(melanger(0.55, 1, part)), bras: EN_CROIX }),
      { FESSIERS: 0.9, ABDUCTEURS: 0.9 },
    ),
  }),
  unGenouALaPoitrine: () => ({ azimut: 74, cles: etirer(unGenouALaPoitrine) }),
  deuxGenouxALaPoitrine: () => ({ azimut: 74, cles: etirer(deuxGenouxALaPoitrine) }),
  basculeJusquAuPont: () => ({
    azimut: 74,
    cles: repeter(deroulerJusquAuPont, {
      aller: 3,
      retour: 3,
      enHaut: 0.8,
      enBas: 0.4,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
      paliers: 9,
    }),
  }),
  toucherLesOrteils: () => ({
    azimut: 74,
    cles: repeter(toucherLesOrteils, {
      aller: 1.1,
      retour: 1.8,
      enHaut: 0.5,
      enBas: 0.1,
      effortAller: 'concentrique',
      effortRetour: 'excentrique',
    }),
  }),
  ciseauxAuSol: () => ({
    azimut: 74,
    cles: repeter(battre, { ...EN_RYTHME, aller: 0.7, retour: 0.7, enHaut: 0, enBas: 0 }),
  }),
});
