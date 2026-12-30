import { MathUtils } from 'three';
import { Atelier } from '../../src/app/components/ui/achille/atelier';
import { Deroule } from '../../src/app/components/ui/achille/deroule';
import { Fonderie } from '../../src/app/components/ui/achille/fonderie';
import { MOUVEMENTS } from '../../src/app/components/ui/achille/mouvements';
import { demonstrationDe } from '../../src/app/shared/gestes';
import { ExerciceMontre, nomDeLaPose } from '../../src/app/shared/poses';
import { Statue, chaleursDeLExercice } from '../../src/app/shared/statue';

const VUES = [0, 90, 215];
const PHASES = 6;
const FINESSE = 1.5;
const FOND = '#2a2f3a';

const statue = new URLSearchParams(location.search).get('statue') as Statue;
const fonderie = await Fonderie.ouvrir(statue);
const atelier = new Atelier(fonderie);

function instants(deroule: Deroule): number[] {
  const { etapes, duree, origine } = deroule;
  if (PHASES % etapes.length) {
    return Array.from({ length: PHASES }, (_, rang) => (rang * duree) / PHASES);
  }
  const parEtape = PHASES / etapes.length;
  return etapes.flatMap((etape) =>
    Array.from(
      { length: parEtape },
      (_, rang) => origine + etape.debut + (etape.duree * rang) / parEtape,
    ),
  );
}

async function photographier(
  exercice: ExerciceMontre,
  cote: number,
  choisis?: number[],
  vues: number[] = VUES,
): Promise<string> {
  const { geste, charge } = demonstrationDe(exercice)!;
  const { rendu, toile } = fonderie;
  const deroule = new Deroule(MOUVEMENTS[geste]);
  const moments = choisis ?? instants(deroule);
  atelier.jouer(MOUVEMENTS[geste], charge);
  atelier.chauffer(chaleursDeLExercice(exercice));
  await atelier.compiler();
  rendu.setDrawingBufferSize(cote * FINESSE, cote * FINESSE, 1);
  atelier.orbite.ajuster(cote, cote, { haut: 0, bas: 0 });
  const planche = document.createElement('canvas');
  planche.width = cote * moments.length;
  planche.height = cote * vues.length;
  const pinceau = planche.getContext('2d')!;
  pinceau.fillStyle = FOND;
  pinceau.fillRect(0, 0, planche.width, planche.height);
  pinceau.imageSmoothingQuality = 'high';
  let instant = 0;
  moments.forEach((moment, colonne) => {
    atelier.avancer(moment - instant);
    instant = moment;
    vues.forEach((vue, ligne) => {
      atelier.orbite.viser(MathUtils.degToRad(vue));
      atelier.peindre();
      pinceau.drawImage(toile, colonne * cote, ligne * cote, cote, cote);
    });
  });
  pinceau.fillStyle = '#ffffff';
  pinceau.font = '16px sans-serif';
  pinceau.fillText(`${exercice.nomEn} · ${geste} · ${charge}`, 10, 20);
  moments.forEach((moment, colonne) =>
    pinceau.fillText(`${moment.toFixed(2)} s`, colonne * cote + 10, planche.height - 10),
  );
  return planche.toDataURL('image/webp', 0.85);
}

Object.assign(window, { nomDeLaPose, photographier });
