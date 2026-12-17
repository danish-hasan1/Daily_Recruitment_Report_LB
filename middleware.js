import { NextResponse } from 'next/server';
import { readToken, COOKIE } from './lib/auth';

// Reports are open to anyone with the link. Only publishing new data needs the admin password.
export async function middleware(req) {
  const role = await readToken(req.cookies.get(COOKIE)?.value);
  if (role === 'admin') return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}
export const config = { matcher: ['/publish', '/entry', '/roles', '/api/publish', '/api/entry', '/api/roles'] };
