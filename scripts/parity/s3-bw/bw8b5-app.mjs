// Group BW8b sub-slice BW8b5 (docs/inventory/drafts/bw8b-registry-catalogues.md B5-1 .. B5-15): the material catalogue
// on the backend contract, measured on http://localhost:5173 (dev server: npx vite). One page for the Sahib (the MSW
// database lives in the page): «Materiallar» (rows, the Topaz detail, a typed base label, the whole-number check, add a
// preparation, a seedling refused for its unit and for a taken crop, the tara-like warning, «+ Yeni vahid», Topaz's unit
// change, the category change confirm, the switch, delete), the purchase drawer's material picker, «Bütün bağlar».
// Prints every write with its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8b5-app.mjs [width] > scripts/parity/s3-bw/out/bw8b5-app-<width>.txt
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
/** The list as the user sees it: table rows, or card texts on a phone where the tab has cards. */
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

const page = await openApp(browser, '/registry/materials', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
const gets = [];
const WATCH = ['/v1/materials/catalog', '/v1/units'];
page.on('request', (r) => {
  const url = r.url();
  const path = url.replace(/^https?:\/\/[^/]+/, '');
  if (!WATCH.some((w) => url.includes(w))) return;
  if (r.method() === 'GET') {
    if (!url.includes('/delete-impact')) gets.push(path);
    return;
  }
  let body = null;
  try {
    body = r.postDataJSON();
  } catch {}
  if (!path.endsWith('/preview')) bodies.push(`${r.method()} ${path} ${JSON.stringify(body)}`);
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
show('B5-1 materials list', await listTexts(page));
show('B5-1 GETs', gets.splice(0));
show('overflow materials', await overflow(page));

const newMaterial = async () => {
  await page.getByRole('button', { name: 'Yeni material' }).first().click();
  await wait(page, 800);
  return page.getByRole('dialog', { name: 'Yeni material' });
};

await step('B5-2, B5-3 Topaz and Anker details', async () => {
  await openDetail(page, 'Topaz 100 EC');
  show('Topaz detail', await dialogLines(page));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await openDetail(page, 'Anker');
  show('Anker detail', await dialogLines(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('Q498 «məftil», B5-5 PHI «1,5», B5-4 «Topaz-2»', async () => {
  const d = await newMaterial();
  show('unit options', await d.getByLabel(/^Vahid/).locator('option').allInnerTexts());
  await d.getByLabel(/^Ad/).fill('məftil');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1000);
  show('Q498 toasts (the base row is the answer)', await toasts(page));
  const e = await newMaterial();
  await e.getByLabel(/^Ad/).fill('Topaz-2');
  await e.getByLabel(/^Vahid/).selectOption({ label: 'L' });
  await e.getByLabel(/^Kateqoriya/).selectOption({ label: 'Gübrə-dərman' });
  await e.getByLabel(/^PHI/).fill('1,5');
  await e.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 500);
  show('B5-5 field errors', await errors(e));
  await e.getByLabel(/^PHI/).fill('0');
  await e.getByLabel(/^Sahəyə çıxış — əl/).fill('1');
  await e.getByLabel(/^Sahəyə çıxış — maşın/).fill('2');
  await e.getByLabel(/^Suvarma/).fill('6');
  await e.getByLabel(/^Doza norması/).fill('0,5');
  await e.getByLabel(/^Minimum anbar qalığı/).fill('10');
  show('overflow create', await overflow(page));
  await e.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('B5-4 toasts', await toasts(page));
});

await step('B5-7 seedlings: Armud in kq, then əd; a second Alma', async () => {
  const d = await newMaterial();
  await d.getByLabel(/^Ad/).fill('Armud tingi');
  await d.getByLabel(/^Kateqoriya/).selectOption({ label: 'Ting' });
  await d.getByLabel(/^Hansı bitkinin tingi/).selectOption({ label: 'Armud' });
  await d.getByLabel(/^Vahid/).selectOption({ label: 'kq' });
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1000);
  show('kq field errors', await errors(d));
  await d.getByLabel(/^Vahid/).selectOption({ label: 'əd' });
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  const e = await newMaterial();
  await e.getByLabel(/^Ad/).fill('Alma tingi (MM106)');
  await e.getByLabel(/^Kateqoriya/).selectOption({ label: 'Ting' });
  await e.getByLabel(/^Hansı bitkinin tingi/).selectOption({ label: 'Alma' });
  await e.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1000);
  show('Alma field errors', await errors(e));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B5-8 tara-like name, B5-9 similar name', async () => {
  const d = await newMaterial();
  await d.getByLabel(/^Ad/).fill('Topaz 100ec');
  await wait(page, 900);
  show('B5-9 hint', await d.getByRole('status').allInnerTexts());
  await d.getByLabel(/^Ad/).fill('Plastik yeşik qutusu');
  await wait(page, 1200);
  show('B5-8 warning', await d.getByText(/tara növü kimi artıq var/).allInnerTexts());
  show('B5-8 reason field', await d.getByPlaceholder(/səbəb/).count());
  show('overflow tara warning', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B5-11 «+ Yeni vahid» rulon', async () => {
  const d = await newMaterial();
  await d.getByLabel(/^Ad/).fill('Damcı lenti');
  await d.getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
  await d.getByRole('textbox', { name: 'Yeni vahid adı' }).fill('rulon');
  await d.getByRole('textbox', { name: 'Qısaltma' }).fill('rl');
  show('overflow new unit', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1400);
  show('toasts', await toasts(page));
  show('list after adds', await listTexts(page));
});

await step('B5-12 Topaz unit change', async () => {
  await editOf(page, 'Topaz 100 EC');
  const d = page.getByRole('dialog', { name: 'Redaktə — material' });
  show('unit shown', await d.getByLabel(/^Vahid/).locator('option:checked').innerText());
  await d.getByLabel(/^Vahid/).selectOption({ label: 'kq' });
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('field errors', await errors(d));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B5-10 Topaz Gübrə-dərman → İnventar', async () => {
  await editOf(page, 'Topaz 100 EC');
  const d = page.getByRole('dialog', { name: 'Redaktə — material' });
  await d.getByLabel(/^Kateqoriya/).selectOption({ label: 'İnventar' });
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 800);
  const confirm = page.getByRole('dialog', { name: 'Dəyərlər silinsin?' });
  show('confirm', (await confirm.innerText()).split('\n').filter(Boolean));
  show('overflow confirm', await overflow(page));
  await confirm.getByRole('button', { name: 'Sil və saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  await openDetail(page, 'Topaz 100 EC');
  show('Topaz detail after', await dialogLines(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('B5-13 Anker off', async () => {
  await page.getByRole('switch', { name: 'Anker — aktivlik' }).click();
  await wait(page, 600);
  await page.getByRole('dialog', { name: '«Anker» deaktiv edilsin?' }).getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B5-14 delete Topaz (stock) and Əlcək (free)', async () => {
  await editOf(page, 'Topaz 100 EC');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const blocked = page.getByRole('dialog', { name: 'Silinsin?' });
  show('Topaz delete dialog', (await blocked.innerText()).split('\n').filter(Boolean));
  show('Topaz Sil disabled', await blocked.getByRole('button', { name: 'Sil' }).isDisabled());
  await blocked.getByRole('button', { name: 'Ləğv et' }).click();
  await wait(page, 600);
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await editOf(page, 'Əlcək');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('Əlcək delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B5-15 purchase drawer picker', async () => {
  await go(page, '/materials');
  await page.getByRole('button', { name: 'Alış' }).first().click();
  await wait(page, 1200);
  const d = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
  await d.getByLabel(/^Material/).first().click();
  await wait(page, 500);
  show('material options', await d.getByRole('option').allInnerTexts());
  show('overflow drawer', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 400);
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('«Bütün bağlar»', async () => {
  await go(page, '/registry/materials');
  await pickFarm(page, 'Bütün bağlar');
  show('all materials', await listTexts(page));
  show('GETs', gets.splice(0).filter((g) => g.includes('farmId=all')));
});

show('writes', bodies);
show('problems', bad);
await browser.close();
