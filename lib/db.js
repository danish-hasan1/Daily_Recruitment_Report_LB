export async function rpc(fn, body) {
  const url = `${process.env.SUPABASE_URL}/rest/v1/rpc/${fn}`;
  const key = process.env.SUPABASE_KEY;
  const r = await fetch(url, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: process.env.DB_TOKEN, ...body }),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`db ${r.status}`);
  return r.json();
}
