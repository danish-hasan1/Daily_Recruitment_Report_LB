'use client';
import { useState } from 'react';
export default function Login() {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    if (r.ok) { window.location.href = '/publish'; return; }
    const j = await r.json().catch(() => ({})); setErr(r.status === 401 ? 'Wrong password' : (j.error || 'Server error ' + r.status)); setBusy(false);
  }
  return (
    <form className="login" onSubmit={go}>
      <h1>Admin sign-in</h1>
      <p>Only needed to update the data. <a href="/">Back to the report</a></p>
      <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" />
      <button className="btn" disabled={busy || !pw}>Open</button>
      {err && <div className="err">{err}</div>}
    </form>
  );
}
