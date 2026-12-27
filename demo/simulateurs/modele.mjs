// Faux modèle de langage au protocole OpenAI. Les phrases sont écrites d'avance ; les outils appelés et les
// chiffres cités sont, eux, ceux de l'application : chaque nombre vient de la réponse d'un outil.
import { setTimeout as attendre } from 'node:timers/promises';
import { REPLIQUES, REPAS_EN_PHOTO, REPAS_EN_PHRASE } from './repliques.mjs';

const RALENTI = Number(process.env.DEMO_RALENTI ?? 1);
const patienter = (ms) => attendre(ms * RALENTI);

const lireCorps = async (requete) => {
  let texte = '';
  for await (const morceau of requete) texte += morceau;
  return JSON.parse(texte);
};

const texteDe = (contenu) => (typeof contenu === 'string' ? contenu : (contenu ?? []).map((p) => p.text ?? '').join('\n'));
const aUnePhoto = (messages) => messages.some(({ content }) => Array.isArray(content) && content.some((p) => p.type === 'image_url'));

function numeroDansLaTable(consigne, nom) {
  const ligne = consigne.split('\n').find((l) => l.toLowerCase().includes(nom.toLowerCase()) && /\d/.test(l));
  return Number(ligne?.match(/^\D*(\d+)/)?.[1] ?? 0);
}

function repasStructure({ messages }) {
  const consigne = texteDe(messages[0].content);
  const scene = aUnePhoto(messages) ? REPAS_EN_PHOTO : REPAS_EN_PHRASE;
  const aliments = scene.aliments.map((aliment) => ({
    ligne: 0, type: 'brut', estime: true, etat: 'cuit', lu: false, sansCalories: false,
    kcal: 0, proteines: 0, glucides: 0, lipides: 0, fibres: 0,
    min: Math.round(aliment.grammes * 0.8), max: Math.round(aliment.grammes * 1.25),
    ...aliment,
    numero: numeroDansLaTable(consigne, aliment.table),
    table: undefined,
  }));
  return { aliments, question: scene.question ?? { texte: '', reponses: [] } };
}

async function repondreEnFlux(reponse, { texte, outils }) {
  reponse.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
  const emettre = (delta, fin = null) =>
    reponse.write(`data: ${JSON.stringify({ id: 'demo', object: 'chat.completion.chunk', created: 0, model: 'scenario', choices: [{ index: 0, delta, finish_reason: fin }] })}\n\n`);
  emettre({ role: 'assistant', content: '' });
  await patienter(350);
  if (outils) {
    emettre({
      tool_calls: outils.map(({ nom, arguments: valeurs }, index) => ({
        index, id: `appel-${Date.now()}-${index}`, type: 'function', function: { name: nom, arguments: JSON.stringify(valeurs) },
      })),
    });
    await patienter(150);
  } else {
    for (const mot of texte.match(/\S+\s*/g)) {
      emettre({ content: mot });
      await patienter(38);
    }
  }
  emettre({}, outils ? 'tool_calls' : 'stop');
  reponse.end('data: [DONE]\n\n');
}

function etapeDuCoach(messages) {
  const rang = messages.findLastIndex(({ role }) => role === 'user');
  const demande = texteDe(messages[rang].content).split('</contexte>').at(-1).trim();
  const suite = messages.slice(rang + 1);
  const resultats = suite.filter(({ role }) => role === 'tool').map(({ content }) => texteDe(content));
  const tours = suite.filter(({ role }) => role === 'assistant').length;
  const replique = REPLIQUES.find(({ motif }) => motif.test(demande));
  if (!replique) return { texte: 'Cette démonstration ne connaît que les phrases de son scénario.' };
  return replique.etapes[Math.min(tours, replique.etapes.length - 1)](resultats);
}

export async function modele(requete, reponse, envoyer) {
  const corps = await lireCorps(requete);
  if (corps.stream) return repondreEnFlux(reponse, etapeDuCoach(corps.messages));
  await patienter(900);
  const contenu = JSON.stringify(repasStructure(corps));
  return envoyer({ id: 'demo', object: 'chat.completion', choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: contenu } }] });
}
