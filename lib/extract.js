import * as XLSX from 'xlsx';

const iso = (v) => {
  if (typeof v === 'number' && v > 30000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  return null;
};
const txt = (v) => (v === null || v === undefined ? '' : String(v).replace(/\u00a0/g, ' ').trim());
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);

function rowsOf(wb, name) {
  const ws = wb.Sheets[name];
  if (!ws) throw new Error(`Sheet "${name}" not found in this file`);
  return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
}
function headerMap(row) {
  const m = {};
  (row || []).forEach((c, i) => { if (c !== null) m[txt(c).toLowerCase()] = i; });
  return m;
}

export function extract(buf) {
  const wb = XLSX.read(buf, { type: 'array', sheets: ['History - Roles', 'Main - Roles', 'History - Vendors'], cellFormula: false, cellStyles: false });

  const H = rowsOf(wb, 'History - Roles');
  const hm = headerMap(H[0]);
  const col = (n, d) => (hm[n] !== undefined ? hm[n] : d);
  const c = {
    date: col('date', 0), role: col('role name', 1), acc: col('account name', 2), sub: col('submissions', 3),
    l1: col('l1 interviews', 4), l2: col('l2 interviews', 5), fs: col('final shortlisting', 6), or: col('offer released', 7),
    oa: col('offer accepted', 8), onb: col('onboarded', 9), proj: col('project', 10), cs: col('client subm.', 12), ci: col('client int.', 13),
  };
  const history = [];
  for (let r = 1; r < H.length; r++) {
    const row = H[r];
    const d = iso(row[c.date]);
    const role = txt(row[c.role]);
    if (!d || !role) continue;
    history.push([d, role, txt(row[c.acc]), num(row[c.sub]), num(row[c.l1]), num(row[c.l2]), num(row[c.fs]), num(row[c.or]), num(row[c.oa]), num(row[c.onb]), txt(row[c.proj]), num(row[c.cs]), num(row[c.ci]), '']);
  }

  const vendors = [];
  if (wb.Sheets['History - Vendors']) {
    for (const row of rowsOf(wb, 'History - Vendors').slice(1)) {
      const d = iso(row[0]), v = txt(row[1]);
      if (d && v) vendors.push([d, v, num(row[2]), num(row[3]), num(row[4])]);
    }
  }

  const M = rowsOf(wb, 'Main - Roles');
  const mm = headerMap(M[0]);
  const mc = (n, d) => (mm[n] !== undefined ? mm[n] : d);
  const mi = { role: mc('role name', 0), acc: mc('account name', 1), proj: mc('project', 2), pri: mc('priority', 3), st: mc('status', 4), rec: mc('assigned recruiter', 5), stage: mc('stage', 6), need: mc('resources needed', 10), target: mc('target date', 13) };
  const roles = [];
  for (let r = 1; r < M.length; r++) {
    const row = M[r];
    const role = txt(row[mi.role]);
    if (!role || role === '0') continue;
    roles.push({ role, account: txt(row[mi.acc]), project: txt(row[mi.proj]), priority: txt(row[mi.pri]), recruiter: txt(row[mi.rec]), stage: txt(row[mi.stage]) || 'In Progress', needed: num(row[mi.need]), target: iso(row[mi.target]) || '' });
  }

  // Roles that appear in history but are missing from Main - Roles
  const nk = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const have = new Set(roles.map((r) => nk(r.role) + '|' + nk(r.account)));
  const KNOWN = {
    'seniortechnicalprogrammanagercib|lb': ['Zain', 'In Progress', 1],
    'seniortransformationprogrammelead|bostonscientific': ['Zaib', 'In Progress', 1],
    'projectmanagerpoinfra|mizuho': ['Zain', 'Closed', 0],
    'aiengineer|altamimi': ['Zain', 'Closed', 0],
  };
  for (const h of history) {
    const key = nk(h[1]) + '|' + nk(h[2]);
    if (have.has(key)) continue;
    have.add(key);
    const kn = KNOWN[key];
    roles.push({ role: h[1], account: h[2], project: h[10], priority: '', recruiter: kn ? kn[0] : '', stage: kn ? kn[1] : 'Closed', needed: kn ? kn[2] : 0, target: '' });
  }
  if (!history.length) throw new Error('No History - Roles data found');
  return { history, roles, vendors, extractedAt: new Date().toISOString() };
}
