// Gate FF round 2: re-check of the round 1 fixes G-1 .. G-4, G-6 and the controls that read the changed helpers, live on
// the app (http://localhost:5173, MSW mock), each step in a fresh context. Nothing here edits a repo file.
// Usage: node scripts/parity/gates/ff/r2/ff-r2.mjs [width] [step regex]
import { dialog, go, open, overflow, pickFarm, show, toastAfter, wait } from '../../bg5/lib.mjs';
import { launch } from '../../bg5/lock.mjs';
import { WRAP, clearLog, logOf, setStubs } from '../wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  if (only && !only.test(tag)) return;
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const page = async (email) => (await open(browser, { email, width, init: WRAP })).page;
const english = async (p) => {
  await p.evaluate(() =>
    localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: 'en' }, version: 1 })),
  );
  await p.reload();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
};
// Each Ziyan row = the nearest ancestor of its «… — ətraflı» button holding exactly one such button.
const ziyanRows = (p, n = 6) =>
  p.evaluate((max) =>
    [...document.querySelectorAll('button[aria-label$="— ətraflı"]')]
      .filter((b) => b.offsetParent !== null)
      .map((b) => {
        let e = b;
        while (e.parentElement && e.parentElement.querySelectorAll('button[aria-label$="— ətraflı"]').length === 1)
          e = e.parentElement;
        return {
          text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 140),
          buttons: [...e.querySelectorAll('button')].map((x) => x.getAttribute('aria-label') ?? x.innerText.trim()),
        };
      })
      .slice(0, max),
  n);
const closeLot = async (p, docNo) => {
  await go(p, '/finance?tab=storage-lots');
  await p.getByRole('button', { name: new RegExp(docNo) }).first().click();
  await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).first().click();
  await dialog(p).getByRole('button', { name: 'Yekunlaşdır' }).last().click();
  await wait(p, 1200);
  await p.keyboard.press('Escape');
  await wait(p, 300);
};

try {
  // G-1: the LT-001 remainder row: «HH:MM», the × with the prototype title, the cancel (reason 200), the row gone; a
  // record by hand keeps its ×; the reopen of the lot after the cancel still answers.
  await step('G-1', async () => {
    const p = await page('sahib@shoomla.az');
    await closeLot(p, 'LT-001');
    await go(p, '/finance?tab=write-offs');
    await p.getByText(/^Lot qalığı — LT-001/).first().waitFor({ timeout: 8000 });
    for (const row of await ziyanRows(p)) show('G-1 row', row);
    const object = p.getByText(/^Lot qalığı — LT-001/).first();
    const row = object.locator('xpath=../..');
    show('G-1 row text', clean(await row.innerText()).slice(0, 170));
    show('G-1 HH:MM in row', /\b\d{2}:\d{2}\b/.test(await row.innerText()));
    const x = row.getByRole('button', { name: /^Lot qalığı — LT-001 .* — sil$/ });
    show('G-1 × count', await x.count());
    show('G-1 × title', await x.getAttribute('title'));
    const xBox = await x.boundingBox();
    show('G-1 × box', xBox && { w: Math.round(xBox.width), h: Math.round(xBox.height) });
    // The detail of the row: its «Mənbə» line.
    await row.getByRole('button', { name: /— ətraflı$/ }).first().click();
    show('G-1 detail', clean(await dialog(p).innerText()).slice(0, 260));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await x.click();
    const d = dialog(p);
    show('G-1 dialog', clean(await d.innerText()).slice(0, 220));
    await d.getByRole('textbox').fill('a'.repeat(250));
    show('G-1 reason maxlength / length after 250', [
      await d.getByRole('textbox').getAttribute('maxlength'),
      (await d.getByRole('textbox').inputValue()).length,
    ]);
    await d.getByRole('textbox').fill('ab');
    show('G-1 «Sil» disabled with 2 chars', await d.getByRole('button', { name: 'Sil' }).last().isDisabled());
    await d.getByRole('textbox').fill('səhv bağlanıb');
    await clearLog(p);
    await d.getByRole('button', { name: 'Sil' }).last().click();
    show('G-1 toast', await toastAfter(p));
    await wait(p, 800);
    show('G-1 cancel calls', await logOf(p, 'POST /v1/finance/damage-entries/'));
    show('G-1 row left', await p.getByText(/^Lot qalığı — LT-001/).count());
    show('G-1 overflow', await overflow(p));
    // The lot reopen after its remainder row was cancelled.
    await go(p, '/finance?tab=storage-lots');
    await p.getByRole('button', { name: /LT-001/ }).first().click();
    await wait(p, 600);
    const reopen = dialog(p).getByRole('button', { name: /Yenidən aç/ }).first();
    show('G-1 reopen button', await reopen.count());
    await reopen.click();
    await wait(p, 400);
    await dialog(p).getByRole('textbox').last().fill('yenidən baxılır');
    await clearLog(p);
    await dialog(p).getByRole('button', { name: 'Yenidən aç' }).last().click();
    await wait(p, 1500);
    show('G-1 reopen toasts', await toastAfter(p));
    show('G-1 reopen calls', await logOf(p, '/reopen'));
    await p.context().close();
  });

  // G-1 reader: the Operator's Ziyan journal (no cancel right): no × on any row.
  for (const who of ['operator', 'muhasib', 'aqronom']) {
    await step(`G-1 ${who}`, async () => {
      const p = await page(`${who}@shoomla.az`);
      await go(p, '/finance?tab=write-offs');
      await wait(p, 800);
      show(`G-1 ${who} × buttons`, await p.getByRole('button', { name: / — sil$/ }).count());
      show(`G-1 ${who} rows`, (await ziyanRows(p, 3)).map((r) => r.buttons));
      await p.context().close();
    });
  }

  // G-2: the loss void reason stops at 200; a 200-character reason goes through.
  await step('G-2', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/orchards/f1k1?row=61');
    const card = p.getByTestId('row-card');
    await card.waitFor();
    await card.getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
    const d = dialog(p);
    const field = d.getByRole('textbox');
    await field.fill('x'.repeat(255));
    show('G-2 maxlength / length after 255', [await field.getAttribute('maxlength'), (await field.inputValue()).length]);
    await clearLog(p);
    await d.getByRole('button', { name: 'Ləğv et' }).click();
    show('G-2 toast', await toastAfter(p));
    await wait(p, 600);
    show('G-2 DELETE', (await logOf(p, 'DELETE /v1/plantings/')).map((c) => c.slice(0, 100)));
    show('G-2 dialog open after', (await dialog(p).count()) > 0);
    show('G-2 overflow', await overflow(p));
    await p.context().close();
  });

  // G-3: the sale void refusals: tara moved (az, en), shipment closed, a STOCK_INSUFFICIENT without a field, a stale void.
  const refusal = async (tag, body, lang = 'az') => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [{ method: 'POST', re: '/v1/finance/events/[^/]+/cancel', status: 409, body }]);
    if (lang === 'en') await english(p);
    await go(p, '/finance?tab=income');
    await p.waitForLoadState('networkidle');
    await wait(p, 800);
    const first = p.getByRole('button', { name: lang === 'en' ? /^GS-\d+ — void$/i : /^GS-\d+ — ləğv et$/ }).first();
    show(`${tag} void button`, await first.getAttribute('aria-label'));
    await first.click();
    const d = dialog(p);
    await d.getByRole('textbox').first().fill(lang === 'en' ? 'wrong sale' : 'səhv satış');
    await d.getByRole('button', { name: lang === 'en' ? /Void|Confirm/ : /Ləğv et|Təsdiq/ }).last().click();
    show(`${tag} toast`, await toastAfter(p));
    await wait(p, 400);
    show(`${tag} dialog open after`, (await dialog(p).count()) > 0);
    show(`${tag} overflow`, await overflow(p));
    await setStubs(p, []);
    await p.context().close();
  };
  const err = (code, details, rule) => ({
    error: { code, message: 'stub', requestId: 'stub', ...(rule ? { rule } : {}), details },
  });
  await step('G-3 tara', () => refusal('G-3 tara', err('STOCK_INSUFFICIENT', { field: 'taraLines' })));
  await step('G-3 tara en', () => refusal('G-3 tara en', err('STOCK_INSUFFICIENT', { field: 'taraLines' }), 'en'));
  await step('G-3 shipment', () =>
    refusal('G-3 shipment', err('STALE_UPDATE', {}, '3.8.5-shipment')),
  );
  await step('G-3 no field', () => refusal('G-3 no field', err('STOCK_INSUFFICIENT', {})));
  await step('G-3 stale', () => refusal('G-3 stale', err('STALE_UPDATE', {})));

  // G-4: the user PATCH carries `employeeId` only when the person changed: untouched, another person, unlinked.
  await step('G-4', async () => {
    const p = await page('sahib@shoomla.az');
    await go(p, '/registry/users');
    await p.waitForLoadState('networkidle');
    const edit = async (pick) => {
      const row = p.locator('tr:visible, li:visible', { hasText: 'Elşən Quliyev' }).first();
      await row.getByRole('button', { name: /Redaktə/ }).first().click();
      const d = dialog(p);
      await wait(p, 800);
      const before = await d.getByLabel(/^İşçi/).inputValue();
      if (pick !== null) await d.getByLabel(/^İşçi/).selectOption(pick);
      await clearLog(p);
      await d.getByRole('button', { name: /Yadda saxla/ }).click();
      await wait(p, 1200);
      const toast = await toastAfter(p);
      const patch = (await logOf(p, 'PATCH /v1/users/')).map((c) => {
        const body = JSON.parse(c.slice(c.indexOf('{')));
        return { hasKey: 'employeeId' in body, employeeId: body.employeeId };
      });
      if (await dialog(p).count()) await p.keyboard.press('Escape');
      await wait(p, 600);
      return { before, patch, toast };
    };
    show('G-4 untouched', await edit(null));
    show('G-4 another person', await edit('emp-f1-2'));
    show('G-4 back untouched', await edit(null));
    show('G-4 unlinked', await edit(''));
    show('G-4 untouched unlinked', await edit(null));
    show('G-4 overflow', await overflow(p));
    await p.context().close();
  });

  // G-6: «Bütün bağlar», Golden plantings stored «Conference» (key CONFERENCE): the label and its search, az and en.
  await step('G-6', async () => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [
      {
        method: 'GET',
        re: '/v1/plantings\\?',
        patch: `(json.data ?? []).forEach((r) => { if (r.varietyId === 'var-f1-golden') { r.varietyName = 'Conference'; r.varietySystemKey = 'CONFERENCE'; } }); return json;`,
      },
    ]);
    // The farm scope is persisted (`shoomla.farm-scope`): picked once in az, kept over the language reload.
    await go(p, '/plantings');
    await pickFarm(p, 'Bütün bağlar');
    for (const lang of ['az', 'en']) {
      if (lang === 'en') await english(p);
      await go(p, '/plantings');
      await wait(p, 900);
      const search = p.getByRole('textbox').first();
      const hits = async (q) => {
        await search.fill(q);
        await wait(p, 700);
        const groups = await p.getByRole('heading', { level: 3 }).allInnerTexts();
        return {
          groups,
          Konfrans: await p.getByText(/Konfrans/).count(),
          Conference: await p.getByText(/Conference/).count(),
        };
      };
      show(`G-6 ${lang} empty search`, await hits(''));
      show(`G-6 ${lang} «Konfrans»`, await hits('Konfrans'));
      show(`G-6 ${lang} «Conference»`, await hits('Conference'));
      show(`G-6 ${lang} overflow`, await overflow(p));
    }
    await setStubs(p, []);
    await p.context().close();
  });

  // 57cfc2af: the kvartal panel tabs, the four planting dialogs, the field-work journal and the land list read the
  // patched f1k1 plantings («Conference», key CONFERENCE); a user sort stays as written.
  await step('names', async () => {
    const p = await page('sahib@shoomla.az');
    await setStubs(p, [
      {
        method: 'GET',
        re: '/v1/plantings\\?',
        patch: `(json.data ?? []).forEach((r, i) => { if (r.parcelId === 'f1k1') { if (i % 2) { r.varietyName = 'Mənim sortum'; r.varietySystemKey = null; } else { r.varietyName = 'Conference'; r.varietySystemKey = 'CONFERENCE'; } } }); return json;`,
      },
    ]);
    const count = (text) => ({
      Conference: (text.match(/Conference/g) ?? []).length,
      Konfrans: (text.match(/Konfrans/g) ?? []).length,
      user: (text.match(/Mənim sortum/g) ?? []).length,
    });
    const panel = () => p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    for (const tab of ['varieties', 'rowMap', 'history']) {
      await go(p, `/plantings?parcel=f1k1&tab=${tab}`);
      await panel().waitFor({ timeout: 8000 });
      await wait(p, 1000);
      show(`names panel ${tab}`, count(await panel().innerText()));
    }
    await go(p, '/plantings?parcel=f1k1&tab=varieties');
    await panel().waitFor();
    await wait(p, 900);
    await panel().locator('button[aria-expanded]').first().click();
    await panel().getByRole('button', { name: 'İtki / köçür' }).first().click();
    show('names loss dialog', count(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await panel().getByRole('button', { name: 'Sil', exact: true }).first().click();
    show('names delete dialog', count(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await go(p, '/plantings?parcel=f1k1&tab=history');
    await panel().waitFor();
    await wait(p, 900);
    await panel().getByRole('button', { name: 'Yenidən əkin' }).first().click();
    show('names replant dialog', count(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await panel().getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ }).first().click();
    show('names void dialog', count(await dialog(p).innerText()));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('names panel overflow', await overflow(p));
    await go(p, '/plantings');
    await wait(p, 900);
    show('names plantings list f1k1', clean(await p.locator('li:visible', { hasText: '1-ci kvartal' }).first().innerText()).slice(0, 120));
    await go(p, '/field-work');
    await wait(p, 1200);
    show('names field-work page', count(await p.locator('main').innerText()));
    await go(p, '/land');
    await wait(p, 1200);
    show('names land page', count(await p.locator('main').innerText()));
    show('names land overflow', await overflow(p));
    await setStubs(p, []);
    await p.context().close();
  });
} finally {
  await browser.close();
}
