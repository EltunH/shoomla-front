// Group BW8g sub-slice BW8g3 (docs/inventory/drafts/bw8g-field-work-attendance.md G3-1 .. G3-20): the completion on
// the backend contract (`POST /v1/work-entries/{id}/complete` with `CompleteWorkEntryRequestDTO`: the flat piece keys,
// `reiReason`, no `fertigation` / `water`; the water fact by `PUT …/water` after the 200), «Tamamla» opened on the
// line's detail read by id. Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı completes
// a day-wage line paid at once (Sİ-011), a piece line paid per tree with rows and a hand count (Sİ-015), a harvest
// (Sİ-012), a hand re-entry (Sİ-028), a PHI harvest (Sİ-026), a spray with material (Sİ-014), an irrigation with its
// water (Sİ-016) and the recommendation spray (Sİ-031); the Operator an irrigation (Sİ-029, its first water fact);
// the Menecer the «yığım bitdi» harvest (Sİ-024). After each write the journal row and the line's detail are read
// again; the other readers of the same data: the attendance sheet (October lines), the warehouse balance of the spent
// material, the expense list's wage record. Prints every work-entry call (method, path, query keys, body keys), every
// /v1 answer >= 400, every console error, the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8g3-app.mjs [width] > scripts/parity/s3-bw/out/bw8g3-app-<width>.txt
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

/** Logs the work-entry calls (with body keys), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [], bodies: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!/^\/v1\/work-entries/.test(url.pathname)) return;
    const method = r.method();
    const query = [...url.searchParams.keys()].join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        if (method !== 'GET' && !url.pathname.endsWith('/complete-preview')) {
          log.bodies.push(`${method} ${url.pathname.replace(/\/we-[^/]+/, '/{id}')} ${JSON.stringify(json)}`);
        }
      }
    } catch {}
    log.calls.push(`${method} ${url.pathname.replace(/\/we-[^/]+/, '/{id}')} ?${query}${body}`);
  });
  p.on('response', async (r) => {
    const url = r.url();
    if (url.includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 240);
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
  show(`${tag} write bodies`, log.bodies);
  show(`${tag} bad`, log.bad);
  log.calls.length = 0;
  log.bad.length = 0;
  log.bodies.length = 0;
};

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
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla', exact: true }).first().click();
  await wait(page, 500);
  return text;
};
const clearFilters = async () => {
  const clear = page.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await wait(page, 1200);
};
/** Search picker: focus opens the list, a click on the option picks. */
const pick = async (box, label, option) => {
  const input = box.getByRole('combobox', { name: new RegExp(label) });
  await input.click();
  await box.getByRole('option', { name: option }).first().click();
};
const openComplete = async (docNo) => {
  await page.getByRole('row', { name: new RegExp(docNo) }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await wait(page, 1500);
  return box;
};
/** Every reason field the gates opened gets one text (PHI, re-entry, norm, dose, «yığım bitdi», agronomy). */
const fillReasons = async (box) => {
  const reasons = box.getByPlaceholder(/səbəb/i);
  for (let i = 0; i < (await reasons.count()); i += 1) {
    await reasons.nth(i).fill('yoxlanılıb, səbəb yazıldı', { timeout: 2000 }).catch(() => {});
  }
};
const wageStep = async (box, paid) => {
  await box.getByRole('button', { name: paid ? /^Verildi/ : /^Veriləcək/ }).click();
  await pick(box, 'Tapşırıq verən', 'Elşən Quliyev');
  if (paid) await pick(box, 'Ödəyən', /\(siz\)/);
};
const submit = async (box) => {
  await box.getByRole('button', { name: 'İşi tamamla', exact: true }).click();
  await wait(page, 2500);
  if (await box.isVisible().catch(() => false)) {
    // A gate the backend opened on save (a reason it asks): fill it and send again.
    await fillReasons(box);
    show('gate text before resend', lines(await box.innerText()).filter((l) => /XƏBƏRDARLIĞI|norma|Doza|yığım bitdi|Tövsiyə/.test(l)));
    await box.getByRole('button', { name: 'İşi tamamla', exact: true }).click();
    await wait(page, 2500);
  }
  show('toasts', await toasts(page));
  show('dialog still open', await box.isVisible().catch(() => false));
  if (await box.isVisible().catch(() => false)) {
    show('dialog alerts', await box.getByRole('alert').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 500);
  }
};

console.log(`== width ${width} ==`);
page = await openApp(browser, '/field-work', width, 900, 'sahib@shoomla.az');
let log = watch(page);
await page.reload();
await page.waitForLoadState('networkidle');
await wait(page, 1200);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
await clearFilters();
flush(log, 'open');

// Readers before the writes: the warehouse balance of «Bordo qarışığı» (the first batch a spray takes).
const stockOf = async (name) => {
  await go(page, '/materials');
  await wait(page, 2000);
  const text = lines(await page.locator('main').innerText());
  const at = text.findIndex((line) => line.includes(name));
  await go(page, '/field-work');
  await clearFilters();
  return at < 0 ? 'absent' : text.slice(at, at + 10);
};
await step('readers before: warehouse Bordo', async () => show('Bordo stock before', await stockOf('Bordo qarışığı')));
flush(log, 'readers before');

await step('G3-1 Sİ-011: «Tamamla» reads the detail, PAID with both persons', async () => {
  const box = await openComplete('Sİ-011');
  show('attendee chips', await box.locator('button[aria-pressed]').evaluateAll((items) => items.map((b) => `${b.innerText}=${b.getAttribute('aria-pressed')}`)));
  show('overflow complete', await overflow(page));
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await wageStep(box, true);
  await submit(box);
  show('Sİ-011 row', await rowText('Sİ-011'));
  show('detail Sİ-011', await openDetail('Sİ-011'));
});
flush(log, 'G3-1');

await step('G3-3 Sİ-015 piece per tree: rows 1-30, 140 trees', async () => {
  const box = await openComplete('Sİ-015');
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('30');
  await box.getByLabel(/^Cərgələr/).fill('1-30');
  await box.getByLabel('Ödəniləcək ağac sayı:').fill('140');
  await wait(page, 1200);
  show('piece box', lines(await box.innerText()).filter((l) => /ağac|₼/.test(l)).slice(0, 6));
  await wageStep(box, false);
  await submit(box);
  show('Sİ-015 row', await rowText('Sİ-015'));
  show('detail Sİ-015', (await openDetail('Sİ-015')).filter((l) => /ağac|cərgə|₼|İşə görə/.test(l)));
});
flush(log, 'G3-3');

await step('G3-1 harvest Sİ-012: 100 kq Golden', async () => {
  const box = await openComplete('Sİ-012');
  await box.getByRole('textbox', { name: /kq/ }).first().fill('100');
  await wait(page, 1200);
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-012 row', await rowText('Sİ-012'));
});
flush(log, 'harvest');

await step('G3-8 Sİ-028 hand re-entry: the gate, `reiReason`', async () => {
  const box = await openComplete('Sİ-028');
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await wait(page, 1200);
  show('rei gate', lines(await box.innerText()).filter((l) => /XƏBƏRDARLIĞI/.test(l)));
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-028 row', await rowText('Sİ-028'));
});
flush(log, 'G3-8');

await step('G3-9 Sİ-026 PHI harvest: the gate, `phiReason`', async () => {
  const box = await openComplete('Sİ-026');
  await box.getByRole('textbox', { name: /kq/ }).first().fill('700');
  await wait(page, 1200);
  show('phi gate', lines(await box.innerText()).filter((l) => /PHI/.test(l)));
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-026 row', await rowText('Sİ-026'));
});
flush(log, 'G3-9');

await step('G3-10 Sİ-014 spray with 1 L of the first batch', async () => {
  const box = await openComplete('Sİ-014');
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await box.getByLabel('Sərf miqdarı').first().fill('1');
  await wait(page, 1500);
  show('dose box', lines(await box.innerText()).filter((l) => /Doza|norma|DOZA/.test(l)).slice(0, 4));
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-014 row', await rowText('Sİ-014'));
});
flush(log, 'G3-10');

await step('G3-18 Sİ-016 irrigation: Göl №1 4 saat, the water by its own write', async () => {
  const box = await openComplete('Sİ-016');
  show('fertigation tick', await box.getByRole('checkbox', { name: /fertiqasiya/i }).count());
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await box.getByLabel(/^Neçə saat/).fill('4');
  await wageStep(box, false);
  await submit(box);
  await wait(page, 1000);
  show('Sİ-016 row', await rowText('Sİ-016'));
  show('detail Sİ-016', (await openDetail('Sİ-016')).filter((l) => /Su|Göl/.test(l)));
});
flush(log, 'G3-18');

await step('G3-19 Sİ-031 the recommendation spray: the agronomy gate', async () => {
  const box = await openComplete('Sİ-031');
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await box.getByLabel('Sərf miqdarı').first().fill('1');
  await wait(page, 1500);
  show('agronomy gate', lines(await box.innerText()).filter((l) => /Tövsiyə|tövsiyə/.test(l)).slice(0, 3));
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-031 row', await rowText('Sİ-031'));
});
flush(log, 'G3-19');

await step('readers after: warehouse Topaz, the October sheet, the expense list', async () => {
  show('Bordo stock after', await stockOf('Bordo qarışığı'));
  await page.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
  await wait(page, 2000);
  await page.locator('#attendance-month').fill('2026-10');
  await wait(page, 1800);
  show('sheet staff rows', (await page.locator('main').innerText()).split('\n').filter((l) => /Elşən|Rauf|Elnur|Kamran/.test(l)).slice(0, 6));
  show('overflow sheet', await overflow(page));
  await page.getByRole('button', { name: 'Jurnal', exact: true }).click();
  await wait(page, 1000);
  await go(page, '/finance');
  await wait(page, 2000);
  await page.getByRole('button', { name: /^Məsrəf/ }).first().click().catch(() => {});
  await wait(page, 2000);
  const body = lines(await page.locator('main').innerText());
  show('finance wage records', body.filter((l) => /MS-06[2-9]|Sİ-011|Sİ-015/.test(l)).slice(0, 8));
  show('overflow finance', await overflow(page));
  await go(page, '/field-work');
});
flush(log, 'readers after');
show('overflow journal', await overflow(page));
await page.close();

await step('G3-16 / G3-18 the Operator completes Sİ-029 (irrigation) and writes its first water fact', async () => {
  page = await openApp(browser, '/field-work', width, 900, 'operator@shoomla.az');
  log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await clearFilters();
  const box = await openComplete('Sİ-029');
  show('wage block', lines(await box.innerText()).filter((l) => /veriləcək|Veriləcək/.test(l)));
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await box.getByLabel(/^Neçə saat/).fill('3');
  await wait(page, 1200);
  await fillReasons(box);
  await submit(box);
  await wait(page, 1000);
  show('Sİ-029 row', await rowText('Sİ-029'));
  flush(log, 'operator');
  await page.close();
});

await step('G3-11 the Menecer completes Sİ-024 (Fuji, «yığım bitdi»)', async () => {
  page = await openApp(browser, '/field-work', width, 900, 'menecer@shoomla.az');
  log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await clearFilters();
  const box = await openComplete('Sİ-024');
  await box.getByRole('textbox', { name: /kq/ }).first().fill('200');
  await wait(page, 1500);
  show('season gates', lines(await box.innerText()).filter((l) => /yığım bitdi|pəncərə/.test(l)));
  await fillReasons(box);
  await wageStep(box, false);
  await submit(box);
  show('Sİ-024 row', await rowText('Sİ-024'));
  flush(log, 'manager');
  await page.close();
});

await browser.close();
