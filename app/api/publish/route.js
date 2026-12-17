import { NextResponse } from 'next/server';
import { rpc } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  let p;
  try { p = await req.json(); } catch { return NextResponse.json({ error: 'Bad data' }, { status: 400 }); }
  if (!p || !Array.isArray(p.history) || p.history.length < 10 || !Array.isArray(p.roles) || !Array.isArray(p.mandates)) {
    return NextResponse.json({ error: 'File does not look like the Daily Recruitment Report (History or roles missing).' }, { status: 400 });
  }
  try {
    const at = await rpc('publish_snapshot', { p_payload: p });
    return NextResponse.json({ ok: true, published_at: at });
  } catch (e) {
    console.error('publish error', e.message);
    return NextResponse.json({ error: 'Could not save data: ' + e.message }, { status: 502 });
  }
}

export async function OPTIONS() { return new NextResponse(null, { status: 204 }); }
