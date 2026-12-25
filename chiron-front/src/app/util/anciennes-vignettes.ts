const PREFIXE_DES_ALBUMS = 'achille-';

// WHY: l'application dessinait autrefois ses vignettes elle-même et les gardait dans ces caches. Plus
// rien ne les lit, et le navigateur ne les efface pas de lui-même.
export async function oublierLesAnciennesVignettes(): Promise<void> {
  if (!('caches' in window)) return;
  try {
    const albums = (await caches.keys()).filter((nom) => nom.startsWith(PREFIXE_DES_ALBUMS));
    await Promise.all(albums.map((nom) => caches.delete(nom)));
  } catch {
    return;
  }
}
