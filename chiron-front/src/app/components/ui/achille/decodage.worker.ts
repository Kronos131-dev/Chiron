import { CorpsDecode, decoderLeFichier } from './decodage';

function memoires({ peau, poing, plat, chair }: CorpsDecode): ArrayBufferLike[] {
  const formes = [peau, poing, plat].flatMap(({ attributs, faces }) => [
    ...attributs.map(({ valeurs }) => valeurs.buffer),
    faces.buffer,
  ]);
  return [...new Set([...formes, chair.correctifs.buffer])];
}

addEventListener('message', ({ data }: MessageEvent<ArrayBuffer>) => {
  const corps = decoderLeFichier(data);
  postMessage(corps, { transfer: memoires(corps) as ArrayBuffer[] });
});
