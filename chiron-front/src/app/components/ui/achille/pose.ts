import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

export type Triplet = [number, number, number];

export interface Bras {
  main?: Triplet;
  avecLeBuste?: boolean;
  avecLaTete?: boolean;
  coude?: Triplet;
  bras?: Triplet;
  avant?: Triplet;
  prise?: Triplet;
  paume?: Triplet;
  pouce?: Triplet;
  vide?: boolean;
  tendue?: boolean;
  auPoignet?: boolean;
  poignet?: number;
  haussement?: number;
  omoplates?: number;
}

export interface Jambe {
  pied?: Triplet;
  genou?: Triplet;
  cuisse?: Triplet;
  tibia?: Triplet;
  talon?: number;
  ouverture?: number;
  pointe?: Triplet;
  versant?: number;
  avecLeBassin?: boolean;
}

export interface Pose {
  bassin: Triplet;
  penche?: number;
  roulis?: number;
  lacet?: number;
  roule?: number;
  dos?: number;
  torsion?: number;
  flanc?: number;
  tete?: number;
  regard?: number;
  oreille?: number;
  menton?: number;
  haussement?: number;
  omoplates?: number;
  bras: Bras;
  brasDroit?: Bras;
  jambe: Jambe;
  jambeDroite?: Jambe;
  objet?: Triplet;
  vol?: number;
  cloche?: number;
  bascule?: number;
  epaulee?: number;
}

export interface Repos {
  reperes: Record<string, Triplet>;
  pli: Triplet;
  sol: number;
}

export type Cote = 'G' | 'D';

export interface MainPosee {
  poignet: Vector3;
  prise: Vector3;
  axe: Vector3;
  orientation: Quaternion;
  aPlat: boolean;
  tient: boolean;
}

export interface CorpsPose {
  os: Map<string, { position: Vector3; rotation: Quaternion }>;
  mains: Record<Cote, MainPosee>;
  chevilles: Record<Cote, Vector3>;
  articulations: Vector3[];
  objet: Vector3;
  bascule: Quaternion;
  epaulee: number;
}

export const DU_POIGNET_A_LA_PRISE = 0.0815;
const PAUME_VERS_LES_DOIGTS = 0.019;
const PRONATION_AU_REPOS = 90;
const TORSION_MAX_DE_L_AVANT_BRAS = 65;
const PART_DE_TORSION_EN_HAUT = 0.45;
const MONTEE_DE_L_EPAULE = 24;
const PRESQUE_TENDU = 0.12;
const GLISSEMENT_DE_L_OMOPLATE = 0.34;
const PASSES_DE_L_EPAULE = 6;
const REPRISES_DE_L_OMOPLATE = 3;
const ARTICULATIONS = [
  ['epaule', 'clavicule', 'brasHaut'],
  ['coude', 'brasBas', 'avantHaut'],
  ['hanche', 'bassin', 'cuisseHaut'],
  ['genou', 'cuisseBas', 'jambe'],
  ['cheville', 'jambe', 'pied'],
] as const;
const AVANT = new Vector3(0, 0, 1);
const HAUT = new Vector3(0, 1, 0);
const DROITE = new Vector3(1, 0, 0);

const versVecteur = ([x, y, z]: Triplet, cote = 1) => new Vector3(x * cote, y, z);

function repere(axe: Vector3, devant: Vector3): Quaternion {
  const y = axe.clone().normalize();
  const x = y.clone().cross(devant);
  if (x.lengthSq() < 1e-8) x.copy(Math.abs(y.x) < 0.9 ? DROITE : AVANT).cross(y);
  x.normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
}

function tourner(axe: Vector3, degres = 0): Quaternion {
  return new Quaternion().setFromAxisAngle(axe, MathUtils.degToRad(degres));
}

function perpendiculaire(vecteur: Vector3, axe: Vector3, secours: Vector3): Vector3 {
  const resultat = vecteur.clone().addScaledVector(axe, -vecteur.dot(axe));
  if (resultat.lengthSq() < 1e-6) resultat.copy(secours).addScaledVector(axe, -secours.dot(axe));
  return resultat.normalize();
}

function plier(depart: Vector3, but: Vector3, l1: number, l2: number, vers: Vector3): Vector3 {
  const axe = but.clone().sub(depart);
  const distance = MathUtils.clamp(axe.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.0005);
  axe.normalize();
  const cosinus = (l1 * l1 + distance * distance - l2 * l2) / (2 * l1 * distance);
  const cote = perpendiculaire(vers, axe, HAUT);
  return depart
    .clone()
    .addScaledVector(axe, l1 * cosinus)
    .addScaledVector(cote, l1 * Math.sqrt(Math.max(0, 1 - cosinus * cosinus)));
}

// WHY: couché sur le flanc ou à quatre pattes, « devant » ne veut plus rien dire dans l'espace de la
// pièce. Un membre peut donc se décrire vu du corps ; il est ramené au monde au moment d'être posé.
function versLeMonde<Membre extends Bras | Jambe>(
  membre: Membre,
  axes: (keyof Membre)[],
  rotation: Quaternion,
  cote: Cote,
): Membre {
  const signe = cote === 'G' ? 1 : -1;
  const tournes = axes
    .filter((axe) => membre[axe])
    .map((axe) => {
      const { x, y, z } = versVecteur(membre[axe] as Triplet, signe).applyQuaternion(rotation);
      return [axe, [x * signe, y, z]];
    });
  return { ...membre, ...Object.fromEntries(tournes) };
}

const REPERE_DE_CHAQUE_OS: Record<string, string> = {
  epaule: 'epaule',
  coude: 'coude',
  hanche: 'hanche',
  genou: 'genou',
  cheville: 'cheville',
  brasHaut: 'epaule',
  brasBas: 'epaule',
  avantHaut: 'coude',
  avantBas: 'coude',
  cuisseHaut: 'hanche',
  cuisseBas: 'hanche',
  jambe: 'genou',
  pied: 'cheville',
  orteils: 'orteils',
};

export class Squelette {
  private readonly r: Record<string, Vector3>;

  constructor(private readonly repos: Repos) {
    this.r = Object.fromEntries(
      Object.entries(repos.reperes).map(([nom, lieu]) => [nom, versVecteur(lieu)]),
    );
  }

  auRepos(nom: string, cote: Cote | '' = ''): Vector3 {
    const lieu = this.r[nom].clone();
    if (cote === 'G') lieu.x *= -1;
    return lieu;
  }

  pivot(nom: string): Vector3 {
    const cote = nom.endsWith('G') ? 'G' : nom.endsWith('D') ? 'D' : '';
    if (nom.startsWith('clavicule')) return new Vector3(cote === 'G' ? 0.03 : -0.03, 1.44, 0.01);
    return this.auRepos(cote ? REPERE_DE_CHAQUE_OS[nom.slice(0, -1)] : nom, cote);
  }

  longueur(de: string, a: string): number {
    return this.r[de].distanceTo(this.r[a]);
  }

  poser(pose: Pose): CorpsPose {
    const os: CorpsPose['os'] = new Map();
    const bassin = versVecteur(pose.bassin);
    const qBassin = tourner(HAUT, pose.lacet)
      .multiply(tourner(DROITE, pose.penche))
      .multiply(tourner(AVANT, pose.roulis))
      .multiply(tourner(HAUT, pose.roule));
    os.set('bassin', { position: bassin, rotation: qBassin });

    const demi = tourner(HAUT, (pose.torsion ?? 0) / 2)
      .multiply(tourner(AVANT, (pose.flanc ?? 0) / 2))
      .multiply(tourner(DROITE, (pose.dos ?? 0) / 2));
    const lombes = this.suivre(bassin, qBassin, 'bassin', 'lombes');
    const qLombes = qBassin.clone().multiply(demi);
    os.set('lombes', { position: lombes, rotation: qLombes });
    const thorax = this.suivre(lombes, qLombes, 'lombes', 'thorax');
    const qThorax = qLombes.clone().multiply(demi);
    os.set('thorax', { position: thorax, rotation: qThorax });
    const cou = this.suivre(thorax, qThorax, 'thorax', 'cou');
    const demiTete = tourner(HAUT, (pose.regard ?? 0) / 2)
      .multiply(tourner(AVANT, (pose.oreille ?? 0) / 2))
      .multiply(tourner(DROITE, (pose.tete ?? 0) / 2));
    const avancee = tourner(DROITE, pose.menton ?? 0);
    const qCou = qThorax.clone().multiply(demiTete).multiply(avancee);
    os.set('cou', { position: cou, rotation: qCou });
    const tete = this.suivre(cou, qCou, 'cou', 'tete');
    const qTete = qCou.clone().multiply(avancee.clone().invert()).multiply(demiTete);
    os.set('tete', { position: tete, rotation: qTete });
    const sommet = this.suivre(tete, qTete, 'tete', 'sommet');
    os.set('sommet', { position: sommet, rotation: qTete });

    const articulations = [bassin, thorax, tete, sommet];
    const mains = {} as CorpsPose['mains'];
    const chevilles = {} as CorpsPose['chevilles'];
    for (const cote of ['G', 'D'] as const) {
      const droite = cote === 'D';
      const bras = droite ? (pose.brasDroit ?? pose.bras) : pose.bras;
      const jambe = droite ? (pose.jambeDroite ?? pose.jambe) : pose.jambe;
      mains[cote] = this.poserLeBras(os, thorax, qThorax, bras, cote, pose);
      chevilles[cote] = this.poserLaJambe(os, bassin, qBassin, jambe, cote);
      this.assouplir(os, cote);
      articulations.push(
        mains[cote].prise,
        chevilles[cote],
        os.get(`avantHaut${cote}`)!.position,
        os.get(`jambe${cote}`)!.position,
        os.get(`orteils${cote}`)!.position,
      );
    }
    return {
      os,
      mains,
      chevilles,
      articulations,
      objet: this.objetEnMains(mains, pose),
      bascule: tourner(DROITE, pose.bascule),
      epaulee: MathUtils.clamp(pose.epaulee ?? 0, 0, 1),
    };
  }

  // WHY: une balle lancée quitte les mains d'où qu'elles soient. Son vol se compte donc de la main au
  // but, avec sa cloche ; donner ses positions en dur la ferait sauter au moment du lâcher.
  private objetEnMains(
    mains: CorpsPose['mains'],
    { objet, vol = 0, cloche = 0 }: Pick<Pose, 'objet' | 'vol' | 'cloche'>,
  ): Vector3 {
    const enMains = mains.G.prise.clone().add(mains.D.prise).multiplyScalar(0.5);
    if (!objet) return enMains;
    const part = MathUtils.clamp(vol, 0, 1);
    enMains.lerp(versVecteur(objet), part);
    enMains.y += 4 * cloche * part * (1 - part);
    return enMains;
  }

  // WHY: une main posée au sol se donne en coordonnées du monde, une main levée en direction, une
  // barre aux épaules dans le repère du buste. Interpoler entre deux de ces écritures envoie le bras
  // n'importe où ; un geste qui les mélange est donc réécrit dans une seule avant d'être joué.
  harmoniser(poses: Pose[]): Pose[] {
    const melange = (ecritures: string[]) => new Set(ecritures).size > 1;
    const unSeulBras = poses.every(({ brasDroit }) => !brasDroit);
    const uneSeuleJambe = poses.every(({ jambeDroite }) => !jambeDroite);
    const bras = (cote: Cote) => (pose: Pose) =>
      cote === 'D' ? (pose.brasDroit ?? pose.bras) : pose.bras;
    const jambe = (cote: Cote) => (pose: Pose) =>
      cote === 'D' ? (pose.jambeDroite ?? pose.jambe) : pose.jambe;
    const [brasG, brasD] = (['G', 'D'] as const).map((cote) =>
      melange(
        poses
          .map(bras(cote))
          .map(({ main, avecLeBuste, avecLaTete, auPoignet }) =>
            [main, avecLeBuste, avecLaTete, auPoignet].map(Boolean).join(),
          ),
      ),
    );
    const [jambeG, jambeD] = (['G', 'D'] as const).map((cote) =>
      melange(
        poses.map(jambe(cote)).map(({ pied, avecLeBassin }) => `${!!pied} ${!!avecLeBassin}`),
      ),
    );
    if (!brasG && !brasD && !jambeG && !jambeD) return poses;
    return poses.map((pose) => {
      const posee = this.poser(pose);
      return {
        ...pose,
        ...(!unSeulBras && { brasDroit: bras('D')(pose) }),
        ...(!uneSeuleJambe && { jambeDroite: jambe('D')(pose) }),
        ...(brasG && { bras: this.brasVuDuBuste(posee, pose.bras, 'G') }),
        ...(brasD && { brasDroit: this.brasVuDuBuste(posee, bras('D')(pose), 'D') }),
        ...(jambeG && { jambe: this.jambeEnDirections(posee, pose.jambe, 'G') }),
        ...(jambeD && { jambeDroite: this.jambeEnDirections(posee, jambe('D')(pose), 'D') }),
      };
    });
  }

  private brasVuDuBuste({ os, mains }: CorpsPose, ecrit: Bras, cote: Cote): Bras {
    const signe = cote === 'G' ? 1 : -1;
    const bras = ecrit.avecLaTete ? mainDansLeMonde(ecrit, os.get('tete')!.rotation, cote) : ecrit;
    const { position, rotation } = os.get('thorax')!;
    const versLeBuste = rotation.clone().invert();
    const epaule = os.get(`brasHaut${cote}`)!.position;
    const coude = os.get(`avantHaut${cote}`)!.position;
    const { poignet } = mains[cote];
    const main = poignet.clone().sub(position).applyQuaternion(versLeBuste);
    main.add(this.auRepos('thorax'));
    const pli = coude.clone().sub(epaule.clone().add(poignet).multiplyScalar(0.5));
    pli.applyQuaternion(versLeBuste);
    return {
      main: [main.x * signe, main.y, main.z],
      coude: [pli.x * signe, pli.y, pli.z],
      avecLeBuste: true,
      auPoignet: true,
      ...(bras.poignet !== undefined && { poignet: bras.poignet }),
      ...(bras.haussement !== undefined && { haussement: bras.haussement }),
      ...(bras.omoplates !== undefined && { omoplates: bras.omoplates }),
      ...(bras.vide && { vide: true }),
      ...(bras.tendue && { tendue: true }),
      ...(bras.pouce && { pouce: bras.pouce }),
      ...(bras.paume ? { paume: bras.paume } : { prise: bras.prise ?? [-1, 0, 0] }),
    };
  }

  private jambeEnDirections({ os, chevilles }: CorpsPose, jambe: Jambe, cote: Cote): Jambe {
    const signe = cote === 'G' ? 1 : -1;
    const hanche = os.get(`cuisseHaut${cote}`)!.position;
    const genou = os.get(`jambe${cote}`)!.position;
    const direction = (vecteur: Vector3): Triplet => [vecteur.x * signe, vecteur.y, vecteur.z];
    const pointe = AVANT.clone().applyQuaternion(os.get(`pied${cote}`)!.rotation);
    return {
      cuisse: direction(genou.clone().sub(hanche)),
      tibia: direction(chevilles[cote].clone().sub(genou)),
      pointe: direction(pointe),
      ...(jambe.genou && { genou: jambe.genou }),
    };
  }

  private assouplir(os: CorpsPose['os'], cote: Cote): void {
    for (const [nom, avant, apres] of ARTICULATIONS) {
      const amont = os.get(avant === 'bassin' ? avant : `${avant}${cote}`)!;
      const aval = os.get(`${apres}${cote}`)!;
      os.set(`${nom}${cote}`, {
        position: aval.position,
        rotation: amont.rotation.clone().slerp(aval.rotation, 0.5),
      });
    }
  }

  private suivre(
    lieu: Vector3,
    rotation: Quaternion,
    de: string,
    a: string,
    cote: Cote | '' = '',
  ): Vector3 {
    return this.auRepos(a, cote)
      .sub(this.auRepos(de, de === 'thorax' || de === 'bassin' ? '' : cote))
      .applyQuaternion(rotation)
      .add(lieu);
  }

  // WHY: l'omoplate glisse sur les côtes de quelques centimètres pour prolonger un bras tendu. Sans ce
  // glissement, une main posée au bout de sa portée flotterait juste devant son appui.
  private allonger(
    allonge: Quaternion,
    epaule: Vector3,
    racine: Vector3,
    but: Vector3,
    portee: number,
  ): void {
    const versLeBut = but.clone().sub(epaule);
    const manque = versLeBut.length() - portee;
    if (manque <= 0) return;
    const levier = epaule.clone().sub(racine);
    const tire = levier
      .clone()
      .add(versLeBut.setLength(manque * 1.2))
      .normalize();
    allonge.premultiply(new Quaternion().setFromUnitVectors(levier.normalize(), tire));
    const angle = 2 * Math.acos(Math.min(1, Math.abs(allonge.w)));
    if (angle > GLISSEMENT_DE_L_OMOPLATE) {
      allonge.slerp(new Quaternion(), 1 - GLISSEMENT_DE_L_OMOPLATE / angle);
    }
  }

  private poserLeBras(
    os: CorpsPose['os'],
    thorax: Vector3,
    qThorax: Quaternion,
    vuDuCorps: Bras,
    cote: Cote,
    tronc: Pick<Pose, 'haussement' | 'omoplates'>,
  ): MainPosee {
    const tete = os.get('tete')!;
    const bras = brasDansLeMonde(vuDuCorps, qThorax, tete.rotation, cote);
    const haussement = bras.haussement ?? tronc.haussement ?? 0;
    const omoplates = bras.omoplates ?? tronc.omoplates ?? 0;
    const signe = cote === 'G' ? 1 : -1;
    const racine = new Vector3(0.03 * signe, 1.44, 0.01);
    const lieuDeRacine = racine
      .clone()
      .sub(this.auRepos('thorax'))
      .applyQuaternion(qThorax)
      .add(thorax);
    const l1 = this.longueur('epaule', 'coude');
    const l2 = this.longueur('coude', 'poignet');
    const haut = HAUT.clone().applyQuaternion(qThorax);
    const but = bras.main && versVecteur(bras.main, signe);
    if (but && bras.avecLaTete) {
      but.sub(this.auRepos('tete')).applyQuaternion(tete.rotation).add(tete.position);
    } else if (but && bras.avecLeBuste) {
      but.sub(this.auRepos('thorax')).applyQuaternion(qThorax).add(thorax);
    }
    const versLeCoude = versVecteur(bras.coude ?? [0.4, -0.6, -0.7], signe);
    if (bras.main && bras.avecLeBuste) versLeCoude.applyQuaternion(qThorax);
    const portee = bras.paume || bras.tendue || bras.auPoignet ? 0 : DU_POIGNET_A_LA_PRISE;

    let montee = haussement;
    let rotation = qThorax;
    let epaule = new Vector3();
    let coude = new Vector3();
    let poignet = new Vector3();
    const allonge = new Quaternion();
    for (let passe = 0; passe < PASSES_DE_L_EPAULE; passe++) {
      const levee = qThorax
        .clone()
        .multiply(tourner(HAUT, omoplates * signe))
        .multiply(tourner(AVANT, montee * signe));
      const situer = () => {
        rotation = allonge.clone().multiply(levee);
        epaule = this.auRepos('epaule', cote)
          .sub(racine)
          .applyQuaternion(rotation)
          .add(lieuDeRacine);
      };
      allonge.identity();
      situer();
      if (but) {
        for (let reprise = 0; reprise < REPRISES_DE_L_OMOPLATE; reprise++) {
          this.allonger(allonge, epaule, lieuDeRacine, but, l1 + l2 + portee);
          situer();
        }
        coude = plier(epaule, but, l1, l2 + portee, versLeCoude);
        poignet = but.clone().sub(coude).setLength(l2).add(coude);
      } else {
        coude = versVecteur(bras.bras!, signe).setLength(l1).add(epaule);
        poignet = versVecteur(bras.avant!, signe).setLength(l2).add(coude);
      }
      const elevation = coude.clone().sub(epaule).normalize().dot(haut);
      montee = haussement + MathUtils.clamp((elevation + 0.35) / 1.3, 0, 1) * MONTEE_DE_L_EPAULE;
    }

    const u = coude.clone().sub(epaule).normalize();
    const f = poignet.clone().sub(coude).normalize();
    const pli = perpendiculaire(f, u, versLeCoude.clone().negate());
    if (u.angleTo(f) < PRESQUE_TENDU)
      pli.copy(perpendiculaire(versLeCoude.clone().negate(), u, AVANT));
    const pliAuRepos = versVecteur(this.repos.pli, signe);
    const uRepos = this.auRepos('coude', cote).sub(this.auRepos('epaule', cote)).normalize();
    const fRepos = this.auRepos('poignet', cote).sub(this.auRepos('coude', cote)).normalize();

    const qBas = repere(u, pli).multiply(repere(uRepos, pliAuRepos).invert());
    const uSuivi = uRepos.clone().applyQuaternion(rotation);
    const qLibre = new Quaternion().setFromUnitVectors(uSuivi, u).multiply(rotation);
    os.set(`clavicule${cote}`, { position: lieuDeRacine, rotation });
    os.set(`brasHaut${cote}`, {
      position: epaule,
      rotation: qLibre.clone().slerp(qBas, PART_DE_TORSION_EN_HAUT),
    });
    os.set(`brasBas${cote}`, { position: epaule, rotation: qBas });

    const pliAvant =
      u.angleTo(f) < PRESQUE_TENDU
        ? perpendiculaire(pli, f, AVANT)
        : perpendiculaire(u.clone().negate(), f, pli);
    const qAvant = repere(f, pliAvant).multiply(repere(fRepos, pliAuRepos).invert());
    os.set(`avantHaut${cote}`, { position: coude, rotation: qAvant });

    const main = this.orienterLaMain(bras, f, poignet, signe);
    const dosDeLaMain = AVANT.clone().applyQuaternion(main.orientation);
    const paume = perpendiculaire(dosDeLaMain.negate(), f, pliAvant);
    const angle = Math.atan2(paume.clone().dot(f.clone().cross(pliAvant)), paume.dot(pliAvant));
    const pronation = MathUtils.euclideanModulo(
      MathUtils.radToDeg(angle) * -signe + PRONATION_AU_REPOS,
      360,
    );
    const torsion = MathUtils.clamp(
      (pronation - 2 * PRONATION_AU_REPOS) * -signe * 0.6,
      -TORSION_MAX_DE_L_AVANT_BRAS,
      TORSION_MAX_DE_L_AVANT_BRAS,
    );
    os.set(`avantBas${cote}`, {
      position: coude,
      rotation: tourner(f, torsion).multiply(qAvant),
    });
    return main;
  }

  private orienterLaMain(bras: Bras, f: Vector3, poignet: Vector3, signe: number): MainPosee {
    if (bras.paume) {
      const doigts = versVecteur(bras.paume, signe).normalize();
      const versLePouce = versVecteur(bras.pouce ?? POUCE_VERS_LE_CORPS, signe);
      const x = perpendiculaire(versLePouce, doigts, AVANT).multiplyScalar(signe);
      const orientation = new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(x.clone(), doigts, x.clone().cross(doigts)),
      );
      return { poignet, prise: poignet.clone(), axe: x, orientation, aPlat: true, tient: false };
    }
    const pouce = perpendiculaire(versVecteur(bras.prise ?? [-1, 0, 0], signe), f, HAUT);
    const x = pouce.clone().multiplyScalar(signe);
    if (bras.tendue) {
      const orientation = new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(x.clone(), f.clone(), x.clone().cross(f)),
      );
      return {
        poignet,
        prise: poignet.clone(),
        axe: pouce,
        orientation,
        aPlat: true,
        tient: false,
      };
    }
    const doigts = f.clone().applyQuaternion(tourner(x, -(bras.poignet ?? 0)));
    const z = x.clone().cross(doigts);
    const orientation = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(x, doigts, z),
    );
    const prise = poignet
      .clone()
      .addScaledVector(doigts, DU_POIGNET_A_LA_PRISE)
      .addScaledVector(z, -PAUME_VERS_LES_DOIGTS);
    return { poignet, prise, axe: pouce, orientation, aPlat: false, tient: !bras.vide };
  }

  private poserLaJambe(
    os: CorpsPose['os'],
    bassin: Vector3,
    qBassin: Quaternion,
    vueDuCorps: Jambe,
    cote: Cote,
  ): Vector3 {
    const jambe = vueDuCorps.avecLeBassin
      ? versLeMonde(vueDuCorps, ['cuisse', 'tibia', 'genou', 'pointe'], qBassin, cote)
      : vueDuCorps;
    const signe = cote === 'G' ? 1 : -1;
    const hanche = this.suivre(bassin, qBassin, 'bassin', 'hanche', cote);
    const l1 = this.longueur('hanche', 'genou');
    const l2 = this.longueur('genou', 'cheville');
    const hauteur = this.r['cheville'].y - this.repos.sol;
    const talonAuxOrteils = this.r['orteils'].z - this.r['cheville'].z;
    const versLeGenou = versVecteur(jambe.genou ?? [0.25, 0, 1], signe);
    const semelle = tourner(HAUT, (jambe.ouverture ?? 0) * signe);
    const uRepos = this.auRepos('genou', cote).sub(this.auRepos('hanche', cote));
    const laisserSuivre = (u: Vector3) =>
      new Quaternion()
        .setFromUnitVectors(uRepos.clone().normalize().applyQuaternion(qBassin), u)
        .multiply(qBassin);
    const devantDeLaCuisse = (auGenou: Vector3) =>
      AVANT.clone().applyQuaternion(laisserSuivre(auGenou.clone().sub(hanche).normalize()));
    let genou: Vector3;
    let cheville: Vector3;
    let orteils = AVANT.clone().applyQuaternion(semelle);

    if (jambe.pied) {
      const talon = MathUtils.degToRad(jambe.talon ?? 0);
      const appui = versVecteur(jambe.pied, signe).addScaledVector(orteils, talonAuxOrteils);
      cheville = appui
        .clone()
        .addScaledVector(orteils, hauteur * Math.sin(talon) - talonAuxOrteils * Math.cos(talon));
      cheville.y += hauteur * Math.cos(talon) + talonAuxOrteils * Math.sin(talon);
      orteils.multiplyScalar(Math.cos(talon)).addScaledVector(HAUT, -Math.sin(talon));
      genou = plier(hanche, cheville, l1, l2, versLeGenou);
    } else {
      genou = versVecteur(jambe.cuisse!, signe).setLength(l1).add(hanche);
      if (!jambe.genou) versLeGenou.copy(devantDeLaCuisse(genou));
      cheville = versVecteur(jambe.tibia!, signe).setLength(l2).add(genou);
    }

    const u = genou.clone().sub(hanche).normalize();
    const f = cheville.clone().sub(genou).normalize();
    const devant = perpendiculaire(u.clone().sub(f), u, versLeGenou);
    if (u.angleTo(f) < PRESQUE_TENDU) devant.copy(perpendiculaire(versLeGenou, u, AVANT));
    const devantTibia =
      u.angleTo(f) < PRESQUE_TENDU
        ? perpendiculaire(devant, f, versLeGenou)
        : perpendiculaire(u, f, devant);
    if (jambe.pointe) orteils = versVecteur(jambe.pointe, signe).normalize();
    else if (!jambe.pied) orteils = devantTibia.clone().addScaledVector(f, 0.45).normalize();

    const fRepos = this.auRepos('cheville', cote).sub(this.auRepos('genou', cote));
    const qBas = repere(u, devant).multiply(repere(uRepos, AVANT).invert());
    const qLibre = laisserSuivre(u);
    os.set(`cuisseHaut${cote}`, { position: hanche, rotation: qLibre.slerp(qBas, 0.5) });
    os.set(`cuisseBas${cote}`, { position: hanche, rotation: qBas });
    os.set(`jambe${cote}`, {
      position: genou,
      rotation: repere(f, devantTibia).multiply(repere(fRepos, AVANT).invert()),
    });
    const dessus = perpendiculaire(f.clone().negate(), orteils, HAUT);
    const qPied = tourner(orteils, (jambe.versant ?? 0) * signe)
      .multiply(repere(orteils, dessus))
      .multiply(repere(AVANT, HAUT).invert());
    os.set(`pied${cote}`, { position: cheville, rotation: qPied });
    const pli = tourner(DROITE, jambe.pied ? -Math.max(0, jambe.talon ?? 0) : 0);
    os.set(`orteils${cote}`, {
      position: this.suivre(cheville, qPied, 'cheville', 'orteils', cote),
      rotation: qPied.clone().multiply(pli),
    });
    return cheville;
  }
}

const mainDansLeMonde = (bras: Bras, tete: Quaternion, cote: Cote): Bras =>
  versLeMonde(bras, ['prise', 'paume', 'pouce'], tete, cote);

// WHY: une main croisée derrière la nuque suit le crâne, pas les épaules : dès que le menton descend,
// une main donnée dans le repère du buste reste en l'air. Le coude, lui, se donne toujours au buste.
function brasDansLeMonde(bras: Bras, buste: Quaternion, tete: Quaternion, cote: Cote): Bras {
  if (bras.avecLaTete) return mainDansLeMonde(bras, tete, cote);
  if (!bras.avecLeBuste || bras.main) return bras;
  return versLeMonde(bras, ['bras', 'avant', 'coude', 'prise', 'paume', 'pouce'], buste, cote);
}

const POUCE_VERS_LE_CORPS: Triplet = [-1, 0, 0];
const DIRECTIONS = new Set([
  'bras',
  'avant',
  'cuisse',
  'tibia',
  'pointe',
  'prise',
  'paume',
  'pouce',
]);

type Valeur = number | boolean | Triplet | Bras | Jambe | undefined;

interface Troncon {
  avant: number;
  apres: number;
  longueur: number;
  part: number;
}

function pivoter(a: Triplet, b: Triplet, part: number): Triplet {
  const depart = versVecteur(a).normalize();
  const rotation = new Quaternion().setFromUnitVectors(depart, versVecteur(b).normalize());
  return depart.applyQuaternion(new Quaternion().slerp(rotation, part)).toArray() as Triplet;
}

const unitaire = (triplet: Triplet) => versVecteur(triplet).normalize().toArray() as Triplet;

// WHY: une courbe lisse déborde de ses points de passage. Pour un pied posé, déborder veut dire
// s'enfoncer dans le sol ou glisser dessus : sa pente s'annule là où il s'arrête ou rebrousse chemin.
const sansDeborder = (pente: number, voisine: number, corde: number): number => {
  if (voisine * corde <= 0) return 0;
  return (
    Math.sign(corde) * Math.min(Math.abs(pente), 3 * Math.min(Math.abs(voisine), Math.abs(corde)))
  );
};

function courber(
  [veille, a, b, lendemain]: [number, number, number, number],
  { avant, apres, longueur, part }: Troncon,
  ancre = false,
): number {
  const pente = (de: number, vers: number, duree: number) => (duree ? (vers - de) / duree : 0);
  const corde = pente(a, b, longueur);
  const tangente = (autre: number, voisine: number) => {
    const lisse = voisine ? (autre * longueur + corde * voisine) / (longueur + voisine) : corde;
    return ancre && voisine ? sansDeborder(lisse, autre, corde) : lisse;
  };
  const depart = tangente(pente(veille, a, avant), avant) * longueur;
  const arrivee = tangente(pente(b, lendemain, apres), apres) * longueur;
  const [carre, cube] = [part * part, part * part * part];
  return (
    a * (2 * cube - 3 * carre + 1) +
    depart * (cube - 2 * carre + part) +
    b * (3 * carre - 2 * cube) +
    arrivee * (cube - carre)
  );
}

function entreDeux(cle: string, valeurs: Valeur[], troncon: Troncon): Valeur {
  if (cle === 'pouce') valeurs = valeurs.map((valeur) => valeur ?? POUCE_VERS_LE_CORPS);
  const [veille, a, b, lendemain] = valeurs;
  if (valeurs.some((valeur) => typeof valeur === 'number')) {
    const nombres = valeurs.map((valeur) => (valeur as number) ?? 0);
    return courber(nombres as [number, number, number, number], troncon);
  }
  if (cle === 'paume' && (!a || !b)) return troncon.part < 0.5 ? a : b;
  if (a === undefined || b === undefined || typeof a === 'boolean') return a ?? b;
  if (Array.isArray(a) && Array.isArray(b)) {
    const direction = DIRECTIONS.has(cle);
    if (direction && !troncon.avant && !troncon.apres) return pivoter(a, b, troncon.part);
    const points = [veille ?? a, a, b, lendemain ?? b] as Triplet[];
    const lieux = direction ? points.map(unitaire) : points;
    const lieu = [0, 1, 2].map((axe) =>
      courber(
        lieux.map((point) => point[axe]) as [number, number, number, number],
        troncon,
        cle === 'pied',
      ),
    ) as Triplet;
    return direction ? unitaire(lieu) : lieu;
  }
  return fondre([veille ?? a, a, b, lendemain ?? b] as Bras[], troncon);
}

function fondre<T extends object>(etats: T[], troncon: Troncon): T {
  const cles = [...new Set(etats.slice(1, 3).flatMap(Object.keys))] as (keyof T & string)[];
  return Object.fromEntries(
    cles.map((cle) => [
      cle,
      entreDeux(
        cle,
        etats.map((etat) => etat[cle] as Valeur),
        troncon,
      ),
    ]),
  ) as T;
}

function completer(poses: Pose[]): Pose[] {
  const deuxBras = poses.some(({ brasDroit }) => brasDroit);
  const deuxJambes = poses.some(({ jambeDroite }) => jambeDroite);
  return poses.map((pose) => ({
    ...pose,
    ...(deuxBras && { brasDroit: pose.brasDroit ?? pose.bras }),
    ...(deuxJambes && { jambeDroite: pose.jambeDroite ?? pose.jambe }),
  }));
}

export interface Jalon {
  part: number;
  pose: Pose;
}

export function parcourir(jalons: Jalon[], part: number): Pose {
  const dernier = jalons.length - 1;
  const suivant = jalons.findIndex((jalon) => jalon.part > part);
  const depuis = suivant < 0 ? dernier - 1 : Math.max(0, suivant - 1);
  const [veille, a, b, lendemain] = [-1, 0, 1, 2].map(
    (pas) => jalons[Math.max(0, Math.min(dernier, depuis + pas))],
  );
  const longueur = b.part - a.part;
  return fondre(completer([veille.pose, a.pose, b.pose, lendemain.pose]), {
    avant: a.part - veille.part,
    apres: lendemain.part - b.part,
    longueur,
    part: (part - a.part) / longueur,
  });
}

export const interpoler = (a: Pose, b: Pose, part: number): Pose =>
  parcourir(
    [
      { part: 0, pose: a },
      { part: 1, pose: b },
    ],
    part,
  );
