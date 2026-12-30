import { Injectable, computed, signal } from '@angular/core';
import { groupesPour } from '../shared/catalogue';
import { AuthService } from './auth.service';
import { ChironApi, Sexe } from './chiron-api';

@Injectable({ providedIn: 'root' })
export class OrdreMuscles {
  private readonly sexe = signal<Sexe | null>(null);
  private athlete: string | null = null;

  readonly groupes = computed(() => groupesPour(this.sexe()));

  constructor(
    private api: ChironApi,
    private auth: AuthService,
  ) {}

  charger(): void {
    const athlete = this.auth.getUsername();
    if (athlete !== this.athlete) this.sexe.set(null);
    this.athlete = athlete;
    this.api.getSexe().subscribe({
      next: (sexe) => {
        if (athlete === this.athlete) this.sexe.set(sexe);
      },
      error: () => undefined,
    });
  }
}
