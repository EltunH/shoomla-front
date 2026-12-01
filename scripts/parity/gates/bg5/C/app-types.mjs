// Gate BG5 round 1, checker C: the app «Tara növləri» (B11e T-1 .. T-11, D-1 .. D-3; BW8h4 H4-1 .. H4-15) on
// http://localhost:5173 (MSW mock). Sahib, Quba Bağı: rows, the active toggle (double click, 409, 500), the new form edges
// and save (double click, 500, 422 unique), the opening receipt in the journal, the edit (case-only rename, PATCH keys),
// the delete (used type, reason edges, Escape / outside click, 500, 422 used, double click).
// Usage: node scripts/parity/gates/bg5/C/app-types.mjs [width] > <scratchpad>/app-types-<width>.txt
import { box, dialog, flush, open, overflow, pickFarm, show, toastAfter, toasts, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { err, failInit, release, setFail } from './fail.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, page, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
  }
};
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const writes = (log) => {
  const w = log.writes.filter((x) => /tara|units/.test(x));
  log.writes.length = 0;
  return w;
};
const fail = (status, code, rule) =>
  ({ status, contentType: 'application/json', body: JSON.stringify({ error: { code, rule, message: code, ...(rule === '3.10.5-unique' ? { details: { field: 'name' } } : {}) } }) });

const ID_PATH = '^/v1/tara-types/[^/?]+([?].*)?$';
const failOn = (page, method, path, status, code, rule) =>
  setFail(page, [{ method, path, status, body: err(code, rule, rule === '3.10.5-unique' ? { details: { field: 'name' } } : {}) }]);

const browser = await launch();
try {
  const { page, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/materials', width, init: failInit });
  await pickFarm(page, 'Quba Bağı').catch(() => page.keyboard.press('Escape'));
  await page.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(page, 1500);
  const types = () => page.locator('section', { has: page.getByRole('heading', { name: /^Tara növləri/ }) });
  const row = (name) => types().getByRole('listitem').filter({ has: page.getByRole('button', { name, exact: true }) });
  const journal = () => page.locator('section', { has: page.getByRole('heading', { name: 'Qəbz jurnalı' }) });
  const form = () => dialog(page);
  const field = (name) => form().getByRole('spinbutton', { name });
  const saveState = () => form().getByRole('button', { name: 'Yadda saxla' }).evaluate((b) => `${b.disabled ? 'disabled' : 'enabled'} ${getComputedStyle(b).backgroundColor}`);
  const formLines = async () => (await form().innerText()).split('\n').filter((t) => /artıq var|İnventar|qiymət yazın|1-dən 50|Bu növün|İlkin qalıq yazılmadı/.test(t));

  await step('H4-1 rows', page, async () => {
    show('rows', (await types().getByRole('listitem').allInnerTexts()).map(clean));
    show('row boxes', await types().getByRole('listitem').evaluateAll((li) => li.map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} op ${getComputedStyle(e).opacity}`; })));
    show('overflow', await overflow(page));
    show('reads', [...new Set(log.reqs.filter((r) => /tara-types|units/.test(r)))]);
    flush('rows', log);
  });
  await step('H4-12 toggle', page, async () => {
    const pill = () => row('Köhnə səbət').getByRole('button', { name: /^(Aktiv|Deaktiv)$/ });
    show('toggle before', await pill().innerText());
    await pill().dblclick();
    show('toggle toasts', await toastAfter(page));
    await wait(page, 900);
    show('toggle after', await pill().innerText());
    show('toggle writes', writes(log));
    await failOn(page, 'PATCH', ID_PATH, 409, 'STALE_UPDATE');
    await wait(page, 3500);
    await pill().click();
    await wait(page, 900);
    show('toggle 409 toasts', await toasts(page));
    await failOn(page, 'PATCH', ID_PATH, 500, 'INTERNAL');
    await wait(page, 3500);
    await pill().click();
    await wait(page, 900);
    show('toggle 500 toasts', await toasts(page));
    show('toggle after failures', await pill().innerText());
    await release(page);
    await wait(page, 3500);
    await pill().click();
    await toastAfter(page);
    show('toggle restore', await pill().innerText());
    log.writes.length = 0;
    flush('toggle', log);
    await wait(page, 3500);
  });
  await step('T-1 .. T-10 new form edges', page, async () => {
    await page.getByRole('button', { name: 'Tara növü', exact: true }).click();
    await form().getByRole('textbox', { name: /^Ad/ }).waitFor();
    await wait(page, 600);
    show('T-1 form', { box: await box(form()), text: (await form().innerText()).split('\n').filter(Boolean) });
    show('T-5 units', await form().getByRole('combobox', { name: /^Vahid/ }).locator('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 200);
    show('T Escape open', await form().count());
    await page.mouse.click(5, 450);
    await wait(page, 200);
    show('T outside open', await form().count());
    for (const n of ['', '   ', 'a', ' a ', 'ab', 'Bim', 'BİM', 'bim', 'Bım', 'plastik yesik', 'Köhnə səbət', 'Anker qutusu']) {
      await form().getByRole('textbox', { name: /^Ad/ }).fill(n);
      await wait(page, 1100);
      show(`T-2/3/4 name «${n}»`, { save: await saveState(), lines: await formLines() });
    }
    await form().getByRole('textbox', { name: /^Ad/ }).fill('Gate yeşiyi');
    await wait(page, 1000);
    for (const [name, vals] of [[/^Ömür/, ['0', '-1', '60', '1.5', '']], [/^Qiymət/, ['-2', '0', '2.5']], [/^İlkin qalıq/, ['-3', '5', '1.5']]]) {
      for (const v of vals) {
        await field(name).fill(v);
        await wait(page, 300);
        show(`T-6/7/8 ${name.source} «${v}»`, { save: await saveState(), lines: await formLines() });
      }
    }
    await field(/^Ömür/).fill('60');
    await field(/^Qiymət/).fill('2');
    await field(/^İlkin qalıq/).fill('5');
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 800);
    show('T-7 life 60 save', { open: await form().count(), lines: await formLines(), writes: writes(log) });
    await field(/^Ömür/).fill('');
    await form().getByRole('combobox', { name: /^Vahid/ }).selectOption({ label: '+ Yeni vahid əlavə et…' });
    await wait(page, 300);
    for (const u of ['', '  ', 'ƏDƏD']) {
      await form().getByRole('textbox', { name: 'Yeni vahid' }).fill(u);
      await wait(page, 200);
      show(`T-5 new unit «${u}»`, await saveState());
    }
    // failures first
    await failOn(page, 'POST', '^/v1/tara-types$', 500, 'INTERNAL');
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1000);
    show('T-11 500', { toasts: await toasts(page), open: await form().count(), save: await saveState(), writes: writes(log) });
    await failOn(page, 'POST', '^/v1/tara-types$', 422, 'VALIDATION', '3.10.5-unique');
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1000);
    show('T-11 422 unique', { open: await form().count(), lines: (await form().innerText()).split('\n').filter((t) => /artıq var/.test(t)), writes: writes(log) });
    await release(page);
    await form().getByRole('textbox', { name: /^Ad/ }).fill('Gate yeşiyi');
    await wait(page, 1200);
    await wait(page, 3000);
    await form().getByRole('button', { name: 'Yadda saxla' }).dblclick();
    show('T-11 save toasts', await toastAfter(page));
    await wait(page, 1200);
    show('T-11 open', await form().count());
    show('T-11 writes', writes(log));
    show('T-11 row', clean(await row('Gate yeşiyi').innerText()));
    const opening = journal().locator('tbody tr', { hasText: 'Gate yeşiyi' });
    show('T-11 journal opening row', (await opening.allInnerTexts()).map(clean));
    await opening.first().click();
    await wait(page, 1000);
    show('T-11 opening detail', (await dialog(page).innerText()).split('\n').filter(Boolean));
    await dialog(page).getByRole('button', { name: 'Bağla' }).click();
    await wait(page, 300);
    await journal().getByRole('combobox', { name: 'Növ — hamısı' }).selectOption({ label: 'Sayım' });
    await wait(page, 1200);
    show('journal kind Sayım rows', (await journal().locator('tbody tr').allInnerTexts()).map((t) => clean(t).slice(0, 70)));
    show('journal kind options', await journal().getByRole('combobox', { name: 'Növ — hamısı' }).locator('option').allInnerTexts());
    await journal().getByRole('button', { name: 'Filtri təmizlə' }).click();
    await wait(page, 600);
    flush('new', log);
  });
  await step('T-1 / T-11 edit', page, async () => {
    await row('Plastik yeşik').getByRole('button', { name: /^Redaktə/ }).click();
    await form().getByRole('textbox', { name: /^Ad/ }).waitFor();
    await wait(page, 800);
    show('edit form', { title: (await form().innerText()).split('\n')[0], inputs: await form().locator('input,select').evaluateAll((e) => e.map((x) => `${x.getAttribute('aria-label') ?? x.id}=${x.value}`)) });
    await form().getByRole('textbox', { name: /^Ad/ }).fill('plastik YEŞİK');
    await wait(page, 1200);
    show('edit case-only rename', { save: await saveState(), lines: await formLines() });
    await form().getByRole('textbox', { name: /^Ad/ }).fill('Plastik yeşik');
    await wait(page, 1200);
    await form().getByRole('combobox', { name: /^Vahid/ }).selectOption({ index: 1 });
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1000);
    show('H4-10 unit change of a used type', { open: await form().count(), lines: (await form().innerText()).split('\n').filter((t) => /vahidi|hərəkəti/.test(t)), writes: writes(log) });
    await form().getByRole('button', { name: 'İmtina' }).click();
    await wait(page, 300);
    await row('Plastik yeşik').getByRole('button', { name: /^Redaktə/ }).click();
    await form().getByRole('textbox', { name: /^Ad/ }).waitFor();
    await wait(page, 800);
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    show('edit same values toasts', await toastAfter(page));
    show('edit writes', writes(log));
    flush('edit', log);
    await wait(page, 3500);
  });
  await step('D-1 .. D-3 delete', page, async () => {
    await row('Plastik yeşik').getByRole('button', { name: /^Sil/ }).click();
    show('D-1 used toasts', await toastAfter(page));
    show('D-1 dialog', await dialog(page).count());
    await wait(page, 3500);
    const trash = () => row('Köhnə səbət').getByRole('button', { name: /^Sil/ });
    await trash().click();
    await wait(page, 400);
    const card = dialog(page);
    show('D-2 card', { box: await box(card), text: (await card.innerText()).split('\n').filter(Boolean) });
    show('D-2 Sil', await card.getByRole('button', { name: 'Sil', exact: true }).evaluate((b) => `${b.disabled} ${getComputedStyle(b).backgroundColor}`));
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 450);
    await wait(page, 300);
    show('D-2 open after Escape + outside', await dialog(page).count());
    const reason = card.getByRole('textbox', { name: /Silmə səbəbi/ });
    for (const r of ['', '   ', ' ab ', 'abc']) {
      await reason.fill(r);
      show(`D-2 reason «${r}»`, await card.getByRole('button', { name: 'Sil', exact: true }).isDisabled());
    }
    await failOn(page, 'DELETE', ID_PATH, 500, 'INTERNAL');
    await card.getByRole('button', { name: 'Sil', exact: true }).click();
    await wait(page, 900);
    show('D-3 500', { toasts: await toasts(page), open: await dialog(page).count() });
    await failOn(page, 'DELETE', ID_PATH, 422, 'VALIDATION', '3.7.5-tara-type-used');
    await wait(page, 3500);
    await card.getByRole('button', { name: 'Sil', exact: true }).click();
    await wait(page, 900);
    show('D-3 422 used', { toasts: await toasts(page), open: await dialog(page).count() });
    await release(page);
    log.writes.length = 0;
    await wait(page, 3500);
    await trash().click();
    await wait(page, 300);
    await dialog(page).getByRole('textbox', { name: /Silmə səbəbi/ }).fill('  səhv yaradılıb ');
    await dialog(page).getByRole('button', { name: 'Sil', exact: true }).dblclick();
    show('D-3 toasts', await toastAfter(page));
    await wait(page, 1000);
    show('D-3 writes', writes(log));
    show('D-3 rows', (await types().getByRole('listitem').allInnerTexts()).map(clean));
    flush('delete', log);
  });
  await step('H4-8 preview 404', page, async () => {
    await failOn(page, 'POST', '^/v1/tara/types/preview$', 404, 'NOT_FOUND');
    await page.getByRole('button', { name: 'Tara növü', exact: true }).click();
    await form().getByRole('textbox', { name: /^Ad/ }).waitFor();
    for (const n of ['Bim', 'Anker qutusu']) {
      await form().getByRole('textbox', { name: /^Ad/ }).fill(n);
      await wait(page, 1300);
      show(`H4-8 404 name «${n}»`, { save: await saveState(), lines: await formLines() });
    }
    await form().getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 1200);
    show('H4-8 404 save Anker qutusu', { toasts: await toasts(page), open: await form().count(), writes: writes(log) });
    await release(page);
    flush('preview404', log);
  });
} finally {
  await browser.close();
}
