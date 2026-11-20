// Group BW8b sub-slice BW8b1 (docs/inventory/drafts/bw8b-registry-catalogues.md B1-1 .. B1-19): the shared catalogue
// layer and «Vahidlər» on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One page for
// the Sahib (the MSW database lives in the page): the units list (labels, «Tip», order), «Yeni vahid» (body keys,
// clientUuid), a rename and a rename onto a taken name (the intended 422), «Kilo gram» (the similar note), the
// Kiloqram detail, the delete (200), «İtki səbəbləri» switch (PATCH body with farmId) and back, the unit pickers of
// the task and material forms, the materials screen. Prints every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8b1-app.mjs [width] > scripts/parity/s3-bw/out/bw8b1-app-<width>.txt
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
  await wait(p, 1300);
};
/** The list as the user sees it: table rows (desktop) or card texts (phone). */
const listTexts = (p) =>
  p.evaluate((isPhone) => {
    if (isPhone) {
      const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
      return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')) : [];
    }
    return [...document.querySelectorAll('table tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.innerText.trim()).join(' | '),
    );
  }, phone);
const editOf = async (p, name) => {
  if (phone) {
    const card = p.locator('li').filter({ has: p.getByText(name, { exact: true }) }).first();
    await card.getByRole('button', { name: 'Redaktə' }).click();
  } else {
    await p.getByRole('button', { name: `Redaktə et: ${name}` }).click();
  }
  await wait(p, 700);
};
const openDetail = async (p, name) => {
  if (phone) await p.locator('li').getByText(name, { exact: true }).first().click();
  else await p.getByRole('table').getByRole('button', { name, exact: true }).click();
  await wait(p, 900);
};

const page = await openApp(browser, '/registry/units', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
page.on('request', (r) => {
  const url = r.url();
  if (!url.includes('/v1/units') && !url.includes('/v1/loss-reasons')) return;
  if (r.method() === 'GET') return;
  let body = null;
  try {
    body = r.postDataJSON();
  } catch {}
  bodies.push(`${r.method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${JSON.stringify(body)}`);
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
const gets = [];
page.on('request', (r) => {
  if (r.method() === 'GET' && r.url().includes('/v1/units') && !r.url().includes('/usage') && !r.url().includes('/delete-impact'))
    gets.push(r.url().replace(/^https?:\/\/[^/]+/, ''));
});

// A reload reseeds the mock and reads the list again with every listener on.
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 800);
console.log(`== width ${width} ==`);
show('B1-9 list GETs', gets);
show('B1-13/14 list', await listTexts(page));
show('subtitle', await page.locator('header, main').first().innerText().then((t) => t.split('\n').slice(0, 3)).catch(() => null));
show('overflow list', await overflow(page));

await step('B1-1 create', async () => {
  await page.getByRole('button', { name: 'Yeni vahid' }).first().click();
  await wait(page, 600);
  const d = page.getByRole('dialog', { name: 'Yeni vahid' });
  await d.getByLabel(/Vahid adı/).fill('Kilo gram');
  await wait(page, 900);
  show('B1-15 similar note', await d.getByText(/Oxşar ad var/).allInnerTexts());
  await d.getByLabel(/Vahid adı/).fill('Qutu');
  await d.getByLabel(/Qısaltma/).fill('qt');
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('list after create', (await listTexts(page)).filter((row) => row.includes('Qutu')));
});

await step('B1-5 rename', async () => {
  await editOf(page, 'Qutu');
  const d = page.getByRole('dialog', { name: 'Redaktə — vahid' });
  await d.getByLabel(/Vahid adı/).fill('Qutu böyük');
  await d.getByLabel(/Qısaltma/).fill('qtb');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B1-16 rename onto a taken name (intended 422)', async () => {
  await editOf(page, 'Qutu böyük');
  const d = page.getByRole('dialog', { name: 'Redaktə — vahid' });
  await d.getByLabel(/Vahid adı/).fill('TEST');
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1000);
  show('field error', await d.getByText(/artıq var/).allInnerTexts());
  show('overflow edit', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B1-11 / B1-17 Kiloqram detail', async () => {
  await openDetail(page, 'Kiloqram');
  const d = page.getByRole('dialog').last();
  show('detail', (await d.innerText()).split('\n').filter(Boolean));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B1-7 delete', async () => {
  await openDetail(page, 'Qutu böyük');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('list has Qutu', (await listTexts(page)).some((row) => row.startsWith('Qutu')));
});

await step('B1-6 loss reason switch', async () => {
  await go(page, '/registry/losses');
  show('losses list', await listTexts(page));
  await page.getByRole('switch', { name: 'Quruma — aktivlik' }).first().click();
  await wait(page, 600);
  await page.getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1000);
  show('toasts', await toasts(page));
  await page.getByRole('switch', { name: 'Quruma — aktivlik' }).first().click();
  await wait(page, 1000);
  show('toasts', await toasts(page));
});

await step('B1-11 task form unit picker', async () => {
  await go(page, '/registry/tasks');
  await page.getByRole('button', { name: 'Yeni əməliyyat' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  show('task units', await d.getByRole('combobox', { name: /Vahid/ }).first().locator('option').allInnerTexts());
  show('overflow task form', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('material form unit picker', async () => {
  await go(page, '/registry/materials');
  await page.getByRole('button', { name: 'Yeni material' }).first().click();
  await wait(page, 900);
  const d = page.getByRole('dialog').last();
  show('material units', await d.getByRole('combobox', { name: /Vahid/ }).first().locator('option').allInnerTexts());
  show('overflow material form', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('materials screen', async () => {
  await go(page, '/materials');
  await wait(page, 800);
  show('overflow materials', await overflow(page));
});

show('writes', bodies);
show('problems', bad);
await browser.close();
