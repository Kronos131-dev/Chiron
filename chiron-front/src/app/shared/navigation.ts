export interface SectionNav {
  chemin: string;
  cle: string;
}

export interface OngletNav {
  chemin: string;
  cle: string;
  icone: string;
  iconeActive: string;
  sections: SectionNav[];
  prefixes: string[];
}

export const ONGLETS_NAV: OngletNav[] = [
  {
    chemin: '/',
    cle: 'nav.aujourdhui',
    icone: 'phosphorHouse',
    iconeActive: 'phosphorHouseFill',
    sections: [],
    prefixes: [],
  },
  {
    chemin: '/programme',
    cle: 'nav.seances',
    icone: 'phosphorBarbell',
    iconeActive: 'phosphorBarbellFill',
    sections: [
      { chemin: '/programme', cle: 'nav.programmes' },
      { chemin: '/journal', cle: 'nav.journal' },
      { chemin: '/bibliotheque', cle: 'nav.exercices' },
    ],
    prefixes: ['/programme', '/journal', '/bibliotheque', '/exercice', '/session'],
  },
  {
    chemin: '/chat',
    cle: 'nav.coach',
    icone: 'phosphorChatCircleText',
    iconeActive: 'phosphorChatCircleTextFill',
    sections: [],
    prefixes: ['/chat'],
  },
  {
    chemin: '/fitbit',
    cle: 'nav.sante',
    icone: 'phosphorHeartbeat',
    iconeActive: 'phosphorHeartbeatFill',
    sections: [],
    prefixes: ['/fitbit'],
  },
  {
    chemin: '/agora',
    cle: 'nav.agora',
    icone: 'phosphorUsersThree',
    iconeActive: 'phosphorUsersThreeFill',
    sections: [],
    prefixes: ['/agora'],
  },
  {
    chemin: '/nutrition',
    cle: 'nav.nutrition',
    icone: 'phosphorForkKnife',
    iconeActive: 'phosphorForkKnifeFill',
    sections: [
      { chemin: '/nutrition', cle: 'nav.bilan' },
      { chemin: '/nutrition/repas', cle: 'nav.repas' },
      { chemin: '/nutrition/semaine', cle: 'nav.semaineType' },
      { chemin: '/nutrition/objectifs', cle: 'nav.objectifs' },
    ],
    prefixes: ['/nutrition'],
  },
];

const SECTIONS_DE_PROGRES: SectionNav[] = [
  { chemin: '/statistics', cle: 'nav.statistiques' },
  { chemin: '/tresor', cle: 'nav.rangs' },
];

const GROUPES_DE_SECTIONS = [...ONGLETS_NAV.map(({ sections }) => sections), SECTIONS_DE_PROGRES];

export const RACINE_OLYMPUS = '/nutrition';

export const ONGLETS_OLYMPUS: OngletNav[] = [
  {
    chemin: '/',
    cle: 'nav.chiron',
    icone: 'phosphorArrowLeft',
    iconeActive: 'phosphorArrowLeft',
    sections: [],
    prefixes: [],
  },
  {
    chemin: RACINE_OLYMPUS,
    cle: 'nav.bilan',
    icone: 'phosphorChartDonut',
    iconeActive: 'phosphorChartDonutFill',
    sections: [],
    prefixes: [],
  },
  {
    chemin: '/nutrition/repas',
    cle: 'nav.repas',
    icone: 'phosphorForkKnife',
    iconeActive: 'phosphorForkKnifeFill',
    sections: [],
    prefixes: [],
  },
  {
    chemin: '/nutrition/semaine',
    cle: 'nav.semaineType',
    icone: 'phosphorCalendarBlank',
    iconeActive: 'phosphorCalendarBlankFill',
    sections: [],
    prefixes: [],
  },
  {
    chemin: '/nutrition/objectifs',
    cle: 'nav.objectifs',
    icone: 'phosphorTarget',
    iconeActive: 'phosphorTargetFill',
    sections: [],
    prefixes: [],
  },
];

const SANS_NAVIGATION = [
  '/login',
  '/connexion-google',
  '/reset-password',
  '/ios',
  '/onboarding',
  '/autoriser',
];
const EDITEUR_DE_PROGRAMME = /^\/programme\/(new|[^/]+\/edit)$/;
const FICHE_D_ATHLETE = /^\/(profile|tresor)\/[^/]+$/;
const SEANCE = '/session';
const SEANCE_CONSULTEE = /[?&](from=journal|external=true)(&|$)/;

export function cheminSeul(url: string): string {
  return url.split(/[?#]/)[0] || '/';
}

function commencePar(chemin: string, prefixe: string): boolean {
  return chemin === prefixe || chemin.startsWith(`${prefixe}/`);
}

export function indexDeLOnglet(url: string): number {
  const chemin = FICHE_D_ATHLETE.test(cheminSeul(url)) ? '/agora' : cheminSeul(url);
  return ONGLETS_NAV.findIndex((onglet) =>
    onglet.chemin === '/'
      ? chemin === '/'
      : onglet.prefixes.some((prefixe) => commencePar(chemin, prefixe)),
  );
}

export function estOlympus(url: string): boolean {
  return commencePar(cheminSeul(url), RACINE_OLYMPUS);
}

export function ongletsDe(url: string): OngletNav[] {
  return estOlympus(url) ? ONGLETS_OLYMPUS : ONGLETS_NAV;
}

export function sectionsDe(url: string): SectionNav[] {
  const chemin = cheminSeul(url);
  return (
    GROUPES_DE_SECTIONS.find((sections) => sections.some((section) => section.chemin === chemin)) ??
    []
  );
}

export function sectionsHorsOnglet(url: string): boolean {
  return sectionsDe(url).length > 0 && indexDeLOnglet(url) < 0;
}

export function estImmersif(url: string): boolean {
  const chemin = cheminSeul(url);
  if (commencePar(chemin, SEANCE)) return !SEANCE_CONSULTEE.test(url);
  return EDITEUR_DE_PROGRAMME.test(chemin);
}

export function montreLaNavigation(url: string): boolean {
  const chemin = cheminSeul(url);
  if (commencePar(chemin, SEANCE)) return SEANCE_CONSULTEE.test(url);
  if (EDITEUR_DE_PROGRAMME.test(chemin)) return false;
  return !SANS_NAVIGATION.some((prefixe) => commencePar(chemin, prefixe));
}

// WHY: le glissement ne vaut qu'à la racine d'un onglet. Dans un éditeur ou une séance, un
// mouvement horizontal appartient à la page, et l'emporter ailleurs perdrait ce qui y est saisi.
export function ongletVoisin(url: string, sens: 1 | -1): string | null {
  if (estOlympus(url)) return pageOlympusVoisine(url, sens);
  const actuel = ONGLETS_NAV.findIndex((onglet) => onglet.chemin === cheminSeul(url));
  if (actuel < 0) return null;
  return ONGLETS_NAV[actuel + sens]?.chemin ?? null;
}

function pageOlympusVoisine(url: string, sens: 1 | -1): string | null {
  const pages = ONGLETS_OLYMPUS.filter(({ chemin }) => estOlympus(chemin));
  const actuelle = pages.findIndex(({ chemin }) => chemin === cheminSeul(url));
  if (actuelle < 0) return null;
  return pages[actuelle + sens]?.chemin ?? null;
}
