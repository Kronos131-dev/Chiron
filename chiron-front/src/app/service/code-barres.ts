export interface DetecteurDeCodes {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'] as const;

interface ConstructeurNatif {
  new (options: { formats: readonly string[] }): DetecteurDeCodes;
  getSupportedFormats(): Promise<string[]>;
}

// WHY: Chrome sur Android lit les codes-barres lui-même, Safari et les ordinateurs non. Le lecteur de
// secours pèse près d'un mégaoctet : il n'est chargé que lorsqu'il manque.
export async function creerDetecteur(): Promise<DetecteurDeCodes> {
  const Natif = (globalThis as { BarcodeDetector?: ConstructeurNatif }).BarcodeDetector;
  if (Natif) {
    const connus = await Natif.getSupportedFormats().catch(() => [] as string[]);
    if (connus.includes('ean_13')) {
      return new Natif({ formats: FORMATS.filter((format) => connus.includes(format)) });
    }
  }
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/pure');
  prepareZXingModule({
    overrides: { locateFile: (nom: string) => (nom.endsWith('.wasm') ? `/zxing/${nom}` : nom) },
  });
  return new BarcodeDetector({ formats: [...FORMATS] });
}
