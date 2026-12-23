import { PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { estNatif } from './plateforme';

export interface EtatRepos {
  fin: number;
  duree: number;
}

export interface TextesRepos {
  titre: string;
  suite: string;
  fini: string;
  plus: string;
  passer: string;
}

interface ChironReposPlugin {
  demarrer(options: EtatRepos & TextesRepos): Promise<void>;
  arreter(): Promise<void>;
  etat(): Promise<EtatRepos>;
  addListener(
    evenement: 'change',
    ecouter: (etat: EtatRepos) => void,
  ): Promise<PluginListenerHandle>;
}

const ChironRepos = registerPlugin<ChironReposPlugin>('ChironRepos');

export function confierLeRepos(etat: EtatRepos, textes: TextesRepos): void {
  if (estNatif()) ChironRepos.demarrer({ ...etat, ...textes }).catch(() => undefined);
}

export function annulerLeRepos(): void {
  if (estNatif()) ChironRepos.arreter().catch(() => undefined);
}

// WHY: « +15 s » et « Passer » se touchent aussi depuis la notification, écran verrouillé. L'écran
// doit alors suivre le téléphone, et non l'inverse.
export function suivreLeReposNatif(ecouter: (etat: EtatRepos) => void): void {
  if (!estNatif()) return;
  ChironRepos.addListener('change', ecouter).catch(() => undefined);
  ChironRepos.etat()
    .then(ecouter)
    .catch(() => undefined);
}
