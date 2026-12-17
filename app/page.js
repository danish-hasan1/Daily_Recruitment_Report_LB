'use client';
import { useEffect, useMemo, useState } from 'react';
import { aggregate, mandatesOf, vendorsOf, weekRange, monthRange, lastDate, prettyDate } from '../lib/report';

const Pri = ({ v }) => (v ? <span className={`pri ${v}`}>{v}</span> : <span className="pri">–</span>);
const dueText = (d) => (/^\d{4}-/.test(d || '') ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : d || '');
const fmtTs = (t) => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' IST';

export default function Home() {
  const [data, setData] = useState(null); const [err, setErr] = useState('');
  const [tab, setTab] = useState('daily'); const [date, setDate] = useState('');
  const [role, setRole] = useState('');
  useEffect(() => {
    fetch('/api/snapshot').then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'error');
      setData(j);
      if (j.payload) setDate(lastDate(j.payload));
    }).catch((e) => setErr(e.message));
    fetch('/api/publish', { method: 'OPTIONS' }).then((r) => setRole(r.status === 204 ? 'admin' : 'view')).catch(() => {});
  }, []);
  const snap = data && data.payload;
  const range = useMemo(() => {
    if (!date) return null;
    if (tab === 'weekly') return weekRange(date);
    if (tab === 'monthly') return monthRange(date);
    return [date, date];
  }, [tab, date]);
  const mand = useMemo(() => (snap ? mandatesOf(snap) : []), [snap]);
  const vend = useMemo(() => (snap && range ? vendorsOf(snap, range[0], range[1]) : []), [snap, range]);
  const rep = useMemo(() => (snap && range ? aggregate(snap, range[0], range[1]) : null), [snap, range]);
  async function logout() { document.cookie = 'lbsess=; Max-Age=0; path=/'; await fetch('/api/login', { method: 'DELETE' }).catch(() => {}); window.location.href = '/'; }

  const label = !range ? '' : tab === 'daily' ? prettyDate(date) : `${prettyDate(range[0])} – ${prettyDate(range[1])}`;
  const unit = tab === 'daily' ? 'Today' : tab === 'weekly' ? 'Week' : 'Month';
  return (
    <>
      <header>
        <h1>LATENTBRIDGE · RECRUITMENT REPORT</h1><div className="sp" />
        {role === 'admin' ? (<><a href="/entry">Daily entry</a><a href="/roles">Roles</a><a href="/publish">Import</a><button className="lnk" onClick={logout}>Sign out</button></>) : (<a href="/login">Admin</a>)}
      </header>
      <main>
        {err && <div className="err">{err}</div>}
        {!data && !err && <div className="empty">Loading…</div>}
        {data && !snap && <div className="empty">No data published yet.{role === 'admin' ? ' Use “Import” to load your workbook once, then use Daily entry.' : ''}</div>}
        {snap && rep && (
          <>
            <div className="bar">
              {['daily', 'weekly', 'monthly'].map((t) => (<button key={t} className={'tab' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>))}
              <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              <b style={{ color: 'var(--navy)' }}>{label}</b>
              <span className="meta">Data through {prettyDate(lastDate(snap))} · last updated {fmtTs(data.published_at)}</span>
            </div>
            <div className="tiles">{rep.funnel.map(([n, v]) => (<div className="tile" key={n}><b>{v}</b><span>{n}</span></div>))}</div>
            <div className="grid">
              <div>
                <div className="card"><h2>{unit}'s pipeline activity by role</h2><div className="scroll">
                  {rep.rows.length === 0 ? <div className="empty">No activity recorded for this period.</div> : (
                    <table><thead><tr><th>Role</th><th>Account · Project</th><th>Pri.</th><th>Recruiter</th><th className="n">Subm.</th><th className="n">L1</th><th className="n">L2</th>
                      {tab !== 'daily' && <th className="n">All-time Sub / Int</th>}<th className="n">Shortlist</th><th className="n">Offers Rel / Acc</th><th className="n">Client Sub / Int</th><th className="n">Onboarded</th></tr></thead>
                      <tbody>{rep.rows.map((r, i) => (<tr key={i}><td>{r.role}</td><td>{r.account}{r.project ? ' · ' + r.project : ''}</td><td><Pri v={r.pri} /></td><td>{r.rec}</td>
                        <td className="n">{r.sub}</td><td className="n">{r.l1}</td><td className="n">{r.l2}</td>{tab !== 'daily' && <td className="n">{r.all.sub} / {r.all.int}</td>}
                        <td className="n">{r.fs}</td><td className="n">{r.or || r.oa ? `${r.or} / ${r.oa}` : '–'}</td><td className="n">{r.cs || r.ci ? `${r.cs} / ${r.ci}` : '–'}</td><td className="n">{r.onb}</td></tr>))}</tbody></table>)}
                </div></div>
                <div className="card"><h2>{unit}'s recruiter performance</h2><div className="scroll"><table><thead><tr><th>Recruiter</th><th className="n">Submissions</th><th className="n">L1 Int</th><th className="n">L2 Int</th><th className="n">Reqs Assigned</th><th className="n">Onboarded</th><th className="n">Client Sub / Int</th></tr></thead>
                  <tbody>{rep.recs.map((x) => (<tr key={x.name}><td>{x.name}</td><td className="n">{x.sub}</td><td className="n">{x.l1}</td><td className="n">{x.l2}</td><td className="n">{x.reqs}</td><td className="n">{x.onb}</td><td className="n">{x.cs} / {x.ci}</td></tr>))}</tbody></table></div></div>
                <div className="card"><h2>{unit}'s vendor performance</h2><div className="scroll">
                  {vend.length === 0 ? <div className="empty">No vendor activity recorded for this period.</div> : (
                    <table><thead><tr><th>Vendor</th><th className="n">Submissions</th><th className="n">L1 Int</th><th className="n">L2 Int</th></tr></thead>
                      <tbody>{vend.map((x) => (<tr key={x.name}><td>{x.name}</td><td className="n">{x.sub}</td><td className="n">{x.l1}</td><td className="n">{x.l2}</td></tr>))}</tbody></table>)}
                </div></div>
              </div>
              <div className="card"><h2>Current mandates · due date wise</h2><div className="scroll"><table><thead><tr><th>Role</th><th>Account</th><th>Pri.</th><th>Recruiter</th><th>Due</th><th className="n">Needed</th><th className="n">Onb.</th><th>Status</th></tr></thead>
                <tbody>{mand.map((m, i) => (<tr key={i}><td>{m.role}</td><td>{m.account}</td><td><Pri v={m.pri} /></td><td>{m.rec}</td><td>{dueText(m.due)}</td><td className="n">{m.needed}</td><td className="n">{m.onboarded}</td><td>{m.status}</td></tr>))}</tbody></table></div></div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
