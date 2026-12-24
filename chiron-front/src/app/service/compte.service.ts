import { Injectable, computed, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ChironApi } from './chiron-api';
import { RappelHebdoService } from './rappel-hebdo.service';

export interface ProfilCompte {
  username: string;
  icon: string | null;
  isAdmin: boolean | null;
  performanceTierLevel: number;
}

const ICONE_PAR_DEFAUT = 'default_icon.png';

@Injectable({ providedIn: 'root' })
export class CompteService {
  private readonly profil = signal<ProfilCompte | null>(null);
  private demande: string | null = null;

  readonly nom = signal('');
  readonly estAdmin = computed(() => this.profil()?.isAdmin === true);
  readonly niveauDeRang = computed(() => this.profil()?.performanceTierLevel ?? 0);
  readonly avatar = computed(() => {
    const icone = this.profil()?.icon;
    return icone && icone !== ICONE_PAR_DEFAUT ? this.chironApi.getImageUrl(icone) : null;
  });

  constructor(
    private authService: AuthService,
    private chironApi: ChironApi,
    private rappel: RappelHebdoService,
  ) {}

  charger(): void {
    const nom = this.authService.getUsername();
    if (!nom || nom === this.demande) return;
    this.demande = nom;
    this.nom.set(nom);
    this.profil.set(null);
    this.rafraichir();
  }

  rafraichir(): void {
    const nom = this.demande;
    if (!nom) return;
    this.chironApi.getProfile(nom, nom).subscribe({
      next: (profil: ProfilCompte) => {
        if (nom === this.demande) this.profil.set(profil);
      },
      error: () => {
        this.demande = null;
      },
    });
  }

  seDeconnecter(): void {
    this.demande = null;
    this.nom.set('');
    this.profil.set(null);
    this.rappel.oublier().catch(() => undefined);
    this.authService.logout();
  }
}
