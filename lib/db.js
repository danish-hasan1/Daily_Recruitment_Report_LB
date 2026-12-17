export async function rpc(fn, body) {
  const base = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_KEY || '').trim();
  const token = (process.env.DB_TOKEN || '').trim();
  if (!base || !key || !token) throw new Error('missing env: ' + [!base && 'SUPABASE_URL', !key && 'SUPABASE_KEY', !token && 'DB_TOKEN'].filter(Boolean).join(', '));
  // New-style publishable keys (sb_publishable_...) are not JWTs and must only go in the apikey header.
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify({ p_token: token, ...body }), cache: 'no-store' });
  if (!r.ok) throw new Error(`database ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.json();
}
