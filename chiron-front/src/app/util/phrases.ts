const FIN_DE_PHRASE = /[.!?…:]+\s+|\n+/;

// WHY: la voix lit une réponse encore en train de s'écrire. Une phrase ne part que terminée : couper
// à la virgule de « 82,5 » ou au milieu d'un mot s'entendrait.
export class Phrases {
  private reste = '';

  ajouter(morceau: string): string[] {
    this.reste += morceau;
    const completes: string[] = [];
    for (let fin = FIN_DE_PHRASE.exec(this.reste); fin; fin = FIN_DE_PHRASE.exec(this.reste)) {
      const limite = fin.index + fin[0].length;
      completes.push(this.reste.slice(0, limite));
      this.reste = this.reste.slice(limite);
    }
    return completes.map(aVoixHaute).filter(Boolean);
  }

  finir(): string[] {
    const derniere = aVoixHaute(this.reste);
    this.reste = '';
    return derniere ? [derniere] : [];
  }
}

export function aVoixHaute(texte: string): string {
  return texte
    .replace(/^\s*(?:#+|[-*•]|\d+\.)\s+/gm, '')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
