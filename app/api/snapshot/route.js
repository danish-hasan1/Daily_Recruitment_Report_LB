import { NextResponse } from 'next/server';
import { rpc } from '../../../lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const data = await rpc('get_snapshot', {});
    return NextResponse.json(data || { payload: null, published_at: null }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('snapshot error', e.message);
    return NextResponse.json({ error: 'Could not load data: ' + e.message }, { status: 502 });
  }
}
