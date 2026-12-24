const GRAS = '**';

export function refermerLeGras(texte: string): string {
  const net = texte.replace(/\s+$/, '');
  if (net.split(GRAS).length % 2 === 1) return texte;
  return net.endsWith(GRAS) ? net.slice(0, -GRAS.length) : net + GRAS;
}
