import { DialogRef } from '@angular/cdk/dialog';
import { AfterViewInit, Component, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ChironApi } from '../../../service/chiron-api';
import { creerDetecteur, DetecteurDeCodes } from '../../../service/code-barres';
import { vibrerFort } from '../../../service/haptique';
import { TranslatePipe } from '../../../service/translate.pipe';
import { Aliment } from '../../../shared/nutrition';
import { Bouton } from '../../ui/bouton/bouton';
import { Champ } from '../../ui/champ/champ';
import { Saisie } from '../../ui/champ/saisie';
import { Feuille } from '../../ui/feuille/feuille';

const CADENCE_MS = 180;
const CODE = /^\d{8,14}$/;

@Component({
  selector: 'app-scanner',
  imports: [Bouton, Champ, Feuille, Saisie, TranslatePipe],
  templateUrl: './scanner.html',
})
export class Scanner implements AfterViewInit, OnDestroy {
  protected readonly etat = signal<'ouverture' | 'lecture' | 'recherche' | 'sansCamera'>(
    'ouverture',
  );
  protected readonly probleme = signal('');
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  private flux: MediaStream | null = null;
  private minuterie: ReturnType<typeof setTimeout> | null = null;
  private detecteur: DetecteurDeCodes | null = null;
  private fermee = false;

  constructor(
    private api: ChironApi,
    private reference: DialogRef<Aliment>,
  ) {}

  ngAfterViewInit(): void {
    void this.ouvrir();
  }

  ngOnDestroy(): void {
    this.fermee = true;
    if (this.minuterie !== null) clearTimeout(this.minuterie);
    this.flux?.getTracks().forEach((piste) => piste.stop());
  }

  protected chercher(code: string): void {
    const propre = code.replace(/\s/g, '');
    if (!CODE.test(propre)) {
      this.probleme.set('scanner.codeInvalide');
      return;
    }
    const reprendre = this.etat() === 'sansCamera' ? 'sansCamera' : 'lecture';
    this.etat.set('recherche');
    this.probleme.set('');
    this.api.getAlimentParCode(propre).subscribe({
      next: (aliment) => this.reference.close(aliment),
      error: (erreur: unknown) => {
        const absent = erreur instanceof HttpErrorResponse && erreur.status === 404;
        this.probleme.set(absent ? 'scanner.inconnu' : 'scanner.echec');
        this.etat.set(reprendre);
        if (reprendre === 'lecture') this.programmer();
      },
    });
  }

  private async ouvrir(): Promise<void> {
    try {
      const flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
      });
      if (this.fermee) {
        flux.getTracks().forEach((piste) => piste.stop());
        return;
      }
      this.flux = flux;
      this.video().nativeElement.srcObject = flux;
      await this.video().nativeElement.play();
      this.detecteur = await creerDetecteur();
      this.etat.set('lecture');
      this.programmer();
    } catch {
      this.flux?.getTracks().forEach((piste) => piste.stop());
      this.etat.set('sansCamera');
    }
  }

  private programmer(): void {
    if (!this.fermee) this.minuterie = setTimeout(() => void this.lire(), CADENCE_MS);
  }

  private async lire(): Promise<void> {
    const codes = await this.detecteur!.detect(this.video().nativeElement).catch(() => []);
    if (this.fermee || this.etat() !== 'lecture') return;
    const code = codes.map(({ rawValue }) => rawValue).find((valeur) => CODE.test(valeur));
    if (!code) {
      this.programmer();
      return;
    }
    vibrerFort();
    this.chercher(code);
  }
}
