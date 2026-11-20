// Group BW8b sub-slice BW8b2 (docs/inventory/drafts/bw8b-registry-catalogues.md B2-1 .. B2-20): loss reasons, product
// categories and products on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One page
// for the Sahib (the MSW database lives in the page): «İtki səbəbləri» (labels, order, the 3-letter error, add, switch,
// delete, a typed system label), «Məhsullar» (rows, chips, the Alma detail, add with a unit, add with a new category,
// a known category name, edit, delete), English labels, «Bütün bağlar», and the readers: the tree-loss reasons, the
// kvartal wizard and planting drawer product pickers, the sort form and material form product pickers. Prints every
// write with its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8b2-app.mjs [width] > scripts/parity/s3-bw/out/bw8b2-app-<width>.txt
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
const chips = (p) =>
  p
    .getByRole('group', { name: 'Kateqoriyalar' })
    .getByRole('button')
    .allInnerTexts()
    .then((texts) => texts.filter((x) => x.includes(' · ')));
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
const setSelect = async (select, label) => {
  // The option whose text is exactly the label («t», not «metr»).
  const value = await select
    .locator('option')
    .evaluateAll((options, text) => options.find((o) => o.text === text)?.value, label);
  await select.selectOption(value);
};

const page = await openApp(browser, '/registry/losses', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
const gets = [];
const WATCH = ['/v1/loss-reasons', '/v1/products', '/v1/product-categories'];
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
show('B2-1 losses list', await listTexts(page, 2));
show('B2-1 GETs', gets.splice(0));
show('overflow losses', await overflow(page));

await step('B2-3 «Qu»', async () => {
  await page.getByRole('button', { name: 'Yeni səbəb' }).first().click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: 'Yeni itki səbəbi' });
  await d.getByLabel(/Səbəb/).fill('Qu');
  await wait(page, 300);
  show('field error', await d.getByText('Ən azı 3 simvol yazın').allInnerTexts());
  show('add enabled', await d.getByRole('button', { name: 'Əlavə et' }).isEnabled());
  show('Q498 «quruma»', 'typed');
  await d.getByLabel(/Səbəb/).fill('quruma');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 600);
  show('Q498 field error', await d.getByText(/artıq var/).allInnerTexts());
  await d.getByLabel(/Səbəb/).fill('Dolu');
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('B2-4 toasts', await toasts(page));
  show('list after add', await listTexts(page, 2));
});

await step('B2-5 switch Quruma', async () => {
  await page.getByRole('switch', { name: 'Quruma — aktivlik' }).first().click();
  await wait(page, 600);
  show('confirm', await page.getByRole('dialog').last().innerText().then((x) => x.split('\n').filter(Boolean)));
  await page.getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1000);
  show('toasts', await toasts(page));
});

await step('B2-5 tree-loss reasons of Quba', async () => {
  await go(page, '/plantings?parcel=f1k1');
  const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  await panel.getByRole('button', { name: /Fuji/ }).first().click();
  await wait(page, 600);
  await panel.getByRole('button', { name: 'İtki / köçür' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  const select = d.getByLabel('Səbəb');
  show('options', await select.locator('option').allInnerTexts());
  show('values', await select.locator('option').evaluateAll((os) => os.map((o) => o.value)));
  show('overflow loss dialog', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B2-6 delete Dolu, switch Quruma back', async () => {
  await go(page, '/registry/losses');
  await editOf(page, 'Dolu');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  await page.getByRole('switch', { name: 'Quruma — aktivlik' }).first().click();
  await wait(page, 1000);
  show('list', await listTexts(page, 2));
});

await step('B2-12 products', async () => {
  await go(page, '/registry/products');
  show('B2-12 rows', await listTexts(page));
  show('B2-7 chips', await chips(page));
  show('GETs', gets.splice(0));
  show('overflow products', await overflow(page));
});

await step('B2-12 Alma detail', async () => {
  await openDetail(page, 'Alma');
  const d = page.getByRole('dialog').last();
  show('detail', (await d.innerText()).split('\n').filter(Boolean));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B2-14 add Heyva-2 kq', async () => {
  await page.getByRole('button', { name: 'Yeni məhsul' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
  await d.getByLabel(/^Ad/).fill('Heyva-2');
  show('B2-17 unit options', await d.getByLabel(/Vahid/).locator('option').allInnerTexts());
  await setSelect(d.getByLabel(/Vahid/), 'kq');
  show('overflow product form', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1300);
  show('toasts', await toasts(page));
});

await step('B2-15 add Liçi + Ekzotik', async () => {
  await page.getByRole('button', { name: 'Yeni məhsul' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
  await d.getByLabel(/^Ad/).fill('Liçi');
  await setSelect(d.getByLabel(/Kateqoriya/), '+ Yeni kateqoriya əlavə et');
  await d.getByPlaceholder(/yeni kateqoriya adı/).fill('Ekzotik');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('chips', await chips(page));
});

await step('Q498 «alma» product', async () => {
  await page.getByRole('button', { name: 'Yeni məhsul' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
  await d.getByLabel(/^Ad/).fill('alma');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 700);
  show('field error', await d.getByText(/artıq var/).allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B2-10 category «SIRF test UCUN»', async () => {
  await page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click();
  await wait(page, 700);
  const d = page.getByRole('dialog', { name: 'Məhsul kateqoriyası' });
  await d.getByLabel(/^Ad/).fill('SIRF test UCUN');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('pressed chip', await page.locator('[aria-pressed="true"]').allInnerTexts());
  await page.locator('[aria-pressed="true"]').first().click();
  await wait(page, 500);
});

await step('B2-18 edit Fındıq', async () => {
  await editOf(page, 'Fındıq');
  const d = page.getByRole('dialog', { name: 'Redaktə — məhsul' });
  await d.getByLabel(/^Ad/).fill('Fındıq-2');
  await setSelect(d.getByLabel(/Vahid/), 't');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('rows', await listTexts(page));
});

await step('B2-19 delete Fındıq-2', async () => {
  await editOf(page, 'Fındıq-2');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('English labels (top bar toggle), then back', async () => {
  await page.getByRole('button', { name: 'Dili dəyiş' }).click();
  await wait(page, 1300);
  show('en rows', await listTexts(page));
  show(
    'en chips',
    await page.getByRole('group').first().getByRole('button').allInnerTexts().then((x) => x.filter((y) => y.includes(' · '))),
  );
  await go(page, '/registry/losses');
  show('en losses', await listTexts(page, 2));
  await page.getByRole('button', { name: /language|Dili/i }).first().click();
  await wait(page, 1300);
  await go(page, '/registry/products');
});

await step('B2-20 kvartal wizard product picker', async () => {
  await go(page, '/orchards');
  await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  await d.getByLabel('Meyvə', { exact: false }).first().click();
  await wait(page, 600);
  show('wizard products', await d.getByRole('listbox').getByRole('option').allInnerTexts());
  show('overflow wizard', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('planting drawer product picker', async () => {
  await go(page, '/plantings');
  await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  await d.getByLabel(/^Məhsul/).first().click();
  await wait(page, 600);
  show('drawer products', await d.getByRole('listbox').getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('sort and material form product pickers', async () => {
  await go(page, '/registry/varieties');
  await page.getByRole('button', { name: 'Yeni sort' }).first().click();
  await wait(page, 900);
  show('sort form products', await page.getByRole('dialog').last().getByLabel(/Məhsul/).locator('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await go(page, '/registry/materials');
  await page.getByRole('button', { name: 'Yeni material' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  await setSelect(d.getByLabel(/Kateqoriya/), 'Ting');
  await wait(page, 400);
  show('material crop', await d.getByLabel(/Hansı bitkinin tingi/).locator('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('«Bütün bağlar»', async () => {
  await go(page, '/registry/products');
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText('Bütün bağlar', { exact: true }).last().click();
  await wait(page, 1300);
  show('all products', await listTexts(page));
  show('all chips', await chips(page));
  await go(page, '/registry/losses');
  show('all losses', await listTexts(page, 3));
  show('GETs', gets.splice(0).filter((g) => g.includes('farmId=all')));
});

show('writes', bodies);
show('problems', bad);
await browser.close();
