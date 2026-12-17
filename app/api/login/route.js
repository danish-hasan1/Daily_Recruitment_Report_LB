import { NextResponse } from 'next/server';
import { hmac, safeEq, makeToken, COOKIE } from '../../../lib/auth';

export async function POST(req) {
  const missing = ['SESSION_SECRET', 'ADMIN_PASSWORD'].filter((n) => !(process.env[n] || '').trim());
  if (missing.length) return NextResponse.json({ error: 'Not set in Vercel: ' + missing.join(', ') }, { status: 500 });
  let pw = '';
  try { pw = String((await req.json()).password || ''); } catch {}
  const s = process.env.SESSION_SECRET;
  pw = pw.trim();
  const h = await hmac(s, pw);
  const isAdmin = safeEq(h, await hmac(s, (process.env.ADMIN_PASSWORD || '').trim()));
  if (!isAdmin) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, role: 'admin' });
  res.cookies.set(COOKIE, await makeToken('admin'), {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 86400,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
