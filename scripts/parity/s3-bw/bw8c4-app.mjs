// Group BW8c sub-slice BW8c4 (docs/inventory/drafts/bw8c-parties-employees.md C4-1 .. C4-15): the «Kassa icazəsi» writes
// on the backend's per-person routes, measured on http://localhost:5173 (dev server: npx vite). One page for the Sahib
// (the MSW database lives in the page): «İşçilər» (the summaries, Elnur granted «Pul verir», Rauf's taken away with the
// confirm, a switched-off person refused), «Sistem girişi & Rollar» (the Sahib's row, Rəşad's dialog read per orchard and
// granted «Pul qəbul edir», Leyla's two orchards); then the readers: the cash operation's «Ödəyən» / «Qəbul edən», the
// expense drawer's «Ödəyən». Prints every cash-permission request (query or body), every /v1 answer >= 400, every
// console error, overflow. Usage: node scripts/parity/s3-bw/bw8c4-app.mjs [width] > scripts/parity/s3-bw/out/bw8c4-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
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
/** Client-side navigation (a reload would reseed the mock database). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
/** The kassa summary of each person: the table's kassa cells, or the cards' kassa buttons on a phone. */
const kassaTexts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('button[title^="Kassa icazəsi"]')].map((b) => {
      const holder = b.closest('tr, li');
      const name = holder?.querySelector('td p, td, li')?.textContent?.trim() ?? holder?.innerText.split('\n')[0];
      return `${(name ?? '').slice(0, 30)} → ${b.textContent.trim()}`;
    }),
  );
const kassaOf = async (p, name) => {
  const holder = p
    .locator(phone ? 'li, tr' : 'tr')
    .filter({ hasText: name, has: p.getByRole('button', { name: /^Kassa icazəsi/ }) })
    .last();
  await holder.getByRole('button', { name: /^Kassa icazəsi/ }).click();
  await wait(p, 1200);
  return p.getByRole('dialog', { name: 'Kassa icazəsi' });
};
const switches = (d) =>
  d.evaluate((el) =>
    [...el.querySelectorAll('[role=group]')].map(
      (g) =>
        `${g.getAttribute('aria-label')}: ${[...g.querySelectorAll('[role=switch]')]
          .map((s) => `${s.getAttribute('aria-label')}=${s.getAttribute('aria-checked')}${s.disabled ? '(off)' : ''}`)
          .join(', ')}`,
    ),
  );
const close = async (p) => {
  await p.getByRole('dialog', { name: 'Kassa icazəsi' }).getByRole('button', { name: 'Bağla' }).click();
  await wait(p, 600);
};

/** Logs cash-permission requests, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], cash: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/cash-permission/.test(url.pathname)) return;
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    log.cash.push(`${r.method()} ${url.pathname}${url.search}${body ? ` ${JSON.stringify(body)}` : ''}`);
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

page = await openApp(browser, '/registry/staff', width, 900, 'sahib@shoomla.az');
const log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);
show('C4-1 staff kassa', await kassaTexts(page));
show('overflow staff', await overflow(page));

await step('C4-1, C4-3 Elnur «Pul verir» on', async () => {
  const d = await kassaOf(page, 'Elnur Məmmədov');
  show('Elnur before', await switches(d));
  show('overflow dialog', await overflow(page));
  await d.getByRole('switch', { name: 'Pul verir' }).click();
  await wait(page, 1200);
  show('C4-3 toasts', await toasts(page));
  show('Elnur after', await switches(d));
  await close(page);
  show('C4-14 staff kassa after', await kassaTexts(page));
});

await step('C4-4 Rauf «Pul verir» off (confirm)', async () => {
  const d = await kassaOf(page, 'Rauf Hüseynov');
  await d.getByRole('switch', { name: 'Pul verir' }).click();
  await wait(page, 700);
  const ask = page.getByRole('dialog', { name: /pul vermə icazəsi alınsın/ });
  show('C4-4 ask', (await ask.innerText()).split('\n').filter(Boolean));
  await ask.getByRole('button', { name: 'İcazəni al' }).click();
  await wait(page, 1200);
  show('C4-4 toasts', await toasts(page));
  show('Rauf after', await switches(d));
  await close(page);
});

await step('C4-5 a switched-off person: Kamran off, then a grant', async () => {
  await page.getByRole('switch', { name: /Kamran Əliyev/ }).click();
  await wait(page, 600);
  const off = page.getByRole('dialog', { name: /Kamran Əliyev.*deaktiv edilsin/ });
  await off.getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1300);
  const d = await kassaOf(page, 'Kamran Əliyev');
  await d.getByRole('switch', { name: 'Pul verir' }).click();
  await wait(page, 1200);
  show('C4-5 toasts', await toasts(page));
  show('Kamran after', await switches(d));
  await close(page);
});

await step('C4-8 .. C4-13 users', async () => {
  await go(page, '/registry/users');
  await wait(page, 600);
  show('C4-13 users kassa', await kassaTexts(page));
  show('overflow users', await overflow(page));
  const own = page
    .locator(phone ? 'li, tr' : 'tr')
    .filter({ hasText: 'sahib@shoomla.az', has: page.getByRole('button', { name: /^Kassa icazəsi/ }) })
    .last();
  await own.getByRole('button', { name: /^Kassa icazəsi/ }).click();
  await wait(page, 800);
  show('C4-8 toasts', await toasts(page));
  show('C4-8 dialogs', await page.getByRole('dialog', { name: 'Kassa icazəsi' }).count());
});

await step('C4-6, C4-7 Rəşad «Pul qəbul edir» on', async () => {
  const d = await kassaOf(page, 'Rəşad Hüseynov');
  show('Rəşad before', await switches(d));
  show('overflow user dialog', await overflow(page));
  await d.getByRole('switch', { name: 'Pul qəbul edir' }).click();
  await wait(page, 1300);
  show('C4-7 toasts', await toasts(page));
  show('Rəşad after', await switches(d));
  await close(page);
  show('users kassa after', await kassaTexts(page));
});

await step('C4-6 Leyla (two orchards)', async () => {
  const d = await kassaOf(page, 'Leyla Məmmədova');
  show('Leyla', await switches(d));
  await close(page);
});

await step('C4-2 readers: cash operation', async () => {
  await go(page, '/finance?tab=cash');
  await page.getByRole('button', { name: 'Kassa əməliyyatı' }).first().click();
  await wait(page, 1500);
  const d = page.getByRole('dialog').last();
  await d.getByLabel(/^Ödəyən/).first().click();
  await wait(page, 500);
  show('cash-op payer options', await page.getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await d.getByLabel(/^Əməliyyat növü|^Növ/).first().selectOption('CASH_IN');
  await wait(page, 500);
  await d.getByLabel(/^Qəbul edən/).first().click();
  await wait(page, 500);
  show('cash-op receiver options', await page.getByRole('option').allInnerTexts());
  show('overflow cash-op', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C4-2 readers: expense «Ödəyən»', async () => {
  await go(page, '/finance?tab=opex');
  await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  await wait(page, 1500);
  const d = page.getByRole('dialog').last();
  await d.getByLabel(/^Ödəyən/).first().click();
  await wait(page, 500);
  show('expense payer options', await page.getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

show('C4-15 cash requests', log.cash);
show('problems', log.bad);
await browser.close();
