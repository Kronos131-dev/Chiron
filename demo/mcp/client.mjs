// Client MCP minimal pour le compte de démo local : inscription, accord de l'athlète, jeton, puis appels
// d'outils. Il suit le même parcours OAuth qu'un vrai assistant, et ne sait parler qu'à une API locale.
import { createHash, randomBytes } from 'node:crypto';
import { API } from '../commun.mjs';
import { seConnecter } from '../tournage/studio.mjs';

if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(API)) throw new Error('Ce client ne vise que l’API locale.');

const NOM = 'Ton assistant';
const REDIRECTION = 'http://localhost:4300/retour';
const VERSION = '2025-06-18';

const enJson = async (reponse) => {
  if (!reponse.ok) throw new Error(`${reponse.url} : ${reponse.status} ${await reponse.text()}`);
  return reponse.json();
};
const poster = (chemin, corps, entetes = {}) => fetch(API + chemin, {
  method: 'POST', headers: { 'content-type': 'application/json', ...entetes }, body: JSON.stringify(corps),
});

export async function brancherLAssistant() {
  const { jeton } = await seConnecter();
  const secret = randomBytes(32).toString('base64url');
  const client = await enJson(await poster('/mcp/oauth/inscription', {
    client_name: NOM, redirect_uris: [REDIRECTION], token_endpoint_auth_method: 'none',
  }));
  const { url } = await enJson(await poster('/mcp/oauth/autorisation', {
    clientId: client.client_id, redirection: REDIRECTION, defi: createHash('sha256').update(secret).digest('base64url'),
    methode: 'S256', etat: 'demo', accordee: true, lectureSeule: false,
  }, { authorization: `Bearer ${jeton}` }));
  const acces = await enJson(await fetch(`${API}/mcp/oauth/jeton`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code: new URL(url).searchParams.get('code'), redirect_uri: REDIRECTION,
      client_id: client.client_id, code_verifier: secret,
    }),
  }));
  let numero = 0;
  const demander = async (method, params) => {
    const { result, error } = await enJson(await poster('/mcp', { jsonrpc: '2.0', id: ++numero, method, params }, {
      authorization: `Bearer ${acces.access_token}`, 'mcp-protocol-version': VERSION,
    }));
    if (error) throw new Error(`${method} : ${error.message}`);
    return result;
  };
  await demander('initialize', { protocolVersion: VERSION, capabilities: {}, clientInfo: { name: NOM, version: '1' } });
  return {
    outils: async () => (await demander('tools/list', {})).tools,
    appeler: async (name, valeurs = {}) => {
      const { content, isError } = await demander('tools/call', { name, arguments: valeurs });
      const texte = content.map(({ text }) => text ?? '').join('\n');
      if (isError) throw new Error(`${name} : ${texte}`);
      return texte;
    },
  };
}
