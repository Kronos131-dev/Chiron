// WHY: seules restent les expressions qui ne veulent rien dire d'autre en français. « dix » devenait
// « dips », « lait » devenait « legs » et « touche » devenait « push » : la correction abîmait plus de
// phrases qu'elle n'en sauvait. Le coach comprend les autres déformations grâce au contexte.
const CORRECTIONS: [RegExp, string][] = [
  [/(?<!\p{L})(juste presse|geste presse|chaise presse)(?!\p{L})/giu, 'chest press'],
  [/(?<!\p{L})(bain tu presses|bain de presse)(?!\p{L})/giu, 'bench press'],
  [/(?<!\p{L})(pack deck|bec dec)(?!\p{L})/giu, 'pec deck'],
  [/(?<!\p{L})(dès de lift|tête lift)(?!\p{L})/giu, 'deadlift'],
  [/(?<!\p{L})(la poule donne|la poule down)(?!\p{L})/giu, 'lat pulldown'],
  [/(?<!\p{L})(poule up)(?!\p{L})/giu, 'pull up'],
  [/(?<!\p{L})(l'ex presse|lait presse)(?!\p{L})/giu, 'leg press'],
  [/(?<!\p{L})(l'ex tension)(?!\p{L})/giu, 'leg extension'],
  [/(?<!\p{L})(o a h p|eau h p)(?!\p{L})/giu, 'OHP'],
];

export function corrigerVocabulaire(transcript: string): string {
  return CORRECTIONS.reduce(
    (texte, [motif, remplacement]) => texte.replace(motif, remplacement),
    transcript,
  );
}
