import { BufferAttribute, BufferGeometry } from 'three';
import type { Muscle, Statue } from '../../../shared/statue';
import type { Chair } from './chair';
import { CorpsDecode, EtoffeDecodee, Forme, decoderLeFichier } from './decodage';
import { FICHIERS_DES_CORPS } from './fichiers';
import { eclairerLaJupe, eclairerLeBandeau } from './lueur';
import type { Triplet } from './pose';
import type { Contours } from './contours';
import type { PeauDAppui } from './peau-d-appui';
import type { Volume } from './volumes';

export interface Etoffe extends Omit<EtoffeDecodee, 'forme'> {
  geometrie: BufferGeometry;
}

export interface Corps {
  peau: BufferGeometry;
  main: BufferGeometry;
  parures: Etoffe[];
  os: string[];
  muscles: Muscle[];
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
  volumes?: Volume[];
  contours?: Contours;
  peauDAppui?: PeauDAppui;
  chair: Chair;
}

function geometrie({ attributs, variantes, faces }: Forme): BufferGeometry {
  const resultat = new BufferGeometry();
  for (const { nom, valeurs, largeur, normalise } of attributs) {
    resultat.setAttribute(nom, new BufferAttribute(valeurs, largeur, normalise));
  }
  if (variantes) {
    for (const nom of ['position', 'normal'] as const) {
      resultat.morphAttributes[nom] = variantes.map(
        (variante) => new BufferAttribute(variante[nom], 3),
      );
    }
  }
  return resultat.setIndex(new BufferAttribute(faces, 1));
}

function incarner({ peau, main, parures, ...reste }: CorpsDecode): Corps {
  const corps = {
    ...reste,
    peau: geometrie(peau),
    main: geometrie(main),
    parures: parures.map(({ forme, ...etoffe }) => ({ ...etoffe, geometrie: geometrie(forme) })),
  };
  eclairerLeBandeau(corps.peau, corps.muscles);
  corps.parures
    .filter(({ ancre }) => ancre === 'bassin')
    .forEach((jupe) => eclairerLaJupe(jupe.geometrie, corps.muscles));
  return corps;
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
export async function chargerLeCorps(statue: Statue): Promise<Corps> {
  const adresse = FICHIERS_DES_CORPS[statue];
  const reponse = await fetch(adresse);
  if (!reponse.ok) throw new Error(`${adresse} : ${reponse.status}`);
  const fichier = await reponse.arrayBuffer();
  return decoderAPart(fichier).then(incarner, () => decoder(fichier));
}
