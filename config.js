const SUPABASE_URL = 'https://cfpasrtzrppogyoofyri.supabase.co';
// Chave publicável (substitui a anon antiga, que deixa de valer no fim de 2026). É pública por natureza.
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_C5sOH3lAJYYtP0UfrB7YVw_v98RWurc';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

async function requireAuth() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { window.location.href = 'index.html'; return null; }
  return session;
}

async function getProfile(userId) {
  const { data } = await sb.from('profiles').select('*').eq('id', userId).single();
  return data;
}

function jobParam() {
  return new URLSearchParams(window.location.search).get('job');
}
