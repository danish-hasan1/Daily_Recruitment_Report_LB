import { NextResponse } from 'next/server';
import { load, save } from '../../../lib/store';
export const dynamic = 'force-dynamic';
const STAGES = ['In Progress', 'Feedback Pending', 'On Hold', 'Closed', 'Cancelled', 'Lost'];
export async function POST(req) {
  let b; try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad data' }, { status: 400 }); }
  if (!Array.isArray(b.roles) || b.roles.length > 1000) return NextResponse.json({ error: 'Bad roles' }, { status: 400 });
  const roles = [];
  for (const r of b.roles) {
    const role = String(r.role || '').trim();
    if (!role) continue;
    roles.push({ role, account: String(r.account || '').trim(), project: String(r.project || '').trim(), priority: ['P0', 'P1', 'P2', 'P3'].includes(r.priority) ? r.priority : '', recruiter: String(r.recruiter || '').trim(), stage: STAGES.includes(r.stage) ? r.stage : 'In Progress', needed: Math.max(0, Math.min(99, Math.round(Number(r.needed) || 0))), target: /^\d{4}-\d{2}-\d{2}$/.test(r.target || '') ? r.target : '' });
  }
  try {
    const snap = await load(); snap.roles = roles; await save(snap);
    return NextResponse.json({ ok: true, saved: roles.length });
  } catch (e) { return NextResponse.json({ error: 'Could not save: ' + e.message }, { status: 502 }); }
}
