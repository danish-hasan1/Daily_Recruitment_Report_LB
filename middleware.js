import { NextResponse } from 'next/server';
import { readToken, COOKIE } from './lib/auth';

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const role = await readToken(req.cookies.get(COOKIE)?.value);
  const isApi = pathname.startsWith('/api/');
  if (!role) {
    if (isApi) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if ((pathname.startsWith('/publish') || pathname === '/api/publish') && role !== 'admin') {
    if (isApi) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    return NextResponse.redirect(new URL('/', req.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/|login|api/login|favicon.ico).*)'] };
