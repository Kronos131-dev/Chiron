import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { phosphorMagnifyingGlass, phosphorShieldStar } from '@ng-icons/phosphor-icons/regular';
import { AuthService } from '../../service/auth.service';
import { ChironApi, Profil } from '../../service/chiron-api';
import { TranslatePipe } from '../../service/translate.pipe';
import { mondeDuNiveau, niveauValide } from '../../shared/mondes';
import { TIERS } from '../../shared/tiers';
import { normaliser } from '../../util/recherche';
import { HeaderComponent } from '../shared/header/header';
import { Avatar } from '../ui/avatar/avatar';
import { Bouton } from '../ui/bouton/bouton';
import { Saisie } from '../ui/champ/saisie';
import { Etat } from '../ui/etat/etat';

interface Athlete {
  nom: string;
  photo: string | null;
  estAdmin: boolean;
  niveau: number;
  rang: string;
  decor: string;
}

const ICONE_PAR_DEFAUT = 'default_icon.png';

@Component({
  selector: 'app-agora',
  imports: [Avatar, Bouton, Etat, HeaderComponent, NgIcon, RouterLink, Saisie, TranslatePipe],
  providers: [provideIcons({ phosphorMagnifyingGlass, phosphorShieldStar })],
  templateUrl: './agora.html',
})
export class Agora {
  protected readonly athletes = signal<Athlete[] | null>(null);
  protected readonly echec = signal(false);
  protected readonly recherche = signal('');
  protected readonly visibles = computed(() => {
    const cherche = normaliser(this.recherche());
    return (this.athletes() ?? []).filter(({ nom }) => normaliser(nom).includes(cherche));
  });

  constructor(
    private chironApi: ChironApi,
    private authService: AuthService,
  ) {
    this.charger();
  }

  protected charger(): void {
    this.echec.set(false);
    this.chironApi.getAgoraParticipants(this.authService.getUsername() ?? '').subscribe({
      next: (profils) =>
        this.athletes.set(
          profils
            .map((profil) => this.athlete(profil))
            .sort((a, b) => b.niveau - a.niveau || a.nom.localeCompare(b.nom)),
        ),
      error: () => this.echec.set(true),
    });
  }

  private athlete({ username, icon, isAdmin, performanceTierLevel }: Profil): Athlete {
    const niveau = niveauValide(performanceTierLevel);
    return {
      nom: username,
      photo: icon && icon !== ICONE_PAR_DEFAUT ? this.chironApi.getImageUrl(icon) : null,
      estAdmin: isAdmin,
      niveau,
      rang: TIERS[niveau - 1].name,
      decor: `${mondeDuNiveau(niveau).dossier}/decor-tel.webp`,
    };
  }
}
