// Report maths for the mirror site. Dates are 'YYYY-MM-DD' strings.
// Roles that are not (yet) in Main - Roles are attributed here.
const OVERRIDES = {};
for (const [role, account, rec] of [
  ['Senior Technical Program Manager – CIB', 'LB', 'Zain'],
  ['Senior Transformation Programme Lead', 'Boston Scientific', 'Zaib'],
  ['Project Manager/PO-Infra', 'Mizuho', 'Zain'],
  ['AI Engineer', 'Al Tamimi', 'Zain'],
]) OVERRIDES[role.toLowerCase().replace(/[^a-z0-9]+/g, '') + '|' + account.toLowerCase().replace(/[^a-z0-9]+/g, '')] = rec;
const k = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

export function buildIndex(snap) {
  const byKey = new Map(), byRole = new Map();
  for (const r of snap.roles) {
    const key = k(r.role) + '|' + k(r.account);
    if (!byKey.has(key)) byKey.set(key, r);
    if (!byRole.has(k(r.role))) byRole.set(k(r.role), r);
  }
  return { byKey, byRole };
}
function lookup(idx, role, account) {
  const key = k(role) + '|' + k(account);
  const r = idx.byKey.get(key) || idx.byRole.get(k(role));
  const rec = OVERRIDES[key] || (r && r.recruiter) || '—';
  return { rec, pri: (r && r.priority) || '', project: (r && r.project) || '' };
}

export function aggregate(snap, from, to) {
  const idx = buildIndex(snap);
  const map = new Map();
  const allTime = new Map();
  for (const h of snap.history) {
    const [d, role, account, sub, l1, l2, fs, or, oa, onb, proj, cs, ci] = h;
    const key = k(role) + '|' + k(account);
    if (d <= to) {
      const a = allTime.get(key) || { sub: 0, int: 0 };
      a.sub += sub; a.int += l1 + l2; allTime.set(key, a);
    }
    if (d < from || d > to) continue;
    const info = lookup(idx, role, account);
    const row = map.get(key) || { role, account, project: info.project || proj, pri: info.pri, rec: info.rec, sub: 0, l1: 0, l2: 0, fs: 0, or: 0, oa: 0, onb: 0, cs: 0, ci: 0 };
    row.sub += sub; row.l1 += l1; row.l2 += l2; row.fs += fs; row.or += or; row.oa += oa; row.onb += onb; row.cs += cs; row.ci += ci;
    map.set(key, row);
  }
  const rows = [...map.values()]
    .filter((r) => r.sub + r.l1 + r.l2 + r.fs + r.or + r.oa + r.onb + r.cs + r.ci > 0)
    .map((r) => ({ ...r, all: allTime.get(k(r.role) + '|' + k(r.account)) || { sub: 0, int: 0 } }))
    .sort((a, b) => (a.pri || 'P9').localeCompare(b.pri || 'P9') || b.sub + b.l1 + b.l2 - (a.sub + a.l1 + a.l2) || a.role.localeCompare(b.role));

  const recMap = new Map();
  const OFF = ['cancelled', 'lost', 'on hold'];
  for (const r of snap.roles) if (r.recruiter && !OFF.includes(k(r.stage))) {
    const x = recMap.get(r.recruiter) || { name: r.recruiter, sub: 0, l1: 0, l2: 0, onb: 0, cs: 0, ci: 0, reqs: 0 };
    x.reqs += r.remaining || 0; recMap.set(r.recruiter, x);
  }
  for (const r of rows) {
    const x = recMap.get(r.rec) || { name: r.rec, sub: 0, l1: 0, l2: 0, onb: 0, cs: 0, ci: 0, reqs: 0 };
    x.sub += r.sub; x.l1 += r.l1; x.l2 += r.l2; x.onb += r.onb; x.cs += r.cs; x.ci += r.ci; recMap.set(r.rec, x);
  }
  const recs = [...recMap.values()].filter((x) => x.reqs || x.sub || x.l1 || x.l2).sort((a, b) => b.sub - a.sub || a.name.localeCompare(b.name));
  const sum = (f) => rows.reduce((t, r) => t + r[f], 0);
  const funnel = [['Submissions', sum('sub')], ['L1 Interviews', sum('l1')], ['L2 Interviews', sum('l2')], ['Final Shortlisting', sum('fs')], ['Offer Released', sum('or')], ['Offer Accepted', sum('oa')], ['Onboarded', sum('onb')], ['Client Submissions', sum('cs')], ['Client Interviews', sum('ci')]];
  return { rows, recs, funnel };
}

const pad = (n) => String(n).padStart(2, '0');
const fmt = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
const parse = (s) => new Date(s + 'T00:00:00Z');
export function weekRange(s) {
  const d = parse(s), dow = (d.getUTCDay() + 6) % 7; // Mon=0
  const mon = new Date(d.getTime() - dow * 864e5);
  return [fmt(mon), fmt(new Date(mon.getTime() + 4 * 864e5))];
}
export function monthRange(s) {
  const d = parse(s);
  return [fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))];
}
export function lastDate(snap) { return snap.history.reduce((m, h) => (h[0] > m ? h[0] : m), '0000-00-00'); }
export function prettyDate(s) { return parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
