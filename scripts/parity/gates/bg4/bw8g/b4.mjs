// Group BW8g sub-slice BW8g4 (docs/inventory/drafts/bw8g-field-work-attendance.md G4-1 .. G4-16): the PHI mark by
// `POST …/phi-resolution` and its undo by `POST …/phi-reopen {farmId}`, the water fact (`PUT …/water`, `pending`), the
// cancel, the paged machinery options with `GET /v1/machine-types`, the paged fuel tanks, the journal import
// (`pending`) and the roles. Measured on http://localhost:5173 (dev server: npx vite). The Sahib on Quba Bağı: the PHI
// lot of Sİ-027 (a short reason, then «analiz №12», then «Geri al»), a refresh, the water fact of Sİ-018, the plan
// drawer's machines, the fuel tank of Sİ-011's completion, an irrigation completion (Sİ-016) with its water, the
// cancel of Sİ-011, the import dry run, the Ziyan machine picker (finance reads the same options). Then the Menecer
// (PHI mark), the Operator (cancel, no PHI / water control), the Viewer and the Aqronom (read only). After every write
// and every refresh it prints the /v1 answers >= 400 and the console errors, the work-entry / options calls (method,
// path, query keys, body keys), the texts read, overflow.
// Usage: node scripts/parity/s3-bw/bw8g4-app.mjs [width] > scripts/parity/s3-bw/out/bw8g4-app-<width>.txt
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

const WATCHED = /^\/v1\/(work-entries|machines\/options|machine-types|fuel-tanks\/options|lakes\/options|imports\/work-entries)/;
/** Logs the watched calls (with body keys), /v1 answers >= 400 and console errors of a page. */
function watch(p) {
  const log = { bad: [], calls: [], bodies: [] };
  p.on('request', (r) => {
    const url = new URL(r.url());
    if (!WATCHED.test(url.pathname)) return;
    const method = r.method();
    const query = [...url.searchParams.keys()].join('&');
    let body = '';
    try {
      const json = r.postDataJSON();
      if (json) {
        body = ` body {${Object.keys(json).toSorted().join(',')}}`;
        if (method !== 'GET' && !/preview$/.test(url.pathname) && !url.pathname.startsWith('/v1/imports')) {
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

/** The journal row (1280: a table row; 390: the line's card). */
const rowText = (docNo) =>
  page
    .locator('tbody tr, main li', { hasText: docNo })
    .first()
    .innerText()
    .then((text) => text.replace(/\s+/g, ' ').trim());
const openDetail = async (docNo) => {
  await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await wait(page, 1200);
  return box;
};
const closeDialog = async () => {
  await page.getByRole('dialog').getByRole('button', { name: 'Bağla', exact: true }).first().click();
  await wait(page, 600);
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
const wageStep = async (box) => {
  await box.getByRole('button', { name: /^Veriləcək/ }).click();
  await pick(box, 'Tapşırıq verən', 'Elşən Quliyev');
};
const phiBlock = async (box) =>
  lines(await box.innerText()).filter((l) => /PHI|HƏLL|preparat|vurulub|satışda/.test(l));
const openJournal = async (email) => {
  page = await openApp(browser, '/field-work', width, 900, email);
  const log = watch(page);
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await clearFilters();
  return log;
};
/** A refresh of the page (the mock database reseeds) and the journal again. */
const refresh = async (log, tag) => {
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await clearFilters();
  flush(log, `${tag} refresh`);
};

console.log(`== width ${width} ==`);
let log = await openJournal('sahib@shoomla.az');
await pickFarm(page, 'Quba Bağı');
await clearFilters();
flush(log, 'open');

await step('G4-1 / G4-2 / G4-3 Sİ-027 PHI: short reason, mark, undo', async () => {
  const box = await openDetail('Sİ-027');
  show('PHI block before', await phiBlock(box));
  await box.getByRole('button', { name: 'Partiya həll edildi' }).click();
  await box.getByLabel('Həll səbəbi').fill('abc');
  await box.getByRole('button', { name: 'Təsdiq et' }).click();
  await wait(page, 600);
  show('short reason alert', await box.getByRole('alert').allInnerTexts());
  flush(log, 'G4-2 short');
  await box.getByLabel('Həll səbəbi').fill('analiz №12');
  await box.getByRole('button', { name: 'Təsdiq et' }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('PHI block marked', await phiBlock(box));
  show('overflow detail', await overflow(page));
  flush(log, 'G4-1 mark');
  await box.getByRole('button', { name: 'Geri al' }).click();
  const ask = page.getByRole('dialog', { name: /PHI həlli geri alınsın/ });
  await ask.getByRole('button', { name: 'Geri al' }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('PHI block reopened', await phiBlock(page.getByRole('dialog').first()));
  flush(log, 'G4-3 reopen');
  await closeDialog();
  show('Sİ-027 row', await rowText('Sİ-027'));
});
await refresh(log, 'after PHI');

await step('G4-7 Sİ-018 water fact from the detail: Göl №1, 3 saat', async () => {
  const box = await openDetail('Sİ-018');
  show('water before', lines(await box.innerText()).filter((l) => /Su /.test(l)));
  await box.getByRole('button', { name: 'Su faktını yaz' }).click();
  await wait(page, 1200);
  show('lake options', await box.getByRole('combobox', { name: 'Göl' }).locator('option').allInnerTexts());
  await box.getByLabel(/^Neçə saat/).fill('3');
  await box.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('water after', lines(await box.innerText()).filter((l) => /Su: |Su yazılmayıb/.test(l)));
  await closeDialog();
  show('Sİ-018 row', await rowText('Sİ-018'));
});
flush(log, 'G4-7');

await step('G4-10 the plan drawer machines', async () => {
  await page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
  const drawer = page.getByRole('dialog');
  await drawer.waitFor();
  await wait(page, 1500);
  const machine = drawer.getByLabel(/^Texnika \(özügedən\)/);
  show('machine options', await machine.locator('option').allInnerTexts());
  show('implement options', await drawer.getByLabel(/^Aqreqat/).locator('option').allInnerTexts().catch(() => 'absent'));
  await machine.selectOption('mc-f1-mtz82');
  await wait(page, 600);
  show('driver after machine', await drawer.getByLabel(/^Sürücü/).inputValue());
  show('overflow plan', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 800);
});
flush(log, 'G4-10');

await step('G4-11 Sİ-011 «Tamamla»: the fuel tank balance', async () => {
  const box = await openComplete('Sİ-011');
  show('fuel lines', lines(await box.innerText()).filter((l) => /çən|qalıq/.test(l)).slice(0, 4));
  await page.keyboard.press('Escape');
  await wait(page, 800);
});
flush(log, 'G4-11');

await step('G3-18 / Q584 Sİ-016 irrigation: completion then water', async () => {
  const box = await openComplete('Sİ-016');
  show('lake select', await box.getByRole('combobox', { name: 'Göl' }).locator('option').allInnerTexts());
  await box.getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await box.getByLabel(/^Neçə saat/).fill('4');
  await wageStep(box);
  await box.getByRole('button', { name: 'İşi tamamla', exact: true }).click();
  await wait(page, 2500);
  show('toasts', await toasts(page));
  show('Sİ-016 row', await rowText('Sİ-016'));
});
flush(log, 'irrigation');

await step('G4-8 cancel Sİ-011 «səhv plan»', async () => {
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await box.getByLabel(/Ləğv səbəbi/).fill('səhv plan');
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('Sİ-011 row', await rowText('Sİ-011'));
});
flush(log, 'G4-8');
await refresh(log, 'after writes');

await step('G4-12 import dry run', async () => {
  await page.getByRole('button', { name: 'İmport', exact: true }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await box.getByRole('textbox').fill('Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n20.08.2026;Budama');
  await wait(page, 2000);
  show('import preview', lines(await box.innerText()).filter((l) => /yeni|xəta|YENİ|XƏTA/.test(l)).slice(0, 4));
  await page.keyboard.press('Escape');
  await wait(page, 800);
});
flush(log, 'G4-12');

await step('finance Ziyan: the machine picker reads the same options', async () => {
  await go(page, '/finance?tab=write-offs');
  await wait(page, 1500);
  await page.getByRole('button', { name: 'Yeni', exact: true }).first().click();
  const box = page.getByRole('dialog', { name: 'Ziyan qeydi' });
  await box.waitFor();
  await box.getByRole('combobox', { name: 'Kateqoriya' }).selectOption('MACHINERY');
  await wait(page, 1200);
  show('Ziyan machine options', await box.getByRole('combobox', { name: /Texnika/ }).first().locator('option').allInnerTexts());
  show('overflow finance', await overflow(page));
  await page.keyboard.press('Escape');
  await wait(page, 600);
  await go(page, '/field-work');
});
flush(log, 'finance');
show('overflow journal', await overflow(page));
await page.context().close();

await step('G4-5 the Menecer marks Sİ-027', async () => {
  log = await openJournal('menecer@shoomla.az');
  const box = await openDetail('Sİ-027');
  await box.getByRole('button', { name: 'Partiya həll edildi' }).click();
  await box.getByLabel('Həll səbəbi').fill('Partiya ayrıca satıldı');
  await box.getByRole('button', { name: 'Təsdiq et' }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('PHI block', await phiBlock(box));
  flush(log, 'manager');
  await page.context().close();
});

await step('G4-9 the Operator cancels Sİ-011; no PHI / water control', async () => {
  log = await openJournal('operator@shoomla.az');
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await box.getByLabel(/Ləğv səbəbi/).fill('səhv plan');
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 1500);
  show('toasts', await toasts(page));
  show('Sİ-011 row', await rowText('Sİ-011'));
  flush(log, 'operator cancel');
  await openDetail('Sİ-027');
  show('operator PHI buttons', await page.getByRole('dialog').getByRole('button', { name: /Partiya həll edildi|Geri al/ }).count());
  await closeDialog();
  const water = await openDetail('Sİ-018');
  show('operator water buttons', await water.getByRole('button', { name: /Su faktını/ }).count());
  await closeDialog();
  flush(log, 'operator');
  await page.context().close();
});

for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
  await step(`G4-13 / G4-14 ${email} reads`, async () => {
    log = await openJournal(email);
    show(`${email} new plan`, await page.getByRole('button', { name: 'Yeni iş qeydi' }).count());
    show(`${email} Tamamla`, await page.getByRole('button', { name: 'Tamamla', exact: true }).count());
    show(`${email} Sİ-010 row`, await rowText('Sİ-010'));
    const box = await openDetail('Sİ-027');
    show(`${email} PHI block`, await phiBlock(box));
    show(`${email} PHI buttons`, await box.getByRole('button', { name: /Partiya həll edildi|Geri al/ }).count());
    await closeDialog();
    show(`${email} overflow`, await overflow(page));
    flush(log, email);
    await page.context().close();
  });
}

await browser.close();
