const OCTETS_PAR_PIXEL = 4;
const PATIENCE_MS = 6;

async function attendreLaCarte(gl: WebGL2RenderingContext): Promise<void> {
  const borne = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!borne) throw new Error('Carte graphique perdue');
  gl.flush();
  let etat: number = gl.TIMEOUT_EXPIRED;
  while (etat === gl.TIMEOUT_EXPIRED) {
    await new Promise((suite) => setTimeout(suite, PATIENCE_MS));
    etat = gl.clientWaitSync(borne, 0, 0);
  }
  gl.deleteSync(borne);
  if (etat === gl.WAIT_FAILED) throw new Error('Carte graphique perdue');
}

export function redresser(pixels: Uint8Array, cote: number): ImageData {
  const image = new ImageData(cote, cote);
  const ligne = cote * OCTETS_PAR_PIXEL;
  for (let y = 0; y < cote; y++) {
    const source = (cote - 1 - y) * ligne;
    for (let x = 0; x < ligne; x += OCTETS_PAR_PIXEL) {
      const opacite = pixels[source + x + 3];
      const force = opacite ? 255 / opacite : 0;
      for (let canal = 0; canal < 3; canal++) {
        image.data[y * ligne + x + canal] = pixels[source + x + canal] * force;
      }
      image.data[y * ligne + x + 3] = opacite;
    }
  }
  return image;
}

// WHY: copier la toile 3D dans une autre toile arrête le fil principal jusqu'à ce que la carte graphique
// ait fini son image. Elle dépose donc les pixels dans une réserve, qu'on vide une fois qu'elle est pleine.
export async function relever(gl: WebGL2RenderingContext, cote: number): Promise<ImageData> {
  const pixels = new Uint8Array(cote * cote * OCTETS_PAR_PIXEL);
  const reserve = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, reserve);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, pixels.byteLength, gl.STREAM_READ);
  gl.readPixels(0, 0, cote, cote, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  try {
    await attendreLaCarte(gl);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, reserve);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  } finally {
    gl.deleteBuffer(reserve);
  }
  return redresser(pixels, cote);
}
