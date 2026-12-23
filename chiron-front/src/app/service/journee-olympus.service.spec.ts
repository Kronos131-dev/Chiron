import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { EMPTY } from 'rxjs';
import { expect, it } from 'vitest';
import { decalerLeJour, jourIso } from '../util/dates';
import { ChironApi } from './chiron-api';
import { JourneeOlympusService } from './journee-olympus.service';

@Component({ template: '' })
class Page {}

it('garde le jour choisi entre les pages d Olympus et l oublie en sortant', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: Page }]),
      { provide: ChironApi, useValue: { getJournee: () => EMPTY, getBilans: () => EMPTY } },
    ],
  });
  const router = TestBed.inject(Router);
  const journee = TestBed.inject(JourneeOlympusService);
  const aujourdhui = jourIso(new Date());
  const veille = decalerLeJour(aujourdhui, -1);
  await router.navigateByUrl('/nutrition');
  journee.allerAu(veille);

  await router.navigateByUrl('/nutrition/repas');
  expect(journee.jour()).toBe(veille);

  await router.navigateByUrl('/');
  expect(journee.jour()).toBe(aujourdhui);
});
