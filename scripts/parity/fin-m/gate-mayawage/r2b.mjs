// Gate finance-maya-wage-records round 2, G-5 re-check: a Scouting line on Alma K1 with 2 «Həmyəlidən gələnlər» closed
// PARTIAL (yarımçıq, with the result note) through the mock API in the page; before and after: the balances list row of
// «Həmyəlidən gələnlər» (GET /v1/balances), its items (GET /v1/balances/{id}); after: the Xərc-izahat record of the new
// doc (search) and the Məsrəf list row (UI search), the crew «Ödə» breakdown in the Məsrəf record detail.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/r2b.mjs [width]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
  const explain = [];
  p.on('response', async (res) => {
    if (/\/finance\/maya\/explain/.test(res.url()) && res.ok()) explain.push(await res.json().catch(() => null));
  });
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const api = (step) =>
    p.evaluate(async (step) => {
      const base = 'http://localhost:3000/v1';
      const login = await (await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'sahib@shoomla.az', password: 'demo1234' }) })).json();
      const h = { 'content-type': 'application/json', authorization: `Bearer ${login.data?.accessToken ?? login.accessToken}` };
      const get = async (path) => (await fetch(`${base}${path}`, { headers: h })).json();
      const post = async (path, body) => { const r = await fetch(`${base}${path}`, { method: 'POST', headers: h, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) }; };
      const out = {};
      const list = await get('/balances?farmId=f1&side=PAYABLE');
      const d = list.data;
      const arr = Array.isArray(d) ? d : (d?.items ?? d?.rows ?? d?.parties ?? []);
      out.keys = Array.isArray(d) ? 'array' : Object.keys(d ?? {});
      const rows = arr.filter((r) => /Həmyəli/.test(r.partyName ?? r.name ?? ''));
      out.balanceRows = rows.map((r) => ({ name: r.partyName ?? r.name, amount: r.amount, id: r.partyId }));
      const one = await get('/balances/wc-f1-hemyeli?farmId=f1');
      const od = one.data ?? {};
      const its = od.items ?? od.rows ?? [];
      out.detail = { keys: Object.keys(od), amount: od.amount ?? od.balance, items: (Array.isArray(its) ? its : []).map((x) => `${x.docNo}:${x.amount}/${x.remaining}`).join(' ') };
      if (step === 'make') {
        const made = await post('/work-entries', { clientUuid: `gate-r2b-${Date.now()}`, farmId: 'f1', businessDate: '2026-10-28', responsibleId: 'emp-f1-1', workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 2, gender: 'MALE' }], staffIds: [], dayOverReason: 'gate yoxlaması', entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-scout', varietyIds: [], rowRanges: null, planText: 'baxış', fertigation: false }] });
        const e = Array.isArray(made.body?.data) ? made.body.data[0] : null;
        const done = e ? await post(`/work-entries/${e.id}/complete`, { farmId: 'f1', outcome: 'PARTIAL', note: 'yarımçıq baxış', attendeeIds: [], wageStatus: 'PAYABLE', assignedById: 'emp-f1-1' }) : null;
        out.done = { status: done?.status, si: done?.body?.data?.docNo, st: done?.body?.data?.status, wage: done?.body?.data?.wageDocNo, err: done?.body?.data ? null : JSON.stringify(done?.body ?? made.body).slice(0, 300) };
      }
      return out;
    }, step);
  show('B0 before', await api('read'));
  const made = await api('make');
  show('B1 made', made.done);
  show('B1 after', await api('read'));
  const doc = made.done?.wage;
  const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir', { exact: true });
  await q.fill(doc ?? '§');
  await p.waitForTimeout(1500);
  const rec = explain.at(-1)?.data?.records?.find((r) => r.docNo === doc);
  show('B2 explain record', rec && { desc: rec.description, party: rec.partyName, full: rec.fullAmount, lines: rec.lines.map((l) => `${l.varietyName}|${l.type}|${l.sharePercent}|${l.amount}`) });
  await p.getByRole('tab', { name: /^Məsrəf/ }).or(p.getByRole('link', { name: /^Məsrəf/ })).or(p.getByRole('button', { name: /^Məsrəf/ })).first().click();
  await p.waitForTimeout(1800);
  const sq = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir, məbləğ…');
  show('B3 Məsrəf search box', await sq.count());
  await sq.fill(doc ?? '§');
  await p.waitForTimeout(1500);
  const rows = await p.locator('main').innerText();
  show('B3 Məsrəf after search', rows.split('\n').map((x) => x.trim()).filter(Boolean).filter((x) => x.includes(doc) || /Sİ-0|nəfər|yarımçıq|qeyd ·|Əmək/.test(x)).slice(0, 10));
  const row = p.getByText(doc ?? '§').first();
  if (await row.count()) {
    await row.click();
    await p.waitForTimeout(1500);
    show('B4 Məsrəf detail', (await p.getByRole('dialog').last().innerText().catch(() => 'none')).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 26));
  }
} finally {
  await browser.close();
}
