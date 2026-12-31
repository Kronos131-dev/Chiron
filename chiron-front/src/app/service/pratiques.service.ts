import { Injectable, computed, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ChironApi, ExercicePratique } from './chiron-api';

@Injectable({ providedIn: 'root' })
export class PratiquesService {
  private readonly pratiques = signal<ExercicePratique[]>([]);
  private athlete: string | null = null;

  readonly fois = computed<ReadonlyMap<number, number>>(
    () => new Map(this.pratiques().map(({ definitionId, fois }) => [definitionId, fois])),
  );

  constructor(
    private api: ChironApi,
    private auth: AuthService,
  ) {}

  charger(): void {
    const athlete = this.auth.getUsername();
    if (athlete !== this.athlete) this.pratiques.set([]);
    this.athlete = athlete;
    this.api.getPratiques().subscribe({
      next: (pratiques) => {
        if (athlete === this.athlete) this.pratiques.set(pratiques);
      },
      error: () => undefined,
    });
  }
}
