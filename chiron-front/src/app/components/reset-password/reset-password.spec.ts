import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChironApi } from '../../service/chiron-api';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let fixture: ComponentFixture<ResetPassword>;
  const chironApi = { resetPassword: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    chironApi.resetPassword.mockReset().mockReturnValue(of({}));
  });

  function ouvrir(token: string | null): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: chironApi },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } },
        },
      ],
    });
    fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  async function choisir(element: HTMLElement, motDePasse: string, confirmation = motDePasse) {
    await fixture.whenStable();
    const [premier, second] = Array.from(element.querySelectorAll('input'));
    premier.value = motDePasse;
    premier.dispatchEvent(new Event('input'));
    second.value = confirmation;
    second.dispatchEvent(new Event('input'));
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
  }

  it('envoie le nouveau mot de passe avec le jeton du lien', async () => {
    const element = ouvrir('jeton-42');

    await choisir(element, 'Pelion-1879');

    expect(chironApi.resetPassword).toHaveBeenCalledWith('jeton-42', 'Pelion-1879');
  });

  it('refuse un mot de passe trop court ou mal recopié', async () => {
    const element = ouvrir('jeton-42');

    await choisir(element, 'court', 'autre');

    expect(element.textContent).toContain('Au moins 6 caractères');
    expect(element.textContent).toContain('Les deux mots de passe sont différents.');
    expect(chironApi.resetPassword).not.toHaveBeenCalled();
  });

  it('prévient quand le lien est incomplet', () => {
    expect(ouvrir(null).textContent).toContain('Ce lien est incomplet');
  });

  it('explique un lien expiré', async () => {
    chironApi.resetPassword.mockReturnValue(
      throwError(() => ({ error: { message: 'Lien expiré' } })),
    );
    const element = ouvrir('jeton-42');

    await choisir(element, 'Pelion-1879');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Lien expiré');
  });
});
