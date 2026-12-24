import { Injectable, signal } from '@angular/core';

export type TonNotification = 'succes' | 'erreur' | 'info';

export interface ActionNotification {
  libelle: string;
  executer: () => void;
}

export interface Notification {
  id: number;
  ton: TonNotification;
  texte: string;
  action?: ActionNotification;
}

const DUREE_MS = 4500;
const DUREE_LONGUE_MS = 8000;
const NOMBRE_MAX = 3;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly file = signal<Notification[]>([]);
  private prochainId = 1;

  readonly visibles = this.file.asReadonly();

  succes(texte: string, action?: ActionNotification): number {
    return this.montrer('succes', texte, action);
  }

  erreur(texte: string, action?: ActionNotification): void {
    this.montrer('erreur', texte, action);
  }

  info(texte: string, action?: ActionNotification): void {
    this.montrer('info', texte, action);
  }

  fermer(id: number): void {
    this.file.update((file) => file.filter((n) => n.id !== id));
  }

  private montrer(ton: TonNotification, texte: string, action?: ActionNotification): number {
    const id = this.prochainId++;
    this.file.update((file) => [...file, { id, ton, texte, action }].slice(-NOMBRE_MAX));
    setTimeout(() => this.fermer(id), action || ton === 'erreur' ? DUREE_LONGUE_MS : DUREE_MS);
    return id;
  }
}
