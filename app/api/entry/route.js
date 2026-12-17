import { NextResponse } from 'next/server';
import { load, save } from '../../../lib/store';
export const dynamic = 'force-dynamic';
const int = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= 999 ? n : null; };

export async function POST(req) {
  let b; try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad data' }, { status: 400 }); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '') || !Array.isArray(b.rows) || b.rows.length > 300) return NextResponse.json({ error: 'Bad date or rows' }, { status: 400 });
  try {
    const snap = await load();
    const projOf = new Map(snap.roles.map((r) => [r.role + '|' + r.account, r.project || '']));
    const rows = [];
    for (const r of b.rows) {
      const v = ['sub', 'l1', 'l2', 'fs', 'or', 'oa', 'onb', 'cs', 'ci'].map((f) => int(r[f] || 0));
      if (v.includes(null)) return NextResponse.json({ error: 'Numbers must be whole numbers from 0 to 999' }, { status: 400 });
      if (!r.role || v.every((x) => x === 0)) continue;
      rows.push([b.date, String(r.role), String(r.account || ''), ...v.slice(0, 7), projOf.get(r.role + '|' + (r.account || '')) || '', v[7], v[8], String(r.rec || '')]);
    }
    const vrows = [];
    for (const v of Array.isArray(b.vendors) ? b.vendors.slice(0, 100) : []) {
      const n = ['sub', 'l1', 'l2'].map((f) => int(v[f] || 0));
      if (n.includes(null)) return NextResponse.json({ error: 'Vendor numbers must be whole numbers from 0 to 999' }, { status: 400 });
      if (v.name && String(v.name).trim() && n.some((x) => x > 0)) vrows.push([b.date, String(v.name).trim(), ...n]);
    }
    snap.vendors = (snap.vendors || []).filter((v) => v[0] !== b.date).concat(vrows);
    snap.history = snap.history.filter((h) => h[0] !== b.date).concat(rows).sort((a, b2) => (a[0] < b2[0] ? -1 : a[0] > b2[0] ? 1 : 0));
    await save(snap);
    return NextResponse.json({ ok: true, saved: rows.length });
  } catch (e) { return NextResponse.json({ error: 'Could not save: ' + e.message }, { status: 502 }); }
}
