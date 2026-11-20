// Group BW8d sub-slice BW8d5 (docs/inventory/drafts/bw8d-farm-settings-users.md D5-1 .. D5-13): «Yeni bağ» and the
// Sərmayə «İlkin sərmayə» card on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One
// page for the Sahib (the MSW database lives in the page, so screens change by client navigation): the card of Quba
// (read, write 50 000, the same figure again, the «Tənzimləmələr» PATCH after it on the shared settings token), «Bütün
// bağlar» (the sum, no pencil), the farm create (body = openapi keys, the switcher lists it, the limit on the next one);
// then the Mühasib (card read-only, no «Yeni bağ yarat») and the Menecer who holds every farm (offered). Prints every
// write with its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8d5-app.mjs [width] > scripts/parity/s3-bw/out/bw8d5-app-<width>.txt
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
    const scrollers = d
      ? [d, ...d.querySelectorAll('*')].filter(
          (e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible',
        )
      : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Client navigation (a reload would reset the MSW database of the page). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
/** The «İlkin sərmayə» card: its text and whether the pencil is offered. */
const card = (p) =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'İlkin sərmayə');
    const box = title?.closest('div.flex.flex-col');
    return box ? box.innerText.replace(/\n/g, ' | ') : null;
  });
const switcher = (p) => p.getByRole('button', { name: /^Bağ seçimi/ });
const menuItems = (p) => p.locator('[role=menu] [role=menuitem], [role=menu] [role=menuitemradio]').allInnerTexts();
const DECLARED = {
  'POST /v1/farms': 'clientUuid location name',
  'POST /v1/farms (no region)': 'clientUuid name',
  'PUT /v1/farm-settings/initial-investment': 'amount farmId updatedAt',
};

function watch(p) {
  const log = { bad: [], writes: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/') || r.method() === 'GET') return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    const op = `${r.method()} ${url.pathname}`;
    const keys = body ? Object.keys(body).toSorted().join(' ') : '';
    const sets = Object.entries(DECLARED).filter(([name]) => name.startsWith(op)).map(([, set]) => set);
    const check = sets.length ? (sets.includes(keys) ? ' keys=openapi' : ` KEYS DIFFER (${keys})`) : '';
    log.writes.push(`${op}${body ? ` ${JSON.stringify(body)}` : ''}${check}`);
  });
  p.on('response', async (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 160);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}

page = await openApp(browser, '/finance?tab=capex', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await page.getByText('İlkin sərmayə').first().waitFor({ timeout: 60_000 });
await wait(page, 1000);
console.log(`== width ${width} ==`);

await step('D5-6, D5-12 Quba card (never written)', async () => {
  show('card', await card(page));
  show('overflow capex', await overflow(page));
});

await step('D5-8 write 50 000', async () => {
  await page.getByRole('button', { name: 'Dəyiş', exact: true }).click();
  await wait(page, 400);
  await page.getByRole('textbox', { name: 'İlkin sərmayə' }).fill('50000');
  await page.getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('card', await card(page));
  show('overflow', await overflow(page));
});

await step('D5-9 the same figure again', async () => {
  const before = log.writes.length;
  await page.getByRole('button', { name: 'Dəyiş', exact: true }).click();
  await wait(page, 400);
  await page.getByRole('button', { name: 'Saxla', exact: true }).click();
  await wait(page, 1000);
  show('writes sent', log.writes.length - before);
  show('card', await card(page));
});

await step('settings PATCH after the write (the shared token)', async () => {
  await go(page, '/registry/config');
  const input = page.getByRole('textbox', { name: 'Norma kənarlaşma həddi (%)', exact: true });
  await input.waitFor({ timeout: 20_000 });
  await input.fill('26');
  await input.press('Tab');
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('D5-7 «Bütün bağlar»: the sum, no pencil', async () => {
  await go(page, '/finance?tab=capex');
  await switcher(page).click();
  await wait(page, 400);
  await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).click();
  await wait(page, 1500);
  show('card', await card(page));
  show('pencil', await page.getByRole('button', { name: 'Dəyiş', exact: true }).count());
});

await step('D5-1 create «Qəbələ Bağı», region empty', async () => {
  await switcher(page).click();
  await wait(page, 400);
  show('switcher items', await menuItems(page));
  await page.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: 'Yeni bağ' });
  await d.getByLabel(/Bağın adı/).fill('Qəbələ Bağı');
  show('overflow form', await overflow(page));
  await d.getByRole('button', { name: 'Bağı yarat' }).click();
  await wait(page, 2000);
  show('toasts', await toasts(page));
  show('switcher label', await switcher(page).innerText());
  show('path', await page.evaluate(() => location.pathname));
});

await step('D5-3 the next one hits the limit', async () => {
  await switcher(page).click();
  await wait(page, 400);
  show('switcher items', await menuItems(page));
  await page.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: 'Yeni bağ' });
  await d.getByLabel(/Bağın adı/).fill('Lənkəran Bağı');
  await d.getByLabel(/Bölgə/).fill('Lənkəran rayonu');
  await d.getByRole('button', { name: 'Bağı yarat' }).click();
  await wait(page, 1500);
  show('form text', (await d.innerText()).split('\n').filter((line) => /limit/i.test(line)));
  await d.getByRole('button', { name: 'İmtina' }).click();
  await wait(page, 500);
});

show('writes', log.writes.splice(0));
show('problems', log.bad.splice(0));

for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az']) {
  page = await openApp(browser, '/finance?tab=capex', width, 900, email);
  const other = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByText('İlkin sərmayə').first().waitFor({ timeout: 60_000 });
  await wait(page, 900);
  await step(`${email} card and switcher`, async () => {
    show(`${email} card`, await card(page));
    show(`${email} pencil`, await page.getByRole('button', { name: 'Dəyiş', exact: true }).count());
    await switcher(page).click();
    await wait(page, 400);
    show(`${email} switcher items`, await menuItems(page));
    await page.keyboard.press('Escape');
    show('overflow', await overflow(page));
  });
  show(`${email} writes`, other.writes);
  show(`${email} problems`, other.bad);
}
await browser.close();
