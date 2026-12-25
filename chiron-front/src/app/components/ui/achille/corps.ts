import { BufferAttribute, BufferGeometry } from 'three';
import type { Muscle } from '../../../shared/statue';
import type { Chair } from './chair';
import { CorpsDecode, Forme, decoderLeFichier } from './decodage';
import { FICHIER_DU_CORPS } from './fichiers';
import type { Triplet } from './pose';

export interface Corps {
  peau: BufferGeometry;
  poing: BufferGeometry;
  plat: BufferGeometry;
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  chair: Chair;
}

function geometrie({ attributs, faces }: Forme): BufferGeometry {
  const resultat = new BufferGeometry();
  for (const { nom, valeurs, largeur, normalise } of attributs) {
    resultat.setAttribute(nom, new BufferAttribute(valeurs, largeur, normalise));
  }
  return resultat.setIndex(new BufferAttribute(faces, 1));
}

function incarner({ peau, poing, plat, ...reste }: CorpsDecode): Corps {
  return { ...reste, peau: geometrie(peau), poing: geometrie(poing), plat: geometrie(plat) };
}

export function decoder(fichier: ArrayBuffer): Corps {
  return incarner(decoderLeFichier(fichier));
}

async function decoderAPart(fichier: ArrayBuffer): Promise<CorpsDecode> {
  const atelier = new Worker(new URL('./decodage.worker', import.meta.url), { type: 'module' });
  return new Promise<CorpsDecode>((livrer, renoncer) => {
    atelier.addEventListener('message', ({ data }: MessageEvent<CorpsDecode>) => livrer(data));
    atelier.addEventListener('error', renoncer);
    atelier.postMessage(fichier);
  }).finally(() => atelier.terminate());
}

// WHY: déplier le corps occupe le processeur d'un téléphone pendant une demi-seconde. Fait sur le fil
// principal, il fige le défilement au moment précis où la démonstration entre à l'écran.
export async function chargerLeCorps(): Promise<Corps> {
  const reponse = await fetch(FICHIER_DU_CORPS);
  if (!reponse.ok) throw new Error(`${FICHIER_DU_CORPS} : ${reponse.status}`);
  const fichier = await reponse.arrayBuffer();
  return decoderAPart(fichier).then(incarner, () => decoder(fichier));
}
