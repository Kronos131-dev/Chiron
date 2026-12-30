import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decoder } from '../../src/app/components/ui/achille/corps';
import {
  BancDeMesure,
  Image,
  elevationDuBras,
  etendue,
  flexionDeLaHanche,
  flexionDuCoude,
  flexionDuGenou,
  inclinaisonDeLaCuisse,
  inclinaisonDuTronc,
} from '../../src/app/components/ui/achille/mesures';
import { MOUVEMENTS } from '../../src/app/components/ui/achille/mouvements';
import { demonstrationDe } from '../../src/app/shared/gestes';

const [racine, sortie, part, ...demandes] = process.argv.slice(2);
const [rang, ouvriers] = part.split('/').map(Number);
const octets = readFileSync(join(racine, 'public/images/achille/achille-v3.bin'));
const banc = new BancDeMesure(decoder(new Uint8Array(octets).buffer));
const catalogue: Parameters<typeof demonstrationDe>[0][] = JSON.parse(
  readFileSync(join(racine, 'scripts/poses/catalogue.json'), 'utf8'),
);

const course = (images: Image[], mesurer: (image: Image) => number) => {
  const valeurs = images.map(mesurer);
  return [Math.min(...valeurs), Math.max(...valeurs)].map((valeur) => Math.round(valeur));
};
const derive = (images: Image[], nom: string) =>
  (['x', 'y', 'z'] as const).map(
    (axe) =>
      Math.round(etendue(images.map(({ posee }) => posee.os.get(nom)!.position[axe])) * 1000) / 10,
  );

const vus = new Set<string>();
const releves = new Map<string, unknown>();
for (const exercice of catalogue) {
  if (demandes.length && !demandes.includes(exercice.nomEn)) continue;
  const demonstration = demonstrationDe(exercice);
  if (!demonstration) continue;
  const { geste, charge } = demonstration;
  const cle = `${geste}-${charge}`;
  if (vus.has(cle)) continue;
  if (vus.add(cle).size % ouvriers !== rang) continue;
  const mouvement = MOUVEMENTS[geste];
  const images = banc.rejouer(mouvement, 8);
  releves.set(cle, {
    exercice: exercice.nomEn,
    coude: course(images, ({ posee }) => flexionDuCoude(posee, 'G')),
    bras: course(images, ({ posee }) => elevationDuBras(posee, 'G')),
    hanche: course(images, ({ posee }) => flexionDeLaHanche(posee, 'G')),
    genou: course(images, ({ posee }) => flexionDuGenou(posee, 'G')),
    cuisse: course(images, ({ posee }) => inclinaisonDeLaCuisse(posee, 'G')),
    tronc: course(images, ({ posee }) => inclinaisonDuTronc(posee)),
    bassin: derive(images, 'bassin'),
    epaule: derive(images, 'brasHautG'),
    tete: derive(images, 'tete'),
    pied: derive(images, 'piedG'),
    main: (['x', 'y', 'z'] as const).map(
      (axe) => Math.round(etendue(images.map(({ posee }) => posee.mains.G.prise[axe])) * 1000) / 10,
    ),
    contacts: banc
      .contacts(mouvement, charge, images)
      .map(({ quoi, dans, profondeur, instant }) => ({
        quoi,
        dans,
        cm: Math.round(profondeur * 1000) / 10,
        instant: Math.round(instant * 100) / 100,
      })),
  });
}
writeFileSync(sortie, JSON.stringify(Object.fromEntries(releves), null, 1));
