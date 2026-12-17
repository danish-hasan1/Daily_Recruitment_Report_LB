const enc = new TextEncoder();
export async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function safeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function makeToken(role) {
  const exp = Date.now() + 30 * 864e5;
  const p = `${role}.${exp}`;
  return `${p}.${await hmac(process.env.SESSION_SECRET, p)}`;
}
export async function readToken(t) {
  if (!t) return null;
  const [role, exp, sig] = t.split('.');
  if (!role || !exp || !sig || Date.now() > Number(exp)) return null;
  const ok = await hmac(process.env.SESSION_SECRET, `${role}.${exp}`);
  return safeEq(ok, sig) ? role : null;
}
export const COOKIE = 'lbsess';
