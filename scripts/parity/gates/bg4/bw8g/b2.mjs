// Group BW8g sub-slice BW8g2 (docs/inventory/drafts/bw8g-field-work-attendance.md G2-1 .. G2-18): the plan on the
// backend contract (`POST /v1/work-entries` with `CreateWorkPlanRequestDTO`, 201 `WorkPlanResponseDTO`; the preview
// still called, `pending` BR-08), measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: a
// day plan, one and two varieties with rows, a piece plan (0,30 ₼ per tree, 0,035 ₼ per row), the N2 «over» refusal,
// the day-over box and its reason, a machine plan on two lines, a double click; the journal and the detail of the new
// lines (the readers of the same data); the Operator's and the Menecer's plan; the read-only roles and «Bütün bağlar»
// without «Yeni iş qeydi». Prints every plan / preview call with its body keys (top level and each line), every /v1
// answer >= 400, every console error, the toasts and texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8g2-app.mjs [width] > scripts/parity/s3-bw/out/bw8g2-app-<width>.txt
import { chromium, openApp } from '../../../proto.mjs';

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
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1500);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[aria-live=polite] [role=alert], [aria-live=polite] [role=status]')].map((t) =>
      t.innerText.replace(/\s+/g, ' ').trim(),
    ),
  );

/** Logs the plan and preview calls with their body keys, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/work-entries/.test(url.pathname)) return;
    const method = r.method();
    if (method === 'GET') {
      log.calls.push(`GET ${url.pathname.replace(/\/we-[^/]+/, '/{id}')}`);
      return;
    }
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        const entryKeys = (json.entries ?? []).map((entry) => Object.keys(entry).toSorted().join(','));
        body = ` body {${Object.keys(json).toSorted().join(',')}} entries [${entryKeys.join(' | ')}]`;
        if (url.pathname === '/v1/work-entries') {
          const shown = {
            payMode: json.payMode,
            pieceRates: json.pieceRates,
            workers: json.workers,
            staffIds: json.staffIds,
            dayOverReason: json.dayOverReason,
            entries: json.entries,
          };
          body += ` ${JSON.stringify(shown)}`;
        }
      }
    } catch {}
    log.calls.push(`${method} ${url.pathname}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 260);
      } catch {}
      log.bad.push(`${r.status()} ${r.request().method()} ${url.replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  p.on('console', (m) => {
    if (m.type() === 'error') log.bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  return log;
}
const flush = (log, tag) => {
  show(`${tag} calls`, log.calls.filter((call, index, all) => all.indexOf(call) === index));
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};

const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
const openDrawer = async () => {
  await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
  await drawer().waitFor();
  await wait(page, 1500);
};
/** A search picker of the drawer: focus, then the option by name or by index. */
const pick = async (label, option, nth = -1) => {
  const box = drawer().getByRole('combobox', { name: label, exact: true }).nth(nth);
  await box.click();
  await wait(page, 300);
  const list = box.locator('xpath=..');
  if (typeof option === 'number') await list.getByRole('option').nth(option).click();
  else await list.getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const save = async () => {
  await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 2200);
  show('toasts', await toasts(page));
  show('drawer open', await drawer().isVisible().catch(() => false));
};
/** A day-over refusal (the day's heads pass who came): the reason, then the save again. */
const saveThroughDayOver = async () => {
  await save();
  const reason = drawer().getByRole('textbox', {
    name: 'Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *',
  });
  if (await reason.isVisible().catch(() => false)) {
    await reason.fill('iki növbə işlədi');
    await save();
  }
};
const closeDrawer = async () => {
  if (await drawer().isVisible().catch(() => false)) {
    await drawer().getByRole('button', { name: 'Ləğv et', exact: true }).click();
    await wait(page, 600);
  }
};
const footer = () => drawer().getByText(/(Günəmuzd haqqı|İş haqqı \(fakt × qiymət\)) ·/).innerText();
const docNos = () =>
  page.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => /Sİ-\d+/.exec(row.querySelector('td')?.innerText ?? '')?.[0] ?? ''),
  );
const rowText = (docNo) =>
  page
    .locator('tbody tr', { hasText: docNo })
    .first()
    .innerText()
    .then((text) => text.replace(/\s+/g, ' ').trim());
const openDetail = async (docNo) => {
  await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1200);
  const text = lines(await page.getByRole('dialog').innerText());
  show(`${docNo} overflow`, await overflow(page));
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla', exact: true }).first().click();
  await wait(page, 500);
  return text;
};
const clearFilters = async () => {
  const clear = page.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await wait(page, 1200);
};
const TASK = 'iş növü seçin';
const PARCEL = 'kvartal seçin';

console.log(`== width ${width} ==`);
page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
let log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
flush(log, 'open');

await step('G2-1 / G2-6 / G2-9 a day plan: Budama, 4 of the first category', async () => {
  await openDrawer();
  show('footer', await footer());
  show('drawer overflow', await overflow(page));
  await pick(TASK, 'Budama');
  // G2-8: the task list without the legacy fertigation, no tick on a water line.
  const box = drawer().getByRole('combobox', { name: TASK, exact: true }).first();
  await box.click();
  await wait(page, 300);
  show('task options', await box.locator('xpath=..').getByRole('option').allInnerTexts());
  await page.keyboard.press('Escape');
  await wait(page, 300);
  await drawer().getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('Tam sahə');
  await save();
});
flush(log, 'G2-1');

await step('G2-8 a water line: no fertigation tick', async () => {
  await openDrawer();
  await pick(TASK, 'Suvarma');
  show('checkboxes', await drawer().getByRole('checkbox').count());
  await pick(TASK, 'Fertiqasiya');
  show('checkboxes after Fertiqasiya', await drawer().getByRole('checkbox').count());
  await save();
});
flush(log, 'G2-8');

await step('G2-2 / G2-3 two varieties, then one variety with rows 5-12', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer().getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
  await drawer().getByRole('button', { name: /^Golden/ }).click();
  await drawer().getByRole('button', { name: /^Fuji/ }).click();
  await drawer().getByRole('button', { name: 'Bağla', exact: true }).last().click();
  show('multi-variety note', await drawer().getByText(/sort/i).allInnerTexts());
  await save();
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer().getByRole('button', { name: 'Sort: Bütün sortlar' }).click();
  await drawer().getByRole('button', { name: /^Golden/ }).click();
  await drawer().getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await drawer().getByRole('textbox', { name: /^cərgə/ }).fill('5-12');
  await save();
});
flush(log, 'G2-2');

await step('G2-4 a piece plan: Budama 0,30 ₼ per tree, Ot biçini 0,035 ₼ per row', async () => {
  await openDrawer();
  await drawer().getByRole('button', { name: 'İşə görə', exact: true }).click();
  await pick(TASK, 'Budama');
  await drawer().getByRole('button', { name: 'Kvartal əlavə et' }).click();
  await pick(PARCEL, 1);
  await pick(TASK, 'Ot biçini');
  await drawer().getByRole('textbox', { name: 'Budama — qiymət' }).fill('0,30');
  await drawer().getByRole('combobox', { name: 'Budama — ödəniş vahidi' }).selectOption('TREE');
  await drawer().getByRole('textbox', { name: 'Ot biçini — qiymət' }).fill('0,035');
  show('footer', await footer());
  show('drawer overflow', await overflow(page));
  await save();
});
flush(log, 'G2-4');

await step('G2-4 the remembered 0,035 ₼ prefills with four decimals', async () => {
  await openDrawer();
  await drawer().getByRole('button', { name: 'İşə görə', exact: true }).click();
  await pick(TASK, 'Ot biçini');
  show('Ot biçini rate', await drawer().getByRole('textbox', { name: 'Ot biçini — qiymət' }).inputValue());
  await closeDrawer();
});
flush(log, 'G2-4 prefill');

await step('G2-11 more heads than came: the N2 «over» text', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer().getByLabel('Nəfər sayı').first().fill('40');
  await wait(page, 800);
  await save();
  await closeDrawer();
});
flush(log, 'G2-11');

await step('G2-12 the day-over box and its reason', async () => {
  await openDrawer();
  await pick(TASK, 'Ot biçini');
  // As many as came (20): with the day's other plans the day passes who came.
  await drawer().getByLabel('Nəfər sayı').first().fill('20');
  await wait(page, 1200);
  const title = drawer().getByText('Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *');
  show('box before save', await title.isVisible().catch(() => false));
  await save();
  const reason = drawer().getByRole('textbox', { name: 'Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *' });
  if (await reason.isVisible().catch(() => false)) {
    show('box text', lines(await reason.locator('xpath=..').innerText()).slice(0, 4));
    await reason.fill('abc');
    await save();
    show('reason error', await drawer().getByText(/simvol olmalıdır/).allInnerTexts());
    await reason.fill('günorta keçdi');
    await save();
  }
  await closeDrawer();
});
flush(log, 'G2-12');

await step('G2-17 a machine plan on two lines', async () => {
  await openDrawer();
  await drawer().getByLabel(/Texnika \(özügedən\)/).selectOption('mc-f1-mtz82');
  await wait(page, 600);
  await drawer().getByLabel(/^Aqreqat/).selectOption('mc-f1-sprayer');
  await wait(page, 600);
  show('driver', await drawer().getByLabel(/^Sürücü/).inputValue());
  await pick(TASK, 'Ot biçini');
  await drawer().getByRole('button', { name: 'Kvartal əlavə et' }).click();
  await pick(PARCEL, 1);
  await pick(TASK, 'Ot biçini');
  show('busy', await drawer().getByText(/bitməmiş işdədir/).allInnerTexts());
  await saveThroughDayOver();
});
flush(log, 'G2-17');

await step('G2-18 a double click saves once', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer()
    .getByRole('textbox', { name: 'Günün adam-günü davamiyyətdən çoxdur — səbəb yazın *' })
    .fill('iki növbə işlədi')
    .catch(() => {});
  await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).dblclick();
  await wait(page, 2200);
  show('toasts', await toasts(page));
  show('drawer open', await drawer().isVisible().catch(() => false));
});
flush(log, 'G2-18');

await step('readers: the journal and the detail of the new lines', async () => {
  await clearFilters();
  const rows = await docNos();
  show('rows', rows.slice(0, 10));
  for (const docNo of rows.slice(0, 3)) show(`row ${docNo}`, await rowText(docNo));
  show(`detail ${rows[0]}`, await openDetail(rows[0]));
  show('overflow', await overflow(page));
});
flush(log, 'readers');

await step('«Bütün bağlar»: no «Yeni iş qeydi»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  show('plan buttons', await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).count());
  await pickFarm(page, 'Quba Bağı');
});
flush(log, 'all farms');
await page.close();

for (const email of ['operator@shoomla.az', 'menecer@shoomla.az']) {
  await step(`G2-5 plan by ${email}`, async () => {
    page = await openApp(browser, '/field-work', width, 900, email);
    log = watch(page);
    await wait(page, 1500);
    if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
    await openDrawer();
    show('İşə görə disabled', await drawer().getByRole('button', { name: 'İşə görə', exact: true }).isDisabled());
    show('rate inputs', await drawer().getByLabel('Günlük qiymət').count().catch(() => 'n/a'));
    show('footer', await footer());
    await pick(TASK, 'Budama');
    await save();
    await clearFilters();
    show('rows', (await docNos()).slice(0, 4));
    flush(log, email);
    await page.close();
  });
}

for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az']) {
  await step(`role ${email}`, async () => {
    page = await openApp(browser, '/field-work', width, 900, email);
    log = watch(page);
    await wait(page, 1500);
    if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
    show('path', new URL(page.url()).pathname);
    show('plan buttons', await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).count());
    flush(log, email);
    await page.close();
  });
}

await browser.close();
