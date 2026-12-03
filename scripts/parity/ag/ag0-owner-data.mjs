// Group AG step AG0: what the owner export holds for the Aqronomluq screen (map `wiki/prototype/Agronomy Logic.md`):
// the recommendations `userAgroTasks`, the added targets `userAgTargets`, the field-work lines that carry `agId` or
// `obs`, the Aqronomluq journal rows, the role cells of `aqronom`, the users per role and the orchards. Read only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ag/ag0-owner-data.mjs > scripts/parity/ag/out/ag0-owner-data.txt
import { readFileSync } from 'node:fs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const raw = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const get = (k) => { const v = raw[k]; return typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return v; } })() : v; };
const root = get('agriUserData.v1') ?? raw;
const data = typeof root === 'string' ? JSON.parse(root) : root;

show('top keys', Object.keys(raw));
show('data keys with ag / agro', Object.keys(data).filter((k) => /ag|agro/i.test(k)));
const tasks = data.userAgroTasks ?? [];
show('userAgroTasks count', tasks.length);
show('userAgroTasks status counts', tasks.reduce((a, t) => ({ ...a, [t.status]: (a[t.status] ?? 0) + 1 }), {}));
show('userAgroTasks field sets', [...new Set(tasks.map((t) => Object.keys(t).sort().join(',')))]);
for (const t of tasks) show(`task ${t.docNo ?? t.id}`, t);
show('userAgTargets', data.userAgTargets ?? null);

// The journal lines live in `fwList` (P:8439, P:10994 `fwList = s.fwList || this.fieldWork`), not in `userTasks`.
const fw = data.fwList ?? [];
show('fwList count', fw.length);
const withAg = fw.filter((w) => w.agId);
show('field-work lines with agId', withAg.map((w) => ({ id: w.id, docNo: w.docNo, date: w.date, farm: w.farm, block: w.block, type: w.type, status: w.status, agId: w.agId, agDiff: w.agDiff ?? null, dozaKen: w.dozaKen ? w.dozaKen.reason : null, mats: w.mats })));
const obs = fw.filter((w) => w.obs);
show('obs lines count', obs.length);
show('obs lines', obs.map((w) => ({ id: w.id, docNo: w.docNo, date: w.date, farm: w.farm, block: w.block, status: w.status, actual: w.actual })));

const audit = data.userAudit ?? [];
show('Aqronomluq audit rows', audit.filter((a) => a && a.module === 'Aqronomluq'));
const perms = data.cfgRolePerms ?? {};
show('cfgRolePerms aqronom cell per role', Object.fromEntries(Object.entries(perms).map(([r, v]) => [r, v?.aqronom])));
show('cfgRolePerms Aqronom row', perms.Aqronom ?? null);
show('userRoles', (data.userRoles ?? []).map((r) => r.name));
show('userSysUsers', (data.userSysUsers ?? []).map((u) => ({ name: u.name, email: u.email, role: u.role, active: u.active, farms: u.farms ?? u.scope ?? null })));
show('userFarms', (data.userFarms ?? []).map((f) => ({ id: f.id, name: f.name ?? f.label })));
