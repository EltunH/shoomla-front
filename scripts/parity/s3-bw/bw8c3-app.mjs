// Group BW8c sub-slice BW8c3 (docs/inventory/drafts/bw8c-parties-employees.md C3-1 .. C3-17): the employees list, form,
// switch, detail and delete on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One page
// for the Sahib (the MSW database lives in the page): «İşçilər» (cells, the Elşən detail, a new monthly «Rauf» and a
// daily driver «Zaur», the similar-name hint, an edit of the position, switch off with a leave day and back on, deletes:
// open balance, a free one), «Bütün bağlar»; the readers of the same list: the expense drawer's «Ödəyən», the income
// drawer's «Qəbul edən», the field-work plan drawer; then the Agronomist's and the Operator's «Sahə işləri». Prints every
// /v1/employees request (query or body keys), every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8c3-app.mjs [width] > scripts/parity/s3-bw/out/bw8c3-app-<width>.txt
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
/** The list as the user sees it: table rows, or card texts on a phone. */
const listTexts = (p, cells = 6) =>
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

/** Logs /v1/employees requests, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], writes: [], gets: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/employees')) return;
    if (r.method() === 'GET') {
      log.gets.push(`${url.pathname} ${url.search}`);
      return;
    }
    let body = null;
    try {
      body = r.postDataJSON();
    } catch {}
    log.writes.push(
      `${r.method()} ${url.pathname}${url.search} keys=${Object.keys(body ?? {}).toSorted().join(',')} nulls=${Object.entries(body ?? {})
        .filter(([, v]) => v === null)
        .map(([k]) => k)
        .join(',')}`,
    );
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
show('C3-1 staff Quba', await listTexts(page));
show('C3-1 GETs', log.gets.splice(0));
show('overflow staff', await overflow(page));

await step('C3-1, C3-10 Elşən detail', async () => {
  await openDetail(page, 'Elşən Quliyev');
  show('Elşən detail', await dialogLines(page));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

const newStaff = async () => {
  await page.getByRole('button', { name: 'Yeni işçi' }).first().click();
  await wait(page, 800);
  return page.getByRole('dialog', { name: 'Yeni işçi' });
};

await step('C3-4 new monthly «Rauf» (no surname, no position)', async () => {
  const d = await newStaff();
  await d.getByLabel(/^Ad\b/).fill('Rauf');
  await d.getByLabel(/^Aylıq maaş/).fill('800');
  await d.getByLabel(/^Ödəniş günləri/).fill('5');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('C3-4 toasts', await toasts(page));
});

await step('C3-5 new daily driver «Zaur»', async () => {
  const d = await newStaff();
  await d.getByLabel(/^Növ/).selectOption('DRIVER');
  await d.getByLabel(/^Ad\b/).fill('Zaur');
  await d.getByLabel(/^Günəmuzd/).fill('40');
  show('overflow form', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('C3-5 toasts', await toasts(page));
});

await step('C3-6, C3-15 «Elşən Quliyev» again, «Rauf Huseynov» hint', async () => {
  const d = await newStaff();
  await d.getByLabel(/^Ad\b/).fill('Rauf');
  await d.getByLabel(/^Soyad/).fill('Huseynov');
  await wait(page, 1200);
  show('C3-15 hint', await d.getByRole('status').allInnerTexts());
  show('C3-15 GETs', log.gets.splice(0).filter((g) => g.includes('similarTo')));
  await d.getByLabel(/^Ad\b/).fill('Elşən');
  await d.getByLabel(/^Soyad/).fill('Quliyev');
  await d.getByLabel(/^Aylıq maaş/).fill('800');
  await d.getByLabel(/^Ödəniş günləri/).fill('5');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1000);
  show('C3-6 field errors', await errors(d));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C3-7 edit the position of Elşən', async () => {
  await editOf(page, 'Elşən Quliyev');
  const d = page.getByRole('dialog', { name: 'Redaktə — işçi' });
  await d.getByLabel(/^Vəzifə/).fill('Baş briqadir');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('C3-7 toasts', await toasts(page));
});

await step('C3-8 switch Rauf Hüseynov off with a leave day', async () => {
  await page.getByRole('switch', { name: /Rauf Hüseynov/ }).click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: '«Rauf Hüseynov» deaktiv edilsin?' });
  await d.getByLabel(/^İşdən çıxma tarixi/).fill('2026-10-20');
  await d.getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1300);
  show('C3-8 toasts', await toasts(page));
  show('C3-8 rows', await listTexts(page));
});

await step('C3-9 switch Rauf Hüseynov back on', async () => {
  await page.getByRole('switch', { name: /Rauf Hüseynov/ }).click();
  await wait(page, 1300);
  show('C3-9 toasts', await toasts(page));
});

const deleteFromDetail = async (name) => {
  await openDetail(page, name);
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  return page.getByRole('dialog', { name: 'Silinsin?' });
};

await step('C3-11 .. C3-12 delete «Zaur» (free)', async () => {
  const d = await deleteFromDetail('Zaur');
  show('Zaur delete dialog', (await d.innerText()).split('\n').filter(Boolean));
  show('overflow delete', await overflow(page));
  await d.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('staff after', await listTexts(page, 1));
});

show('staff GETs', log.gets.splice(0));

await step('C3-2 readers: expense «Ödəyən»', async () => {
  await go(page, '/finance?tab=opex');
  await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  await wait(page, 1500);
  const d = page.getByRole('dialog').last();
  const payer = d.getByLabel(/^Ödəyən/).first();
  if (await payer.count()) {
    await payer.click();
    await wait(page, 500);
    show('payer options', await page.getByRole('option').allInnerTexts());
  } else show('payer field', 'absent');
  show('overflow expense', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C3-2 readers: income «Qəbul edən»', async () => {
  await go(page, '/finance?tab=income');
  await page.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(page, 1500);
  const d = page.getByRole('dialog').last();
  const receiver = d.getByLabel(/^Qəbul edən/).first();
  if (await receiver.count()) {
    await receiver.click();
    await wait(page, 500);
    show('receiver options', await page.getByRole('option').allInnerTexts());
  } else show('receiver field', 'absent');
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('C3-2 readers: field-work plan drawer', async () => {
  await go(page, '/field-work');
  const plan = page.getByRole('button', { name: 'Yeni iş qeydi' }).first();
  if (await plan.count()) {
    await plan.click();
    await wait(page, 1500);
    show('plan drawer head', (await dialogLines(page)).slice(0, 30));
    show('overflow plan', await overflow(page));
    await page.keyboard.press('Escape');
    await wait(page, 600);
  } else show('plan button', 'absent');
});

show('readers GETs', log.gets.splice(0));

await step('C3-16 «Bütün bağlar»', async () => {
  await go(page, '/registry/staff');
  await pickFarm(page, 'Bütün bağlar');
  show('all staff', await listTexts(page));
  show('GETs', log.gets.splice(0));
  show('write buttons', await page.getByRole('button', { name: 'Yeni işçi' }).count());
});

show('writes', log.writes);
show('problems', log.bad);

for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
  page = await openApp(browser, '/field-work', width, 900, email);
  const other = watch(page);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  show(`C3-3 ${email} employees GETs`, other.gets);
  show(
    `C3-3 ${email} journal rows`,
    (await listTexts(page, 4)).slice(0, 4),
  );
  show(`C3-3 ${email} overflow`, await overflow(page));
  show(`C3-3 ${email} problems`, other.bad);
}
await browser.close();
