'use client';
import { useEffect, useMemo, useState } from 'react';
import { OFF, recruiters, vendorNames, todayISO } from '../../lib/report';

const COLS = [['sub', 'Subm.'], ['l1', 'L1'], ['l2', 'L2']];
const MORE = [['fs', 'Shortlist'], ['or', 'Offer rel.'], ['oa', 'Offer acc.'], ['onb', 'Onboarded'], ['cs', 'Client sub'], ['ci', 'Client int']];
const blank = () => ({ rec: '', rk: '', sub: '', l1: '', l2: '', fs: '', or: '', oa: '', onb: '', cs: '', ci: '' });

export default function Entry() {
  const [snap, setSnap] = useState(null); const [date, setDate] = useState(todayISO());
  const [lines, setLines] = useState([]); const [vl, setVl] = useState([]); const [more, setMore] = useState(false);
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);

  const reload = () => fetch('/api/snapshot').then((r) => r.json()).then((j) => setSnap(j.payload || { history: [], roles: [] })).catch(() => setMsg({ ok: false, t: 'Could not load data' }));
  useEffect(() => { reload(); }, []);

  useEffect(() => {
    if (!snap) return;
    const rows = snap.history.filter((h) => h[0] === date).map((h) => ({ rec: h[13] || '', rk: h[1] + '||' + h[2], sub: h[3] || '', l1: h[4] || '', l2: h[5] || '', fs: h[6] || '', or: h[7] || '', oa: h[8] || '', onb: h[9] || '', cs: h[11] || '', ci: h[12] || '' }));
    setLines(rows.length ? rows : [blank()]); setMsg(null);
    const vr = (snap.vendors || []).filter((v) => v[0] === date).map((v) => ({ name: v[1], sub: v[2] || '', l1: v[3] || '', l2: v[4] || '' }));
    setVl(vr);
  }, [snap, date]);

  const roleOf = useMemo(() => { const m = new Map(); (snap ? snap.roles : []).forEach((r) => m.set(r.role + '||' + r.account, r)); return m; }, [snap]);
  const options = useMemo(() => {
    const act = (snap ? snap.roles : []).filter((r) => !OFF.includes(r.stage.toLowerCase())).map((r) => r.role + '||' + r.account);
    const extra = lines.map((l) => l.rk).filter((x) => x && !act.includes(x));
    return [...new Set([...act, ...extra])].sort();
  }, [snap, lines]);
  const recs = useMemo(() => (snap ? recruiters(snap) : []), [snap]);

  const set = (i, f, v) => setLines((ls) => ls.map((l, j) => {
    if (j !== i) return l;
    const n = { ...l, [f]: v };
    if (f === 'rk' && !l.rec) n.rec = (roleOf.get(v) || {}).recruiter || '';
    return n;
  }));
  const total = (f) => lines.reduce((t, l) => t + (Number(l[f]) || 0), 0);

  async function save() {
    setBusy(true); setMsg(null);
    const rows = lines.filter((l) => l.rk).map((l) => { const [role, account] = l.rk.split('||'); return { ...l, role, account }; });
    const r = await fetch('/api/entry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, rows, vendors: vl }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { window.location.href = '/login'; return; }
    if (!r.ok) setMsg({ ok: false, t: j.error || 'Could not save' });
    else { setMsg({ ok: true, t: `Saved ${j.saved} line${j.saved === 1 ? '' : 's'} for ${date}. The report is updated.` }); await reload(); }
    setBusy(false);
  }
  const cols = more ? [...COLS, ...MORE] : COLS;
  return (
    <>
      <header><h1>LATENTBRIDGE · DAILY ENTRY</h1><div className="sp" /><a href="/roles">Roles</a><a href="/">← Report</a></header>
      <main>
        <div className="bar">
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <label><input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} /> More stages (shortlist, offers, onboarded, client)</label>
        </div>
        {!snap ? <div className="empty">Loading…</div> : (
          <div className="card"><h2>Updates for {date}</h2><div className="scroll"><table>
            <thead><tr><th>Recruiter</th><th>Role · Account</th>{cols.map(([f, n]) => <th className="n" key={f}>{n}</th>)}<th /></tr></thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td><input className="in" list="recs" value={l.rec} onChange={(e) => set(i, 'rec', e.target.value)} style={{ width: 100 }} /></td>
                  <td><select className="in" value={l.rk} onChange={(e) => set(i, 'rk', e.target.value)} style={{ minWidth: 300 }}><option value="">Select role…</option>{options.map((o) => <option key={o} value={o}>{o.replace('||', ' · ')}</option>)}</select></td>
                  {cols.map(([f]) => <td className="n" key={f}><input className="in num" type="number" min="0" max="999" value={l[f]} onChange={(e) => set(i, f, e.target.value)} /></td>)}
                  <td><button className="lnk2" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>✕</button></td>
                </tr>
              ))}
              <tr><td colSpan={2}><b>Total</b></td>{cols.map(([f]) => <td className="n" key={f}><b>{total(f)}</b></td>)}<td /></tr>
            </tbody></table></div>
            <datalist id="recs">{recs.map((r) => <option key={r} value={r} />)}</datalist>
            <h2 style={{ marginTop: 8 }}>Vendors for {date}</h2><div className="scroll"><table>
              <thead><tr><th>Vendor</th><th className="n">Subm.</th><th className="n">L1</th><th className="n">L2</th><th /></tr></thead>
              <tbody>{vl.map((v, i) => (<tr key={i}>
                <td><input className="in" list="vnd" value={v.name} onChange={(e) => setVl((a) => a.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} style={{ width: 200 }} /></td>
                {['sub', 'l1', 'l2'].map((f) => <td className="n" key={f}><input className="in num" type="number" min="0" max="999" value={v[f]} onChange={(e) => setVl((a) => a.map((x, j) => (j === i ? { ...x, [f]: e.target.value } : x)))} /></td>)}
                <td><button className="lnk2" onClick={() => setVl((a) => a.filter((_, j) => j !== i))}>✕</button></td></tr>))}</tbody></table></div>
            <datalist id="vnd">{(snap ? vendorNames(snap) : []).map((n) => <option key={n} value={n} />)}</datalist>
            <div style={{ padding: '8px 12px 0' }}><button className="tab" onClick={() => setVl((a) => [...a, { name: '', sub: '', l1: '', l2: '' }])}>+ Add vendor</button></div>
            <div style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="tab" onClick={() => setLines((ls) => [...ls, blank()])}>+ Add line</button>
              <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save day'}</button>
              {msg && <span className={msg.ok ? 'ok' : 'err'}>{msg.t}</span>}
            </div>
            <div className="note" style={{ padding: '0 12px 12px' }}>Saving replaces everything for this date with the lines above. Add a role under Roles first if it isn't in the list.</div>
          </div>
        )}
      </main>
    </>
  );
}
