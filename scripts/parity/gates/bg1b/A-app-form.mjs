// Gate BG1b checker A: the worker form, staff variant (RS1b), app side, MSW mock, Sahib on Quba Bağı unless named.
// Parts: add (card, fields, labels, focus + Tab, Escape / outside, name / number / pay-day edges, Növ switches, driver
// modes, double click requests, duplicates incl. «ə/e» and a day-labour category name), edit (prefill, unchanged save,
// leaver leave day edges, rename clash, driver pay mode change, Menecer salary lock).
// A «RELOAD» line voids the run. Usage: node scripts/parity/gates/bg1b/A-app-form.mjs [width=1280] [part=all]
import {
  start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, registryTab, pickFarm, toasts,
} from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part.split(',').includes(name);
const phone = width < 768;
const browser = await launchLocked();

function countWrites(p) {
  const log = [];
  p.on('request', (r) => { if (/\/v1\/employees/.test(r.url()) && r.method() !== 'GET') log.push(`${r.method()} ${r.url().replace(/^.*\/v1/, '')}`); });
  return log;
}
async function openStaff(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'staff');
  return p;
}
const form = (p) => dlg(p).evaluate((d) => {
  const vis = (e) => e.getBoundingClientRect().width > 0;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...d.querySelectorAll('input, select')].filter(vis).map((i) => { const b = i.getBoundingClientRect(); return i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]${i.disabled ? ' disabled' : ''}|${Math.round(b.width)}x${Math.round(b.height)}` : `${i.type}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|mode=${i.inputMode}${i.disabled ? '|disabled' : ''}|${Math.round(b.width)}x${Math.round(b.height)}`; }),
    buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); const x = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${c.backgroundColor}|${c.cursor}|${b.disabled ? 'disabled' : 'on'}|${Math.round(x.width)}x${Math.round(x.height)}`; }),
  };
}).catch(() => null);
const field = (p, label) => dlg(p).getByLabel(label);
const saveState = (p) => dlg(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }).evaluate((b) => `${b.disabled ? 'grey' : 'green'} ${getComputedStyle(b).backgroundColor} ${getComputedStyle(b).cursor}`);
const errors = (p) => dlg(p).evaluate((d) => [...d.querySelectorAll('[id$="-error"], [role=alert]')].map((e) => `${e.textContent}|${getComputedStyle(e).color}|${getComputedStyle(e).fontSize}`));
const notes = (p) => dlg(p).evaluate((d) => d.innerText.split('\n').map((t) => t.trim()).filter((t) => /oxşar|artıq var|mövcud|Bu adda/i.test(t)));
const dialogCount = (p) => p.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').count();
/** Closes every open dialog (bounded): Escape, then «Ləğv et» / «Bağla». */
async function closeAll(p) {
  for (let i = 0; i < 6 && (await dialogCount(p)); i += 1) {
    if (i < 2) await p.keyboard.press('Escape');
    else await dlg(p).getByRole('button', { name: /^(Ləğv et|Bağla)$/ }).first().click({ timeout: 2000 }).catch(() => {});
    await wait(p, 300);
  }
}
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 400)); }
}
async function openEdit(p, name) {
  if (phone) await cardByName(p, name).getByRole('button', { name: 'Redaktə', exact: true }).click();
  else await rowByName(p, name).getByRole('button', { name: /^Redaktə et/ }).click();
  await wait(p, 600);
}
async function fillMonthly(p, n, s, salary = '800', payday = '5') {
  await field(p, /^Ad\b/).fill(n); await field(p, /^Soyad/).fill(s);
  await field(p, /^Aylıq maaş \(₼\)/).fill(salary); await field(p, /^Ödəniş günləri/).fill(payday);
  await wait(p, 400);
}

try {
  await run('add', async () => {
    const p = await openStaff();
    const writes = countWrites(p);
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 600);
    show('A form', await form(p));
    show('A focus on open', await p.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.id}`));
    await p.keyboard.press('Tab'); await wait(p, 100);
    show('A focus after Tab', await p.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.closest('[role=dialog]') ? 'in dialog' : 'outside'}|${document.activeElement?.innerText?.slice(0, 30) ?? ''}`));
    show('A labels', await dlg(p).locator('label').evaluateAll((a) => a.map((l) => { const c = getComputedStyle(l); return `${l.innerText.replace(/\n/g, ' ')}|${c.fontSize}/${c.fontWeight}|${c.color}`; })));
    show('A save at open', await saveState(p));
    const name = field(p, /^Ad\b/); const salary = field(p, /^Aylıq maaş \(₼\)/); const payday = field(p, /^Ödəniş günləri/);
    await name.fill('x'.repeat(130)); show('A name 130 chars → length', (await name.inputValue()).length);
    for (const v of ['-5', 'abc', '0', '12.5', '1,5', '1.2.3', '0.001']) { await salary.fill(''); await salary.pressSequentially(v); await wait(p, 80); show(`A salary «${v}»`, [await salary.inputValue(), await saveState(p)]); }
    await salary.fill('800'); await payday.fill('5');
    for (const v of ['', 'Q', ' Q ', 'QA']) { await name.fill(v); await wait(p, 100); show(`A name «${v}» save`, await saveState(p)); }
    for (const v of ['0', '32', '9-3', '1-12', '1-9', '1-', '-5', 'a1–5x', '156-965', '05', '1-8', '']) {
      await payday.fill(''); await payday.pressSequentially(v); await wait(p, 100);
      show(`A payday «${v}»`, [await payday.inputValue(), await errors(p), await saveState(p)]);
    }
    await payday.fill('1-5');
    await field(p, /^Növ/).selectOption({ index: 0 }); await wait(p, 500);
    show('A Növ first option → form', [(await form(p))?.text.slice(0, 6), await dialogCount(p)]);
    const kind = field(p, /^Növ/);
    if (await kind.count()) {
      await kind.selectOption('MONTHLY'); await wait(p, 400);
      show('A back to Aylıq maaşlı fields', (await form(p))?.fields);
      await kind.selectOption('DRIVER'); await wait(p, 400);
      show('A driver form', await form(p));
      show('A driver save (no rate)', await saveState(p));
      await field(p, /^Günəmuzd/).fill('40'); await wait(p, 100);
      show('A driver day 40 save', await saveState(p));
      await field(p, /^Ödəniş rejimi/).selectOption('HOURLY'); await wait(p, 300);
      show('A driver hourly fields', [(await form(p))?.fields, await saveState(p)]);
      await field(p, /^Ödəniş rejimi/).selectOption('MONTHLY'); await wait(p, 300);
      show('A driver monthly fields', [(await form(p))?.fields, await saveState(p)]);
      await kind.selectOption('MONTHLY'); await wait(p, 300);
    }
    await p.keyboard.press('Escape'); await wait(p, 400);
    show('A Escape → dialogs', await dialogCount(p));
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 600);
    await field(p, /^Ad\b/).fill('QA-G');
    await p.mouse.click(5, 450); await wait(p, 400);
    show('A outside click (typed) → dialogs', await dialogCount(p));
    if (!(await dialogCount(p))) { await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 600); }
    await fillMonthly(p, 'QA-G', 'Birinci', '800', '1-5');
    await field(p, /^İşə giriş tarixi/).fill('2026-09-01');
    writes.length = 0;
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).dblclick();
    show('A save toast', await toastAfter(p));
    await wait(p, 700);
    show('A save writes (dblclick)', [...writes]);
    show('A new row', phone ? await cardByName(p, 'QA-G Birinci').innerText().catch(() => null) : await rowByName(p, 'QA-G Birinci').innerText().catch(() => null));
    for (const [n, s] of [['qa-g', 'BIRINCI'], ['Elnur', 'Məmmədov'], ['Elnur', 'Memmedov'], ['ELŞƏN', 'QULIYEV'], ['Yığım', 'fəhləsi'], ['Elşən', 'Quliyev ']]) {
      await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 500);
      await fillMonthly(p, n, s);
      await wait(p, 600);
      show(`A dup «${n} ${s}» before save`, [await notes(p), await errors(p)]);
      writes.length = 0;
      await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 900);
      show(`A dup «${n} ${s}» after save`, [await dialogCount(p), await errors(p), [...writes], await toasts(p)]);
      await closeAll(p);
      await clearToasts(p);
    }
    show('A rows after', phone ? null : await p.locator('main table tbody tr td:first-child').allInnerTexts());
  });

  await run('dups', async () => {
    const p = await openStaff();
    const writes = countWrites(p);
    for (const [n, s] of [['ELŞƏN', 'QULIYEV'], ['Elsen', 'Quliyev'], ['Yığım', 'fəhləsi'], ['Elşən', 'Quliyev '], ['Vasif', 'Məmmədov']]) {
      await clearToasts(p);
      await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 500);
      await fillMonthly(p, n, s);
      await wait(p, 700);
      show(`U «${n} ${s}» before save`, [await notes(p), await errors(p)]);
      writes.length = 0;
      await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 1000);
      const open = await dialogCount(p);
      show(`U «${n} ${s}» after save`, [open, open ? await errors(p) : 'closed', [...writes], await toasts(p)]);
      await closeAll(p);
    }
    show('U rows after', await p.locator('main table tbody tr td:first-child').allInnerTexts());
  });

  await run('edit', async () => {
    const p = await openStaff();
    const writes = countWrites(p);
    await openEdit(p, 'Rauf Hüseynov');
    show('E Rauf edit', await form(p));
    await clearToasts(p);
    writes.length = 0;
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).dblclick();
    show('E unchanged save toast', await toastAfter(p));
    await wait(p, 600);
    show('E unchanged writes (dblclick)', [...writes]);
    await openEdit(p, 'Rauf Hüseynov');
    await field(p, /^Ad\b/).fill('Elşən'); await field(p, /^Soyad/).fill('Quliyev');
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
    show('E rename onto Elşən Quliyev', [await dialogCount(p), await errors(p)]);
    await closeAll(p);
    await openEdit(p, 'Elnur Məmmədov');
    show('E driver edit', await form(p));
    await field(p, /^Ödəniş rejimi/).selectOption('DAILY'); await wait(p, 300);
    show('E driver → daily', [(await form(p))?.fields, await saveState(p)]);
    await field(p, /^Günəmuzd/).fill('35'); await wait(p, 100);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
    show('E driver daily saved row', await rowByName(p, 'Elnur Məmmədov').innerText().catch(() => null));
    await pickFarm(p, 'Şamaxı Bağı');
    await openEdit(p, 'Nərmin Testova');
    show('E Nərmin edit', await form(p));
    const left = field(p, /^İşdən çıxma tarixi/);
    show('E leave field attrs', await left.evaluate((i) => `${i.value}|min=${i.min}|max=${i.max}`));
    await field(p, /^İşə giriş tarixi/).fill('2026-10-20'); await wait(p, 200);
    show('E leave before hire', [await errors(p), await saveState(p)]);
    await field(p, /^İşə giriş tarixi/).fill(''); await left.fill('2099-01-01'); await wait(p, 200);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click(); await wait(p, 900);
    show('E leave future', [await dialogCount(p), await errors(p), await toasts(p)]);
    await left.fill(''); await wait(p, 200);
    show('E leave empty', [await errors(p), await saveState(p)]);
    await closeAll(p);
  });

  await run('manager', async () => {
    const p = await openStaff('menecer@shoomla.az');
    await openEdit(p, 'Rauf Hüseynov');
    show('M edit', await form(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 500);
    show('M create', (await form(p))?.fields);
    await p.keyboard.press('Escape'); await wait(p, 300);
    await p.context().close();
    const q = await openStaff('muhasib@shoomla.az');
    await q.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(q, 500);
    show('Mü create', (await form(q))?.fields);
  });
} finally {
  await browser.close();
}
