import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../service/auth.service';
import { ChironApi, ExerciceDefinitionDto } from '../../service/chiron-api';
import { DialogueService } from '../../service/dialogue.service';
import { ExercisePickerComponent } from '../shared/exercise-picker/exercise-picker';
import { ProgrammeBuilder } from './programme-builder';

const serie = (poids: number, reps: number) => ({ poids, reps, degressifs: [] });
const PROGRAMME = {
  id: 7,
  titre: 'Push',
  utilisateur: { username: 'alice' },
  exercices: [
    { id: 31, nom: 'Développé couché', series: [serie(80, 8), serie(80, 8)] },
    { id: 32, nom: 'Dips', series: [serie(0, 10)] },
  ],
};
const definition = (id: number, nomFr: string, typeEquipement: string) =>
  ({
    id,
    nomFr,
    nomEn: nomFr,
    typeEquipement,
    cardioType: null,
    wodType: null,
  }) as unknown as ExerciceDefinitionDto;

describe('ProgrammeBuilder', () => {
  let fixture: ComponentFixture<ProgrammeBuilder>;
  let page: HTMLElement;
  let naviguer: ReturnType<typeof vi.spyOn>;
  const api = {
    getProfile: () => EMPTY,
    getCatalogue: () => of([]),
    getExerciceImageUrl: () => '',
    getProgrammeById: vi.fn(),
    getPassagePrecedent: vi.fn(),
    sauvegarderProgramme: vi.fn(),
  };
  const dialogue = { confirmer: vi.fn() };

  beforeEach(() => {
    localStorage.setItem('chiron_lang', 'fr');
    api.getProgrammeById.mockReset().mockReturnValue(of(structuredClone(PROGRAMME)));
    api.getPassagePrecedent.mockReset().mockReturnValue(of(null));
    api.sauvegarderProgramme.mockReset().mockReturnValue(of('ID: 9'));
    dialogue.confirmer.mockReset().mockResolvedValue(false);
    TestBed.configureTestingModule({
      imports: [ProgrammeBuilder],
      providers: [
        provideRouter([]),
        { provide: ChironApi, useValue: api },
        { provide: DialogueService, useValue: dialogue },
        { provide: AuthService, useValue: { getUsername: () => 'alice' } },
      ],
    });
    naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  function ouvrir(entrees: Record<string, string> = {}): void {
    fixture = TestBed.createComponent(ProgrammeBuilder);
    Object.entries(entrees).forEach(([nom, valeur]) => fixture.componentRef.setInput(nom, valeur));
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  function choisir(def: ExerciceDefinitionDto): void {
    fixture.debugElement
      .query(By.directive(ExercisePickerComponent))
      .componentInstance.addFromDefinition.emit(def);
    fixture.detectChanges();
  }

  function saisir(libelle: string, valeur: string): void {
    const champ = page.querySelector<HTMLInputElement>(`[aria-label="${libelle}"]`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  const enregistrer = () =>
    [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Enregistrer')!;
  const envoye = () => api.sauvegarderProgramme.mock.calls[0];

  it('ne laisse pas enregistrer un programme vide', () => {
    ouvrir();
    expect(enregistrer().disabled).toBe(true);
  });

  it('crée un programme avec des valeurs prêtes à servir', () => {
    ouvrir();
    choisir(definition(1, 'Squat', 'BARRE'));
    choisir(definition(2, 'Pompes', 'POIDS_DU_CORPS'));
    enregistrer().click();

    const [, programme] = envoye();
    expect(programme).toMatchObject({ id: null, titre: 'Nouveau programme', historique: false });
    expect(
      programme.exercices.map((e: any) => [e.nom, e.series[0].poids, e.series[0].reps]),
    ).toEqual([
      ['Squat', 20, 8],
      ['Pompes', 0, 8],
    ]);
    expect(naviguer).toHaveBeenCalledWith(['/programme']);
  });

  it('reprend les charges de la dernière fois, sans la trace GPS', () => {
    api.getPassagePrecedent.mockReturnValue(
      of({ exercice: { series: [{ ...serie(92.5, 5), courseTraceId: 44 }, serie(92.5, 4)] } }),
    );
    ouvrir();
    choisir(definition(1, 'Squat', 'BARRE'));
    enregistrer().click();

    const [exercice] = envoye()[1].exercices;
    expect(exercice.series.map((s: any) => [s.poids, s.reps, s.courseTraceId])).toEqual([
      [92.5, 5, null],
      [92.5, 4, null],
    ]);
  });

  it('accepte la virgule et reporte la charge sur les séries suivantes', () => {
    ouvrir({ id: '7' });
    saisir('Poids (kg), série 1', '82,5');
    enregistrer().click();

    expect(envoye()[1].id).toBe(7);
    expect(envoye()[1].exercices[0].series.map((s: any) => s.poids)).toEqual([82.5, 82.5]);
  });

  it("compose pour un athlète suivi et le dit à l'écran", () => {
    ouvrir({ asUser: 'milo' });
    expect(page.textContent).toContain('Programme de milo');
    choisir(definition(1, 'Squat', 'BARRE'));
    enregistrer().click();

    expect(envoye()[2]).toBe('milo');
    expect(naviguer).toHaveBeenCalledWith(['/profile', 'milo']);
  });

  it('prévient avant de perdre des modifications, et seulement dans ce cas', async () => {
    ouvrir({ id: '7' });
    expect(fixture.componentInstance.peutQuitter()).toBe(true);

    saisir('Poids (kg), série 1', '90');
    expect(await fixture.componentInstance.peutQuitter()).toBe(false);

    enregistrer().click();
    expect(fixture.componentInstance.peutQuitter()).toBe(true);
  });

  it("garde la saisie quand l'enregistrement échoue", () => {
    api.sauvegarderProgramme.mockReturnValue(throwError(() => new Error('500')));
    ouvrir({ id: '7' });
    saisir('Poids (kg), série 1', '90');
    enregistrer().click();
    fixture.detectChanges();

    expect(naviguer).not.toHaveBeenCalled();
    expect(enregistrer().disabled).toBe(false);
  });
});
