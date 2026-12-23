import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, Profil } from '../../service/chiron-api';
import { I18nService } from '../../service/i18n.service';
import { Agora } from './agora';

const athlete = (username: string, performanceTierLevel: number): Partial<Profil> => ({
  username,
  performanceTierLevel,
  icon: null,
  isAdmin: false,
});

describe('Agora', () => {
  let fixture: ComponentFixture<Agora>;
  const api = { getAgoraParticipants: vi.fn(), getProfile: vi.fn(() => of({})) };

  const ouvrir = async () => {
    TestBed.configureTestingModule({
      imports: [Agora],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: AuthService, useValue: { getUsername: () => 'Danae' } },
      ],
    });
    TestBed.inject(I18nService).setLang('fr');
    fixture = TestBed.createComponent(Agora);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };
  const liens = (page: HTMLElement) => [...page.querySelectorAll<HTMLAnchorElement>('main li a')];

  beforeEach(() => vi.clearAllMocks());

  it('range les athlètes du plus haut rang au plus bas, chacun avec un lien', async () => {
    api.getAgoraParticipants.mockReturnValue(of([athlete('Milon', 2), athlete('Atalante', 7)]));
    const page = await ouvrir();
    expect(liens(page).map((lien) => lien.getAttribute('href'))).toEqual([
      '/profile/Atalante',
      '/profile/Milon',
    ]);
    expect(liens(page)[0].textContent).toContain('Dieu');
  });

  it('cherche sans tenir compte des accents et annonce quand personne ne répond', async () => {
    api.getAgoraParticipants.mockReturnValue(of([athlete('Hélène', 3), athlete('Milon', 2)]));
    const page = await ouvrir();
    const champ = page.querySelector<HTMLInputElement>('input[type=search]')!;
    const chercher = (texte: string) => {
      champ.value = texte;
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    chercher('helene');
    expect(liens(page)).toHaveLength(1);
    chercher('zzz');
    expect(liens(page)).toHaveLength(0);
    expect(page.querySelector('[role=status]')!.textContent).toContain('Aucun athlète');
  });

  it('propose de réessayer quand la liste ne vient pas', async () => {
    api.getAgoraParticipants.mockReturnValue(throwError(() => new Error('réseau')));
    const page = await ouvrir();
    api.getAgoraParticipants.mockReturnValue(of([athlete('Milon', 2)]));
    [...page.querySelectorAll('button')].find((b) => b.textContent!.includes('essayer'))!.click();
    fixture.detectChanges();
    expect(liens(page)).toHaveLength(1);
  });
});
