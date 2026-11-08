// Gate finance-crew-pay-names round 2, app side (MSW mock, one page, no reload so the mock db keeps the completion).
// Modes (as round 1 `../app.mjs`): base | day | capex | piece | each. Then:
//   L  the Məsrəf / Sərmayə list: search the new doc, the line's Sİ, «işə görə»; the row text; its «ətraflı bax» detail;
//   F  the field-work entry detail of the completed line (finance line P:4538);
//   A  API reads (token captured from the page): the wage rows of `GET /finance/events`, Maya Xərc-izahat `q=Əmək`;
//   C  with `collide`: one manual Sərmayə and 14 manual Məsrəf records (RETRO) through `POST /finance/events`, the docs
//      they get, and the list rows that share a number.
// Env: ROWS (piece row numbers, default «1-3», empty = none), TREES (hand tree count), EXTRA_Q (one more Məsrəf search).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-crewpay/r2/app.mjs <width> <mode> [collide]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const mode = process.argv[3] ?? 'base';
const collide = process.argv[4] === 'collide';
const APP = 'http://localhost:5173';
const API = 'http://localhost:3000/v1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const lines = async (loc) =>
  (await loc.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);

const go = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);

async function complete(p, no) {
  await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog').last();
  if (mode === 'piece' || mode === 'each') {
    await d.getByPlaceholder('məs. 250').fill('3');
    // ROWS= (empty) leaves the row numbers out (approximate trees); TREES=n types a hand tree count.
    await d.locator('#work-complete-piece-rows').fill(process.env.ROWS ?? '1-3');
    await p.waitForTimeout(400);
    if (process.env.TREES) await d.locator('#work-complete-trees').fill(process.env.TREES);
    if (mode === 'each') {
      await d.getByRole('button', { name: 'Hər işçiyə ayrıca', exact: true }).click();
      await p.waitForTimeout(300);
      const names = d.getByPlaceholder('işçinin adı');
      while ((await names.count()) < 2) {
        await d.getByRole('button', { name: '+ işçi əlavə et' }).click();
        await p.waitForTimeout(200);
      }
      await names.nth(0).fill('Rauf Hüseynov');
      await names.nth(1).fill('Elşən Quliyev');
      await d.getByLabel('Miqdar').nth(0).fill('1200');
      await d.getByLabel('Miqdar').nth(1).fill('7.5');
    }
  } else {
    await d.locator('input[inputmode="decimal"], input[type="number"]').first().fill('10');
  }
  await p.waitForTimeout(400);
  const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
  if (await why.count()) await why.fill('Gate yoxlaması');
  await d.getByRole('button', { name: /^Veriləcək — işçi borcu/ }).click();
  await p.waitForTimeout(200);
  if (mode === 'capex') await d.getByText('Bağ salınma işidir → Sərmayə.').click();
  const persons = d.getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click();
    await p.waitForTimeout(300);
    await p.getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  if (await p.getByRole('dialog').count()) show('complete dialog still open', (await lines(p.getByRole('dialog').last())).slice(0, 40));
}

const api = (p, token, path, init) =>
  p.evaluate(
    async ({ url, token, init }) => {
      const r = await fetch(url, {
        ...init,
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      });
      return { status: r.status, body: await r.json().catch(() => null) };
    },
    { url: `${API}${path}`, token, init },
  );

async function listSearch(p, tab, label, q) {
  await go(p, `/finance?tab=${tab}`);
  await p.waitForTimeout(1500);
  const from = p.locator('main input[type="date"]').first();
  if (await from.count()) await from.fill('2026-01-01');
  const box = p.getByLabel(label);
  await box.fill(q);
  await p.waitForTimeout(1300);
  const all = await lines(p.locator('main'));
  const hits = all.filter((x) => /^(MS|SR|Sİ)-\d+$|· (MS|SR|Sİ)-\d+$/.test(x));
  return { q, hits, results: all.filter((x) => /\d+ \/ \d+ qeyd|qeyd tapılmadı|tapılmadı/.test(x)) };
}

const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  let token = null;
  p.on('request', (r) => {
    const h = r.headers().authorization;
    if (h?.startsWith('Bearer ')) token = h.slice(7);
  });
  await p.goto(`${APP}/field-work`);
  await p.getByLabel('E-poçt').fill(process.env.EMAIL ?? 'sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(500);
  const line = mode === 'piece' || mode === 'each' ? 'Sİ-015' : 'Sİ-011';
  if (mode !== 'base') await complete(p, line);

  // F: the field-work detail of the completed line.
  if (mode !== 'base') {
    await p.locator('tr', { hasText: line }).first().click();
    await p.waitForTimeout(1000);
    const d = p.getByRole('dialog').last();
    if (await d.count()) {
      const t = await lines(d);
      show('F detail finance line', t.filter((x) => /(MS|SR)-\d{3}/.test(x)));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
    } else show('F detail', 'no dialog');
  }

  // A: API rows of the wage records.
  const ev = await api(p, token, '/finance/events?farmId=f1&kind=EXPENSE&group=ALL&limit=500');
  const cap = await api(p, token, '/finance/events?farmId=f1&kind=CAPEX&group=ALL&limit=500');
  const wage = (b) => (b?.items ?? b?.data?.items ?? []).filter((x) => x.source === 'FIELD_WORK');
  show('A token', Boolean(token));
  show('A Məsrəf wage rows', wage(ev.body).map((x) => `${x.docNo} | ${x.description}`));
  show('A Sərmayə wage rows', wage(cap.body).map((x) => `${x.docNo} | ${x.description}`));
  const maya = await api(p, token, `/finance/maya/explain?farmId=f1&q=${encodeURIComponent('Əmək')}&limit=50`);
  const mayaAll = await api(p, token, '/finance/maya/explain?farmId=f1&limit=500');
  const recs = (b) => b?.records ?? b?.data?.records ?? [];
  show('A Maya q=Əmək', { status: maya.status, n: recs(maya.body).length, docs: recs(maya.body).map((x) => `${x.docNo} ${x.description}`) });
  show('A Maya all wage docs', recs(mayaAll.body).filter((x) => /^MS-0[2-5]\d$/.test(x.docNo)).map((x) => x.docNo));

  // L: the lists.
  const fresh = wage(mode === 'capex' ? cap.body : ev.body).find((x) => x.description.includes(line));
  const doc = fresh?.docNo ?? 'MS-021';
  const [tab, label] = mode === 'capex' ? ['capex', 'Sərmayədə axtar'] : ['opex', 'Məsrəflərdə axtar'];
  for (const q of [doc, line, 'işə görə']) show(`L ${tab} search`, await listSearch(p, tab, label, q));
  await listSearch(p, tab, label, doc);
  const row = (await lines(p.locator('main'))).filter((x) => x.includes(doc) || x.includes(`Avto — ${line}`));
  show(`L ${tab} row lines`, row);
  const view = p.getByRole('button', { name: `${doc} — ətraflı bax` }).first();
  if (await view.count()) {
    await view.click();
    await p.waitForTimeout(1200);
    show(`L ${doc} detail`, await lines(p.getByRole('dialog').last()));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
  } else show(`L ${doc} detail`, 'no «ətraflı bax» button');

  // EXTRA_Q=MS-029: one more Məsrəf search, its row lines (e.g. a 67,50 ₼ seed wage).
  if (process.env.EXTRA_Q) {
    await listSearch(p, 'opex', 'Məsrəflərdə axtar', process.env.EXTRA_Q);
    show(`L extra ${process.env.EXTRA_Q}`, (await lines(p.locator('main'))).filter((x) => x.includes(process.env.EXTRA_Q) || x.includes('qeyd: Avto')));
  }

  if (collide) {
    const today = new Date().toISOString().slice(0, 10);
    const post = (kind, categoryId, n) =>
      api(p, token, '/finance/events', {
        method: 'POST',
        body: JSON.stringify({
          farmId: 'f1',
          businessDate: today,
          payment: 'RETRO',
          kind,
          categoryId,
          amount: 1000 + n,
          note: `gate r2 #${n}`,
          lateReason: 'Gate yoxlaması',
          clientUuid: `gate-r2-${kind}-${n}-${Date.now()}`,
        }),
      });
    const sr = await post('CAPEX', 'fc-f1-orchard-planting-labour', 0);
    show('C manual Sərmayə', { status: sr.status, docNo: sr.body?.docNo ?? sr.body?.data?.docNo, err: sr.status >= 300 ? sr.body : undefined });
    const ms = [];
    for (let n = 1; n <= 14; n++) {
      const r = await post('EXPENSE', 'fc-f1-utilities', n);
      ms.push(r.status < 300 ? (r.body?.docNo ?? r.body?.data?.docNo) : `${r.status} ${JSON.stringify(r.body).slice(0, 160)}`);
    }
    show('C manual Məsrəf docs', ms);
    for (const [kind, q] of [['CAPEX', 'SR-003'], ['EXPENSE', 'MS-021']]) {
      const r = await api(p, token, `/finance/events?farmId=f1&kind=${kind}&group=ALL&limit=500&q=${q}`);
      show(`C list q=${q}`, (r.body?.items ?? []).filter((x) => x.docNo === q).map((x) => `${x.docNo} | ${x.source} | ${x.description}`));
    }
    show(`C UI search MS-021`, await listSearch(p, 'opex', 'Məsrəflərdə axtar', 'MS-021'));
  }
} finally {
  await browser.close();
}
