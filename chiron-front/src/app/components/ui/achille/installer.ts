import { MathUtils, Vector3 } from 'three';
import { centreDeMasse } from './a-la-barre';
import type { Bras, CorpsPose, Cote, Jambe, Squelette, Triplet } from './pose';
import { type Plan, TASSEMENT, toucher, versLeDessus } from './sellerie';
import { type Tronc, chercher, enPose, planterLesPieds } from './sur-le-banc';

export interface Installation {
  bassin: Triplet;
  jambe: Jambe;
  jambeDroite?: Jambe;
}

export type Installer = (tronc: Tronc, squelette: Squelette) => Installation;

const REPRISES = 5;
const HAUTEUR_DU_BASSIN = 0.15;
const CHEVILLE = 0.0735;
const MILIEU_DU_PIED = 0.06;
const PIED_VERS_L_EXTERIEUR = 10;
const BRAS_BALLANTS: Bras = { bras: [0, -1, 0], avant: [0, -1, 0] };
const HAUTEURS_DE_HANCHE: [number, number] = [0.7, 1.1];

const plusHaut = ([x, y, z]: Triplet, montee: number): Triplet => [x, y + montee, z];

const videSousLeBassin = (squelette: Squelette, posee: CorpsPose, assise: Plan) =>
  (toucher(squelette, posee, assise, 'bassin')?.ecart ?? 0) + TASSEMENT.bassin;

function poserSurLAssise(
  assise: Plan,
  planter: (tronc: Tronc) => Installation,
  tronc: Tronc,
  squelette: Squelette,
): Installation {
  const plan = versLeDessus(assise);
  let place = planter({ ...tronc, bassin: [0, plan.origine.y + HAUTEUR_DU_BASSIN, 0] });
  for (let reprise = 0; reprise < REPRISES; reprise++) {
    const posee = squelette.poser(enPose({ ...tronc, bassin: place.bassin }, place.jambe));
    const vide = videSousLeBassin(squelette, posee, plan);
    place = planter({ ...tronc, bassin: plusHaut(place.bassin, -vide) });
  }
  return place;
}

export const assisSur =
  (assise: Plan, appuis: { tibia: number; ecartDesPieds: number }): Installer =>
  (tronc, squelette) =>
    poserSurLAssise(
      assise,
      (assis) => ({ bassin: assis.bassin, jambe: planterLesPieds(appuis, assis, squelette) }),
      tronc,
      squelette,
    );

const flexionDuGenou = (posee: CorpsPose, cote: Cote = 'G'): number => {
  const genou = posee.os.get(`jambe${cote}`)!.position;
  const cuisse = genou.clone().sub(posee.os.get(`cuisseHaut${cote}`)!.position);
  return MathUtils.radToDeg(cuisse.angleTo(posee.chevilles[cote].clone().sub(genou)));
};

// WHY: au rowing assis, la plateforme ne bouge pas : c'est l'athlète qui s'assoit plus ou moins loin d'elle,
// jusqu'à ce que ses genoux soient un peu pliés.
export const assisFaceALaPlateforme =
  (assise: Plan, jambe: Jambe, genou: number, reculAuPlus: number): Installer =>
  (tronc, squelette) => {
    const sAsseoir = (assis: Tronc): Installation => {
      const a = (z: number): Triplet => [0, assis.bassin[1], z];
      const plier = (z: number) =>
        flexionDuGenou(squelette.poser(enPose({ ...assis, bassin: a(z) }, jambe))) - genou;
      return { bassin: a(chercher(plier, -reculAuPlus, 0)), jambe };
    };
    return poserSurLAssise(assise, sAsseoir, tronc, squelette);
  };

const jambesPliees = ({ tibia, genou, ecartDesPieds }: AppuisDebout, squelette: Squelette) => {
  const [versLeGenou, versLaHanche] = [tibia, tibia - genou].map((degres) => {
    const angle = MathUtils.degToRad(degres);
    return new Vector3(0, Math.cos(angle), Math.sin(angle));
  });
  const ecart = ecartDesPieds * squelette.auRepos('epaule', 'G').x;
  const hanche = new Vector3(0, CHEVILLE, 0)
    .addScaledVector(versLeGenou, squelette.longueur('genou', 'cheville'))
    .addScaledVector(versLaHanche, squelette.longueur('hanche', 'genou'));
  return { ecart, hanche };
};

interface AppuisDebout {
  tibia: number;
  genou: number;
  ecartDesPieds: number;
}

const surSesJambes = (
  appuis: AppuisDebout,
  tronc: Tronc,
  squelette: Squelette,
  hauteurDesPieds = 0,
): ((cheville: number) => Installation) => {
  const { ecart, hanche } = jambesPliees(appuis, squelette);
  const decalage = squelette
    .poser(enPose({ ...tronc, bassin: [0, 0, 0] }))
    .os.get('cuisseHautG')!
    .position.clone();
  return (cheville) => ({
    bassin: [0, hanche.y + hauteurDesPieds - decalage.y, hanche.z + cheville - decalage.z],
    jambe: {
      pied: [ecart, hauteurDesPieds, cheville],
      ouverture: PIED_VERS_L_EXTERIEUR,
      genou: [0.2, 0, 1],
    },
  });
};

export const deboutContreLeCoussin =
  (appuis: AppuisDebout, hauteurDesPieds: number, cheville: number): Installer =>
  (tronc, squelette) =>
    surSesJambes(appuis, tronc, squelette, hauteurDesPieds)(cheville);

// WHY: penché en avant, l'athlète tient debout parce que ses fessiers partent en arrière : son centre de
// masse reste au-dessus du milieu du pied. C'est ce qui place le bassin, et pas un réglage.
export const deboutPenche =
  (appuis: AppuisDebout): Installer =>
  (tronc, squelette) => {
    const enPlace = surSesJambes(appuis, tronc, squelette);
    const { bassin, jambe } = enPlace(0);
    const posee = squelette.poser({
      ...tronc,
      bassin,
      jambe,
      bras: BRAS_BALLANTS,
    });
    return enPlace(MILIEU_DU_PIED - centreDeMasse(posee).z);
  };

// WHY: un pied devant l'autre, les deux à plat, on ne recule pas quand le câble tire. Le bassin monte autant
// que la jambe la plus tendue le permet, et se place au-dessus du milieu des deux pieds.
export const unPiedDevantLAutre =
  ({
    entreLesPieds,
    genou,
    ecartDesPieds,
  }: Omit<AppuisDebout, 'tibia'> & { entreLesPieds: number }): Installer =>
  (tronc, squelette) => {
    const ecart = ecartDesPieds * squelette.auRepos('epaule', 'G').x;
    const [devant, derriere] = [1, -1].map(
      (cote): Jambe => ({
        pied: [ecart, 0, (cote * entreLesPieds) / 2],
        ouverture: PIED_VERS_L_EXTERIEUR,
        genou: [0.1, 0, 1],
      }),
    );
    const a = (hauteur: number, z: number) =>
      squelette.poser({
        ...tronc,
        bassin: [0, hauteur, z],
        jambe: devant,
        jambeDroite: derriere,
        bras: BRAS_BALLANTS,
      });
    let [hauteur, z] = [1, 0];
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      hauteur = chercher(
        (essai) => {
          const posee = a(essai, z);
          return genou - Math.min(flexionDuGenou(posee, 'G'), flexionDuGenou(posee, 'D'));
        },
        ...HAUTEURS_DE_HANCHE,
      );
      z += MILIEU_DU_PIED - centreDeMasse(a(hauteur, z)).z;
    }
    return { bassin: [0, hauteur, z], jambe: devant, jambeDroite: derriere };
  };
