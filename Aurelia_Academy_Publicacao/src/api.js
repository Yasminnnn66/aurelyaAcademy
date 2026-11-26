import { db } from './supabase.js';
// O JavaScript envia os dados. Todo o SQL e as regras ficam no PHP.
async function requisicao(acao, dados, metodo) {
  const session = await db.auth.getSession();
  if (session.error) throw session.error;
  const token = session.data.session?.access_token;
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const parametros = new URLSearchParams({ acao });
  for (const [campo, valor] of Object.entries(dados)) parametros.set(campo, valor ?? '');
  const url = '/api/dados.php' + (metodo === 'GET' ? '?' + parametros : '');
  const options = { method: metodo, headers, cache: 'no-store' };
  if (metodo === 'POST') options.body = parametros;
  const resposta = await fetch(url, options);
  let json;
  try { json = await resposta.json(); }
  catch { throw new Error('O servidor PHP não respondeu corretamente.'); }
  if (!resposta.ok || json.error) throw json.error || new Error('Não foi possível concluir a operação.');
  return json.data;
}
export const consultar = (acao, dados = {}) => requisicao(acao, dados, 'GET');
export const enviar = (acao, dados = {}) => requisicao(acao, dados, 'POST');
