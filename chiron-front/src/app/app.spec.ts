import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { EMPTY } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { ActiveSessionService } from './service/active-session.service';

@Component({ template: '' })
class Page {}

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    history.replaceState(null, '', '/');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: '**', component: Page }]),
        { provide: SwUpdate, useValue: { isEnabled: false, versionUpdates: EMPTY } },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the router outlet and bottom navigation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
    expect(compiled.querySelector('nav')).toBeTruthy();
  });

  it('remet l’athlète devant la séance qu’Android a fermée', async () => {
    TestBed.inject(ActiveSessionService).start('12', 'Push', []);
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');

    await vi.waitFor(() => expect(router.url).toBe('/session/12'));
  });

  it('respecte la page demandée au lancement, séance en cours ou non', async () => {
    TestBed.inject(ActiveSessionService).start('12', 'Push', []);
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/nutrition');
    await new Promise((suite) => setTimeout(suite, 60));

    expect(router.url).toBe('/nutrition');
  });
});
