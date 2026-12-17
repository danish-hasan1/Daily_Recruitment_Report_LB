// Report maths. Dates are 'YYYY-MM-DD'. History row:
// [date, role, account, sub, l1, l2, fs, offerReleased, offerAccepted, onboarded, project, clientSub, clientInt, recruiter]
export const OFF = ['cancelled', 'lost', 'on hold', 'closed'];
export const k = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const key2 = (role, account) => k(role) + '|' + k(account);

export function buildIndex(snap) {
  const byKey = new Map(), byRole = new Map();
  for (const r of snap.roles) {
    const key = key2(r.role, r.account);
    if (!byKey.has(key)) byKey.set(key, r);
    if (!byRole.has(k(r.role))) byRole.set(k(r.role), r);
  }
  return { byKey, byRole };
}
function lookup(idx, role, account) {
  const r = idx.byKey.get(key2(role, account)) || idx.byRole.get(k(role));
  return { rec: (r && r.recruiter) || '—', pri: (r && r.priority) || '', project: (r && r.project) || '' };
}
export function recruiters(snap) {
  const set = new Set();
  for (const r of snap.roles) if (r.recruiter) set.add(r.recruiter);
  for (const h of snap.history) if (h[13]) set.add(h[13]);
  return [...set].sort();
}
export function onboardedTotals(snap) {
  const m = new Map();
  for (const h of snap.history) { const key = key2(h[1], h[2]); m.set(key, (m.get(key) || 0) + h[9]); }
  return m;
}

export function aggregate(snap, from, to) {
  const idx = buildIndex(snap);
  const map = new Map(), allTime = new Map();
  for (const h of snap.history) {
    const [d, role, account, sub, l1, l2, fs, or, oa, onb, proj, cs, ci, hrec] = h;
    const rk = key2(role, account);
    if (d <= to) { const a = allTime.get(rk) || { sub: 0, int: 0 }; a.sub += sub; a.int += l1 + l2; allTime.set(rk, a); }
    if (d < from || d > to) continue;
    const info = lookup(idx, role, account);
    const rec = hrec || info.rec;
    const gk = rk + '|' + k(rec);
    const row = map.get(gk) || { role, account, project: info.project || proj, pri: info.pri, rec, sub: 0, l1: 0, l2: 0, fs: 0, or: 0, oa: 0, onb: 0, cs: 0, ci: 0 };
    row.sub += sub; row.l1 += l1; row.l2 += l2; row.fs += fs; row.or += or; row.oa += oa; row.onb += onb; row.cs += cs; row.ci += ci;
    map.set(gk, row);
  }
  const rows = [...map.values()]
    .filter((r) => r.sub + r.l1 + r.l2 + r.fs + r.or + r.oa + r.onb + r.cs + r.ci > 0)
    .map((r) => ({ ...r, all: allTime.get(key2(r.role, r.account)) || { sub: 0, int: 0 } }))
    .sort((a, b) => (a.pri || 'P9').localeCompare(b.pri || 'P9') || b.sub + b.l1 + b.l2 - (a.sub + a.l1 + a.l2) || a.role.localeCompare(b.role));

  const onb = onboardedTotals(snap);
  const recMap = new Map();
  const get = (n) => { let x = recMap.get(n); if (!x) { x = { name: n, sub: 0, l1: 0, l2: 0, onb: 0, cs: 0, ci: 0, reqs: 0 }; recMap.set(n, x); } return x; };
  for (const r of snap.roles) if (r.recruiter && !OFF.includes(r.stage.toLowerCase())) get(r.recruiter).reqs += Math.max(0, (r.needed || 0) - (onb.get(key2(r.role, r.account)) || 0));
  for (const r of rows) { const x = get(r.rec); x.sub += r.sub; x.l1 += r.l1; x.l2 += r.l2; x.onb += r.onb; x.cs += r.cs; x.ci += r.ci; }
  const recs = [...recMap.values()].filter((x) => x.reqs || x.sub || x.l1 || x.l2).sort((a, b) => b.sub - a.sub || a.name.localeCompare(b.name));
  const sum = (f) => rows.reduce((t, r) => t + r[f], 0);
  const funnel = [['Submissions', sum('sub')], ['L1 Interviews', sum('l1')], ['L2 Interviews', sum('l2')], ['Final Shortlisting', sum('fs')], ['Offer Released', sum('or')], ['Offer Accepted', sum('oa')], ['Onboarded', sum('onb')], ['Client Submissions', sum('cs')], ['Client Interviews', sum('ci')]];
  return { rows, recs, funnel };
}

// Open mandates, derived from the roles list and the history
export function mandatesOf(snap) {
  const onb = onboardedTotals(snap);
  const st = new Map();
  for (const h of snap.history) {
    const key = key2(h[1], h[2]);
    const x = st.get(key) || { sub: 0, l: 0, fs: 0, or: 0, oa: 0 };
    x.sub += h[3]; x.l += h[4] + h[5]; x.fs += h[6]; x.or += h[7]; x.oa += h[8]; st.set(key, x);
  }
  const out = [];
  for (const r of snap.roles) {
    if (OFF.includes(r.stage.toLowerCase())) continue;
    const key = key2(r.role, r.account);
    const done = onb.get(key) || 0, remaining = Math.max(0, (r.needed || 0) - done);
    if (remaining === 0) continue;
    const x = st.get(key) || { sub: 0, l: 0, fs: 0, or: 0, oa: 0 };
    const status = r.stage === 'Feedback Pending' ? 'Feedback Pending' : x.oa ? 'Offer Accepted' : x.or ? 'Offer Released' : x.fs ? 'Final Shortlisting' : x.l ? 'Interviewing' : x.sub ? 'Submitted' : 'Sourcing';
    out.push({ role: r.role, account: r.account, project: r.project, pri: r.priority, rec: r.recruiter, due: r.target, needed: r.needed || 0, onboarded: done, status, subs: x.sub });
  }
  return out.sort((a, b) => (a.pri || 'P9').localeCompare(b.pri || 'P9') || (a.due || '9').localeCompare(b.due || '9') || a.role.localeCompare(b.role));
}

const pad = (n) => String(n).padStart(2, '0');
const fmt = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const parse = (s) => new Date(s + 'T00:00:00Z');
export function weekRange(s) {
  const d = parse(s), dow = (d.getUTCDay() + 6) % 7;
  const mon = new Date(d.getTime() - dow * 864e5);
  return [fmt(mon), fmt(new Date(mon.getTime() + 4 * 864e5))];
}
export function monthRange(s) {
  const d = parse(s);
  return [fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))];
}
export function lastDate(snap) { return snap.history.reduce((m, h) => (h[0] > m ? h[0] : m), '0000-00-00'); }
export function prettyDate(s) { return parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
export function todayISO() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

export function vendorsOf(snap, from, to) {
  const m = new Map();
  for (const v of snap.vendors || []) {
    if (v[0] < from || v[0] > to) continue;
    const x = m.get(v[1]) || { name: v[1], sub: 0, l1: 0, l2: 0 };
    x.sub += v[2]; x.l1 += v[3]; x.l2 += v[4]; m.set(v[1], x);
  }
  return [...m.values()].filter((x) => x.sub + x.l1 + x.l2 > 0).sort((a, b) => b.sub - a.sub || a.name.localeCompare(b.name));
}
export function vendorNames(snap) { return [...new Set((snap.vendors || []).map((v) => v[1]))].sort(); }
