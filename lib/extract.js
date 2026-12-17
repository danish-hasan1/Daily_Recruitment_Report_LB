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
  const wb = XLSX.read(buf, { type: 'array', sheets: ['History - Roles', 'Main - Roles', 'Daily Report'], cellFormula: false, cellStyles: false });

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
    history.push([d, role, txt(row[c.acc]), num(row[c.sub]), num(row[c.l1]), num(row[c.l2]), num(row[c.fs]), num(row[c.or]), num(row[c.oa]), num(row[c.onb]), txt(row[c.proj]), num(row[c.cs]), num(row[c.ci])]);
  }

  const M = rowsOf(wb, 'Main - Roles');
  const mm = headerMap(M[0]);
  const mc = (n, d) => (mm[n] !== undefined ? mm[n] : d);
  const mi = { role: mc('role name', 0), acc: mc('account name', 1), proj: mc('project', 2), pri: mc('priority', 3), st: mc('status', 4), rec: mc('assigned recruiter', 5), stage: mc('stage', 6), rem: mc('remaining resources', 37) };
  const roles = [];
  for (let r = 1; r < M.length; r++) {
    const row = M[r];
    const role = txt(row[mi.role]);
    if (!role || role === '0') continue;
    roles.push({ role, account: txt(row[mi.acc]), project: txt(row[mi.proj]), priority: txt(row[mi.pri]), status: txt(row[mi.st]), recruiter: txt(row[mi.rec]), stage: txt(row[mi.stage]), remaining: num(row[mi.rem]) });
  }

  const D = rowsOf(wb, 'Daily Report');
  let mcol = -1, mrow = -1;
  for (let r = 0; r < 12 && mcol < 0; r++) {
    for (let k = 0; k < (D[r] || []).length; k++) {
      if (txt(D[r][k]) === 'Role Name' && txt(D[r][k + 1]) === 'Account') { mcol = k; mrow = r; break; }
    }
  }
  const mandates = [];
  if (mcol >= 0) {
    for (let r = mrow + 1; r < D.length; r++) {
      const row = D[r] || [];
      const role = txt(row[mcol]);
      if (!role) break;
      const due = iso(row[mcol + 3]) || txt(row[mcol + 3]);
      mandates.push({ role, account: txt(row[mcol + 1]), pri: txt(row[mcol + 2]), due, needed: num(row[mcol + 4]), onboarded: num(row[mcol + 5]), status: txt(row[mcol + 6]), pipeline: typeof row[mcol + 7] === 'number' ? row[mcol + 7] : null });
    }
  }
  if (!history.length) throw new Error('No History - Roles data found');
  return { history, roles, mandates, extractedAt: new Date().toISOString() };
}
