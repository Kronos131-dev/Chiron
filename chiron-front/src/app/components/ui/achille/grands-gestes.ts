import { MathUtils, Vector3 } from 'three';

import { Cle, Geste, Passage } from './geste';
import { Bras, Cote, CorpsPose, Pose, Squelette, Triplet, interpoler } from './pose';
import { BrasEnDirections, tourDuBras, tournerLeBras } from './tour-du-bras';

const GRAND_ANGLE = 95;
const TRES_GRAND_ANGLE = 140;
const PAR_DEVANT = 0.6;

type Segment = 'bras' | 'avant';
type Membre = 'bras' | 'brasDroit';
const SEGMENTS: Segment[] = ['bras', 'avant'];
const MEMBRES: Membre[] = ['bras', 'brasDroit'];

const directionDe = (pose: Pose, membre: Membre, segment: Segment): Vector3 | undefined => {
  const axe = (pose[membre] as Partial<Record<Segment, Triplet>> | undefined)?.[segment];
  return axe && new Vector3(...axe).normalize();
};

interface Articulee {
  part: number;
  pose: Pose;
  posee: CorpsPose;
}

// WHY: une main va tout droit d'un point à l'autre. Du sol au ciel, tout droit, c'est à travers l'épaule :
// elle en fait donc le tour, comme le bras qui la porte. Une main qui ne bouge pas tient une barre fixe,
// et c'est le corps qui tourne autour d'elle : on n'y touche pas.
const mainDepuisLEpaule = ({ pose, posee }: Articulee, membre: Membre): Vector3 | undefined => {
  if (!(pose[membre] as Bras | undefined)?.main) return undefined;
  const cote = membre === 'bras' ? 'G' : 'D';
  const versLeBuste = posee.os.get('thorax')!.rotation.clone().invert();
  const epaule = posee.os.get(`brasHaut${cote}`)!.position;
  return posee.mains[cote].poignet.clone().sub(epaule).applyQuaternion(versLeBuste);
};

const TRAJET_D_UNE_MAIN = 0.25;
const ecrituresDe = ({ pose }: Articulee, membre: Membre): string => {
  const { avecLeBuste, avecLaTete, auPoignet } = pose[membre] as Bras;
  return [avecLeBuste, avecLaTete, auPoignet].map(Boolean).join();
};
const contourne = (a: Articulee, b: Articulee, membre: Membre): Vector3[] | undefined => {
  const [de, vers] = [a, b].map((jalon) => mainDepuisLEpaule(jalon, membre));
  if (!de || !vers || ecrituresDe(a, membre) !== ecrituresDe(b, membre)) return undefined;
  const [depart, arrivee] = [a, b].map(({ pose }) => (pose[membre] as Bras).main!);
  const trajet = Math.hypot(...depart.map((axe, rang) => axe - arrivee[rang]));
  return trajet > TRAJET_D_UNE_MAIN ? [de, vers] : undefined;
};

const ouvertureDesMains = (a: Articulee, b: Articulee, membre: Membre): number => {
  const mains = contourne(a, b, membre);
  return mains ? MathUtils.radToDeg(mains[0].angleTo(mains[1])) : 0;
};

const parDevant = (de: Vector3, vers: Vector3): Vector3 => {
  const entre = de.clone().normalize().add(vers.clone().normalize());
  const detour = PAR_DEVANT * MathUtils.smoothstep(2 - entre.length(), 0.5, 2);
  return entre.setZ(entre.z + detour).normalize();
};

const mainAMiChemin = (a: Articulee, b: Articulee, membre: Membre): Partial<Bras> => {
  const mains = contourne(a, b, membre);
  if (!mains || mains[0].angleTo(mains[1]) < MathUtils.degToRad(GRAND_ANGLE)) return {};
  const [de, vers] = mains;
  const droit = de.clone().add(vers).multiplyScalar(0.5);
  const tour = parDevant(de, vers).multiplyScalar((de.length() + vers.length()) / 2);
  const ecart = tour.sub(droit);
  const signe = membre === 'bras' ? 1 : -1;
  const { avecLeBuste, main: depart } = a.pose[membre] as Bras;
  const { main: arrivee } = b.pose[membre] as Bras;
  if (!avecLeBuste) {
    const [avant, apres] = [a, b].map(({ posee }) => posee.os.get('thorax')!.rotation);
    ecart.applyQuaternion(avant.clone().slerp(apres, 0.5));
  }
  const pas = [ecart.x * signe, ecart.y, ecart.z];
  return {
    main: depart!.map((axe, rang) => (axe + arrivee![rang]) / 2 + pas[rang]) as Triplet,
  };
};

const ouvertureDe = (a: Articulee, b: Articulee): number =>
  Math.max(
    ouvertureDesMains(a, b, 'bras'),
    ouvertureDesMains(a, b, 'brasDroit'),
    ...MEMBRES.flatMap((membre) =>
      SEGMENTS.map((segment) => {
        const [de, vers] = [a, b].map(({ pose }) => directionDe(pose, membre, segment));
        return de && vers ? MathUtils.radToDeg(de.angleTo(vers)) : 0;
      }),
    ),
  );

const aMiChemin = (a: Articulee, b: Articulee): Pose => {
  const milieu = interpoler(a.pose, b.pose, 0.5);
  for (const membre of MEMBRES) {
    const tournes = SEGMENTS.flatMap((segment) => {
      const [de, vers] = [a, b].map(({ pose }) => directionDe(pose, membre, segment));
      if (!de || !vers) return [];
      const entre = de.clone().add(vers);
      const detour = PAR_DEVANT * MathUtils.smoothstep(2 - entre.length(), 0.5, 2);
      return [
        [
          segment,
          entre
            .setZ(entre.z + detour)
            .normalize()
            .toArray(),
        ],
      ];
    });
    if (tournes.length) {
      Object.assign(milieu, { [membre]: { ...milieu[membre], ...Object.fromEntries(tournes) } });
    }
  }
  return milieu;
};

const PAR_DERRIERE = 185;
const POINTS_DU_TOUR = 4;
const vuDuBuste = ({ pose, posee }: Articulee, membre: Membre): BrasEnDirections | undefined => {
  const { bras, avant, avecLeBuste } = (pose[membre] ?? {}) as Bras;
  if (!bras || !avant || avecLeBuste) return bras && avant && { bras, avant };
  const signe = membre === 'bras' ? 1 : -1;
  const versLeBuste = posee.os.get('thorax')!.rotation.clone().invert();
  const tourner = ([x, y, z]: Triplet): Triplet => {
    const axe = new Vector3(x * signe, y, z).applyQuaternion(versLeBuste);
    return [axe.x * signe, axe.y, axe.z];
  };
  return { bras: tourner(bras), avant: tourner(avant) };
};

// WHY: de derrière le dos à au-dessus de la tête, le plus court passe derrière l'épaule, où aucun bras ne
// va. Il refait donc le tour par l'avant, coude et poignet compris.
const refaireLeTour = (a: Articulee, b: Articulee): Passage[] => {
  const passants = MEMBRES.flatMap((membre) => {
    const [de, vers] = [a, b].map((jalon) => vuDuBuste(jalon, membre));
    const parLAvant = de && vers && tourDuBras(de.bras!, vers.bras!) > PAR_DERRIERE;
    return parLAvant ? [{ membre, de, vers }] : [];
  });
  if (!passants.length) return [];
  return Array.from({ length: POINTS_DU_TOUR }, (_, rang) => {
    const part = (rang + 1) / (POINTS_DU_TOUR + 1);
    const pose = interpoler(a.pose, b.pose, part);
    for (const { membre, de, vers } of passants) {
      const tourne = { ...pose[membre], ...tournerLeBras(de, vers, part), avecLeBuste: true };
      Object.assign(pose, { [membre]: tourne });
    }
    return { part: MathUtils.lerp(a.part, b.part, part), pose };
  });
};

const coteDe = (membre: Membre): Cote => (membre === 'bras' ? 'G' : 'D');
const auPoignetDansLeBuste = ({ pose }: Articulee, membre: Membre): boolean => {
  const { main, avecLeBuste, auPoignet } = (pose[membre] ?? {}) as Bras;
  return !!main && !!avecLeBuste && !!auPoignet;
};
const osDuBras = ({ posee }: Articulee, membre: Membre): BrasEnDirections => {
  const cote = coteDe(membre);
  const signe = cote === 'G' ? 1 : -1;
  const versLeBuste = posee.os.get('thorax')!.rotation.clone().invert();
  const [epaule, coude, poignet] = [
    posee.os.get(`brasHaut${cote}`)!.position,
    posee.os.get(`avantHaut${cote}`)!.position,
    posee.mains[cote].poignet,
  ];
  const direction = (de: Vector3, vers: Vector3): Triplet => {
    const axe = vers.clone().sub(de).applyQuaternion(versLeBuste).normalize();
    return [axe.x * signe, axe.y, axe.z];
  };
  return { bras: direction(epaule, coude), avant: direction(coude, poignet) };
};

// WHY: une main libre qui va de la tempe à la cuisse ne suit pas une droite : l'épaule descend et le coude
// s'ouvre, ensemble. On mélange donc les angles du bras, et la main se retrouve où ils la mènent.
const parLesArticulations = (a: Articulee, b: Articulee, squelette: Squelette): Passage[] => {
  const passants = MEMBRES.flatMap((membre) => {
    if (![a, b].every((jalon) => auPoignetDansLeBuste(jalon, membre))) return [];
    const [de, vers] = [a, b].map((jalon) => osDuBras(jalon, membre));
    const angle = new Vector3(...de.bras!).angleTo(new Vector3(...vers.bras!));
    const large = Math.max(MathUtils.radToDeg(angle), ouvertureDesMains(a, b, membre));
    return large > GRAND_ANGLE ? [{ membre, de, vers }] : [];
  });
  if (!passants.length) return [];
  return Array.from({ length: POINTS_DU_TOUR }, (_, rang) => {
    const part = (rang + 1) / (POINTS_DU_TOUR + 1);
    const pose = interpoler(a.pose, b.pose, part);
    for (const { membre, de, vers } of passants) {
      const libre: Bras = {
        ...pose[membre],
        ...tournerLeBras(de, vers, part),
        main: undefined,
        coude: undefined,
        auPoignet: undefined,
        avecLeBuste: true,
      };
      const posee = squelette.poser({ ...pose, [membre]: libre });
      const ecrit = squelette.brasVuDuBuste(posee, libre, coteDe(membre));
      Object.assign(pose, { [membre]: { ...pose[membre], main: ecrit.main, coude: ecrit.coude } });
    }
    return { part: MathUtils.lerp(a.part, b.part, part), pose };
  });
};

const entre = (a: Articulee, b: Articulee, squelette: Squelette): Passage[] => {
  const articules = parLesArticulations(a, b, squelette);
  if (articules.length) return articules;
  const tour = refaireLeTour(a, b);
  if (tour.length) return tour;
  const ouverture = ouvertureDe(a, b);
  if (ouverture < GRAND_ANGLE) return [];
  const pose = aMiChemin(a, b);
  const milieu = { part: (a.part + b.part) / 2, pose, posee: squelette.poser(pose) };
  if (ouverture < TRES_GRAND_ANGLE) return [milieu];
  return [
    { part: (a.part + milieu.part) / 2, pose: aMiChemin(a, milieu) },
    milieu,
    { part: (milieu.part + b.part) / 2, pose: aMiChemin(milieu, b) },
  ];
};

// WHY: entre un bras jeté derrière et un bras levé au ciel, la ligne droite passe par l'épaule : le bras
// y disparaît et ressort de l'autre côté en une image. Un membre qui tourne de plus d'un quart de tour
// reçoit donc ses points de passage sur l'arc, devant le corps.
export const detaillerLesGrandsGestes = (geste: Geste, squelette: Squelette): Geste => ({
  ...geste,
  cles: geste.cles.map((cle, rang): Cle => {
    if (cle.coupe || geste.cles.length < 2) return cle;
    const veille = geste.cles[(rang + geste.cles.length - 1) % geste.cles.length];
    const jalons = [
      { part: 0, pose: veille.pose },
      ...(cle.par ?? []),
      { part: 1, pose: cle.pose },
    ].map((jalon) => ({ ...jalon, posee: squelette.poser(jalon.pose) }));
    const ajoutes = jalons.map((jalon, numero) =>
      numero ? entre(jalons[numero - 1], jalon, squelette) : [],
    );
    if (!ajoutes.some(({ length }) => length)) return cle;
    const par = jalons.flatMap((jalon, numero) => (numero ? [...ajoutes[numero], jalon] : []));
    return { ...cle, par: par.slice(0, -1).map(({ part, pose }) => ({ part, pose })) };
  }),
});
