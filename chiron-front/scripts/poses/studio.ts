import { Atelier } from '../../src/app/components/ui/achille/atelier';
import { Fonderie } from '../../src/app/components/ui/achille/fonderie';
import { MOUVEMENTS } from '../../src/app/components/ui/achille/mouvements';
import { demonstrationDe } from '../../src/app/shared/gestes';
import { ExerciceMontre, nomDeLaPose } from '../../src/app/shared/poses';
import { Statue, chaleursDeLExercice } from '../../src/app/shared/statue';

const FINESSE = 2;
const PALIERS_D_OPACITE = 15;

const statue = new URLSearchParams(location.search).get('statue') as Statue;
const fonderie = await Fonderie.ouvrir(statue);
const atelier = new Atelier(fonderie);

// WHY: le format webp garde l'opacité sans perte. Le dégradé de l'ombre au sol pèse alors autant que
// tout le reste de l'image ; ramené à quelques paliers, il s'efface du poids sans se voir.
function alleger(pinceau: CanvasRenderingContext2D, cote: number): void {
  const image = pinceau.getImageData(0, 0, cote, cote);
  const palier = 255 / PALIERS_D_OPACITE;
  for (let rang = 3; rang < image.data.length; rang += 4) {
    image.data[rang] = Math.round(Math.round(image.data[rang] / palier) * palier);
  }
  pinceau.putImageData(image, 0, 0);
}

async function photographier(
  exercice: ExerciceMontre,
  cote: number,
  qualite: number,
): Promise<string> {
  const { geste, charge } = demonstrationDe(exercice)!;
  const { rendu, toile } = fonderie;
  atelier.composerLaPhoto(MOUVEMENTS[geste], charge, chaleursDeLExercice(exercice), cote);
  await atelier.compiler();
  rendu.setDrawingBufferSize(cote * FINESSE, cote * FINESSE, 1);
  atelier.peindre();
  const photo = document.createElement('canvas');
  photo.width = photo.height = cote;
  const pinceau = photo.getContext('2d')!;
  pinceau.imageSmoothingQuality = 'high';
  pinceau.drawImage(toile, 0, 0, cote, cote);
  alleger(pinceau, cote);
  return photo.toDataURL('image/webp', qualite);
}

Object.assign(window, { nomDeLaPose, photographier });
