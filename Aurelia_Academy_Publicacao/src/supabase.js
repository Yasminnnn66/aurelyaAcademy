import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
// Guardamos o retorno do e-mail antes que o SDK processe o fragmento.
export const authReturn = {
  hash: new URLSearchParams(location.hash.slice(1)),
  query: new URLSearchParams(location.search),
  path: location.pathname
};
// Domínios fixos: links de e-mail não dependem de uma publicação temporária.
export function confirmationUrl() {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return location.origin + '/';
  if (location.hostname === 'aurelia-academy-five.vercel.app') return 'https://aurelia-academy-five.vercel.app/';
  return 'https://aurelia-academy-git-adequacao-php-nathgamer36-3733.vercel.app/';
}
export const db = url && key ? createClient(url, key) : null;
