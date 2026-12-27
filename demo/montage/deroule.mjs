// Transforme le découpage et les rushes en une suite de plans datés, prête à dessiner.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TRAVAIL } from '../commun.mjs';
import { CHAPITRES, FIN, MESURE, OUVERTURE, PROLOGUE, SUITE } from './plan.mjs';

const lirePrise = (scene) => JSON.parse(readFileSync(join(TRAVAIL, 'rushes', scene, 'prise.json'), 'utf8'));

function instant(prise, valeur) {
  if (typeof valeur === 'number') return valeur;
  const [, outil, nom, ecart] = valeur.match(/^(outil:)?([a-zA-Z]+)([+-][\d.]+)?$/);
  const geste = prise.gestes.find((g) => (outil ? g.nature === 'outil' : g.nature === 'repere') && g.nom === nom);
  if (!geste) throw new Error(`${prise.scene} : pas de repère « ${valeur} »`);
  return geste.t + Number(ecart ?? 0);
}

// Chaque passage du rush, avec sa vitesse. Au bout du dernier, l'image reste arrêtée jusqu'à la fin du plan.
function passages(prise, rythme, duree) {
  if (!rythme) return [{ debut: 0, a: 0.15, b: prise.duree, vitesse: (prise.duree - 0.15) / duree }];
  let debut = 0;
  return rythme.map(([de, vers, vitesse]) => {
    const passage = { debut, a: Math.max(0, instant(prise, de)), b: Math.min(prise.duree, instant(prise, vers)), vitesse };
    debut += (passage.b - passage.a) / vitesse;
    return passage;
  });
}

// À quel moment du plan voit-on cette seconde du rush ?
function auMontage(suite, seconde) {
  const passage = suite.find(({ b }) => seconde <= b) ?? suite.at(-1);
  return passage.debut + (Math.min(Math.max(seconde, passage.a), passage.b) - passage.a) / passage.vitesse;
}

function planTourne({ scene, mesures, textes, rythme, camera = [], assistant = [], chemins = [], loupes = [] }) {
  const prise = lirePrise(scene);
  const duree = mesures * MESURE;
  const suite = passages(prise, rythme, duree);
  const place = (valeur) => auMontage(suite, instant(prise, valeur));
  const visible = ({ t }) => suite.some(({ a, b }) => t >= a - 0.05 && t <= b);
  const long = suite.at(-1).debut + (suite.at(-1).b - suite.at(-1).a) / suite.at(-1).vitesse;
  console.log(`  ${scene.padEnd(12)} ${duree.toFixed(1)} s de plan pour ${long.toFixed(1)} s d'images${long > duree + 0.05 ? '  << coupé' : long < duree - 0.8 ? '  << arrêt long' : ''}`);
  return {
    scene, duree, passages: suite, format: prise.format, viewport: prise.viewport, images: prise.images,
    touches: prise.gestes.filter((g) => ['touche', 'glisse'].includes(g.nature) && visible(g))
      .map(({ t, ...geste }) => ({ ...geste, t: auMontage(suite, t), ms: geste.ms && geste.ms / (suite.find(({ b }) => t <= b) ?? suite.at(-1)).vitesse })),
    chemins: [...prise.gestes.filter(({ nature }) => nature === 'chemin').map(({ t, etapes }) => ({ t: auMontage(suite, t), etapes })),
      ...chemins.map(([quand, ...etapes]) => ({ t: place(quand), etapes }))],
    loupes: loupes.map(([quand, jusqua, vu, cadre, surPlace]) => ({ t: place(quand), fin: place(jusqua), vu: instant(prise, vu), cadre, surPlace: Boolean(surPlace) })),
    textes: textes.map(([quand, titre, sous]) => ({ t: place(quand), titre, sous })),
    camera: camera.map(([quand, zoom, x, y]) => ({ t: place(quand), zoom, x, y })),
    assistant: assistant.map(([quand, ligne, jusqua]) => ({ t: place(quand), fin: jusqua === undefined ? duree + 1 : place(jusqua), ...ligne })),
  };
}

function planTriptyque({ triptyque, mesures, vitesse = 1, textes }) {
  return {
    duree: mesures * MESURE, vitesse,
    triptyque: triptyque.map(([scene, legende]) => ({ scene, legende, images: lirePrise(scene).images })),
    textes: textes.map(([t, titre, sous]) => ({ t, titre, sous })), chemins: [], touches: [], camera: [], assistant: [], loupes: [],
  };
}

// Chaque carré tombe sur un demi-temps. À la verticale, ceux qui sont hors de l'écran attendent que la liste monte.
function generique(format, debut) {
  const demiTemps = MESURE / 8;
  const carres = SUITE.carres.map((carre, rang) => {
    const rangee = Math.floor(rang / 2);
    const monte = format === 'vertical' && SUITE.defilements[rangee - 2];
    return {
      ...carre,
      arrivee: monte ? monte + (rang % 2) * demiTemps : (rang + 2) * demiTemps,
      ...(carre.scene && { images: lirePrise(carre.scene).images, viewport: lirePrise(carre.scene).viewport }),
    };
  });
  return { ...SUITE, debut, fin: debut + SUITE.mesures * MESURE, carres };
}

export function derouler(format) {
  let t = PROLOGUE.mesures * MESURE;
  const chapitres = CHAPITRES.map(({ plans, ...chapitre }) => {
    console.log(chapitre.nom);
    const debut = t;
    t += OUVERTURE * MESURE;
    const suite = plans.map(({ vertical, ...commun }) => {
      const plan = format === 'vertical' ? { ...commun, ...vertical } : commun;
      const pret = plan.triptyque ? planTriptyque(plan) : planTourne(plan);
      const date = { ...pret, debut: t };
      t += pret.duree;
      return date;
    });
    return { ...chapitre, debut, fin: t, ouverture: OUVERTURE * MESURE, plans: suite };
  });
  const suite = generique(format, t);
  return { mesure: MESURE, prologue: PROLOGUE, chapitres, suite, fin: { ...FIN, debut: suite.fin }, duree: suite.fin + FIN.mesures * MESURE };
}
