// Gate finance-driver-pay-record, app side (MSW mock, one page). Logs in, optionally completes a field-work line live
// (COMPLETE=<Sİ-no>, with a driver chosen on the plan first when DRIVER is set), then Maliyyə › Məsrəf: the head, the
// rows of the given docs (cells, buttons, title), `q=<text>` a search, `open=<doc>` the record detail text,
// `maya=<doc>` the Maya Xərc-izahat row and its «Tam qeydə bax».
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-driver/app.mjs <width> <email> <arg...>
import { chromium } from '@playwright/test';

const [w = '1280', email = 'sahib@shoomla.az', ...args] = process.argv.slice(2);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const go = (p, path) =>
  p.evaluate((path) => {
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }, path);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: Number(w), height: 900 } })).newPage();
  await p.goto('http://localhost:5173/finance?tab=opex');
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const rowInfo = (doc) =>
    p.evaluate((doc) =>
      [...document.querySelectorAll('main tr, main li, main article')]
        .filter((r) => r.getClientRects().length && r.innerText.includes(doc) && ![...r.children].some((c) => c.matches('tr,li,article') && c.innerText.includes(doc)))
        .map((r) => ({
          tag: r.tagName,
          title: r.title,
          cells: [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim()),
          buttons: [...r.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => {
            const c = getComputedStyle(b);
            const rr = b.getBoundingClientRect();
            return `${b.innerText.trim() || '(icon)'} | title=${b.title} | aria=${b.getAttribute('aria-label')} | ${c.backgroundColor} ${c.color} ${Math.round(rr.width)}x${Math.round(rr.height)}`;
          }),
        })),
    doc);
  let auth = null;
  let api = null;
  p.on('request', (r) => {
    const h = r.headers().authorization;
    if (h && /\/v1\//.test(r.url())) {
      auth = h;
      api = r.url().split('/v1/')[0];
    }
  });
  for (const a of args) {
    if (a.startsWith('plan=')) {
      // plan=rows | plan=staff: a new f1k4 Budama line on the MTZ-82 with the hourly driver (POST /v1/work-entries, the
      // same body the plan drawer sends): «rows» with a crew and rows 1-5, «staff» with one monthly worker and no crew.
      const kind = a.slice(5);
      if (!auth) { await go(p, '/field-work'); await p.waitForTimeout(1500); }
      const body = {
        farmId: 'f1',
        businessDate: '2026-10-28',
        responsibleId: 'emp-f1-1',
        workers: kind === 'staff' ? [] : [{ categoryId: 'wc-f1-hemyeli', headcount: 1, gender: 'MALE' }],
        staffIds: kind === 'staff' ? ['emp-f1-2'] : [],
        clientUuid: `gate-driver-${kind}-${Date.now()}`,
        entries: [{ parcelId: 'f1k4', taskTypeId: 'tt-f1-prune', varietyIds: [], rowRanges: kind === 'rows' ? [{ fromRow: 1, toRow: 5 }] : null, planText: `gate ${kind}`, fertigation: false, machineId: 'mc-f1-mtz82', driverId: 'emp-f1-3' }],
      };
      const res = await p.evaluate(async ({ api, auth, body }) => {
        const r = await fetch(`${api}/v1/work-entries`, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const created = await r.json();
        const list = await (await fetch(`${api}/v1/work-entries?farmId=f1&pageSize=100`, { headers: { Authorization: auth } })).json();
        return { status: r.status, docNo: created.data?.[0]?.docNo ?? JSON.stringify(created).slice(0, 300), listed: (list.data ?? list.items ?? []).map((x) => x.docNo).slice(0, 8), meta: JSON.stringify(list).slice(0, 80) };
      }, { api, auth, body });
      show(`PL plan ${kind}`, res);
      continue;
    }
    if (a === 'manual') {
      // A manual «köhnə qeyd» Məsrəf (POST /v1/finance/events, the drawer's body): which MS number does it get?
      const res = await p.evaluate(async ({ api, auth }) => {
        const body = { farmId: 'f1', businessDate: '2026-10-29', payment: 'RETRO', kind: 'EXPENSE', categoryId: 'fc-f1-labour', amount: 1000, note: 'gate manual', clientUuid: `gate-manual-${Date.now()}` };
        const r = await fetch(`${api}/v1/finance/events`, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        return { status: r.status, body: (await r.text()).slice(0, 300) };
      }, { api, auth });
      show('MN manual record', res);
      continue;
    }
    if (a.startsWith('done=')) {
      // done=<Sİ-no>[:hours][:capex][:paid] completes the line live in the journal, then back to Məsrəf.
      const [no, hours, ...flags] = a.slice(5).split(':');
      await go(p, '/field-work');
      await p.waitForTimeout(1800);
      const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
      if (await clear.count()) await clear.first().click();
      await p.waitForTimeout(500);
      await p.locator('tr', { hasText: no }).first().getByRole('button', { name: 'Tamamla' }).click();
      await p.waitForTimeout(1000);
      const d = p.getByRole('dialog').last();
      const num = d.locator('input[inputmode="decimal"], input[type="number"]').first();
      await num.fill(flags.includes('f5') ? '5' : '10');
      if (hours) {
        const mh = d.getByPlaceholder('məs. 6.5');
        if (await mh.count()) await mh.fill(hours);
      }
      await p.waitForTimeout(500);
      const noMat = d.getByRole('checkbox', { name: 'Materialsız tamamla' });
      if (await noMat.count()) {
        await noMat.check();
        await p.waitForTimeout(300);
        await d.locator('input[name="noMaterialReason"]').fill('Gate yoxlaması');
      }
      const why =d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
      if (await why.count()) await why.fill('Gate yoxlaması');
      if (!flags.includes('paid')) {
        const owe = d.getByRole('button', { name: /^Veriləcək — işçi borcu/ });
        if (await owe.count()) await owe.click();
      }
      await p.waitForTimeout(200);
      if (flags.includes('capex')) await d.getByText('Bağ salınma işidir → Sərmayə.').click();
      const persons = d.getByPlaceholder('işçi axtar…');
      for (let i = 0; i < (await persons.count()); i++) {
        await persons.nth(i).click();
        await p.waitForTimeout(300);
        const opts = p.getByRole('option');
        show(`C picker ${i} options`, (await opts.allInnerTexts()).slice(0, 6));
        await (flags.includes('pick2') ? opts.nth(1) : opts.first()).click();
        await p.waitForTimeout(300);
      }
      show(`C dialog driver box ${no}`, (await d.innerText()).split(/\n/).filter((x) => /Sürücü|sürücü|günəmuzd|SƏRMAYƏ|Sərmayə/.test(x)));
      await d.getByRole('button', { name: 'İşi tamamla' }).click();
      await p.waitForTimeout(1800);
      if (await p.getByRole('dialog').count()) show('C still open', (await p.getByRole('dialog').last().innerText()).split(/\n/).filter(Boolean).slice(0, 80));
      await go(p, '/finance?tab=opex');
      await p.waitForTimeout(2200);
      continue;
    }
    if (a.startsWith('nav=')) {
      await go(p, a.slice(4));
      await p.waitForTimeout(2000);
      continue;
    }
    if (a.startsWith('wait=')) {
      // Past the query stale time (30 s), so the journal reads the lines planned through the API.
      await p.waitForTimeout(Number(a.slice(5)) * 1000);
      continue;
    }
    if (a.startsWith('jrow=')) {
      const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
      if (await clear.count()) await clear.first().click();
      await p.waitForTimeout(600);
      show(`J ${a}`, await rowInfo(a.slice(5)));
      continue;
    }
    if (a === 'all') {
      show('A main', (await p.locator('main').innerText()).split(/\n/).map((x) => x.trim()).filter(Boolean));
      continue;
    }
    if (a === 'head') {
      show('H head', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40));
      continue;
    }
    if (a.startsWith('q=')) {
      const q = p.locator('main input[type="search"], main input[placeholder*="axtar"]').first();
      const keep = a.endsWith('!');
      await q.fill(keep ? a.slice(2, -1) : a.slice(2));
      await p.waitForTimeout(1200);
      show(`S search ${a}`, await p.locator('main tbody tr, main li').evaluateAll((rs) => rs.filter((r) => r.getClientRects().length).map((r) => r.innerText.replace(/\s+/g, ' ').trim().slice(0, 220))));
      show('S main after', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30));
      if (!keep) await q.fill('');
      await p.waitForTimeout(800);
      continue;
    }
    if (a.startsWith('open=')) {
      const d = a.slice(5);
      await p.getByRole('button', { name: `${d} — ətraflı bax` }).first().click();
      await p.getByRole('dialog').waitFor();
      await p.waitForTimeout(800);
      show(`D detail ${d}`, (await p.getByRole('dialog').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(400);
      continue;
    }
    if (a.startsWith('pay=')) {
      const d = a.slice(4);
      const row = p.locator('main tr', { hasText: d }).first();
      const btn = row.getByRole('button', { name: /^Ödə/ });
      show(`P pay buttons ${d}`, await btn.evaluateAll((bs) => bs.map((b) => `${b.innerText} | title=${b.title} | aria=${b.getAttribute('aria-label')}`)));
      if (await btn.count()) {
        await btn.first().click();
        await p.waitForTimeout(1000);
        show(`P pay dialog ${d}`, (await p.getByRole('dialog').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20));
        await p.keyboard.press('Escape');
        await p.waitForTimeout(400);
      }
      continue;
    }
    if (a.startsWith('maya=')) {
      const d = a.slice(5);
      await go(p, '/finance?tab=cost-price');
      await p.waitForTimeout(2500);
      const q = p.getByPlaceholder('axtar: tərəf, sənəd №, təsvir');
      await q.fill(d);
      await p.waitForTimeout(1200);
      const rows = await p.evaluate(() => [...document.querySelectorAll('section button[title]')].filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title)).map((b) => b.innerText.replace(/\n/g, ' | ')));
      show(`M maya rows ${d}`, rows);
      const one = p.locator('section button[title^="Ətraflı bax — ümumi"], section button[title^="Bölgünü aç"]').first();
      if (await one.count()) {
        await one.click();
        await p.waitForTimeout(700);
        const part = p.locator('button[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first();
        if (!(await p.getByRole('dialog').count()) && (await part.count())) { await part.click(); await p.waitForTimeout(700); }
        show(`M modal ${d}`, (await p.getByRole('dialog').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean));
        const full = p.getByRole('button', { name: 'Tam qeydə bax' });
        show('M full button count', await full.count());
        if (await full.count()) {
          await full.first().click();
          await p.waitForTimeout(1200);
          show(`M after full ${d}`, (await p.getByRole('dialog').last().innerText()).split('\n').map((x) => x.trim()).filter(Boolean));
        }
      }
      continue;
    }
    show(`R ${a}`, await rowInfo(a));
  }
} finally {
  await browser.close();
}
