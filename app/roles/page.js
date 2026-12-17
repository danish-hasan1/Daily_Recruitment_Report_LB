'use client';
import { useEffect, useMemo, useState } from 'react';
import { recruiters, onboardedTotals } from '../../lib/report';

const STAGES = ['In Progress', 'Feedback Pending', 'On Hold', 'Closed', 'Cancelled', 'Lost'];
const nk = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

export default function Roles() {
  const [snap, setSnap] = useState(null); const [roles, setRoles] = useState([]);
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false); const [showClosed, setShowClosed] = useState(false);
  useEffect(() => { fetch('/api/snapshot').then((r) => r.json()).then((j) => { const p = j.payload || { history: [], roles: [] }; setSnap(p); setRoles(p.roles.map((r, i) => ({ ...r, _id: i }))); }); }, []);
  const onb = useMemo(() => (snap ? onboardedTotals(snap) : new Map()), [snap]);
  const recs = useMemo(() => (snap ? recruiters(snap) : []), [snap]);
  const set = (id, f, v) => setRoles((rs) => rs.map((r) => (r._id === id ? { ...r, [f]: v } : r)));
  const add = () => setRoles((rs) => [{ _id: Date.now(), role: '', account: '', project: '', priority: 'P1', recruiter: '', stage: 'In Progress', needed: 1, target: '' }, ...rs]);
  const isClosed = (r) => ['closed', 'cancelled', 'lost'].includes(r.stage.toLowerCase());
  const shown = roles.filter((r) => showClosed || !isClosed(r) || !r.role);

  async function save() {
    setBusy(true); setMsg(null);
    const r = await fetch('/api/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roles: roles.map(({ _id, ...x }) => x) }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { window.location.href = '/login'; return; }
    setMsg(r.ok ? { ok: true, t: `Saved ${j.saved} roles.` } : { ok: false, t: j.error || 'Could not save' });
    setBusy(false);
  }
  return (
    <>
      <header><h1>LATENTBRIDGE · ROLES</h1><div className="sp" /><a href="/entry">Daily entry</a><a href="/">← Report</a></header>
      <main>
        {!snap ? <div className="empty">Loading…</div> : (<>
          <div className="bar"><button className="tab" onClick={add}>+ Add role</button>
            <label><input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} /> Show closed / cancelled / lost</label>
            <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save roles'}</button>
            {msg && <span className={msg.ok ? 'ok' : 'err'}>{msg.t}</span>}</div>
          <div className="card"><h2>Main roles ({shown.length})</h2><div className="scroll"><table>
            <thead><tr><th>Role</th><th>Account</th><th>Project</th><th>Pri.</th><th>Recruiter</th><th>Stage</th><th className="n">Needed</th><th className="n">Onb.</th><th>Target date</th></tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r._id}>
                <td><input className="in" value={r.role} onChange={(e) => set(r._id, 'role', e.target.value)} style={{ minWidth: 220 }} /></td>
                <td><input className="in" value={r.account} onChange={(e) => set(r._id, 'account', e.target.value)} style={{ width: 110 }} /></td>
                <td><input className="in" value={r.project} onChange={(e) => set(r._id, 'project', e.target.value)} style={{ width: 110 }} /></td>
                <td><select className="in" value={r.priority} onChange={(e) => set(r._id, 'priority', e.target.value)}><option value=""></option>{['P0', 'P1', 'P2', 'P3'].map((p) => <option key={p}>{p}</option>)}</select></td>
                <td><input className="in" list="recs" value={r.recruiter} onChange={(e) => set(r._id, 'recruiter', e.target.value)} style={{ width: 100 }} /></td>
                <td><select className="in" value={r.stage} onChange={(e) => set(r._id, 'stage', e.target.value)}>{STAGES.map((p) => <option key={p}>{p}</option>)}</select></td>
                <td className="n"><input className="in num" type="number" min="0" max="99" value={r.needed} onChange={(e) => set(r._id, 'needed', e.target.value)} /></td>
                <td className="n">{onb.get(nk(r.role) + '|' + nk(r.account)) || 0}</td>
                <td><input className="in" type="date" value={r.target || ''} onChange={(e) => set(r._id, 'target', e.target.value)} /></td>
              </tr>))}</tbody></table></div>
            <datalist id="recs">{recs.map((r) => <option key={r} value={r} />)}</datalist>
            <div className="note" style={{ padding: 12 }}>To remove a role, set its Stage to Closed, Cancelled or Lost. Its past numbers stay in the reports.</div>
          </div></>)}
      </main>
    </>
  );
}
