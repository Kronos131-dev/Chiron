const COTE_MAX_PX = 1280;
const QUALITE = 0.82;

// WHY: redessiner l'image efface ses métadonnées, dont la position GPS du repas, et ramène une photo
// de plusieurs mégaoctets sous la limite du serveur.
export async function preparerPhoto(fichier: Blob): Promise<string> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, COTE_MAX_PX / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  toile.getContext('2d')!.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  return toile.toDataURL('image/jpeg', QUALITE);
}
