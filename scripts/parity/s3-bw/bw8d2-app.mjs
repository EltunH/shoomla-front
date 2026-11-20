// Group BW8d sub-slice BW8d2 = Z-20 (docs/inventory/drafts/z20-lock-delegate-notice.md rows 1-21, bw8d section 6 Z-22 ..
// Z-24): the period-lock delegate on http://localhost:5173 (dev server: npx vite), one page so the MSW database stays:
// the Sahib locks Quba on 30.09.2026 and grants Leyla Məmmədova (Mühasib) the delegate in «Kassa icazəsi»; Leyla opens
// the lock modal (delegate note, earlier day blocked, forward to the end of last month); the Sahib reads the notice on
// Quba and under «Bütün bağlar», a short pull-back reason, «Gördüm»; the Baxış sees no notice. The prototype side is
// scripts/parity/s3-z20/out/z20-proto-<width>.txt (z20-proto.mjs). Prints every /v1/farm-settings and
// /v1/users/*/period-lock-delegate request with its body keys, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8d2-app.mjs [width] > scripts/parity/s3-bw/out/bw8d2-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const r = d?.getBoundingClientRect();
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      card: r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` : null,
      overRight: r ? Math.max(0, Math.round(r.right - window.innerWidth)) : null,
    };
  });
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1300);
};
const relogin = async (p, email) => {
  if (width < 820) {
    await p.getByRole('button', { name: /menyu|Menyu|menu/i }).first().click().catch(() => {});
    await wait(p, 300);
  }
  await p.getByRole('button', { name: /^Çıxış$/ }).first().click();
  await wait(p, 800);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
};
const chip = (p) => p.getByRole('button', { name: /^Dövr kilidi$|^Kilid:/ }).first();
const openLock = async (p) => {
  await chip(p).click();
  await wait(p, 1000);
  return p.getByRole('dialog', { name: 'Dövr kilidi' });
};
/** Each button of the modal: text, background, colour, cursor, disabled. */
const buttons = (d) =>
  d.evaluate((el) =>
    [...el.querySelectorAll('button')].map((b) => {
      const c = getComputedStyle(b);
      return `${b.innerText.trim()} ${c.backgroundColor} ${c.color} ${c.cursor}${b.disabled ? ' disabled' : ''}`;
    }),
  );
const lines = async (d) => (await d.innerText()).split('\n').filter(Boolean);
const styleOf = (loc) =>
  loc.evaluate((el) => {
    const c = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return `${c.color} on ${c.backgroundColor} border ${c.borderTopColor} ${c.fontSize} ${Math.round(r.width)}x${Math.round(r.height)}`;
  });

function watch(p) {
  const log = { bad: [], requests: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/(farm-settings|users\/[^/]+\/period-lock-delegate|users\/[^/]+\/lock-manager)/.test(url.pathname)) return;
    if (r.method() === 'GET') return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    log.requests.push(`${r.method()} ${url.pathname} ${body ? JSON.stringify(body) : ''}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

page = await openApp(browser, '/finance', width, 900, 'sahib@shoomla.az');
const log = watch(page);
console.log(`== width ${width} ==`);

await step('S0 the Sahib locks Quba on 30.09.2026', async () => {
  await pickFarm(page, 'Quba Bağı');
  const d = await openLock(page);
  await d.getByLabel('Kilid tarixi').fill('2026-09-30');
  await wait(page, 600);
  await d.getByRole('button', { name: 'Saxla' }).click();
  await wait(page, 1300);
  show('S0 toasts', await toasts(page));
  show('D0 chip', await chip(page).innerText());
});

await step('row 21 / T-19 grant Leyla in «Kassa icazəsi»; Z-23 summary', async () => {
  await go(page, '/registry/users');
  const row = page.getByRole('row').filter({ hasText: 'Leyla Məmmədova' }).first();
  await row.getByRole('button', { name: /Kassa icazəsi/ }).click();
  await wait(page, 900);
  const k = page.getByRole('dialog', { name: 'Kassa icazəsi' });
  show('K lock box note', await k.getByText(/^Yalnız irəli çəkə bilər/).innerText());
  await k.getByRole('switch', { name: 'Dövr kilidini idarə edir' }).click();
  await wait(page, 1000);
  show('K toasts', await toasts(page));
  await page.keyboard.press('Escape');
  await wait(page, 700);
  show('Z-23 Leyla kassa summary', await row.getByRole('button', { name: /Kassa icazəsi/ }).innerText());
});

await relogin(page, 'muhasib@shoomla.az');
await step('rows 1, 5, 7 the delegate modal (Quba)', async () => {
  await go(page, '/finance');
  await pickFarm(page, 'Quba Bağı');
  show('D0 chip (delegate)', await chip(page).innerText());
  const d = await openLock(page);
  show('D1 delegate modal text', await lines(d));
  show('D1 delegate buttons', await buttons(d));
  show('D1 delegate note style', await styleOf(d.getByText(/^Sizə həvalə edilib/)));
  show('D1 geometry', await overflow(page));
  await d.getByLabel('Kilid tarixi').fill('2026-08-31');
  await wait(page, 400);
  show('D3 earlier date', { text: await d.getByText(/^Seçilən tarix hazırkı kiliddən əvvəldir/).allInnerTexts(), save: (await buttons(d)).find((b) => b.startsWith('Saxla')) });
  await d.getByLabel('Kilid tarixi').fill('2026-09-30');
  await wait(page, 400);
  show('D4 same date save', (await buttons(d)).find((b) => b.startsWith('Saxla')));
  show('D6 inputs (no reason field)', await d.locator('input').evaluateAll((xs) => xs.map((x) => `${x.type}=${x.value}`)));
});

await step('rows 2, 3, 9 forward to the end of last month (double click)', async () => {
  const d = page.getByRole('dialog', { name: 'Dövr kilidi' });
  await d.getByRole('button', { name: 'Keçən ayın sonu' }).click();
  await wait(page, 900);
  show('D2 open-items line', await d.getByText(/Bağlanan dövrdə açıq işlər/).allInnerTexts());
  await d.getByRole('button', { name: 'Saxla' }).dblclick();
  await wait(page, 1500);
  show('D6 toasts', await toasts(page));
  show('D6 open', await page.getByRole('dialog', { name: 'Dövr kilidi' }).count());
  show('D6 chip', await chip(page).innerText());
});

await relogin(page, 'sahib@shoomla.az');
await step('rows 12, 20 the Sahib’s notice (Quba)', async () => {
  await go(page, '/finance');
  await pickFarm(page, 'Quba Bağı');
  const d = await openLock(page);
  show('N1 Sahib modal notice lines', await d.getByText(/dövr kilidini dəyişdi/).allInnerTexts());
  show('N1 Sahib buttons', await buttons(d));
  show('N1 notice style', await styleOf(d.getByText(/dövr kilidini dəyişdi/).locator('..')));
  show('N1 Gördüm box', await styleOf(d.getByRole('button', { name: 'Gördüm' })));
  show('N1 geometry', await overflow(page));
});

await step('Z-22 the Sahib’s pull-back reason (3 letters)', async () => {
  const d = page.getByRole('dialog', { name: 'Dövr kilidi' });
  await d.getByLabel('Kilid tarixi').fill('2026-10-30');
  await wait(page, 400);
  const reason = d.getByPlaceholder('məs. sentyabr satışı gec gəldi');
  await reason.fill('sə');
  await wait(page, 300);
  show('Z-22 «sə» field error / save', { error: await d.getByText('Ən azı 3 simvol yazın').allInnerTexts(), save: (await buttons(d)).find((b) => b.startsWith('Saxla')) });
  await reason.fill('səb');
  await wait(page, 300);
  await d.getByRole('button', { name: 'Saxla' }).click();
  await wait(page, 1300);
  show('N2 Sahib pull back toasts', await toasts(page));
});

await step('row 13 the notice after the Sahib’s own move; row 19 «Bütün bağlar»', async () => {
  const d = await openLock(page);
  show('N2 notice after the Sahib’s own move', await d.getByText(/dövr kilidini dəyişdi/).allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await pickFarm(page, 'Bütün bağlar');
  const all = await openLock(page);
  show('T-18 all farms notices', await all.getByText(/dövr kilidini dəyişdi/).allInnerTexts());
  show('T-18 all farms buttons', await buttons(all));
  show('T-18 geometry', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('rows 14, 15 «Gördüm» (double click)', async () => {
  await pickFarm(page, 'Quba Bağı');
  const d = await openLock(page);
  await d.getByRole('button', { name: 'Gördüm' }).dblclick();
  // Every toast seen in the next 2.4 s (a toast that came and went counts once).
  const seen = new Set();
  for (let tick = 0; tick < 12; tick += 1) {
    for (const text of await toasts(page)) seen.add(text);
    await wait(page, 200);
  }
  show('N4 Gördüm double click toasts / notice / open', {
    t: [...seen],
    notice: await d.getByText(/dövr kilidini dəyişdi/).allInnerTexts(),
    open: await page.getByRole('dialog', { name: 'Dövr kilidi' }).count(),
  });
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await relogin(page, 'baxis@shoomla.az');
await step('row 18 the Baxış', async () => {
  await go(page, '/finance');
  await pickFarm(page, 'Quba Bağı');
  const d = await openLock(page);
  show('N6 Baxış text', (await lines(d)).filter((l) => /Sahib|dəyişdi|həvalə/.test(l)));
  show('N6 save', (await buttons(d)).find((b) => b.startsWith('Saxla')));
});

show('requests (writes)', log.requests);
show('problems', log.bad);
await browser.close();
