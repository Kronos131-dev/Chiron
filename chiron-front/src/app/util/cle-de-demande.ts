import { cleUnique } from '../shared/nutrition';

// WHY: le serveur garde sa réponse sous la clé de la demande. Renvoyer la même demande après une
// coupure doit reprendre la même clé, sinon le repas serait noté deux fois.
export class CleDeDemande {
  private demande: string | null = null;
  private cle = '';

  pour(demande: unknown): string {
    const texte = JSON.stringify(demande);
    if (texte !== this.demande) {
      this.demande = texte;
      this.cle = cleUnique();
    }
    return this.cle;
  }

  aboutie(): void {
    this.demande = null;
  }
}
