// Group BW8b sub-slice BW8b4 (docs/inventory/drafts/bw8b-registry-catalogues.md B4-1 .. B4-20): task types (with the
// field-work readers) and day-labour categories on the backend contract, measured on http://localhost:5173 (dev server:
// npx vite). One page for the Sahib (the MSW database lives in the page): «Əməliyyatlar» (rows, a typed base label, add
// with «+ Yeni vahid», a refused task keeping its unit, the Budama detail, FERTIGATION switched off, delete), Şamaxı's
// «Tor çəkmə» unit change (the backend's 3.10.5-unit), «Günəmuzd kateqoriyaları» (rows, add with a schedule, the empty
// first day, weekdays, delete), the field-work plan drawer (task picker, piece unit), «Bütün bağlar». Prints every write
// with its body, every /v1 answer >= 400, every console error, overflow.
// Usage: node scripts/parity/s3-bw/bw8b4-app.mjs [width] > scripts/parity/s3-bw/out/bw8b4-app-<width>.txt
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
const listTexts = (p, cells = 5) =>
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

const page = await openApp(browser, '/registry/tasks', width, 900, 'sahib@shoomla.az');
const bad = [];
const bodies = [];
const gets = [];
const WATCH = ['/v1/task-types', '/v1/worker-categories', '/v1/units'];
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
show('B4-1 tasks list', await listTexts(page));
show('B4-1 GETs', gets.splice(0));
show('overflow tasks', await overflow(page));

const newTask = async () => {
  await page.getByRole('button', { name: 'Yeni əməliyyat' }).first().click();
  await wait(page, 800);
  return page.getByRole('dialog', { name: 'Yeni əməliyyat növü' });
};

await step('Q498 «budama», B4-3 «Kölgə toru»', async () => {
  const d = await newTask();
  show('unit options', await d.getByLabel(/^Vahid/).locator('option').allInnerTexts());
  await d.getByLabel(/^Ad/).fill('budama');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 600);
  show('Q498 «budama»', await d.getByText(/artıq var/).allInnerTexts());
  await d.getByLabel(/^Ad/).fill('Kölgə toru');
  await d.getByLabel(/^Vahid/).selectOption({ label: 'metr' });
  await d.getByLabel(/^Qrup/).selectOption({ label: 'Dərman-gübrə' });
  show('B4-4 material options (CHEMICAL)', await d.getByLabel(/^Material tələbi/).locator('option').allInnerTexts());
  show('B4-7 norm field disabled', await d.getByLabel(/^Norma/).isDisabled());
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('B4-3 toasts', await toasts(page));
});

await step('B4-5 «+ Yeni vahid» dəstə, then a refused task keeps its unit', async () => {
  const d = await newTask();
  await d.getByLabel(/^Ad/).fill('Dəstə bağlama');
  await d.getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
  await d.getByRole('textbox', { name: 'Yeni vahid adı' }).fill('dəstə');
  await d.getByRole('textbox', { name: 'Qısaltma' }).fill('dst');
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1400);
  show('toasts', await toasts(page));
  const again = await newTask();
  await again.getByLabel(/^Ad/).fill('baxış işi');
  await again.getByLabel(/^Vahid/).selectOption({ label: '+ Yeni vahid əlavə et' });
  await again.getByRole('textbox', { name: 'Yeni vahid adı' }).fill('kisə');
  await again.getByRole('textbox', { name: 'Qısaltma' }).fill('ks');
  await again.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1400);
  show('refused task, field error', await again.getByText(/artıq var/).allInnerTexts());
  show('select now holds', await again.getByLabel(/^Vahid/).locator('option:checked').innerText());
  await page.keyboard.press('Escape');
  await wait(page, 600);
  show('list after adds', await listTexts(page));
});

await step('B4-7, B4-8 Budama norm cell and detail', async () => {
  show('norm cell', (await listTexts(page, 6)).find((row) => row.startsWith('Budama')));
  await openDetail(page, 'Budama');
  show('detail', await dialogLines(page));
  show('overflow detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('B4-2 FERTIGATION off', async () => {
  await page.getByRole('switch', { name: 'Fertiqasiya — aktivlik' }).click();
  await wait(page, 600);
  await page.getByRole('dialog', { name: '«Fertiqasiya» deaktiv edilsin?' }).getByRole('button', { name: 'Deaktiv et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B4-10 delete Baxış işi', async () => {
  await editOf(page, 'Baxış işi');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B4-9 Şamaxı «Tor çəkmə» unit change', async () => {
  await pickFarm(page, 'Şamaxı Bağı');
  await editOf(page, 'Tor çəkmə');
  const d = page.getByRole('dialog', { name: 'Redaktə — əməliyyat növü' });
  await d.getByLabel(/^Vahid/).selectOption({ label: 'ha' });
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('field error', await d.getByText(/Vahid dəyişdirilmir/).allInnerTexts());
  show('overflow edit', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await pickFarm(page, 'Quba Bağı');
});

await step('B4-11, B4-12 field-work plan drawer', async () => {
  await go(page, '/field-work');
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
  await wait(page, 1200);
  const d = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
  await d.getByRole('button', { name: 'İşə görə' }).click();
  const picker = d.getByRole('combobox', { name: 'iş növü seçin' }).first();
  await picker.click();
  await wait(page, 400);
  show('task options', await d.getByRole('option').allInnerTexts());
  await d.getByRole('option', { name: 'Ot biçini' }).click();
  await wait(page, 400);
  show('piece unit options', await d.getByLabel('Ot biçini — ödəniş vahidi').locator('option').allInnerTexts());
  show('overflow drawer', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});

await step('B4-13 workers list', async () => {
  await go(page, '/registry/workers');
  show('rows', await listTexts(page));
  show('GETs', gets.splice(0).filter((g) => g.includes('worker-categories')));
  show('overflow workers', await overflow(page));
});

await step('B4-15, B4-16 add «Yığımçı-2»', async () => {
  await page.getByRole('button', { name: 'Yeni kateqoriya' }).first().click();
  await wait(page, 800);
  const d = page.getByRole('dialog', { name: 'Yeni işçi kateqoriyası' });
  await d.getByLabel(/^Kateqoriya adı/).fill('Yığımçı-2');
  await d.getByLabel(/^Günəmuzd qiyməti — kişi/).fill('25');
  await d.getByLabel(/^Günəmuzd qiyməti — qadın/).fill('20');
  await d.getByLabel(/^Ödəniş qrafiki/).selectOption({ label: 'Hər N gündən bir' });
  show('first day prefilled', await d.getByLabel(/^İlk ödəniş günü/).inputValue());
  await d.getByLabel(/^Neçə gündən bir/).fill('7');
  await d.getByLabel(/^İlk ödəniş günü/).fill('');
  await wait(page, 300);
  show('B4-16 empty first day', {
    error: await d.getByText('İlk ödəniş gününü seçin.').allInnerTexts(),
    saveDisabled: await d.getByRole('button', { name: 'Əlavə et' }).isDisabled(),
  });
  const now = new Date();
  await d.getByLabel(/^İlk ödəniş günü/).fill(
    new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  );
  show('overflow create', await overflow(page));
  await d.getByRole('button', { name: 'Əlavə et' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('B4-17 weekdays on Həmyəlidən gələnlər', async () => {
  await editOf(page, 'Həmyəlidən gələnlər');
  const d = page.getByRole('dialog', { name: 'Redaktə — işçi kateqoriyası' });
  await d.getByLabel(/^Ödəniş qrafiki/).selectOption({ label: 'Həftə günləri' });
  await d.getByRole('button', { name: 'Bazar ertəsi' }).click();
  await d.getByRole('button', { name: 'Cümə', exact: true }).click();
  await d.getByRole('button', { name: 'Yadda saxla' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
  show('rows', await listTexts(page));
});

await step('B4-14, B4-20 detail and delete Yığım fəhləsi', async () => {
  await openDetail(page, 'Yığım fəhləsi');
  show('detail', await dialogLines(page));
  await page.getByRole('dialog').last().getByRole('button', { name: 'Sil' }).click();
  await wait(page, 900);
  const confirm = page.getByRole('dialog', { name: 'Silinsin?' });
  show('delete dialog', (await confirm.innerText()).split('\n').filter(Boolean));
  await confirm.getByRole('button', { name: 'Sil' }).click();
  await wait(page, 1200);
  show('toasts', await toasts(page));
});

await step('«Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await go(page, '/registry/tasks');
  show('all tasks', await listTexts(page));
  await go(page, '/registry/workers');
  show('all workers', await listTexts(page));
  show('GETs', gets.splice(0).filter((g) => g.includes('farmId=all')));
});

show('writes', bodies);
show('problems', bad);
await browser.close();
