// Exécuté dans la page avant l'application : date de la scène, temps ralenti, micro joué.
// Tout tourne « ralenti » fois plus lentement pendant la prise, puis le montage rend sa vitesse à l'image :
// c'est ce qui donne un mouvement fluide sans carte graphique.
({ ralenti, depart }) => {
  const vraiMaintenant = performance.now.bind(performance);
  let palier = { reel: vraiMaintenant(), joue: 0 };
  const ecoule = () => palier.joue + (vraiMaintenant() - palier.reel) / ralenti;
  window.changerLeRalenti = (nouveau) => {
    palier = { reel: vraiMaintenant(), joue: ecoule() };
    ralenti = nouveau;
  };

  const VraieDate = Date;
  globalThis.Date = class extends VraieDate {
    constructor(...valeurs) {
      if (valeurs.length) super(...valeurs);
      else super(depart + ecoule());
    }
    static now() {
      return Math.floor(depart + ecoule());
    }
  };
  performance.now = ecoule;

  const imageSuivante = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (rappel) => imageSuivante(() => rappel(ecoule()));
  const plusTard = window.setTimeout.bind(window);
  window.setTimeout = (rappel, delai = 0, ...reste) => plusTard(rappel, delai * ralenti, ...reste);
  const enBoucle = window.setInterval.bind(window);
  window.setInterval = (rappel, delai = 0, ...reste) => enBoucle(rappel, delai * ralenti, ...reste);

  window.phrasesDuMicro = [];
  class MicroJoue {
    start() {
      const { phrase, attente = 450, parMot = 190 } = window.phrasesDuMicro.shift() ?? { phrase: '' };
      const mots = phrase.split(' ');
      const emettre = (texte, isFinal) => {
        if (this.arrete) return;
        const resultat = Object.assign([{ transcript: texte, confidence: 1 }], { isFinal });
        this.onresult?.({ resultIndex: 0, results: [resultat] });
      };
      setTimeout(() => this.onstart?.(), 40);
      mots.forEach((_, rang) => setTimeout(() => emettre(mots.slice(0, rang + 1).join(' '), false), attente + rang * parMot));
      setTimeout(() => {
        emettre(phrase, true);
        this.onend?.();
      }, attente + mots.length * parMot + 260);
    }
    stop() {
      this.arrete = true;
      this.onend?.();
    }
    abort() {
      this.stop();
    }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = MicroJoue;
};
