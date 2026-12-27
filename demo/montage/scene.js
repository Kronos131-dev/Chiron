// Dessine l'image de la vidéo à l'instant t. Aucune horloge ici : la même seconde donne toujours la même image.
const $ = (selecteur) => document.querySelector(selecteur);
const borner = (x) => Math.min(1, Math.max(0, x));
const doux = (x) => { const t = borner(x); return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
const sortie = (x) => 1 - (1 - borner(x)) ** 4;
const mix = (a, b, part) => a + (b - a) * part;
const IMAGES = '/depot/chiron-front/public/images';
// Deux mises en page pour un même découpage. À l'horizontale, le texte est à gauche du téléphone ; à la verticale,
// il est au-dessus. scene.css pose l'horizontale, vertical.css n'écrit que ce qui change.
const VERTICAL = new URLSearchParams(location.search).get('format') === 'vertical';
const PAGE = VERTICAL ? {
  largeur: 1080, hauteur: 1920, decor: 'decor-tel',
  telephone: { x: 540, y: 1231, ecranX: 249.5, ecranY: 620, echelle: 581 / 390 },
  portail: { largeur: 1040, haut: 404, sousLeSocle: 84 },
  arrivee: 1500, envolDeLEcu: { x: 0, y: -766, taille: 0.171 },
} : {
  largeur: 1920, hauteur: 1080, decor: 'decor',
  telephone: { x: 1390, y: 540, ecranX: 1168, ecranY: 73, echelle: 444 / 390 },
  portail: { largeur: 760, haut: -118, sousLeSocle: 46 },
  arrivee: 1050, envolDeLEcu: { x: -770, y: -330, taille: 0.26 },
};
const TELEPHONE = PAGE.telephone;
const OUTILS_A_LA_FOIS = 3;
document.body.classList.toggle('vertical', VERTICAL);
Object.assign($('#braises'), { width: PAGE.largeur, height: PAGE.hauteur });
if (VERTICAL) $('#prologue .statue').src = '/depot/chiron-front/public/images/statue/buste.webp';

const D = await (await fetch('/deroule.json')).json();
const visuels = new Map();
const charger = (adresse) => {
  if (!visuels.has(adresse)) {
    visuels.set(adresse, new Promise((suite, echec) => {
      const image = new Image();
      image.onload = () => image.decode().then(() => suite(image));
      image.onerror = () => echec(new Error(adresse));
      image.src = adresse;
    }));
  }
  return visuels.get(adresse);
};

const rushes = new Map();
async function imageDuRush(scene, images, seconde) {
  let bas = 0;
  let haut = images.length - 1;
  while (bas < haut) {
    const milieu = Math.ceil((bas + haut) / 2);
    if (images[milieu].t <= seconde) bas = milieu;
    else haut = milieu - 1;
  }
  const cle = `${scene}/${images[bas].fichier}`;
  const image = rushes.get(cle) ?? fetch(`/travail/rushes/${cle}`).then((r) => r.blob()).then(createImageBitmap);
  // L'image servie repasse en queue : on ne libère que celles que plus aucun écran ne montre.
  rushes.delete(cle);
  rushes.set(cle, image);
  if (rushes.size > 40) {
    const [vieille, oubliee] = rushes.entries().next().value;
    rushes.delete(vieille);
    oubliee.then((perdue) => perdue.close());
  }
  return image;
}

function poser(toile, image) {
  if (toile.width !== image.width) Object.assign(toile, { width: image.width, height: image.height });
  toile.getContext('2d').drawImage(image, 0, 0);
}

function enRush(plan, t) {
  const passage = plan.passages.findLast(({ debut }) => t >= debut) ?? plan.passages[0];
  return Math.min(passage.b, passage.a + (t - passage.debut) * passage.vitesse);
}

const montrer = (element, visible) => { element.style.display = visible ? '' : 'none'; };

// Des braises qui montent, tirées une fois pour toutes.
const BRAISES = Array.from({ length: 70 }, (_, n) => {
  const h = (k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x: h(1) * PAGE.largeur, phase: h(2), vitesse: 0.035 + h(3) * 0.06, taille: 1 + h(4) * 2.6, ecart: 20 + h(5) * 60, eclat: 0.25 + h(6) * 0.6 };
});
function braises(t, couleur, force) {
  const dessin = $('#braises').getContext('2d');
  dessin.clearRect(0, 0, PAGE.largeur, PAGE.hauteur);
  dessin.fillStyle = couleur;
  for (const { x, phase, vitesse, taille, ecart, eclat } of BRAISES) {
    const vie = (phase + t * vitesse) % 1;
    dessin.globalAlpha = force * eclat * Math.sin(Math.PI * vie) * (0.7 + 0.3 * Math.sin(t * 9 + phase * 40));
    dessin.beginPath();
    dessin.arc(x + Math.sin(t * 0.8 + phase * 20) * ecart, PAGE.hauteur + 20 - vie * (PAGE.hauteur + 70), taille, 0, 7);
    dessin.fill();
  }
}

// Les mots montent l'un après l'autre derrière leur ligne.
function lever(element, texte, avance, decalage = 0.045) {
  if (element.dataset.texte !== texte) {
    element.dataset.texte = texte;
    element.replaceChildren(...texte.replace(/ ([?!:;])/g, '\u00a0$1').split(' ').flatMap((mot, rang) => {
      const cache = document.createElement('span');
      cache.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:bottom;padding:.12em .06em .16em 0;margin:-.12em -.06em -.16em 0';
      cache.innerHTML = '<span style="display:inline-block"></span>';
      cache.firstChild.textContent = mot;
      return rang ? [' ', cache] : [cache];
    }));
  }
  element.querySelectorAll('span > span').forEach((mot, rang) => {
    const part = sortie((avance - rang * decalage) / 0.5);
    mot.style.transform = `translateY(${(1 - part) * 105}%)`;
    mot.style.opacity = part;
  });
}

let portailPose = null;
async function portail(chapitre) {
  if (portailPose === chapitre.monde) return;
  portailPose = chapitre.monde;
  const base = `${IMAGES}/mondes/${chapitre.monde}`;
  const [fronton, , piedestal] = await Promise.all(['fronton', 'montant', 'piedestal'].map((nom) => charger(`${base}/${nom}.webp`)));
  const { largeur, haut, sousLeSocle } = PAGE.portail;
  const hFronton = (largeur * fronton.naturalHeight) / fronton.naturalWidth;
  const hSocle = (largeur * piedestal.naturalHeight) / piedestal.naturalWidth;
  const socle = PAGE.hauteur - hSocle + sousLeSocle;
  const poserPiece = (nom, top, height) => { $(`#portail .${nom}`).style.cssText = `background-image:url(${base}/${nom}.webp);top:${top}px;height:${height}px`; };
  poserPiece('montant', haut + hFronton - 2, Math.max(0, socle - haut - hFronton + 4));
  poserPiece('fronton', haut, hFronton);
  poserPiece('piedestal', socle, hSocle);
}

function cameraA(plan, t) {
  let etat = { zoom: 1, x: 195, y: 400 };
  for (const [rang, cle] of plan.camera.entries()) {
    if (t < cle.t && rang) break;
    const part = rang ? doux((t - cle.t) / 0.6) : 1;
    etat = { zoom: mix(etat.zoom, cle.zoom, part), x: mix(etat.x, cle.x, part), y: mix(etat.y, cle.y, part) };
  }
  return etat;
}

function doigts(plan, t) {
  document.querySelectorAll('.doigt').forEach((doigt) => doigt.remove());
  for (const touche of plan.touches) {
    const duree = touche.nature === 'glisse' ? touche.ms / 1000 : 0.16;
    const age = t - touche.t;
    if (age < -0.18 || age > duree + 0.4) continue;
    const doigt = document.createElement('div');
    doigt.className = 'doigt';
    const part = touche.nature === 'glisse' ? doux(age / duree) : 0;
    const x = mix(touche.x, touche.x2 ?? touche.x, part);
    const y = mix(touche.y, touche.y2 ?? touche.y, part);
    const arrivee = sortie((age + 0.18) / 0.22);
    const depart = borner((age - duree) / 0.4);
    const echelle = plan.format === 'mobile' ? 1 : 0.8;
    doigt.style.cssText = `left:${(x / plan.viewport.width) * 100}%;top:${(y / plan.viewport.height) * 100}%;opacity:${arrivee * (1 - depart)};transform:scale(${echelle * (mix(1.7, 0.85, arrivee) + depart * 1.1)})`;
    (plan.format === 'mobile' ? $('#ecran') : $('#ordinateur')).append(doigt);
  }
}

function chemin(plan, t) {
  const rang = plan.chemins.findLastIndex((etape) => t >= etape.t - 0.1);
  montrer($('#chemin'), rang >= 0);
  if (rang < 0) return;
  const { etapes, t: depuis } = plan.chemins[rang];
  const avant = plan.chemins[rang - 1]?.etapes ?? [];
  $('#chemin').style.fontSize = etapes.length > 3 ? (VERTICAL ? '25px' : '22px') : '';
  $('#chemin').replaceChildren(...etapes.flatMap((etape, n) => {
    const nouvelle = avant[n] !== etape;
    const part = nouvelle ? sortie((t - depuis + 0.1) / 0.35) : 1;
    const pastille = document.createElement('span');
    pastille.textContent = etape;
    if (n === etapes.length - 1) pastille.className = 'neuf';
    pastille.style.cssText = `opacity:${part};transform:translateX(${(1 - part) * -26}px)`;
    if (!n) return [pastille];
    const suite = document.createElement('div');
    const fleche = document.createElement('i');
    fleche.style.opacity = part;
    suite.append(fleche, pastille);
    return [suite];
  }));
}

async function assistant(plan, t, sousLeTitre) {
  const boite = $('#assistant');
  const lignes = plan.assistant.filter((ligne) => t >= ligne.t && t < ligne.fin);
  montrer(boite, lignes.length > 0);
  if (!VERTICAL) boite.style.top = `${sousLeTitre}px`;
  boite.replaceChildren(...await Promise.all(lignes.map(async (ligne) => {
    const part = sortie((t - ligne.t) / 0.45);
    const bloc = document.createElement('div');
    bloc.style.cssText = `opacity:${part};transform:translateY(${(1 - part) * 30}px)`;
    if (ligne.dit) {
      bloc.className = 'dit';
      if (ligne.image) bloc.append((await charger(`/depot/demo/tournage/images/${ligne.image}`)).cloneNode());
      bloc.append(ligne.dit);
    } else {
      bloc.className = 'outil';
      bloc.innerHTML = '<b></b><span></span>';
      bloc.firstChild.textContent = ligne.outil;
      bloc.lastChild.textContent = t - ligne.t > 0.3 ? ligne.rendu : '…';
    }
    return bloc;
  })));
  if (VERTICAL) empiler(boite, lignes, t);
  montrer($('#penombre'), VERTICAL && lignes.some(({ dit }) => dit));
  const [premiere] = lignes;
  if (premiere) $('#penombre').style.opacity = Math.min(sortie((t - premiere.t) / 0.5), restant(premiere, t));
}

const restant = ({ fin }, t) => 1 - borner((t - fin + 0.3) / 0.3);

// À la verticale, les lignes passent devant le téléphone : la dernière pousse les autres vers le haut, et au-delà
// de trois outils la plus ancienne s'efface.
function empiler(boite, lignes, t) {
  let hauteur = 0;
  let dessous = 0;
  for (let rang = lignes.length - 1; rang >= 0; rang--) {
    const bloc = boite.children[rang];
    const part = sortie((t - lignes[rang].t) / 0.45);
    bloc.style.cssText = `bottom:${hauteur}px;opacity:${part * restant(lignes[rang], t) * (1 - borner(dessous - OUTILS_A_LA_FOIS + 1))};transform:translateY(${(1 - part) * 30}px)`;
    hauteur += (bloc.offsetHeight + 14) * part;
    dessous += part;
  }
}

// Un détail de l'écran agrandi sous le titre, tel que l'app l'affichait à cet instant. Le suivant éteint le précédent.
async function loupes(plan, t, sousLeTitre) {
  const boite = $('#loupes');
  const actives = plan.loupes.filter(({ t: debut, fin }) => t >= debut && t < fin);
  const vues = actives.filter(({ surPlace }) => !surPlace);
  montrer(boite, vues.length > 0);
  montrer($('#cadre'), actives.length > 0 && (!VERTICAL || actives.at(-1).surPlace));
  if (!actives.length) return;
  if (!VERTICAL) boite.style.top = `${sousLeTitre + 14}px`;
  while (boite.children.length > vues.length) boite.lastChild.remove();
  while (boite.children.length < vues.length) boite.append(document.createElement('canvas'));
  for (const [rang, { t: debut, vu, cadre: [x, y, w, h] }] of vues.entries()) {
    const image = await imageDuRush(plan.scene, plan.images, vu);
    const parPixel = image.width / plan.viewport.width;
    const toile = boite.children[rang];
    if (toile.width !== Math.round(w * parPixel)) Object.assign(toile, { width: Math.round(w * parPixel), height: Math.round(h * parPixel) });
    toile.getContext('2d').drawImage(image, -x * parPixel, -y * parPixel);
    const part = sortie((t - debut) / 0.45);
    const eteint = vues[rang + 1] ? sortie((t - vues[rang + 1].t) / 0.4) : 0;
    toile.className = rang === vues.length - 1 ? 'vive' : '';
    toile.style.opacity = part * mix(1, 0.42, eteint) * (VERTICAL ? restant(vues[rang], t) : 1);
    toile.style.transform = `translateX(${(1 - part) * 160}px) scale(${1 + 0.07 * Math.sin(Math.PI * borner((t - debut) / 0.5)) - 0.05 * eteint})`;
  }
  const { t: debut, cadre: [x, y, w, h] } = actives.at(-1);
  const { width, height } = plan.viewport;
  $('#cadre').style.cssText += `;left:${(x / width) * 100}%;top:${(y / height) * 100}%;width:${(w / width) * 100}%;height:${(h / height) * 100}%;opacity:${sortie((t - debut) / 0.3)}`;
}

const MILIEU_DU_TEXTE = 386;
const tailleVerticale = ({ titre, sous }) => (titre.length < 13 ? '118px' : !sous && titre.length < 26 ? '104px' : titre.length > 32 ? '70px' : '77px');

function accroche(plan, t, largeur) {
  const rang = plan.textes.findLastIndex((texte) => t >= texte.t);
  const bloc = $('#accroche');
  montrer(bloc, rang >= 0);
  if (rang < 0) return 0;
  const texte = plan.textes[rang];
  const suivant = plan.textes[rang + 1]?.t ?? plan.duree;
  bloc.style.width = `${largeur}px`;
  bloc.style.opacity = 1 - borner((t - suivant + 0.16) / 0.16);
  const titre = bloc.querySelector('h1');
  const long = largeur < 700 || texte.titre.length > 30;
  titre.style.fontSize = VERTICAL ? tailleVerticale(texte) : plan.assistant.length ? '62px' : long ? '74px' : '88px';
  lever(titre, texte.titre, t - texte.t);
  const sous = bloc.querySelector('p');
  sous.textContent = texte.sous;
  montrer(sous, Boolean(texte.sous));
  const part = sortie((t - texte.t - 0.28) / 0.5);
  sous.style.opacity = part;
  sous.style.transform = `translateY(${(1 - part) * 18}px)`;
  const haut = VERTICAL ? Math.round(MILIEU_DU_TEXTE - bloc.offsetHeight / 2) : plan.assistant.length ? 262 : plan.loupes.length ? 300 : Math.round(520 - bloc.offsetHeight / 2);
  bloc.style.top = `${haut}px`;
  return haut + bloc.offsetHeight + 34;
}

// À la verticale, trois téléphones de front seraient illisibles : ils défilent, un par mesure.
function defiler(figure, rang, t) {
  const avance = [1, 2].reduce((somme, n) => somme + doux((t - n * D.mesure + 0.22) / 0.44), 0);
  const ecart = rang - avance;
  const loin = Math.min(1, Math.abs(ecart));
  figure.style.transform = `translate(${ecart * 610}px, ${(1 - sortie(t / 0.55)) * 1400}px) scale(${mix(1, 0.88, loin)})`;
  figure.style.filter = `brightness(${mix(1, 0.4, loin)})`;
  figure.lastChild.style.opacity = 1 - loin;
}

async function dessinerPlan(chapitre, plan, t, arrivee) {
  const ordinateur = plan.format === 'ordinateur';
  montrer($('#camera'), !plan.triptyque && !ordinateur);
  montrer($('#ordinateur'), ordinateur);
  montrer($('#triptyque'), Boolean(plan.triptyque));
  if (plan.triptyque) {
    const boite = $('#triptyque');
    if (boite.children.length !== plan.triptyque.length) {
      boite.replaceChildren(...plan.triptyque.map(({ legende }, rang) => {
        const figure = document.createElement('figure');
        if (!VERTICAL) figure.style.left = `${688 + rang * 398}px`;
        figure.innerHTML = '<canvas></canvas><figcaption></figcaption>';
        figure.lastChild.textContent = legende;
        return figure;
      }));
    }
    await Promise.all(plan.triptyque.map(async ({ scene, images }, rang) => {
      const figure = boite.children[rang];
      const part = sortie((t - rang * 0.12) / 0.55);
      if (VERTICAL) defiler(figure, rang, t);
      else figure.style.transform = `translateY(${(1 - part) * 700}px)`;
      poser(figure.firstChild, await imageDuRush(scene, images, Math.min(images.at(-1).t, t * plan.vitesse)));
    }));
  } else {
    const image = await imageDuRush(plan.scene, plan.images, enRush(plan, t));
    poser($(ordinateur ? '#ordinateur canvas' : '#ecran canvas'), image);
    doigts(plan, t);
  }
  if (ordinateur) {
    const part = sortie(arrivee);
    $('#ordinateur').style.transform = `translateY(${(1 - part) * 900}px) scale(${mix(1, 1.03, t / plan.duree)})`;
  } else if (!plan.triptyque) {
    const { zoom, x, y } = cameraA(plan, t);
    const px = TELEPHONE.ecranX + x * TELEPHONE.echelle;
    const py = TELEPHONE.ecranY + y * TELEPHONE.echelle;
    const flotte = Math.sin(t * 0.7) * 3;
    const vise = borner((zoom - 1) * 6);
    $('#camera').style.transform = `translate(0px, ${(1 - sortie(arrivee)) * PAGE.arrivee + flotte}px) scale(${zoom}) translate(${(TELEPHONE.x - px) * vise}px, ${(TELEPHONE.y - py) * vise}px)`;
    // De près, le téléphone passerait sous le titre : il s'estompe avant de l'atteindre.
    if (VERTICAL) $('#plateau').style.maskImage = `linear-gradient(rgb(0 0 0 / ${0.3 * (1 - vise)}) ${mix(480, 570, vise)}px, #000 ${mix(615, 665, vise)}px)`;
  }
  const sous = accroche(plan, t, VERTICAL ? 980 : plan.triptyque ? 540 : 750);
  montrer($('#enseigne'), ordinateur);
  if (ordinateur) {
    montrer($('#texte'), false);
    lever($('#enseigne'), plan.textes[0].titre, t);
  }
  chemin(plan, t);
  await assistant(plan, t, sous);
  await loupes(plan, t, sous);
}

function decor(chapitre, t) {
  const fond = $('#decor');
  const adresse = `url(${IMAGES}/mondes/${chapitre.monde}/${PAGE.decor}.webp)`;
  if (fond.dataset.monde !== chapitre.monde) {
    fond.dataset.monde = chapitre.monde;
    fond.style.backgroundImage = adresse;
    document.documentElement.style.setProperty('--accent', chapitre.accent);
  }
  // Le dernier décor reste derrière la suite et la fin : son lent recul dure jusqu'au bout de la vidéo.
  const bout = chapitre === D.chapitres.at(-1) ? D.duree : chapitre.fin;
  const part = (t - chapitre.debut) / (bout - chapitre.debut);
  const ouvert = 1 - doux((t - chapitre.debut - chapitre.ouverture + 0.55) / 0.55);
  fond.style.transform = `scale(${1.16 - 0.1 * part + 0.1 * ouvert}) translateX(${mix(22, -22, part)}px)`;
  fond.style.filter = `brightness(${mix(0.86, 1, ouvert)}) saturate(1.12)`;
  $('#voile').style.background = `linear-gradient(${VERTICAL ? 180 : 90}deg, rgb(5 7 13 / ${mix(0.74, 0.08, ouvert)}) 0%, rgb(5 7 13 / ${mix(0.6, 0.08, ouvert)}) ${VERTICAL ? 28 : 40}%, rgb(5 7 13 / .1) ${VERTICAL ? 46 : 66}%, rgb(5 7 13 / .22) 100%), radial-gradient(ellipse at 50% 45%, transparent 45%, rgb(5 7 13 / .6) 100%)`;
}

async function ouverture(chapitre, t) {
  const age = t - chapitre.debut;
  const visible = age < chapitre.ouverture;
  montrer($('#ouverture'), visible);
  if (!visible) return;
  const ecu = $('#ouverture img');
  ecu.src = (await charger(`${IMAGES}/badges/${chapitre.ecu}.webp`)).src;
  const pose = sortie(age / 0.32);
  const depart = doux((age - chapitre.ouverture + 0.42) / 0.42);
  const { x, y, taille } = PAGE.envolDeLEcu;
  ecu.style.transform = `translate(${depart * x}px, ${depart * y}px) scale(${mix(1.9, 1, pose) * mix(1, taille, depart)})`;
  ecu.style.opacity = borner(age / 0.08);
  const verbe = $('#ouverture h2');
  lever(verbe, chapitre.verbe, age - 0.18);
  verbe.style.opacity = 1 - borner((age - chapitre.ouverture + 0.42) / 0.2);
  const choc = age < 0.3 ? Math.sin(age * 90) * 12 * (1 - age / 0.3) : 0;
  $('#ouverture').style.transform = `translate(${choc}px, ${choc * 0.6}px)`;
}

function prologue(t) {
  const { mesures, phrases } = D.prologue;
  const duree = mesures * D.mesure;
  const visible = t < duree;
  montrer($('#prologue'), visible);
  if (!visible) return;
  const statue = $('#prologue .statue');
  const lumiere = doux(t / 2.6);
  statue.style.transform = `scale(${1.1 - 0.08 * (t / duree)}) translateY(${mix(26, 0, t / duree)}px)`;
  statue.style.filter = `brightness(${mix(0.04, 1.08, lumiere)}) contrast(1.06) drop-shadow(0 0 ${60 * lumiere}px rgb(255 140 60 / .3))`;
  const rang = phrases.findLastIndex(([quand]) => t >= quand);
  const titre = $('#prologue h1');
  montrer(titre, rang >= 0);
  if (rang < 0) return;
  const suivant = phrases[rang + 1]?.[0] ?? duree + 1;
  lever(titre, phrases[rang][1], t - phrases[rang][0], 0.09);
  titre.style.opacity = 1 - borner((t - suivant + 0.25) / 0.25);
}

const DUREE_DU_SCAN = 1.7;
const CARRE = VERTICAL ? { cote: 472, pasX: 502, pasY: 562 } : { cote: 388, pasX: 428, pasY: 462 };

function batirLesCarres() {
  $('#suite .liste > div').replaceChildren(...D.suite.carres.map((carre, rang) => {
    const bloc = document.createElement('section');
    const [colonne, rangee] = VERTICAL ? [rang % 2, Math.floor(rang / 2)] : [Math.floor(rang / 2), rang % 2];
    bloc.style.cssText = `left:${colonne * CARRE.pasX}px;top:${rangee * CARRE.pasY}px;width:${CARRE.cote}px`;
    bloc.innerHTML = '<h3></h3><div class="vue"></div>';
    bloc.firstChild.textContent = carre.titre;
    const vue = bloc.lastChild;
    vue.style.height = `${CARRE.cote}px`;
    if (carre.scene) vue.append(Object.assign(document.createElement('canvas'), { width: CARRE.cote * 2, height: CARRE.cote * 2 }));
    if (carre.photo) vue.insertAdjacentHTML('beforeend', `<div class="scan"><img src="/depot/demo/tournage/images/${carre.photo}" alt=""><i></i></div>`);
    vue.classList.toggle('fondue', Boolean(carre.viseur));
    if (carre.viseur) vue.insertAdjacentHTML('beforeend', '<i class="viseur"></i>');
    if (carre.bulle) vue.insertAdjacentHTML('beforeend', '<p class="bulle"></p>');
    if (carre.dit) vue.insertAdjacentHTML('beforeend', '<div class="echange"><p class="dit"></p><p class="outil"></p><p class="chiffre"></p><p class="detail"></p></div>');
    return bloc;
  }));
}

const poserTexte = (element, texte, avance) => {
  const part = sortie(avance / 0.4);
  element.textContent = texte;
  element.style.opacity = part;
  element.style.transform = `translateY(${(1 - part) * 26}px)`;
};

async function dessinerCarre(bloc, carre, age) {
  const part = sortie(age / 0.42);
  bloc.style.opacity = borner(age / 0.1);
  bloc.style.transform = `scale(${mix(0.7, 1, part) + 0.05 * Math.sin(Math.PI * borner(age / 0.42))})`;
  if (age < 0) return;
  if (carre.scene) {
    const attente = carre.photo ? DUREE_DU_SCAN : 0.25;
    const image = await imageDuRush(carre.scene, carre.images, carre.depart + Math.max(0, age - attente) * (carre.vitesse ?? 1));
    const [x, y, cote] = carre.cadre.map((valeur) => (valeur * image.width) / carre.viewport.width);
    const dessin = bloc.querySelector('canvas').getContext('2d');
    dessin.imageSmoothingQuality = 'high';
    dessin.drawImage(image, x, y, cote, cote, 0, 0, CARRE.cote * 2, CARRE.cote * 2);
  }
  if (carre.photo) {
    const balayage = borner((age - 0.2) / (DUREE_DU_SCAN - 0.4));
    bloc.querySelector('.scan').style.clipPath = `inset(0 0 ${doux((age - DUREE_DU_SCAN + 0.1) / 0.5) * 100}% 0)`;
    bloc.querySelector('.scan i').style.top = `${(1 - Math.abs(1 - 2 * balayage)) * 100}%`;
  }
  if (carre.bulle) poserTexte(bloc.querySelector('.bulle'), carre.bulle, age - 1.1);
  if (carre.dit) for (const [nom, quand] of [['dit', 0.35], ['outil', 1.1], ['chiffre', 1.6], ['detail', 1.75]]) poserTexte(bloc.querySelector(`.${nom}`), carre[nom], age - quand);
}

async function suite(t) {
  const age = t - D.suite.debut;
  const visible = age >= 0 && t < D.suite.fin;
  montrer($('#suite'), visible);
  if (!visible) return;
  const liste = $('#suite .liste > div');
  if (!liste.children.length) batirLesCarres();
  lever($('#suite h1'), D.suite.titre, age);
  if (VERTICAL) liste.style.transform = `translateY(${-CARRE.pasY * D.suite.defilements.reduce((somme, instant) => somme + doux((age - instant + 0.3) / 0.5), 0)}px)`;
  await Promise.all(D.suite.carres.map((carre, rang) => dessinerCarre(liste.children[rang], carre, age - carre.arrivee)));
}

function fin(t) {
  const age = t - D.fin.debut;
  montrer($('#fin'), age >= 0);
  if (age < 0) return;
  $('#fin .mentions').innerHTML = D.fin.mentions.map((ligne) => `<span></span>`).join('<br>');
  $('#fin .mentions').querySelectorAll('span').forEach((ligne, rang) => { ligne.textContent = D.fin.mentions[rang]; });
  const logo = $('#fin .logo');
  const part = sortie(age / 0.6);
  logo.style.transform = `scale(${mix(1.25, 1, part)})`;
  logo.style.opacity = part;
  for (const [nom, quand] of [['.liens', 0.7], ['.offre', 1.2], ['.mentions', 1.6]]) {
    const pose = sortie((age - quand) / 0.6);
    $(`#fin ${nom}`).style.opacity = pose;
    $(`#fin ${nom}`).style.transform = `translateY(${(1 - pose) * 24}px)`;
  }
}

window.duree = D.duree;
window.rendre = async (t) => {
  const chapitre = D.chapitres.findLast(({ debut }) => t >= debut);
  prologue(t);
  montrer($('#ouverture'), false);
  montrer($('#texte'), false);
  for (const nom of ['#camera', '#ordinateur', '#triptyque', '#enseigne']) montrer($(nom), false);
  await suite(t);
  fin(t);
  montrer($('#decor'), Boolean(chapitre));
  if (chapitre) {
    decor(chapitre, t);
    await portail(chapitre);
    if (t < D.suite.debut) {
      await ouverture(chapitre, t);
      const age = t - chapitre.debut;
      const plan = chapitre.plans.findLast(({ debut }) => t >= debut) ?? chapitre.plans[0];
      const premier = plan === chapitre.plans[0];
      const pret = age >= chapitre.ouverture - 0.02;
      montrer($('#texte'), pret);
      if (age > chapitre.ouverture - 0.45) await dessinerPlan(chapitre, plan, Math.max(0, t - plan.debut), premier ? (age - chapitre.ouverture + 0.45) / 0.6 : 1);
      if (pret) {
        $('#rang img').src = (await charger(`${IMAGES}/badges/${chapitre.ecu}.webp`)).src;
        $('#rang b').textContent = chapitre.grec;
        $('#rang span').textContent = chapitre.nom;
        const part = sortie((age - chapitre.ouverture) / 0.4);
        $('#rang div').style.cssText = `opacity:${part};transform:translateX(${(1 - part) * -30}px)`;
      }
    } else {
      $('#voile').style.background = 'radial-gradient(ellipse at 50% 42%, rgb(5 7 13 / .62), rgb(5 7 13 / .82))';
    }
  } else $('#voile').style.background = 'none';
  braises(t, chapitre?.accent ?? '#ff9d57', chapitre ? 0.75 : doux(t / 3));
  const chocs = [...D.chapitres.map(({ debut }) => debut), D.suite.debut, D.fin.debut];
  const dernier = chocs.findLast((instant) => t >= instant);
  $('#eclair').style.opacity = dernier === undefined ? 0 : 0.75 * (1 - sortie((t - dernier) / 0.4));
  $('#noir').style.opacity = Math.max(1 - borner(t / 0.8), borner((t - D.duree + 0.7) / 0.6));
  await Promise.all([...document.images].filter((image) => image.src).map((image) => image.decode().catch(() => {})));
};
await document.fonts.load('800 80px Mona', 'Aé’');
await document.fonts.load('700 40px Grec', 'ΕΦΗΒΟΣ');
for (const { monde } of D.chapitres) await charger(`${IMAGES}/mondes/${monde}/${PAGE.decor}.webp`);
window.prete = true;
