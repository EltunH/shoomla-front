// Group BW8c sub-slice BW8c1 (docs/inventory/drafts/bw8c-parties-employees.md C1-1 .. C1-19): the party list, form,
// switch, detail, delete and export on the backend contract, measured on http://localhost:5173 (dev server: npx vite).
// One page for the Sahib (the MSW database lives in the page): «Müştərilər» (rows by name, the search from 2 letters, a
// new customer with a 201-character note, the similar-name hint, an edit, the switch, the Bakı detail, deletes: open
// balance, held tara, free), «Təchizatçılar» (a name another type holds, export), the expense and income drawers' party
// pickers, «Bütün bağlar». Prints every /v1/parties request (query or body keys), every /v1 answer >= 400, every console
// error, overflow.
// Usage: node scripts/parity/s3-bw/bw8c1-app.mjs [width] > scripts/parity/s3-bw/out/bw8c1-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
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
/** The list as the user sees it: table rows, or card texts on a phone. */
const listTexts = (p, cells = 3) =>
  p.evaluate(
    ([isPhone, n]) => {
      const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
      if (isPhone && list) return [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · '));
      return [...document.querySelectorAll('table tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].slice(0, n).map((td) => td.innerText.trim()).join(' | '),
      );
    },
    [phone, cells],
  );
const editOf = async (p, name) => {
  const card = p.locator('li').filter({ has: p.getByText(name, { exact: true }) }).first();
  if (phone && (await card.count())) await card.getByRole('button', { name: 'Redaktə' }).click();
  else await p.getByRole('button', { name: `Redaktə et: ${name}` }).click();
  await wait(p, 800);
};
const openDetail = async (p, name) => {
  const table = p.getByRole('table');
  if (await table.count()) await table.getByRole('button', { name, exact: true }).click();
  else await p.locator('li').getByText(name, { exact: true }).first().click();
  await wait(p, 900);
};
const dialogLines = (p) =>
  p.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean));
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1300);
};
const errors = (d) =>
  d.evaluate((el) => [...el.querySelectorAll('[id$="-error"]')].map((x) => x.textContent));

const page = await openApp(browser, '/registry/customers', width, 900, 'sahib@shoomla.az');
const bad = [];
const writes = [];
const gets = [];
page.on('request', (r) => {
  const url = new URL(r.url());
  if (!url.pathname.startsWith('/v1/parties')) return;
  if (r.method() === 'GET') {
    gets.push(`${url.pathname} ${[...url.searchParams.keys()].toSorted().join(',')} ${url.search}`);
    return;
  }
  let body = null;
  try {
    body = r.postDataJSON();
  } catch {}
  writes.push(`${r.method()} ${url.pathname}${url.search} keys=${Object.keys(body ?? {}).toSorted().join(',')}`);
});
page.on('response', async (r) => {
  if (r.url().includes('/v1/') && r.status() >= 400) {
    let body = '';
    try {
      body = (await r.text()).slice(0, 160);
    } catch {}
    bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
  }
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 200)}`);
});

await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);
show('C1-1 / C1-4 customers by name', await listTexts(page));
show('C1-1 GETs', gets.splice(0));
show('overflow customers', await overflow(page));

const search = page.getByRole('searchbox', { name: 'Siyahıda axtar' });
await step('C1-3 search «A» then «Ar»', async () => {
  await search.fill('A');
  await wait(page, 900);
  show('«A» rows', await listTexts(page));
  show('«A» GETs', gets.splice(0));
  await search.fill('Ar');
  await wait(page, 900);
  show('«Ar» rows', await listTexts(page));
  show('«Ar» GETs', gets.splice(0));
  await search.fill('');
  await wait(page, 900);
  gets.splice(0);
});

const newCustomer = async () => {
  await page.getByRole('button', { name: 'Yeni müştəri' }).first().click();
  await wait(page, 800);
  return page.getByRole('dialog', { name: 'Yeni müştəri' });
};

await step('C1-7, C1-18, C1-6 new «Araz MMC»', async () => {
  // The hint is not probed before the create: its answer would be cached for 30 s (STALE_MS) under the same key.
  const d = await newCustomer();
  await d.getByLabel(/^Ad/).fill('Araz MMC');
  await d.getByLabel(/^Qeyd/).fill('x'.repeat(201));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 600);
  show('C1-7 field errors', await errors(d));
  show('overflow form', await overflow(page));
  await d.getByLabel(/^Qeyd/).fill('Demo qeyd');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('C1-6 toasts', await toasts(page));
  const e = await newCustomer();
  await e.getByLabel(/^Ad/).fill('Araz MMC.');
  await wait(page, 1200);
  show('C1-18 hint', await e.getByRole('status').allInnerTexts());
  show('C1-18 GETs', gets.splice(0).filter((g) => g.includes('similarTo')));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C1-9 edit the phone of Aaf Meyvə MMC', async () => {
  await editOf(page, 'Aaf Meyvə MMC');
  const d = page.getByRole('dialog', { name: 'Redaktə — müştəri' });
  await d.getByLabel(/^Telefon/).fill('+994 50 111 22 33');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('C1-10 switch Araz Market ASC off', async () => {
  await page.getByRole('switch', { name: 'Araz Market ASC — aktivlik' }).click();
  await wait(page, 600);
  await page
    .getByRole('dialog', { name: '«Araz Market ASC» deaktiv edilsin?' })
    .getByRole('button', { name: 'Deaktiv et' })
    .click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('C1-11, C1-12 Bakı detail', async () => {
  await openDetail(page, 'Bakı Marketləri ASC');
  await wait(page, 600);
  show('Bakı detail', await dialogLines(page));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

const deleteFromDetail = async (name) => {
  await openDetail(page, name);
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  return page.getByRole('dialog', { name: 'Silinsin?' });
};

await step('C1-15 delete Bakı (open balance)', async () => {
  const d = await deleteFromDetail('Bakı Marketləri ASC');
  show('Bakı delete dialog', (await d.innerText()).split('\n').filter(Boolean));
  show('Sil disabled', await d.getByRole('button', { name: 'Sil' }).isDisabled());
  show('overflow delete', await overflow(page));
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 600);
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('C1-16 delete Fermer Kooperativi (holds the tara)', async () => {
  const d = await deleteFromDetail('Fermer Kooperativi');
  show('before confirm', (await d.innerText()).split('\n').filter(Boolean));
  await d.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('after confirm', (await d.innerText()).split('\n').filter(Boolean));
  show('Sil disabled', await d.getByRole('button', { name: 'Sil' }).isDisabled());
  await d.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 600);
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('C1-14 delete Araz MMC (free)', async () => {
  const d = await deleteFromDetail('Araz MMC');
  show('Araz delete dialog', (await d.innerText()).split('\n').filter(Boolean));
  await d.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('customers after', await listTexts(page));
});

await step('C1-8 «Araz Market ASC» as a supplier, C1-17 export', async () => {
  await go(page, '/registry/suppliers');
  show('suppliers', await listTexts(page));
  await page.getByRole('button', { name: 'Yeni təchizatçı' }).first().click();
  await wait(page, 800);
  const d = page.getByRole('dialog', { name: 'Yeni təchizatçı' });
  await d.getByLabel(/^Ad/).fill('Araz Market ASC');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('C1-8 toasts', await toasts(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
  gets.splice(0);
  await page.getByRole('button', { name: 'İxrac' }).click();
  await wait(page, 1200);
  show('C1-17 GETs', gets.splice(0));
  show('C1-17 toasts', await toasts(page));
});

const pickerGets = () => gets.splice(0).filter((g) => g.includes('active'));
await step('C1-2 expense drawer pickers', async () => {
  await go(page, '/finance?tab=opex');
  gets.splice(0);
  await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  await wait(page, 1500);
  show('expense picker GETs', pickerGets());
  show('overflow expense', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C1-10 income drawer customers', async () => {
  await go(page, '/finance?tab=income');
  gets.splice(0);
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(page, 1500);
  show('income picker GETs', pickerGets());
  const d = page.getByRole('dialog').last();
  const field = d.getByLabel(/^Müştəri/).first();
  if (await field.count()) {
    await field.click();
    await wait(page, 500);
    show('customer options', await d.getByRole('option').allInnerTexts());
  }
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C1-5 «Bütün bağlar»', async () => {
  await go(page, '/registry/customers');
  await pickFarm(page, 'Bütün bağlar');
  show('all customers', await listTexts(page));
  show('GETs', gets.splice(0).filter((g) => g.includes('farmId=all')));
  show('write buttons', await page.getByRole('button', { name: 'Yeni müştəri' }).count());
});

show('writes', writes);
show('problems', bad);
await browser.close();
