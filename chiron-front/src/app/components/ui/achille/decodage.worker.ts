import { CorpsDecode, decoderLeFichier } from './decodage';

function memoires({ peau, main, parures, chair }: CorpsDecode): ArrayBufferLike[] {
  const formes = [peau, main, ...parures.map(({ forme }) => forme)];
  const memoiresDesFormes = formes.flatMap(({ attributs, variantes = [], faces }) => [
    ...attributs.map(({ valeurs }) => valeurs.buffer),
    ...variantes.flatMap(({ position, normal }) => [position.buffer, normal.buffer]),
    faces.buffer,
  ]);
  return [...new Set([...memoiresDesFormes, chair.correctifs.buffer])];
}

addEventListener('message', ({ data }: MessageEvent<ArrayBuffer>) => {
  const corps = decoderLeFichier(data);
  postMessage(corps, { transfer: memoires(corps) as ArrayBuffer[] });
});
