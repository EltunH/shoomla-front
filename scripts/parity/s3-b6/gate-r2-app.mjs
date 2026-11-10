// S3 B6 gate round 2 (app side, dev server 5173 + MSW; a page load resets the mock DB). Re-checks the round 1 fixes
// and their readers: the Maya member rule of a group line (G-1: season on the record date, sort to every member, a
// product without any season), the group count / sorts / closed seasons with archived kvartals (G-2), the Sərmayə
// «Obyekt» text (objectGroupText now uses groupText, G-5) and the Sərmayə group count next to the Məsrəf one.
// Parts: maya | nosz | arch | late | capex
// Usage: node scripts/parity/s3-b6/gate-r2-app.mjs [width] [part]
import { chromium, login, show, sent } from '../s3-b5/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'maya';
const browser = await chromium.launch();
const OPEX = '/finance?tab=opex';

const drawerOf = (p) => p.getByRole('dialog', { name: 'Yeni məsrəf' });
const lineBox = (d, n) => d.getByRole('combobox', { name: `Kvartal — sətir ${n}` });
const sortBox = (d, n) => d.getByRole('combobox', { name: `Sort — sətir ${n}` });
const amountBox = (d, n) => d.getByRole('textbox', { name: `Məbləğ — sətir ${n}` });
const saveBtn = (d) => d.getByRole('button', { name: 'Məsrəfi qeyd et' });

/** Capture the bearer token and API base of the app's own requests, so the script can call the mock API in-page. */
async function withApi(p) {
  await p.evaluate(() => {
    if (window.__api) return;
    const inner = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const auth = init?.headers instanceof Headers ? init.headers.get('Authorization') : null;
      if (auth && url.includes('/v1/')) {
        window.__auth = auth;
        window.__base = url.slice(0, url.indexOf('/v1/') + 3);
      }
      return inner(input, init);
    };
    window.__api = async (method, path, body) => {
      const res = await fetch(`${window.__base}${path}`, {
        method,
        headers: { Authorization: window.__auth, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null };
    };
  });
}
const api = (p, method, path, body) => p.evaluate(([m, x, b]) => window.__api(m, x, b), [method, path, body]);
/** Client-side tab clicks that fire API requests (no reload: a page load resets the mock DB), so the token is seen. */
async function primeToken(p) {
  for (const tab of ['Maya', 'Məsrəf']) {
    if (await p.evaluate(() => Boolean(window.__auth))) break;
    await p.getByRole('button', { name: tab, exact: true }).first().click().catch(() => {});
    await p.waitForTimeout(1200);
  }
  await p.getByRole('button', { name: 'Məsrəf', exact: true }).first().click().catch(() => {});
  await p.waitForTimeout(1000);
  show('token seen', await p.evaluate(() => [Boolean(window.__auth), window.__base]));
}

async function options(p, box) {
  await box.click();
  await p.waitForTimeout(300);
  const items = await p.getByRole('listbox').getByRole('option').allInnerTexts().catch(() => []);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  return items.map((x) => x.trim());
}
async function pick(p, box, text) {
  await box.click();
  await p.waitForTimeout(250);
  await p.getByRole('listbox').getByRole('option', { name: text, exact: true }).click();
  await p.waitForTimeout(500);
}
async function pickStart(p, box, re) {
  await box.click();
  await p.waitForTimeout(250);
  await p.getByRole('listbox').getByRole('option').filter({ hasText: re }).first().click();
  await p.waitForTimeout(500);
}
async function openSplit(p) {
  await p.getByRole('button', { name: /Yeni məsrəf/ }).first().click();
  const d = drawerOf(p);
  await d.waitFor();
  await d.getByRole('button', { name: 'Kvartal üzrə bölgü' }).click();
  await p.waitForTimeout(400);
  return d;
}
async function persons(p, d) {
  for (const label of [/^Tapşırıq verən/, /^Ödəyən/]) {
    const box = d.getByRole('combobox', { name: label });
    if (!(await box.count())) continue;
    await box.click();
    await p.waitForTimeout(250);
    await p.getByRole('listbox').getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
}
const mainLines = async (p, re) =>
  (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((x) => re.test(x));

/** The Maya overview per parcel: name, varieties text, cost (₼) and each variety's direct / share / total. */
async function maya(p, farmId = 'f1') {
  const r = await api(p, 'GET', `/finance/maya/overview?farmId=${farmId}`);
  if (!r.body?.data?.parcels) show('maya raw', [r.status, JSON.stringify(r.body).slice(0, 300)]);
  return (r.body?.data?.parcels ?? []).map((x) => ({
    name: x.name,
    sorts: x.varietiesText,
    cost: x.cost / 100,
    v: x.varieties.map((v) => `${v.name} d${v.direct / 100} s${v.share / 100} kg${v.harvestGram / 1000}`).join('; '),
  }));
}
const delta = (a, b) =>
  b.map((row) => {
    const old = a.find((x) => x.name === row.name);
    return `${row.name} | ${old?.sorts ?? '—'} → ${row.sorts} | ${old?.cost ?? 0} → ${row.cost} (+${Math.round((row.cost - (old?.cost ?? 0)) * 100) / 100})`;
  });
/** The explain records of one parcel (and variety) as the API answers them. */
async function explain(p, parcelId, varietyId) {
  const q = new URLSearchParams({ farmId: 'f1', parcelId, limit: '50' });
  if (varietyId) q.set('varietyId', varietyId);
  const r = await api(p, 'GET', `/finance/maya/explain?${q}`);
  return (r.body?.data?.records ?? []).map((x) => JSON.stringify(x).slice(0, 400));
}

/** Save one expense through the drawer: lines = [[groupRe or kvartal label, sort or null, amount]]. */
async function saveLines(p, lines, date) {
  const d = await openSplit(p);
  if (date) {
    await d.getByLabel(/^Tarix/).first().fill(date);
    await p.waitForTimeout(400);
  }
  for (const [index, [what, sort, amount]] of lines.entries()) {
    const n = index + 1;
    if (n > 1) await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
    await pickStart(p, lineBox(d, n), what);
    if (sort) await pick(p, sortBox(d, n), sort);
    await amountBox(d, n).fill(String(amount));
  }
  await persons(p, d);
  await p.waitForTimeout(900);
  const text = (await d.innerText()).split('\n').map((x) => x.trim()).filter((x) => /BAĞLI|CƏMİ|₼$/.test(x));
  await saveBtn(d).click();
  await p.waitForTimeout(1500);
  return { text, open: await drawerOf(p).count() };
}

try {
  if (part === 'maya') {
    // G-1 re-check: Alma group + Gala 1000 ₼ and Quba group 800 ₼ (no sort), the same record as the prototype M1.
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    const before = await maya(p);
    show('A0 maya before', before);
    show('A1 save', await saveLines(p, [[/^Alma bağı — bütün/, 'Gala', 1000], [/^Quba Bağı — bütün/, null, 800]]));
    show('A1 POST', (await sent(p)).filter((x) => /POST \S*\/v1\/finance\/events /.test(x)));
    const after = await maya(p);
    show('A2 maya delta', delta(before, after));
    show('A2 maya after', after);
    for (const [id, v] of [['f1k3', 'var-f1-gala'], ['f1k1', 'var-f1-gala'], ['f1k2', 'var-f1-gala'], ['f1k1', null]]) {
      show(`A3 explain ${id} ${v ?? 'all'}`, await explain(p, id, v));
    }
    // The UI: the kvartal table after, every kvartal expanded.
    await p.getByRole('button', { name: 'Maya', exact: true }).first().click();
    await p.waitForTimeout(1500);
    const rows = p.getByRole('button', { name: /bağı · \d+-\S+ kvartal/ });
    const n = await rows.count();
    for (let i = 0; i < n; i++) await rows.nth(i).click().catch(() => {});
    await p.waitForTimeout(600);
    show('A4 kvartal table expanded', (await mainLines(p, /kvartal|Gala|Golden|Fuji|Rozblov|Cresthaven|Redhaven|yığım yoxdur/)).slice(0, 80));
    show('A5 explain lines with the record', await mainLines(p, /MS-\d+|hədəfli|ortaq/));
    await p.context().close();
  }

  if (part === 'nosz') {
    // A product without any season (prototype: virtual season P:7263-7265): a new Nar kvartal in Quba Bağı.
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    const src = (await api(p, 'GET', '/parcels/f1k4?farmId=f1')).body.data;
    const created = await api(p, 'POST', '/parcels', {
      ...Object.fromEntries(
        ['rowSpacingCm', 'treeSpacingCm', 'irrigation', 'startPoint', 'lakeId', 'rowGroups', 'sectionLengthsCm', 'sectionGapCm', 'materialNote'].map((k) => [k, src[k]]),
      ),
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      productId: 'prd-f1-nar',
    });
    show('N0 POST /parcels Nar', { status: created.status, id: created.body?.data?.id, area: created.body?.data?.areaM2 ?? created.body?.data?.figures });
    const seasons = await api(p, 'GET', '/seasons?farmId=f1');
    show('N0 seasons of f1', (seasons.body?.data ?? []).map((s) => `${s.productId} ${s.startOn}..${s.endOn ?? ''} ${s.status}`));
    const before = await maya(p);
    const d = await openSplit(p);
    show('N1 options with the Nar kvartal', await options(p, lineBox(d, 1)));
    await p.keyboard.press('Escape');
    await d.getByRole('button', { name: /Bağla|Ləğv/ }).first().click().catch(() => {});
    await p.waitForTimeout(400);
    if (await drawerOf(p).count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
    show('N2 save Quba group 800', await saveLines(p, [[/^Quba Bağı — bütün/, null, 800]]));
    const after = await maya(p);
    show('N3 maya delta (Nar kvartal: share?)', delta(before, after));
    show('N3 Nar rows after', after.filter((x) => /Nar/.test(x.name)));
    await p.context().close();
  }

  if (part === 'arch') {
    // G-2 live: archive f1k2 (the only Gala kvartal); the group count, list, sorts; the Maya skips it.
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    const src = (await api(p, 'GET', '/parcels/f1k2?farmId=f1')).body.data;
    const arch = await api(p, 'PATCH', '/parcels/f1k2', { farmId: 'f1', updatedAt: src.updatedAt, status: 'ARCHIVED' });
    show('R0 PATCH f1k2 ARCHIVED', arch.status);
    const before = await maya(p);
    const d = await openSplit(p);
    show('R1 options', await options(p, lineBox(d, 1)));
    await pickStart(p, lineBox(d, 1), /^Alma bağı — bütün/);
    show('R2 Alma group sorts (Gala only on the archived f1k2)', await options(p, sortBox(d, 1)));
    await pickStart(p, lineBox(d, 1), /^Quba Bağı — bütün/);
    show('R2 Quba group sorts', await options(p, sortBox(d, 1)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    if (await drawerOf(p).count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
    show('R3 save Alma group + Gala 1000', await saveLines(p, [[/^Alma bağı — bütün/, 'Gala', 1000]]));
    const after = await maya(p);
    show('R4 maya delta (f1k2 archived: out)', delta(before, after));
    await p.context().close();
  }

  if (part === 'late') {
    // G-2 closed season through archived members: archive every Alma kvartal, then date 2025-06-01 (closed Alma 2025).
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    for (const id of ['f1k1', 'f1k2', 'f1k3']) {
      const src = (await api(p, 'GET', `/parcels/${id}?farmId=f1`)).body.data;
      show(`L0 archive ${id}`, (await api(p, 'PATCH', `/parcels/${id}`, { farmId: 'f1', updatedAt: src.updatedAt, status: 'ARCHIVED' })).status);
    }
    for (const group of [/^Alma bağı — bütün/, /^Quba Bağı — bütün/, /^Şaftalı bağı — bütün/]) {
      const d = await openSplit(p);
      await d.getByLabel(/^Tarix/).first().fill('2025-06-01');
      await p.waitForTimeout(400);
      const opts = await options(p, lineBox(d, 1));
      await pickStart(p, lineBox(d, 1), group);
      await amountBox(d, 1).fill('10');
      await p.waitForTimeout(1200);
      show(`L1 ${group.source}`, {
        opts,
        text: (await d.innerText()).split('\n').map((x) => x.trim()).filter((x) => /BAĞLI|CƏMİ|₼$/.test(x)),
      });
      await p.keyboard.press('Escape');
      await p.waitForTimeout(500);
      if (await drawerOf(p).count()) {
        await d.getByRole('button', { name: /Bağla/ }).first().click().catch(() => {});
        await p.waitForTimeout(400);
      }
    }
    await p.context().close();
  }

  if (part === 'capex') {
    // Sərmayə «Obyekt» text through groupText (G-5), posted before the Sərmayə list is first read; then the Sərmayə
    // object options after archiving f1k2 next to the Məsrəf group count (same prototype `_groupOptsFor`, P:15864).
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    for (const [object, amount] of [['ALL', 12300], ['prd-f1-alma', 45600]]) {
      const r = await api(p, 'POST', '/finance/events', {
        kind: 'CAPEX',
        farmId: 'f1',
        businessDate: '2026-11-10',
        categoryId: 'fc-f1-earthworks',
        amount,
        payment: 'RETRO',
        objectGroup: object,
        clientUuid: crypto.randomUUID(),
      });
      show(`C0 POST capex ${object}`, { status: r.status, err: r.status >= 400 ? JSON.stringify(r.body).slice(0, 300) : null });
    }
    const src = (await api(p, 'GET', '/parcels/f1k2?farmId=f1')).body.data;
    show('C1 archive f1k2', (await api(p, 'PATCH', '/parcels/f1k2', { farmId: 'f1', updatedAt: src.updatedAt, status: 'ARCHIVED' })).status);
    const list = await api(p, 'GET', '/finance/events?farmId=f1&kind=CAPEX&limit=50');
    show('C2 API capex rows (description)', JSON.stringify(list.body).match(/[^"]*bütün kvartallar[^"]*/g));
    // Client-side route change (a page load would reset the mock DB).
    await p.evaluate(() => {
      history.pushState({}, '', '/finance?tab=capex');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await p.waitForTimeout(1500);
    show('C3 Sərmayə list lines', await mainLines(p, /bütün kvartallar/));
    await p.getByRole('button', { name: /Sərmayə əlavə et/ }).first().click();
    const cd = p.getByRole('dialog', { name: 'Yeni sərmayə' });
    await cd.waitFor();
    show('C4 Sərmayə object options after archiving f1k2', await options(p, cd.getByRole('combobox', { name: /^Obyekt/ })));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    if (await cd.count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    }
    await p.getByRole('button', { name: 'Məsrəf', exact: true }).first().click().catch(() => {});
    await p.waitForTimeout(1200);
    const d = await openSplit(p);
    show('C5 Məsrəf options after archiving f1k2', await options(p, lineBox(d, 1)));
    await p.context().close();
  }
  if (part === 'explainui') {
    // The Xərc-izahat record row and its parts for the same group record, searched by its number (P:12614).
    const p = await login(browser, { width, path: OPEX });
    await withApi(p);
    await primeToken(p);
    await saveLines(p, [[/^Alma bağı — bütün/, 'Gala', 1000], [/^Quba Bağı — bütün/, null, 800]]);
    const doc = (await sent(p)).length ? (await mainLines(p, /^MS-d+/))[0] : null;
    show('U0 first list doc', doc);
    await p.getByRole('button', { name: 'Maya', exact: true }).first().click();
    await p.waitForTimeout(1500);
    await p.getByPlaceholder(/axtar: tərəf, sənəd/).first().fill('MS-061');
    await p.waitForTimeout(1200);
    show('U1 explain after search', (await mainLines(p, /./)).slice(-25));
    const grp = p.getByRole('button', { name: /sorta bölünüb/ }).first();
    if (await grp.count()) {
      await grp.click();
      await p.waitForTimeout(600);
      show('U2 parts', await mainLines(p, /kvartal · |hədəfli|ortaq|%|₼/));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
