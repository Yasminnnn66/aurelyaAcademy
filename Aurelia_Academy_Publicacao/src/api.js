import { db } from './supabase.js';
// O JavaScript envia os dados. Todo o SQL e as regras ficam no PHP.
async function requisicao(acao, dados, metodo) {
  const publica = acao === 'catalogo' || acao === 'conselho';
  const headers = { Accept: 'application/json' };
  if (!publica) {
    const session = await db.auth.getSession();
    if (session.error) throw session.error;
    const token = session.data.session?.access_token;
    if (!token) throw new Error('Sua sessão terminou. Entre novamente.');
    // Cabeçalho próprio, para não conflitar com a autenticação da hospedagem.
    headers['X-Aurelia-Session'] = token;
  }
  const parametros = new URLSearchParams({ acao });
  for (const [campo, valor] of Object.entries(dados)) parametros.set(campo, valor ?? '');
  const url = '/api/dados.php' + (metodo === 'GET' ? '?' + parametros : '');
  const options = { method: metodo, headers, cache: 'no-store', credentials: 'same-origin' };
  if (metodo === 'POST') options.body = parametros;
  const resposta = await fetch(url, options);
  let json;
  try { json = await resposta.json(); }
  catch {
    const tipo = resposta.headers.get('content-type') || '';
    const id = resposta.headers.get('x-vercel-id') || '';
    console.warn('Resposta inesperada da API', { acao, status: resposta.status, tipo, id });
    throw new Error('Resposta inesperada do servidor (' + resposta.status + ', ' + acao + '). Atualize a página e tente novamente.');
  }
  if (!resposta.ok || json.error) throw json.error || new Error('Não foi possível concluir a operação.');
  return json.data;
}
// Apenas informações públicas ficam temporariamente em memória.
const cachePublico = new Map();
export function consultar(acao, dados = {}) {
  if (!['catalogo','conselho'].includes(acao)) return requisicao(acao, dados, 'GET');
  const item = cachePublico.get(acao);
  if (item && Date.now() < item.expira) return item.promessa;
  const promessa = requisicao(acao, dados, 'GET').catch(error => {
    if (cachePublico.get(acao)?.promessa === promessa) cachePublico.delete(acao);
    throw error;
  });
  cachePublico.set(acao, { promessa, expira: Date.now()+60000 });
  return promessa;
}
export async function enviar(acao, dados = {}) {
  const resultado = await requisicao(acao, dados, 'POST');
  cachePublico.clear();
  return resultado;
}
