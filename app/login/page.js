'use client';
import { useState } from 'react';
export default function Login() {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    if (r.ok) { window.location.href = '/'; return; }
    setErr('Wrong password'); setBusy(false);
  }
  return (
    <form className="login" onSubmit={go}>
      <h1>Recruitment Report</h1>
      <p>LatentBridge · enter the password you were given</p>
      <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" />
      <button className="btn" disabled={busy || !pw}>Open</button>
      {err && <div className="err">{err}</div>}
    </form>
  );
}
