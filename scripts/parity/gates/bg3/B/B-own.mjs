// Gate BG3 round 1, checker B: own live run of the BW5 / OA1 rows and the BW8e write / read rows on the app
// (http://localhost:5173, MSW mock). Per width:
//  A sahib@ Quba: the wizard step 1 on «Subicarə» (label, options, edge set: owner left empty, fee abc / -5 / 0, start
//    after end, Escape), a SUBLEASE create with a double click on «Kvartal yarat», its detail, the edit of that kvartal
//    (label, then «Mülkiyyət» saved), the edit of f1k2 «İcarə» → «Subicarə» saved, f1k2's fee edit.
//  B aqronom@, muhasib@, baxis@ on f1k2 (lease cell, schedule read, edit controls).
//  C teskilat@ on «Bütün bağlar»: create / edit controls on the list and a kvartal (OQ-2 c view only).
//  D en locale: the wizard on «Sublease».
// Prints every /v1 request (method, path, query keys, body keys, nested tenure keys and the tenure bodies), every /v1
// answer >= 400 and every console error per session.
// Usage: node scripts/parity/gates/bg3/B/B-own.mjs [width] > scripts/parity/gates/bg3/B/out/B-own-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};

/** Wire log of one page: every /v1 request and every answer >= 400. */
function record(p) {
  const log = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {
      body = null;
    }
    const entry = { m: r.method(), path: u.pathname, q: [...u.searchParams.keys()].sort().join(',') };
    if (body && typeof body === 'object') {
      entry.body = Object.keys(body).sort().join(',');
      if (body.tenure && typeof body.tenure === 'object') entry.tenureKeys = Object.keys(body.tenure).sort().join(',');
      if (/tenure$/.test(u.pathname) || (r.method() === 'POST' && u.pathname === '/v1/parcels')) entry.full = body;
    }
    log.push(entry);
  });
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.status() >= 400) log.push({ status: r.status(), m: r.request().method(), path: u.pathname + u.search });
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  return { log, errors };
}
const writes = (log) => log.filter((e) => e.status || (e.m && e.m !== 'GET'));

const dialogState = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!d) return null;
    const geo = (el) => {
      const r = el.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const labels = [...d.querySelectorAll('label')].map((l) => l.innerText.trim()).filter(Boolean);
    const ownerLabel = [...d.querySelectorAll('label')].find((l) => /^(Torpaq sahibi|İcarəyə verən|Landowner|Lessor)/.test(l.innerText.trim()));
    const owner = ownerLabel?.htmlFor ? document.getElementById(ownerLabel.htmlFor) : null;
    const tenureSel = [...d.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.value === 'SUBLEASE'));
    return {
      tenure: tenureSel && { value: tenureSel.value, options: [...tenureSel.options].map((o) => o.text), box: geo(tenureSel) },
      ownerLabel: ownerLabel?.innerText.trim() ?? null,
      ownerOptions: owner ? [...owner.options].map((o) => o.text) : null,
      ownerBox: owner ? geo(owner) : null,
      ownerHint: owner?.getAttribute('aria-describedby')?.split(' ').map((id) => document.getElementById(id)?.innerText.trim()) ?? null,
      alerts: [...d.querySelectorAll('[role=alert]')].filter((a) => a.offsetParent).map((a) => a.innerText.trim()),
      panel: d.querySelector('section[aria-label]') ? geo(d.querySelector('section[aria-label]')) : null,
      labels: labels.slice(0, 30),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
const dlg = (p) => p.getByRole('dialog').last();
const field = (p, label) => dlg(p).getByLabel(label, { exact: false }).first();
const tenureSelect = (p) => dlg(p).locator('select:has(option[value="SUBLEASE"])').first();
const ownerSelect = (p) => dlg(p).getByLabel(/^(Torpaq sahibi|İcarəyə verən)/).first();
const detailLines = async (p, re) =>
  (await p.locator('main').innerText())
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => x && re.test(x));

const browser = await launch();
try {
  // ---------- A: sahib@ ----------
  await step('A sahib', async () => {
    const p = await openApp(browser, '/orchards', width);
    const { log, errors } = record(p);
    await wait(p, 1500);
    show('A list reads', log.filter((e) => e.m === 'GET' && /^\/v1\/(parcels|farms|lakes)/.test(e.path)).map((e) => `${e.path}?${e.q}`));

    await step('A wizard open', async () => {
      await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
      await wait(p, 1000);
      show('A1 default', await dialogState(p));
      await tenureSelect(p).selectOption('SUBLEASE');
      await wait(p, 500);
      show('A2 SUBLEASE', await dialogState(p));
      // Edge: owner focused and left empty.
      await ownerSelect(p).focus();
      await p.keyboard.press('Tab');
      await wait(p, 400);
      show('A3 owner left empty (alerts)', (await dialogState(p)).alerts);
      for (const fee of ['abc', '-5', '0', '1,5']) {
        await field(p, 'Haqq').fill(fee);
        await field(p, 'Haqq').blur();
        await wait(p, 300);
        await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
        await wait(p, 600);
        show(`A4 fee «${fee}» alerts`, (await dialogState(p)).alerts);
      }
      await field(p, 'Haqq').fill('');
      await field(p, 'Müqavilə başlayır').fill('2030-01-01');
      await field(p, 'Müqavilə bitir').fill('2029-01-01');
      await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
      await wait(p, 600);
      show('A5 start after end alerts', (await dialogState(p)).alerts);
      await p.keyboard.press('Escape');
      await wait(p, 700);
      show('A6 Escape: dialogs open', await p.getByRole('dialog').count());
      show('A6 Escape: dialog texts', await p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 160))));
      // A fresh page for the create (nothing was written yet, the mock db starts over).
      await p.reload();
      await wait(p, 2500);
    });

    await step('A create SUBLEASE (double click on «Kvartal yarat»)', async () => {
      if ((await p.getByRole('dialog').count()) === 0) {
        await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
        await wait(p, 1000);
      }
      await dlg(p).getByLabel('Meyvə', { exact: false }).first().click();
      await wait(p, 300);
      await dlg(p).getByRole('option', { name: 'Alma' }).first().click();
      await tenureSelect(p).selectOption('SUBLEASE');
      await wait(p, 300);
      await ownerSelect(p).selectOption({ label: 'Quba Bələdiyyəsi' });
      await field(p, 'Haqq').fill('120');
      await field(p, 'Müqavilə sahəsi').fill('3');
      await field(p, 'Ödəniş qrafiki').selectOption('QUARTERLY');
      await field(p, 'Müqavilə başlayır').fill('2026-01-01');
      await field(p, 'Müqavilə bitir').fill('2036-01-01');
      await wait(p, 400);
      show('A7 step 1 filled alerts', (await dialogState(p)).alerts);
      await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
      await wait(p, 900);
      await field(p, 'Cərgə sayı').fill('10');
      await field(p, 'Uzunluq').fill('100');
      await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
      await wait(p, 900);
      await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
      await wait(p, 900);
      const before = log.filter((e) => e.m === 'POST' && e.path === '/v1/parcels').length;
      await dlg(p).getByRole('button', { name: /yarat/i }).dblclick();
      await wait(p, 2500);
      const posts = log.filter((e) => e.m === 'POST' && e.path === '/v1/parcels').slice(before);
      show('A8 POST /v1/parcels count after dblclick', posts.length);
      show('A8 POST body', posts.map((e) => ({ body: e.body, tenureKeys: e.tenureKeys, tenure: e.full?.tenure })));
      show('A8 url', new URL(p.url()).pathname);
      show('A9 detail lines', await detailLines(p, /Subicarə|İcarə|₼\/ha\/il|Rüblük|müqavilə|Mülkiyyət/i));
    });

    await step('A edit the new SUBLEASE kvartal → «Mülkiyyət»', async () => {
      await p.getByRole('button', { name: /Redaktə/ }).first().click();
      await wait(p, 1200);
      show('A10 edit opens on', await dialogState(p));
      await tenureSelect(p).selectOption('OWNED');
      await wait(p, 300);
      const before = log.length;
      for (let i = 0; i < 4; i += 1) {
        const save = dlg(p).getByRole('button', { name: /Yadda saxla|Saxla/ });
        if (await save.count()) {
          await save.first().click();
          break;
        }
        await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
        await wait(p, 700);
      }
      await wait(p, 2000);
      show('A11 writes', writes(log.slice(before)));
      show('A11 tenure PATCH bodies', log.slice(before).filter((e) => e.full && e.m === 'PATCH').map((e) => e.full));
      show('A11 detail lines', await detailLines(p, /Subicarə|İcarə|₼\/ha\/il|Mülkiyyət/i));
    });

    await step('A f1k2 «İcarə» → «Subicarə»', async () => {
      await go(p, '/orchards/f1k2');
      show('A12 f1k2 before', await detailLines(p, /Subicarə|İcarə|₼\/ha\/il|Mülkiyyət/i));
      await p.getByRole('button', { name: /Redaktə/ }).first().click();
      await wait(p, 1200);
      await tenureSelect(p).selectOption('SUBLEASE');
      await wait(p, 300);
      show('A12 edit label', (await dialogState(p)).ownerLabel);
      const before = log.length;
      for (let i = 0; i < 4; i += 1) {
        const save = dlg(p).getByRole('button', { name: /Yadda saxla|Saxla/ });
        if (await save.count()) {
          await save.first().click();
          break;
        }
        await dlg(p).getByRole('button', { name: 'Növbəti' }).click();
        await wait(p, 700);
      }
      await wait(p, 2000);
      show('A13 writes', writes(log.slice(before)));
      show('A13 tenure PATCH bodies', log.slice(before).filter((e) => e.full && e.m === 'PATCH').map((e) => e.full));
      show('A13 f1k2 after', await detailLines(p, /Subicarə|İcarə|₼\/ha\/il|Mülkiyyət/i));
      show('A13 overflow', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
    });
    show('A all >=400', log.filter((e) => e.status));
    show('A console errors', errors);
    await p.context().close();
  });

  // ---------- B: readers ----------
  for (const email of ['aqronom@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az']) {
    await step(`B ${email}`, async () => {
      const p = await openApp(browser, '/orchards', width, 900, email);
      const { log, errors } = record(p);
      await wait(p, 1200);
      await go(p, '/orchards/f1k2');
      await wait(p, 800);
      show(`B ${email} f1k2 lines`, await detailLines(p, /İcarə|₼\/ha\/il|Rüblük|İllik|müqavilə/i));
      show(`B ${email} reads`, log.filter((e) => /tenure|lease-schedule|parties/.test(e.path)).map((e) => `${e.m ?? e.status} ${e.path}?${e.q ?? ''}`));
      show(`B ${email} write buttons`, await p.getByRole('button', { name: /Redaktə|Sil|Kvartal əlavə et|Arxiv/ }).count());
      show(`B ${email} >=400`, log.filter((e) => e.status));
      show(`B ${email} console errors`, errors);
      await p.context().close();
    });
  }

  // ---------- C: teskilat@ «Bütün bağlar» ----------
  await step('C teskilat «Bütün bağlar»', async () => {
    const p = await openApp(browser, '/orchards', width, 900, 'teskilat@shoomla.az');
    const { log, errors } = record(p);
    await wait(p, 1500);
    const scopeText = async () =>
      p.evaluate(() => [...document.querySelectorAll('header button, nav button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /bağ/i.test(t)).slice(0, 3));
    show('C scope buttons at start', await scopeText());
    await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
    await wait(p, 500);
    await p.getByText('Bütün bağlar', { exact: true }).last().click();
    await wait(p, 1800);
    show('C scope after pick', await scopeText());
    show('C list add buttons', await p.getByRole('button', { name: /(Kvartal|Parsel) əlavə et/ }).count());
    show('C list note', await detailLines(p, /yalnız baxış|bir bağ seçin/i));
    const firstLink = p.locator('main a[href^="/orchards/"]').first();
    if (await firstLink.count()) {
      const href = await firstLink.getAttribute('href');
      await go(p, href);
      show('C kvartal', href);
      show('C kvartal write buttons', await p.getByRole('button', { name: /Redaktə|Sil|Əkmə qeyd et|Arxiv/ }).count());
    }
    show('C >=400', log.filter((e) => e.status));
    show('C console errors', errors);
    await p.context().close();
  });

  // ---------- D: en ----------
  await step('D en wizard', async () => {
    const p = await openApp(browser, '/orchards', width);
    await p.evaluate(() => localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })));
    await p.reload();
    await wait(p, 2500);
    await p.getByRole('button', { name: /parcel|block|Add/i }).first().click();
    await wait(p, 1000);
    await tenureSelect(p).selectOption('SUBLEASE');
    await wait(p, 500);
    const s = await dialogState(p);
    show('D en SUBLEASE', { tenure: s.tenure, ownerLabel: s.ownerLabel, ownerOptions: s.ownerOptions, ownerHint: s.ownerHint });
    await p.context().close();
  });
} finally {
  await browser.close();
}
