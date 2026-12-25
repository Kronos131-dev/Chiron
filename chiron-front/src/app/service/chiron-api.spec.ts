import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ChironApi } from './chiron-api';
import { environment } from '../../environments/environment';

describe('ChironApi', () => {
  let service: ChironApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ChironApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('notes the planned meals of a day under one key', () => {
    service.noterLesPrevus('2026-12-23', 'cle-1', [3, 7]).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/nutrition/journees/2026-12-23/prevus`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ cle: 'cle-1', repasPrevuIds: [3, 7] });
    req.flush({ journee: null, ajoutees: [] });
  });

  describe('updateProgrammesOrder', () => {
    it('sends PUT to /api/programmes/order with the ordered IDs as body', () => {
      service.updateProgrammesOrder('alice', [3, 1, 2]).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/programmes/order?username=alice`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual([3, 1, 2]);
      req.flush(null);
    });

    it('URL-encodes the username param', () => {
      service.updateProgrammesOrder('alice bob', [1]).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/programmes/order?username=alice%20bob`);
      expect(req.request.method).toBe('PUT');
      req.flush(null);
    });
  });

  describe('getActivites', () => {
    it('defaults to 400 days with no source filter', () => {
      service.getActivites().subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/sante/activites?jours=400`);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('forwards an explicit days count and source filter', () => {
      service.getActivites(30, 'CHIRON_MUSCU').subscribe();

      const req = httpMock.expectOne(
        `${environment.apiUrl}/sante/activites?jours=30&source=CHIRON_MUSCU`,
      );
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });
  });

  describe('écran Aujourd hui', () => {
    it.each<[string, () => Observable<unknown>, string]>([
      ['la semaine', () => service.getSemaine(), 'stats/semaine'],
      ['les séances proposées', () => service.getPropositions(), 'programmes/propositions'],
      ['le résumé de santé', () => service.getSanteResume(), 'sante/resume'],
    ])('lit %s', (_, appeler, chemin) => {
      appeler().subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/${chemin}`);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });
  });

  describe('exports du programme', () => {
    const requete = {
      nom: 'Programme force',
      modeleIds: [5, 6],
      seances: [{ seanceId: 30, modeleId: 6 }],
      seancesExclues: [],
    };

    it('liste les exports', () => {
      service.getExports().subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports`);
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('lit le détail d un export', () => {
      service.getExport(9).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports/9`);
      expect(req.request.method).toBe('GET');
      req.flush({});
    });

    it('crée un export avec la sélection en corps', () => {
      service.creerExport(requete).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(requete);
      req.flush({});
    });

    it('modifie la sélection d un export', () => {
      service.modifierExport(9, requete).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports/9`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(requete);
      req.flush({});
    });

    it('supprime un export', () => {
      service.supprimerExport(9).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports/9`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });

    it('télécharge le classeur en blob', () => {
      service.telechargerExport(9).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}/exports/9/telecharger`);
      expect(req.request.method).toBe('GET');
      expect(req.request.responseType).toBe('blob');
      req.flush(new Blob(['x']));
    });

    it('lit la version texte pour une IA', () => {
      let recu = '';
      service.getExportMarkdown(9).subscribe((texte) => (recu = texte));

      const req = httpMock.expectOne(`${environment.apiUrl}/exports/9/markdown`);
      expect(req.request.method).toBe('GET');
      expect(req.request.responseType).toBe('text');
      req.flush('# Programme');
      expect(recu).toBe('# Programme');
    });
  });

  it('envoie la phrase dictée et la séance affichée, sans rien enregistrer', () => {
    const demande = {
      phrase: '8 à 80',
      courant: null,
      exercices: [],
      conseil: null,
      langue: 'fr',
    };
    service.comprendreLaCommande(demande).subscribe();

    const requete = httpMock.expectOne((r) => r.url.endsWith('/seances/commande'));
    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual(demande);
    requete.flush({ question: false, actions: [] });
  });
});
