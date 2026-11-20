// Group BW8b sub-slice BW8b3 (docs/inventory/drafts/bw8b-registry-catalogues.md B3-1 .. B3-18): varieties (with the
// planting drawer readers) and finance categories on the backend contract, measured on http://localhost:5173 (dev
// server: npx vite). One page for the Sahib (the MSW database lives in the page): «Sortlar» (rows, the storage errors,
// a typed system label, add, the Golden detail, the base edit, a colour, delete), the products' «Sortlar» column, the
// planting drawer (the sort picker, «Digər sort…» with a listed label and a new name), «Maliyyə kateqoriyaları» (rows,
// add, a typed system label, the detail, delete), the expense drawer quick add, «Bütün bağlar». Prints every write with
// its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8b3-app.mjs [width] > scripts/parity/s3-bw/out/bw8b3-app-<width>.txt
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
/** The list as the user sees it: table rows (desktop) or card texts (phone). */
const listTexts = (p, cells = 4) =>
  p.evaluate(
    ([isPhone, n]) => {
      if (isPhone) {
        const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
        return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')) : [];
      }
      return [...document.querySelectorAll('table tbody tr')].map((tr) =>
        [...tr.querySelectorAll('td')].slice(0, n).map((td) => td.innerText.trim()).join(' | '),
      );
    },
    [phone, cells],
  );
const editOf = async (p, name) => {
  if (phone) {
    const card = p.locator('li').filter({ has: p.getByText(name, { exact: true }) }).first();
    await card.getByRole('button', { name: 'Redaktə' }).click();
  } else {
    await p.getByRole('button', { name: `Redaktə et: ${name}` }).click();
  }
  await wait(p, 800);
};
const openDetail = async (p, name) => {
  if (phone) await p.locator('li').getByText(name, { exact: true }).first().click();
  else await p.getByRole('table').getByRole('button', { name, exact: true }).click();
  await wait(p, 900);
};
const dialogLines = (p) =>
  p.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean));

const page = await openApp(browser, '/registry/varieties', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
const gets = [];
const WATCH = ['/v1/varieties', '/v1/fin-categories'];
page.on('request', (r) => {
  const url = r.url();
  const path = url.replace(/^https?:\/\/[^/]+/, '');
  if (!WATCH.some((w) => url.includes(w))) return;
  if (r.method() === 'GET') {
    if (!url.includes('/usage') && !url.includes('/delete-impact')) gets.push(path);
    return;
  }
  let body = null;
  try {
    body = r.postDataJSON();
  } catch {}
  bodies.push(`${r.method()} ${path} ${JSON.stringify(body)}`);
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

// A reload reseeds the mock and reads the list again with every listener on.
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 900);
console.log(`== width ${width} ==`);
show('B3-1 varieties list', await listTexts(page));
show('B3-1 GETs', gets.splice(0));
show('overflow varieties', await overflow(page));

await step('B3-4 .. B3-6, Q498, B3-3 create', async () => {
  await page.getByRole('button', { name: 'Yeni sort' }).first().click();
  await wait(page, 700);
  const d = page.getByRole('dialog', { name: 'Yeni sort' });
  const low = d.getByLabel(/^Saxlama \(ay\) — ən az/);
  const high = d.getByLabel(/^Saxlama \(ay\) — ən çox/);
  await d.getByLabel(/^Sort adı/).fill('Aport');
  await low.fill('3');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 400);
  show('B3-4 one end', await d.getByText('İki dəyəri yazın').allInnerTexts());
  await low.fill('5');
  await high.fill('3');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 400);
  show('B3-5 order', await d.getByText(/ən çoxdan böyük/).allInnerTexts());
  await low.fill('2,5');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 400);
  show('B3-6 whole', await d.getByText(/Tam ay sayı/).allInnerTexts());
  await d.getByLabel(/^Sort adı/).fill('fuji');
  await low.fill('3');
  await high.fill('5');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 600);
  show('Q498 «fuji»', await d.getByText(/artıq var/).allInnerTexts());
  await d.getByLabel(/^Sort adı/).fill('Aport');
  await d.getByLabel(/^Yetişmə/).selectOption('AUTUMN');
  show('season options', await d.getByLabel(/^Yetişmə/).locator('option').allInnerTexts());
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('B3-3 toasts', await toasts(page));
  show('list after add', await listTexts(page));
});

await step('B3-2, Q499 Golden detail', async () => {
  await openDetail(page, 'Golden Delicious');
  show('detail', await dialogLines(page));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('B3-9 base edit Golden', async () => {
  await editOf(page, 'Golden Delicious');
  const d = page.getByRole('dialog', { name: 'Redaktə — sort' });
  show('edit form', (await d.innerText()).split('\n').filter(Boolean));
  await d.getByLabel(/^Yetişmə/).selectOption('LATE_SUMMER');
  await d.getByLabel(/^Saxlama \(ay\) — ən az/).fill('');
  await d.getByLabel(/^Saxlama \(ay\) — ən çox/).fill('');
  show('overflow edit', await overflow(page));
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('list', (await listTexts(page)).slice(0, 2));
});

await step('B3-10 colour of Fuji', async () => {
  if (phone) return show('colour', 'phone card: no palette cell');
  await page.getByRole('group', { name: 'Rəng: Fuji' }).getByRole('button', { name: '#475569' }).click();
  await wait(page, 1000);
  show('toasts', await toasts(page));
});

await step('B3-13 delete Aport', async () => {
  await editOf(page, 'Aport');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('list', await listTexts(page));
});

await step('products «Sortlar»', async () => {
  await go(page, '/registry/products');
  show('products', await listTexts(page));
});

const drawerStep = async (typed) => {
  await go(page, '/plantings');
  await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await wait(page, 1000);
  const d = page.getByRole('dialog', { name: 'Yeni əkmə' });
  await d.getByLabel(/^Kvartal/).first().click();
  await d.getByRole('option', { name: 'Alma bağı · 3-cü kvartal' }).click();
  await wait(page, 500);
  await d.getByLabel(/^Sort/).first().click();
  await wait(page, 400);
  const options = await d.getByRole('listbox').getByRole('option').allInnerTexts();
  await d.getByRole('option', { name: 'Digər sort…' }).click();
  await d.getByPlaceholder('Sortun adını yazın — məs. Qırmızı Gala').fill(typed);
  await d.getByLabel('başlanğıc').first().fill('43');
  await d.getByLabel('son').first().fill('44');
  await d.getByLabel('ağac/cərgə').first().fill('5');
  show('overflow drawer', await overflow(page));
  await d.getByRole('button', { name: 'Əkməni yarat' }).click();
  await wait(page, 1500);
  return options;
};

await step('B3-2, B3-11 drawer «golden delicious»', async () => {
  show('drawer sorts (Alma)', await drawerStep('golden delicious'));
  show('toasts', await toasts(page));
  show('variety writes so far', bodies.filter((b) => b.includes('/v1/varieties')).length);
});

await step('B3-12 drawer «Aport-2»', async () => {
  await drawerStep('Aport-2');
  show('toasts', await toasts(page));
});

await step('B3-14 finance categories', async () => {
  await go(page, '/registry/categories');
  show('rows', await listTexts(page, 3));
  show('GETs', gets.splice(0));
  show('overflow categories', await overflow(page));
});

await step('B3-16, Q498 create', async () => {
  await page.getByRole('button', { name: 'Yeni kateqoriya' }).first().click();
  await wait(page, 700);
  const d = page.getByRole('dialog', { name: 'Yeni maliyyə kateqoriyası' });
  await d.getByLabel(/^Ad/).fill('əmək');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 600);
  show('Q498 «əmək»', await d.getByText(/artıq var/).allInnerTexts());
  await d.getByLabel(/^Ad/).fill('Sığorta-2');
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B3-18 detail and delete QA-Sığorta', async () => {
  await openDetail(page, 'QA-Sığorta');
  show('detail', await dialogLines(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await editOf(page, 'QA-Sığorta');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B3-16 expense drawer quick add «Su-2»', async () => {
  await go(page, '/finance?tab=opex');
  await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
  await wait(page, 1000);
  const d = page.getByRole('dialog', { name: 'Yeni məsrəf' });
  await d.getByRole('combobox', { name: /^Kateqoriya/ }).fill('Su-2');
  await wait(page, 500);
  await d.getByRole('button', { name: '+ «Su-2» — yeni kateqoriya kimi əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('picker', await d.getByRole('combobox', { name: /^Kateqoriya/ }).inputValue());
  show('overflow drawer', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('«Bütün bağlar»', async () => {
  await go(page, '/registry/varieties');
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 1300);
  show('all varieties', await listTexts(page));
  await go(page, '/registry/categories');
  show('all categories', await listTexts(page, 3));
  show('GETs', gets.splice(0).filter((g) => g.includes('farmId=all')));
});

show('writes', bodies);
show('problems', bad);
await browser.close();
