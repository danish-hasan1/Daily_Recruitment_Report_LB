import { NextResponse } from 'next/server';
import { hmac, safeEq, makeToken, COOKIE } from '../../../lib/auth';

export async function POST(req) {
  let pw = '';
  try { pw = String((await req.json()).password || ''); } catch {}
  const s = process.env.SESSION_SECRET;
  const h = await hmac(s, pw);
  const isAdmin = safeEq(h, await hmac(s, process.env.ADMIN_PASSWORD || '\u0000'));
  const isView = safeEq(h, await hmac(s, process.env.VIEW_PASSWORD || '\u0000'));
  if (!isAdmin && !isView) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, role: isAdmin ? 'admin' : 'view' });
  res.cookies.set(COOKIE, await makeToken(isAdmin ? 'admin' : 'view'), {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 86400,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
