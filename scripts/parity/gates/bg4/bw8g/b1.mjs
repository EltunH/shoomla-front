// Group BW8g sub-slice BW8g1 (docs/inventory/drafts/bw8g-field-work-attendance.md G1-1 .. G1-20): the journal and the
// work-line reads on the backend contract (`GET /v1/work-entries` without keepPending / parcelIds / phi, `group` WATER /
// CHEMICAL, a second read `status=PENDING` for the default view, the detail read `GET /v1/work-entries/{id}`), measured
// on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the default journal, a kvartal, the status
// chips (PHI, Norma altı, Doza kənarı), the groups, the details of a DAILY split line (Sİ-010), a harvest below the
// norm with a machine (Sİ-007), a spray off the dose (Sİ-019), a PHI harvest (Sİ-027); «Tamamla» and cancel opened
// (their meta line), one completion and one cancel written, then the journal and the detail read again; «Bütün
// bağlar»; the Operator's wage share; the readers of the same data (the attendance sheet's line detail, the season
// close's «İlk qeydi aç»). Prints every journal / detail read (method, path, query keys), the write bodies' keys,
// every /v1 answer >= 400, every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8g1-app.mjs [width] > scripts/parity/s3-bw/out/bw8g1-app-<width>.txt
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
/** Client-side navigation (a reload would reseed the mock database). */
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

/** Logs the work-entry reads and writes, /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/(work-entries|materials\/catalog)/.test(url.pathname)) return;
    const method = r.method();
    const query = [...url.searchParams.entries()]
      .map(([key, value]) => (['farmId', 'from', 'to'].includes(key) ? key : `${key}=${value}`))
      .join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) body = ` body {${Object.keys(json).toSorted().join(',')}}`;
    } catch {}
    log.calls.push(`${method} ${url.pathname.replace(/\/we-[^/]+/, '/{id}')} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 220);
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
  show(`${tag} calls`, [...new Set(log.calls)]);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
};

const selects = () => page.locator('main select');
const docNos = () =>
  page.locator('tbody tr').evaluateAll((rows) =>
    rows.map((row) => row.querySelector('td')?.innerText.replace(/\s+/g, ' ').trim()),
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

console.log(`== width ${width} ==`);
page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
let log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');

await step('G1-1 / G1-2 / G1-3 the default view', async () => {
  show('rows', await docNos());
  show('counter', await page.getByText(/qeyd$/).allInnerTexts());
  show('overflow', await overflow(page));
});
flush(log, 'G1-1');

await step('G1-4 one kvartal', async () => {
  await clearFilters();
  const options = await selects().nth(0).locator('option').allInnerTexts();
  show('kvartal options', options);
  await selects().nth(0).selectOption({ label: options[1] });
  await wait(page, 1200);
  show('rows', await docNos());
  await clearFilters();
});
flush(log, 'G1-4');

await step('G1-5 status chips PHI, Norma altı, Doza kənarı', async () => {
  for (const status of ['PHI', 'BELOW_NORM', 'DOSE_DEVIATION']) {
    await selects().nth(1).selectOption(status);
    await wait(page, 1200);
    show(`rows ${status}`, await docNos());
  }
  show('Sİ-027 row', await rowText('Sİ-027').catch(() => 'absent'));
  await clearFilters();
});
flush(log, 'G1-5');

await step('G1-6 groups', async () => {
  for (const group of ['IRRIGATION', 'SPRAY_FERT']) {
    await selects().nth(2).selectOption(group);
    await wait(page, 1200);
    show(`rows ${group}`, await docNos());
  }
  await clearFilters();
});
flush(log, 'G1-6');

await step('G1-8 / G1-9 / G1-17 the BRİQADA cells', async () => {
  for (const docNo of ['Sİ-010', 'Sİ-008', 'Sİ-007', 'Sİ-019', 'Sİ-027', 'Sİ-018']) {
    show(`row ${docNo}`, await rowText(docNo));
  }
  const tips = await page
    .locator('tbody [title]')
    .evaluateAll((items) => items.map((item) => item.getAttribute('title')).filter((t) => /norma|Doza|PHI/.test(t)));
  show('chip titles', tips.slice(0, 6));
});
flush(log, 'G1-9');

await step('G1-10 .. G1-16 details', async () => {
  for (const docNo of ['Sİ-010', 'Sİ-007', 'Sİ-019', 'Sİ-027']) show(`detail ${docNo}`, await openDetail(docNo));
});
flush(log, 'G1-11');

await step('«Tamamla» and cancel opened: their meta lines', async () => {
  await page.getByRole('row', { name: /Sİ-011/ }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1500);
  show('complete dialog head', lines(await page.getByRole('dialog').innerText()).slice(0, 4));
  show('overflow complete', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 800);
  show('cancel dialog head', lines(await page.getByRole('dialog').innerText()).slice(0, 4));
  await page.keyboard.press('Escape');
  await wait(page, 600);
});
flush(log, 'dialogs');

await step('write: cancel Sİ-011, then the journal and its detail read again', async () => {
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await box.getByRole('textbox').first().fill('səhv plan');
  await box.getByRole('button', { name: /ləğv et/i }).last().click();
  await wait(page, 2000);
  show('cancel toasts', await toasts(page));
  show('Sİ-011 row', await rowText('Sİ-011'));
  show('detail Sİ-011', await openDetail('Sİ-011'));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  show('rows after reload', (await docNos()).slice(0, 6));
});
flush(log, 'write cancel');

await step('G1-20 «Bütün bağlar»', async () => {
  await pickFarm(page, 'Bütün bağlar');
  await clearFilters();
  show('rows', (await docNos()).slice(0, 10));
  show('Sİ-013 row', await rowText('Sİ-013').catch(() => 'absent'));
  show('overflow', await overflow(page));
});
flush(log, 'G1-20');

await step('readers: the attendance sheet opens a line by id', async () => {
  await pickFarm(page, 'Quba Bağı');
  await page.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
  await wait(page, 2000);
  // October holds the seed's lines; a staff row opens the person's month, a line there its detail by id.
  await page.locator('#attendance-month').fill('2026-10');
  await wait(page, 1800);
  await page.getByRole('button', { name: /Elşən Quliyev/ }).first().click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1000);
  const line = page.getByRole('dialog').getByRole('button', { name: /Sİ-\d+/ }).first();
  show('sheet line', (await line.innerText()).replace(/\s+/g, ' '));
  await line.click();
  await wait(page, 1800);
  show('sheet detail', lines(await page.getByRole('dialog').last().innerText()).slice(0, 8));
  show('overflow sheet detail', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await page.keyboard.press('Escape');
  await wait(page, 500);
  await page.getByRole('button', { name: 'Jurnal', exact: true }).click();
  await wait(page, 1000);
});
flush(log, 'readers');
await page.close();

await step('G1-18 the Operator', async () => {
  page = await openApp(browser, '/field-work', width, 900, 'operator@shoomla.az');
  log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await clearFilters();
  show('Sİ-010 row', await rowText('Sİ-010'));
  show('detail Sİ-010', await openDetail('Sİ-010'));
  flush(log, 'G1-18');
  await step('write: the Operator completes Sİ-028 (Budama) with 3 rows, then the journal and its detail read again', async () => {
    await clearFilters();
    await page.getByRole('row', { name: /Sİ-028/ }).getByRole('button', { name: 'Tamamla', exact: true }).click();
    const box = page.getByRole('dialog');
    await box.waitFor();
    await wait(page, 1200);
    await box.getByLabel('Axşam: faktiki kəmiyyət').fill('3');
    await wait(page, 1500);
    // Every reason field the gates open (re-entry after the 21.10 spray on f1k3, a late season): one text.
    const reason = box.getByPlaceholder(/Səbəb/);
    for (let i = 0; i < (await reason.count()); i += 1) {
      await reason.nth(i).fill('qoruyucu geyimlə işlənib', { timeout: 2000 }).catch(() => {});
    }
    show('complete form before submit', lines(await box.innerText()).slice(-14));
    await box.getByRole('button', { name: /^(İşi tamamla|Tamamla)$/ }).last().click();
    await wait(page, 2500);
    show('complete toasts', await toasts(page));
    show('complete dialog still open', await box.isVisible().catch(() => false));
    if (await box.isVisible().catch(() => false)) {
      show('complete dialog text', lines(await box.innerText()).slice(-12));
      await page.keyboard.press('Escape');
    }
    show('Sİ-028 row', await rowText('Sİ-028'));
    show('detail Sİ-028', await openDetail('Sİ-028'));
  });
  flush(log, 'write complete');
  await page.close();
});

for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'menecer@shoomla.az']) {
  await step(`role ${email}`, async () => {
    page = await openApp(browser, '/field-work', width, 900, email);
    log = watch(page);
    await wait(page, 1500);
    if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
    await clearFilters();
    show('path', new URL(page.url()).pathname);
    show('rows', (await docNos()).slice(0, 5));
    show('Sİ-010 row', await rowText('Sİ-010').catch(() => 'absent'));
    show('detail Sİ-007', await openDetail('Sİ-007').catch((e) => String(e).split('\n')[0]));
    flush(log, email);
    await page.close();
  });
}

await browser.close();
