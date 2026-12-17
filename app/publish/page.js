'use client';
import { useState } from 'react';
import { extract } from '../../lib/extract';
import { lastDate, prettyDate } from '../../lib/report';

export default function Publish() {
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false); const [info, setInfo] = useState(null);
  async function onFile(e) {
    const f = e.target.files[0]; if (!f) return;
    setMsg(null); setInfo(null);
    if (!confirm('This will REPLACE all data on the site with this workbook. Continue?')) { e.target.value = ''; return; }
    setBusy(true);
    try {
      const snap = extract(await f.arrayBuffer());
      setInfo(`${snap.history.length} daily rows, ${snap.roles.length} roles, data through ${prettyDate(lastDate(snap))}`);
      const r = await fetch('/api/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snap) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Upload failed');
      setMsg({ ok: true, t: 'Published. Everyone with the link now sees this data.' });
    } catch (x) { setMsg({ ok: false, t: x.message }); }
    setBusy(false); e.target.value = '';
  }
  return (
    <>
      <header><h1>LATENTBRIDGE · IMPORT FROM EXCEL</h1><div className="sp" /><a href="/">← Back to report</a></header>
      <main style={{ maxWidth: 640 }}>
        <div className="card"><h2>One-time import from Excel</h2><div style={{ padding: 16 }}>
          <p><b>This replaces everything on the site</b> (all roles and all daily numbers), including anything entered here. Use it only to start, or to restart from a workbook. After that, enter days under Daily entry and manage roles under Roles. </p><p>Save your <b>Daily Recruitment Report</b> workbook in Excel, then choose the saved file here. The file is read in your browser and only the report numbers (role names, counts, mandates) are sent. Candidate names are not sent.</p>
          <input type="file" accept=".xlsm,.xlsx" onChange={onFile} disabled={busy} />
          {busy && <div className="note">Reading and publishing…</div>}
          {info && <div className="note">{info}</div>}
          {msg && <div className={msg.ok ? 'ok' : 'err'}>{msg.t}</div>}
        </div></div>
      </main>
    </>
  );
}
