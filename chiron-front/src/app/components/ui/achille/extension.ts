import { MathUtils, Vector3 } from 'three';
import { serreUnePrise, tientUneCharge } from './contact';
import { brasDe, COTES, ecrire, mesurer, Portee, rapprocher, remplacerLesBras } from './envergure';
import { hausser, pivoterSurLAppui } from './exigences';
import type { Geste } from './geste';
import type { CorpsPose, Pose, Squelette } from './pose';

const PLIE = 0.86;
const TENDU = 0.965;
const NEGLIGEABLE = 0.0005;
const PAR_TERRE = 0.35;
const EN_APPUI_SOUS_L_EPAULE = 0.25;
const PENCHE_EN_AVANT = 40;
const SUR_LA_POINTE = 45;
const REPRISES = 3;

type Etirement = number | null;

const suitLesMains = ({ porte, decor = [] }: Geste) =>
  !porte &&
  decor.some(
    (element) => element.type === 'epaulieres' || /"mains?[GD]?"/.test(JSON.stringify(element)),
  );

function etirements(pose: Pose, modele: Squelette): Etirement[] {
  const posee = modele.poser(pose);
  return COTES.map((cote) => {
    const portee = mesurer(modele, posee, brasDe(pose, cote), cote);
    return portee && Math.min(1, portee.distance / portee.permise);
  });
}

function manque({ distance, permise }: Portee, etirement: number): number {
  const part = MathUtils.smoothstep(etirement, PLIE, TENDU);
  return Math.max(0, (etirement * permise - distance) * part);
}

function tendreVersLaCharge(
  pose: Pose,
  posee: CorpsPose,
  voulus: Etirement[],
  auPlusBas: number,
  squelette: Squelette,
): Pose {
  return remplacerLesBras(pose, (bras, cote) => {
    const portee = mesurer(squelette, posee, bras, cote);
    const etirement = voulus[COTES.indexOf(cote)];
    if (!portee || etirement === null || !serreUnePrise(bras)) return bras;
    const ecart = manque(portee, etirement);
    if (ecart < NEGLIGEABLE) return bras;
    const lieu = rapprocher(portee, portee.distance + ecart);
    return ecrire(squelette, posee, bras, cote, lieu.setY(Math.max(lieu.y, auPlusBas)));
  });
}

const estEnPlanche = ({ penche = 0, jambe }: Pose) =>
  penche > PENCHE_EN_AVANT && (!jambe.pied || (jambe.talon ?? 0) > SUR_LA_POINTE);

function eloignerLeCorps(pose: Pose, voulus: Etirement[], squelette: Squelette): Pose {
  const posee = squelette.poser(pose);
  const ecarts = COTES.map((cote, rang) => {
    const portee = mesurer(squelette, posee, brasDe(pose, cote), cote);
    const etirement = voulus[rang];
    if (!portee || etirement === null) return 0;
    if (portee.epaule.y - portee.but.y < EN_APPUI_SOUS_L_EPAULE) return 0;
    return manque(portee, etirement);
  });
  const ecart = Math.max(...ecarts);
  if (ecart < NEGLIGEABLE) return pose;
  if (estEnPlanche(pose)) return pivoterSurLAppui({ pose, posee }, -ecart);
  if (brasDe(pose, 'G').fixe && pose.jambe.pied) return pose;
  return hausser({ pose, posee }, new Vector3(0, ecart, 0));
}

// WHY: les épaules d'Atalante sont sept centimètres plus bas que celles d'Achille. À la même hauteur de
// barre, ses coudes restent pliés là où un soulevé, un swing ou un développé les veut tendus. Le bras
// garde donc l'extension du modèle : la charge s'éloigne, et si elle est au sol, c'est le corps qui monte.
export function tendreCommeLeModele(
  poses: Pose[],
  ecrites: Pose[],
  geste: Geste,
  squelette: Squelette,
): Pose[] {
  const deplace =
    !!squelette.modele || !!geste.contact || geste.exigence?.type === 'barreAuxJambes';
  const modele = squelette.modele ?? squelette;
  const enAppui = poses.every(({ bras }) => bras.fixe);
  const charge = tientUneCharge(geste) || suitLesMains(geste);
  if (!deplace || (!charge && !enAppui)) return poses;
  const hauteurs = ecrites.flatMap(({ bras }) =>
    bras.main && !bras.avecLeBuste ? [bras.main[1]] : [],
  );
  const lePlusBas = Math.min(...hauteurs);
  const auPlusBas = lePlusBas < PAR_TERRE ? lePlusBas : -Infinity;
  return poses.map((pose, rang) => {
    const voulus = etirements(ecrites[rang], modele);
    let tendue = pose;
    for (let reprise = 0; reprise < REPRISES; reprise++) {
      if (charge) {
        const posee = squelette.poser(tendue);
        tendue = tendreVersLaCharge(tendue, posee, voulus, auPlusBas, squelette);
      }
      if (enAppui || auPlusBas > 0) tendue = eloignerLeCorps(tendue, voulus, squelette);
    }
    return tendue;
  });
}
