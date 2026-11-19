// Group BW slice BW5 (docs/inventory/drafts/bw5-subicare.md S-1 .. S-18; owner Z-21.1 a, Q471 a, Q472 a): «Subicarə»
// in the app's kvartal wizard on http://localhost:5173 (dev server: npx vite), measured against the prototype's İcarə
// state (scripts/parity/s3-bw/bw5-proto.mjs, same width). Per width, the Sahib on Quba Bağı: step 1 options, the select,
// owner field and lease panel boxes with «Subicarə», overflow; the create; the new kvartal's detail («İstifadə», terms)
// and its list badge (desktop row or phone card) with colours; then muhasib@ on a kvartal set to «Subicarə» in its own
// page's mock db (S-16); teskilat@ «Bütün bağlar» (S-17). The MSW database lives in the page: navigation is client-side.
// Usage: node scripts/parity/s3-bw/bw5-app.mjs [width] > scripts/parity/s3-bw/out/bw5-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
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
  await wait(p, 1300);
};
const wizard = (p) =>
  p.evaluate(() => {
    const geo = (el) => {
      const r = el.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const byLabel = (re) => [...d.querySelectorAll('label')].find((l) => re.test(l.innerText.trim()));
    const control = (re) => {
      const l = byLabel(re);
      return l ? (l.htmlFor ? document.getElementById(l.htmlFor) : l.querySelector('select,input')) : null;
    };
    const tenure = control(/^Mülkiyyət/);
    const owner = control(/^Torpaq sahibi/);
    const panel = d.querySelector('section[aria-label]');
    const cs = (el) => {
      const s = getComputedStyle(el);
      return `${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor}`;
    };
    return {
      dialog: geo(d),
      tenure: tenure && { box: geo(tenure), value: tenure.options[tenure.selectedIndex]?.text, options: [...tenure.options].map((o) => o.text), clipped: tenure.scrollWidth > tenure.clientWidth + 1, font: cs(tenure) },
      owner: owner && { box: geo(owner), options: [...owner.options].map((o) => o.text) },
      panel: panel && { box: geo(panel), labels: [...panel.querySelectorAll('label')].map((l) => l.innerText.trim()), pay: [...panel.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text)) },
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
const field = (p, label) => p.getByRole('dialog').getByLabel(label, { exact: false }).first();
const nextBtn = async (p, name = 'Növbəti') => {
  const b = p.getByRole('dialog').getByRole('button', { name });
  await b.waitFor();
  await wait(p, 500);
  await b.click();
  await wait(p, 900);
};

try {
  const p = await openApp(browser, '/orchards', width);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await wait(p, 1200);

  await step('S-1 .. S-5 step 1', async () => {
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
    await wait(p, 900);
    show('S-1 Mülkiyyət (default)', await wizard(p));
    await field(p, 'Mülkiyyət').selectOption('SUBLEASE');
    await wait(p, 600);
    show('S-2 Subicarə', await wizard(p));
    await field(p, 'Mülkiyyət').selectOption('LEASE');
    await wait(p, 600);
    show('S-2 İcarə (for comparison)', await wizard(p));
    await field(p, 'Mülkiyyət').selectOption('SUBLEASE');
    await wait(p, 400);
    await field(p, 'Torpaq sahibi').focus();
    await p.keyboard.press('Tab');
    await wait(p, 400);
    show('S-3 owner left empty', await p.getByRole('dialog').getByText('Bu sahə məcburidir').count());
  });

  await step('S-6 create', async () => {
    await p.getByRole('dialog').getByLabel('Meyvə', { exact: false }).first().click();
    await wait(p, 300);
    await p.getByRole('dialog').getByRole('option', { name: 'Alma' }).first().click();
    await field(p, 'Torpaq sahibi').selectOption({ label: 'Quba Bələdiyyəsi' });
    await field(p, 'Haqq').fill('120');
    await field(p, 'Müqavilə sahəsi').fill('3');
    await field(p, 'Ödəniş qrafiki').selectOption('QUARTERLY');
    await field(p, 'Müqavilə başlayır').fill('2026-01-01');
    await field(p, 'Müqavilə bitir').fill('2036-01-01');
    await wait(p, 500);
    show('S-6 step 1 filled', await wizard(p));
    await nextBtn(p);
    await field(p, 'Cərgə sayı').fill('10');
    await field(p, 'Uzunluq').fill('100');
    await nextBtn(p);
    await nextBtn(p);
    await nextBtn(p, /yarat/i);
    await wait(p, 1500);
    show('S-6 url', new URL(p.url()).pathname);
  });

  let parcelPath = '';
  await step('S-7 detail', async () => {
    parcelPath = new URL(p.url()).pathname;
    const lines = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    show('S-7 detail lines', lines.filter((x) => /Subicarə|₼\/ha\/il|İstifadə|İcarə|Rüblük|müqavilə/i.test(x)));
    const value = p.locator('main').getByText('Subicarə — Quba Bələdiyyəsi').first();
    show('S-7 «İstifadə» value box', await value.evaluate((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} ${s.color} overflow ${e.scrollWidth > e.clientWidth + 1}`;
    }));
    show('S-7 overflow', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  });

  await step('S-9 list badge', async () => {
    await go(p, '/orchards');
    const badges = await p.evaluate(() =>
      [...document.querySelectorAll('main span')]
        .filter((s) => s.offsetParent && s.innerText.trim() === 'Subicarə')
        .map((s) => {
          const r = s.getBoundingClientRect();
          const c = getComputedStyle(s);
          return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} radius ${c.borderRadius} pad ${c.padding}`;
        }),
    );
    show('S-9 «Subicarə» badges', badges);
    const lease = await p.evaluate(() => {
      const s = [...document.querySelectorAll('main span')].find((x) => x.offsetParent && x.innerText.trim() === 'İcarə');
      if (!s) return null;
      const c = getComputedStyle(s);
      return `${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor}`;
    });
    show('S-9 «İcarə» badge style', lease);
    show('S-10 KPI tenure split', await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && /Mülkiyyət .*%|% .*İcarə|İcarə .*%/.test(e.textContent)).map((e) => e.textContent.trim()).slice(0, 3)));
    show('S-18 list overflow', await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
  });
  show('console errors (sahib)', errors);
  await p.context().close();

  await step('S-16 muhasib@', async () => {
    const q = await openApp(browser, '/orchards', width, 900, 'muhasib@shoomla.az');
    await wait(q, 1200);
    await q.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/db.ts'));
      const { db } = await import(url);
      db.tenures.set('f1k1', { tenure: 'SUBLEASE', ownerPartyId: 'pty-l-01', leaseFee: 12000, leaseAreaM2: 30000, leasePay: 'QUARTERLY', contractNo: null, leaseStart: '2021-03-01', leaseEnd: '2031-03-01', updatedAt: '2026-11-19T08:00:00.000Z' });
    });
    await go(q, '/orchards/f1k1');
    const lines = (await q.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    show('S-16 muhasib detail', lines.filter((x) => /Subicarə|₼\/ha\/il/.test(x)));
    show('S-16 muhasib edit buttons', await q.getByRole('button', { name: /Redaktə/ }).count());
    await q.context().close();
  });
  await step('S-17 teskilat@ «Bütün bağlar»', async () => {
    const q = await openApp(browser, '/orchards', width, 900, 'teskilat@shoomla.az');
    await wait(q, 1500);
    const add = q.getByRole('button', { name: /(Kvartal|Parsel) əlavə et/ });
    show('S-17 add buttons', await add.count());
    if (await add.count()) {
      await add.first().click();
      await wait(q, 900);
      show('S-17 wizard', await wizard(q));
    }
    await q.context().close();
  });
} finally {
  await browser.close();
}
