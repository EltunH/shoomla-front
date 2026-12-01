// Gate BG1b checker A: RS1b cascade entries, app side, MSW mock. Parts: card (yeni@ «Test Bağı» Məsrəf salary card →
// form → card after), dialog (Sahib salary dialog dashed row, form over the dialog, cancel, save, the month list, the
// dialog's own person pickers), drawer (Məsrəf drawer «Tapşırıq verən» / «Ödəyən» add rows, save hand-over), lot (the
// storage lot «Alış» person pickers), roles (add rows per role in the Məsrəf drawer).
// A «RELOAD» line voids the run. Usage: node scripts/parity/gates/bg1b/A-app-cascade.mjs [width=1280] [part=all]
import {
  start, show, wait, toastAfter, clearToasts, dlg, financeTab, toasts,
} from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part.split(',').includes(name);
const browser = await launchLocked();

const field = (p, label) => dlg(p).getByLabel(label);
const dialogs = (p) => p.locator('[role="dialog"]:visible').evaluateAll((a) => a.map((d) => d.innerText.split('\n')[0]));
const addRows = (p) => p.evaluate(() => [...document.querySelectorAll('button, [role=option]')].filter((b) => /Yeni işçi/.test(b.innerText) && b.getBoundingClientRect().width > 0).map((b) => { const c = getComputedStyle(b); return `${b.innerText.trim()}|${c.color}|${c.fontWeight}|${b.disabled ? 'disabled' : 'on'}`; }));
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 400)); }
}
async function fillMonthly(p, n, s, salary = '700', payday = '1-5') {
  await field(p, /^Ad\b/).fill(n); await field(p, /^Soyad/).fill(s);
  await field(p, /^Aylıq maaş \(₼\)/).fill(salary); await field(p, /^Ödəniş günləri/).fill(payday);
  await wait(p, 300);
}
/** Opens a SearchSelect by its label inside the top dialog / drawer, returns the visible add rows. */
async function pickerRows(p, label) {
  const box = p.getByRole('combobox', { name: label }).last();
  if (!(await box.count())) return 'no such picker';
  await box.click(); await wait(p, 400);
  const rows = await addRows(p);
  const options = await p.locator('[role=option]:visible').allInnerTexts();
  return { addRows: rows, options: options.slice(0, 8), expanded: await box.getAttribute('aria-expanded') };
}

try {
  await run('card', async () => {
    const q = await start(browser, '/finance', width, 'yeni@shoomla.az');
    await financeTab(q, width, 'Məsrəf');
    const card = q.locator('main section').filter({ hasText: 'Aylıq maaşlar' }).first();
    show('C Test Bağı card', (await card.innerText()).split('\n').filter(Boolean));
    const btn = card.getByRole('button', { name: 'İşçi əlavə et' });
    show('C add button', await btn.evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|${c.fontSize}/${c.fontWeight}|${c.color}|${c.cursor}|${b.disabled}`; }));
    await btn.click(); await wait(q, 600);
    show('C form', (await dlg(q).innerText()).split('\n').filter(Boolean).slice(0, 6));
    show('C kind', await field(q, /^Növ/).evaluate((s) => `${s.value}[${[...s.options].map((o) => o.text).join('/')}]`).catch(() => 'no Növ'));
    await fillMonthly(q, 'Lalə', 'Ağayeva', '600', '1-5');
    await clearToasts(q);
    await dlg(q).getByRole('button', { name: 'Əlavə et' }).click();
    show('C toast', await toastAfter(q));
    await wait(q, 1200);
    show('C card after', (await card.innerText()).split('\n').filter(Boolean));
  });

  await run('dialog', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Məsrəf');
    await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 900);
    show('S dialog head', (await dlg(p).innerText()).split('\n').filter(Boolean).slice(0, 14));
    const row = dlg(p).getByRole('button', { name: '+ İşçi əlavə et (aylıq maaşlı)' });
    show('S dashed row', await row.evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopStyle} ${c.borderTopColor}|${c.backgroundColor}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
    await row.click(); await wait(p, 600);
    show('S form over dialog', await dialogs(p));
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500);
    show('S after cancel', await dialogs(p));
    await dlg(p).getByRole('button', { name: '+ İşçi əlavə et (aylıq maaşlı)' }).click(); await wait(p, 600);
    await fillMonthly(p, 'Səbinə', 'Kərimova', '650', '1-5');
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click();
    show('S save toast', await toastAfter(p));
    await wait(p, 1200);
    show('S dialogs after save', await dialogs(p));
    show('S month list has Səbinə', /Səbinə Kərimova/.test(await dlg(p).innerText()));
    // Pick the first person so the dialog's own «Tapşırıq verən» / «İcra edən» pickers show.
    const boxes = dlg(p).locator('input[type=checkbox]');
    if (await boxes.count()) { await boxes.first().check().catch(() => {}); await wait(p, 500); }
    show('S pickers', await dlg(p).getByRole('combobox').evaluateAll((a) => a.map((c) => c.getAttribute('aria-label') ?? c.id)));
    show('S «Tapşırıq verən» add rows', await pickerRows(p, /^Tapşırıq verən/));
    await p.keyboard.press('Escape'); await wait(p, 300);
    show('S «İcra edən» add rows', await pickerRows(p, /^İcra edən/));
  });

  await run('drawer', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Məsrəf');
    await p.getByRole('button', { name: 'Yeni məsrəf' }).first().click(); await wait(p, 900);
    show('D pickers', await p.getByRole('combobox').evaluateAll((a) => a.filter((c) => c.getBoundingClientRect().width > 0).map((c) => c.getAttribute('aria-label') ?? c.id)));
    show('D «Tapşırıq verən» add rows', await pickerRows(p, /^Tapşırıq verən/));
    const add = p.getByRole('button', { name: '+ Yeni işçi əlavə et… (tam forma)' }).first();
    if (await add.count()) {
      await add.click(); await wait(p, 600);
      show('D form', (await dlg(p).innerText()).split('\n').filter(Boolean).slice(0, 4));
      await fillMonthly(p, 'Murad', 'Əsədov');
      await clearToasts(p);
      await dlg(p).getByRole('button', { name: 'Əlavə et' }).click();
      show('D toast', await toastAfter(p));
      await wait(p, 900);
      show('D «Tapşırıq verən» value', await p.getByRole('combobox', { name: /^Tapşırıq verən/ }).last().inputValue());
    }
    show('D «Ödəyən» add rows', await pickerRows(p, /^Ödəyən/));
  });

  await run('lot', async () => {
    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Saxlama lotları');
    await p.getByRole('button', { name: 'Yeni lot' }).first().click(); await wait(p, 900);
    const purchase = p.getByText('Alış (ticarət malı)', { exact: true });
    if (await purchase.count()) { await purchase.first().click(); await wait(p, 600); }
    show('L pickers', await p.getByRole('combobox').evaluateAll((a) => a.filter((c) => c.getBoundingClientRect().width > 0).map((c) => c.getAttribute('aria-label') ?? c.id)));
    show('L «Tapşıran» add rows', await pickerRows(p, /^Tapşıran/));
    await p.keyboard.press('Escape'); await wait(p, 300);
  });

  await run('roles', async () => {
    for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az', 'teskilat@shoomla.az']) {
      const p = await start(browser, '/finance', width, email);
      const ok = await financeTab(p, width, 'Məsrəf').then(() => true).catch(() => false);
      if (!ok) { show(`R ${email}`, 'no Məsrəf tab'); await p.context().close(); continue; }
      const btn = p.getByRole('button', { name: 'Yeni məsrəf' }).first();
      if (!(await btn.count())) { show(`R ${email}`, ['no «Yeni məsrəf»', (await p.locator('main section').filter({ hasText: 'Aylıq maaşlar' }).first().innerText().catch(() => 'no card')).split('\n').filter(Boolean)]); await p.context().close(); continue; }
      await btn.click(); await wait(p, 900);
      show(`R ${email} «Tapşırıq verən» add rows`, await pickerRows(p, /^Tapşırıq verən/));
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
