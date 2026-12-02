// Gate AU5 round 2 (G-1 / G-7, owner Q433 c, Q432 a, R-63): every demo role, through the header box, a broad set of
// texts; each answer checked against the caller's own `/auth/me` (farms, per-farm module levels and toggles): every hit
// on a farm of the scope, its `farmName` that farm's name, its module readable there, a finance amount only with
// «Pul məbləğlərini görür» on its farm; no request with `farmId`; every shown row names its farm. Then the same three
// texts on a second farm and under «Bütün bağlar» give the same answer.
// Usage: node scripts/parity/gates/au5/r2/roles.mjs [width] > <scratch>/roles-<width>.txt
import { open, pickFarm, show, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP_INIT, clearLog, me, searchLog } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const MODULE = {
  PARCEL: 'orchards',
  PLANTING: 'plantings',
  MATERIAL: 'materials',
  WORK: 'fieldWork',
  FINANCE: 'finance',
  PARTY: 'registry',
};
const QUERIES = [
  'bakı', 'Sİ-0', 'Sİ-01', 'Go', 'Topaz', '1-ci', 'GS-0', 'KS-', 'MA-', 'Bağ', 'Parsinka', 'Anker', 'Alma', 'Armud',
  'Aaf', 'Bordo', 'Gala', 'Fuji', 'Qablaşdırma', 'Gübrə',
];
const input = (p) => p.locator('header input[role="combobox"]');
const rowsShown = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('header [role="option"]')].map((o) => o.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ')),
  );
const farmLabel = (p) =>
  p.evaluate(
    () =>
      [...document.querySelectorAll('header button')]
        .find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))
        ?.getAttribute('aria-label') ?? '',
  );
async function ask(p, q) {
  await input(p).fill('');
  await wait(p, 80);
  await input(p).fill(q);
  for (let i = 0; i < 20; i += 1) {
    await wait(p, 150);
    const log = await searchLog(p);
    const hit = log.filter((e) => e.q === q && e.done).at(-1);
    if (hit) {
      await wait(p, 150);
      return { entry: hit, rows: await rowsShown(p) };
    }
  }
  return { entry: null, rows: await rowsShown(p) };
}

const ROLES = [
  ['sahib', 'sahib@shoomla.az', 'Şamaxı Bağı', true],
  ['muhasib', 'muhasib@shoomla.az', 'Şamaxı Bağı', true],
  ['menecer', 'menecer@shoomla.az', 'Şamaxı Bağı', true],
  ['aqronom', 'aqronom@shoomla.az', null, true],
  ['operator', 'operator@shoomla.az', null, false],
  ['baxis', 'baxis@shoomla.az', 'Şamaxı Bağı', true],
  ['teskilat', 'teskilat@shoomla.az', 'Böyük Bağ', true],
  ['bos', 'bos@shoomla.az', null, true],
  ['sezon', 'sezon@shoomla.az', 'Böyük Bağ', false],
  ['sezonbaxis', 'sezonbaxis@shoomla.az', 'Böyük Bağ', false],
];

// Optional role filter: `node roles.mjs 820 sahib,operator,teskilat`.
const only = process.argv[3]?.split(',');
for (const [who, email, second, all] of ROLES.filter(([who]) => !only || only.includes(who))) {
  await step(who, async () => {
    const { page: p, log } = await open(browser, { email, width, init: WRAP_INIT });
    await ask(p, 'zz');
    const raw = await me(p);
    const m = raw?.data ?? raw;
    const farms = new Map((m?.farms ?? []).map((f) => [f.id, f.name]));
    const perms = new Map((Array.isArray(m?.permissions) ? m.permissions : []).filter((e) => e.farmId).map((e) => [e.farmId, e]));
    show(`${who} me first permission (raw)`, JSON.stringify(Array.isArray(m?.permissions) ? m.permissions[0] : m).slice(0, 400));
    show(`${who} landing / me farms`, [await farmLabel(p), [...farms.entries()].map(([id, n]) => `${id} ${n}`)]);
    show(
      `${who} me permissions`,
      [...perms.values()].map((e) => ({
        farm: e.farmId,
        role: e.role,
        read: Object.entries(MODULE).filter(([, mod]) => (e.modules?.[mod] ?? 'NONE') !== 'NONE').map(([k]) => k),
        money: (e.toggles ?? []).some((t) => t.module === 'finance' && t.key === 'SEE_MONEY'),
      })),
    );
    const bad = [];
    const kinds = {};
    let total = 0;
    const landing = {};
    for (const q of QUERIES) {
      const { entry, rows } = await ask(p, q);
      if (!entry) {
        bad.push(`«${q}» no answer`);
        continue;
      }
      landing[q] = { hits: JSON.stringify(entry.hits), rows: JSON.stringify(rows) };
      if (entry.farmId !== null) bad.push(`«${q}» farmId sent ${entry.farmId}`);
      if (entry.status !== 200) bad.push(`«${q}» status ${entry.status}`);
      const hits = entry.hits ?? [];
      if (rows.length !== hits.length) bad.push(`«${q}» rows ${rows.length} vs hits ${hits.length}`);
      hits.forEach((h, i) => {
        total += 1;
        kinds[`${h.kind}@${h.farmId}`] = (kinds[`${h.kind}@${h.farmId}`] ?? 0) + 1;
        if (!farms.has(h.farmId)) bad.push(`«${q}» ${h.kind} ${h.id} farm ${h.farmId} not in scope`);
        if (h.farmName !== farms.get(h.farmId)) bad.push(`«${q}» ${h.kind} ${h.id} farmName «${h.farmName}»`);
        const e = perms.get(h.farmId);
        if (e && (e.modules?.[MODULE[h.kind]] ?? 'NONE') === 'NONE') bad.push(`«${q}» ${h.kind} ${h.id} module unreadable on ${h.farmId}`);
        if (h.kind === 'FINANCE' && e) {
          const money = (e.toggles ?? []).some((t) => t.module === 'finance' && t.key === 'SEE_MONEY') || e.role === 'OWNER';
          if (money !== (h.amount !== null)) bad.push(`«${q}» ${h.docNo} amount ${h.amount} money ${money}`);
        }
        if (rows[i] && h.farmName && !rows[i].includes(h.farmName)) bad.push(`«${q}» row ${i} «${rows[i]}» lacks «${h.farmName}»`);
      });
    }
    show(`${who} hits checked`, total);
    show(`${who} kinds@farm`, kinds);
    show(`${who} violations`, bad);
    for (const other of [second, all && 'Bütün bağlar'].filter(Boolean)) {
      await step(`${who} ${other}`, async () => {
        await input(p).fill('');
        await pickFarm(p, other);
        await clearLog(p);
        const diff = [];
        let asked = 0;
        for (const q of ['bakı', 'Topaz', 'Sİ-01', 'GS-0', '1-ci']) {
          const { entry, rows } = await ask(p, q);
          // The answer may come from the 30 s cache (one key per text, no farm in it): then only the rows are compared.
          if (entry) asked += 1;
          if (entry && (entry.farmId !== null || JSON.stringify(entry.hits) !== landing[q]?.hits)) {
            diff.push({ q, landing: landing[q]?.hits, there: JSON.stringify(entry.hits) });
          }
          if (JSON.stringify(rows) !== landing[q]?.rows) diff.push({ q, rowsLanding: landing[q]?.rows, rowsThere: JSON.stringify(rows) });
        }
        show(`${who} on «${other}» new requests / differences from the landing farm`, [asked, diff]);
      });
    }
    show(`${who} console errors / 4xx`, [log.errors.length, log.bad]);
    await p.context().close();
  });
}
await browser.close();
