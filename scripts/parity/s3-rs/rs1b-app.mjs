// Group RS slice RS1b (the worker form, staff variant, and its entries from other modules), app side, MSW mock (Sahib,
// Quba Bağı unless named), to compare with rs1-proto.mjs parts add, edit, allfarms, handover, drawer, phone. Parts: add
// (card, fields, styles, gate, number / pay-day filters and errors, driver modes, valid save, duplicate), edit
// (prefill, «Sil», a leaver's leave day), handover (salary card on «Test Bağı», salary dialog row, the tara alış
// «Tapşırıq verən» picker row and where the saved person goes). A «RELOAD» line voids the run.
// Usage: node scripts/parity/s3-rs/rs1b-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import {
  chromium, start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, registryTab, pickFarm, financeTab,
  navTo,
} from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const phone = width < 768;
const browser = await chromium.launch();

async function openStaff(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'staff');
  return p;
}
/** The top dialog: box, texts, fields (value, placeholder, size), buttons (colour, cursor, size). */
const form = (p) => dlg(p).evaluate((d) => {
  const vis = (e) => e.getBoundingClientRect().width > 0;
  const r = d.getBoundingClientRect();
  return {
    box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
    text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    fields: [...d.querySelectorAll('input, select')].filter(vis).map((i) => { const c = getComputedStyle(i); const b = i.getBoundingClientRect(); return i.tagName === 'SELECT' ? `select=${i.value}[${[...i.options].map((o) => o.text).join('/')}]|${Math.round(b.width)}x${Math.round(b.height)}` : `${i.type}=${i.value}|ph=${i.placeholder}|max=${i.maxLength}|mode=${i.inputMode}|${Math.round(b.width)}x${Math.round(b.height)}|${c.fontSize}`; }),
    buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => { const c = getComputedStyle(b); const x = b.getBoundingClientRect(); return `${b.innerText.trim() || b.getAttribute('aria-label')}|${c.backgroundColor}|${c.cursor}|${b.disabled ? 'disabled' : 'on'}|${Math.round(x.width)}x${Math.round(x.height)}`; }),
  };
});
const field = (p, label) => dlg(p).getByLabel(label);
const saveState = (p) => dlg(p).getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }).evaluate((b) => `${b.disabled ? 'grey' : 'green'} ${getComputedStyle(b).backgroundColor}`);
const errors = (p) => dlg(p).evaluate((d) => [...d.querySelectorAll('[id$="-error"]')].map((e) => e.textContent));
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}

try {
  await run('add', async () => {
    const p = await openStaff();
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 600);
    show('A form', await form(p));
    show('A note style', await dlg(p).getByText(/^Bu qeyd Quba Bağı/).evaluate((e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight}|${c.color}`; }));
    const name = field(p, /^Ad\b/); const salary = field(p, /^Aylıq maaş \(₼\)/); const payday = field(p, /^Ödəniş günləri/);
    for (const v of ['-5', 'abc', '12.5', '1,5']) { await salary.fill(''); await salary.pressSequentially(v); show(`A salary «${v}»`, await salary.inputValue()); }
    await salary.fill('800'); await payday.fill('5');
    for (const v of ['Q', ' Q ', 'QA']) { await name.fill(v); await wait(p, 100); show(`A name «${v}» save`, await saveState(p)); }
    for (const v of ['32', '9-3', '1-12', '1-9', '1-', 'a1–5x', '156-965', '05', '1-8', '']) {
      await payday.fill(''); await payday.pressSequentially(v); await wait(p, 100);
      show(`A payday «${v}»`, [await payday.inputValue(), await errors(p), await saveState(p)]);
    }
    await dlg(p).getByLabel(/^Növ/).selectOption('DRIVER'); await wait(p, 300);
    show('A driver form', await form(p));
    await dlg(p).getByLabel(/^Ödəniş rejimi/).selectOption('HOURLY'); await wait(p, 300);
    show('A driver hourly fields', (await form(p)).fields);
    await dlg(p).getByLabel(/^Ödəniş rejimi/).selectOption('MONTHLY'); await wait(p, 300);
    show('A driver monthly fields', (await form(p)).fields);
    await dlg(p).getByLabel(/^Növ/).selectOption('MONTHLY'); await wait(p, 300);
    await name.fill('QA-RS'); await field(p, /^Soyad/).fill('Birinci'); await salary.fill('800'); await payday.fill('1-5');
    await field(p, /^İşə giriş tarixi/).fill('2026-09-01');
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).dblclick();
    show('A save toast', await toastAfter(p));
    await wait(p, 600);
    show('A new row', phone ? await cardByName(p, 'QA-RS Birinci').innerText().catch(() => null) : await rowByName(p, 'QA-RS Birinci').innerText().catch(() => null));
    await p.getByRole('button', { name: 'Yeni işçi' }).click(); await wait(p, 500);
    await field(p, /^Ad\b/).fill('qa-rs'); await field(p, /^Soyad/).fill('BIRINCI'); await field(p, /^Aylıq maaş \(₼\)/).fill('800'); await field(p, /^Ödəniş günləri/).fill('5');
    await dlg(p).getByRole('button', { name: 'Əlavə et' }).click(); await wait(p, 700);
    show('A duplicate', [await errors(p), (await form(p)).text[0]]);
    await p.keyboard.press('Escape'); await wait(p, 400);
  });

  await run('edit', async () => {
    const p = await openStaff();
    if (phone) await cardByName(p, 'Elnur Məmmədov').getByRole('button', { name: 'Redaktə' }).click();
    else await rowByName(p, 'Elnur Məmmədov').getByRole('button', { name: /^Redaktə et/ }).click();
    await wait(p, 600);
    show('E Elnur edit', await form(p));
    await clearToasts(p);
    await dlg(p).getByRole('button', { name: 'Yadda saxla' }).click();
    show('E unchanged save toast', await toastAfter(p));
    await wait(p, 500);
    await pickFarm(p, 'Şamaxı Bağı');
    if (phone) await cardByName(p, 'Nərmin Testova').getByRole('button', { name: 'Redaktə' }).click();
    else await rowByName(p, 'Nərmin Testova').getByRole('button', { name: /^Redaktə et/ }).click();
    await wait(p, 600);
    show('E Nərmin edit', await form(p));
    await field(p, /^İşə giriş tarixi/).fill('2026-10-20'); await wait(p, 200);
    show('E leave before hire', [await errors(p), await saveState(p)]);
  });

  await run('handover', async () => {
    const q = await start(browser, '/finance', width, 'yeni@shoomla.az');
    await financeTab(q, width, 'Məsrəf');
    const card = q.locator('main section').filter({ hasText: 'Aylıq maaşlar' }).first();
    show('H Test Bağı card', (await card.innerText()).split('\n').filter(Boolean));
    show('H add button', await card.getByRole('button', { name: 'İşçi əlavə et' }).evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.backgroundColor}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
    await card.getByRole('button', { name: 'İşçi əlavə et' }).click(); await wait(q, 600);
    show('H form', (await form(q)).text.slice(0, 4));
    await field(q, /^Ad\b/).fill('Lalə'); await field(q, /^Aylıq maaş \(₼\)/).fill('600'); await field(q, /^Ödəniş günləri/).fill('1-5');
    await dlg(q).getByRole('button', { name: 'Əlavə et' }).click(); await wait(q, 1200);
    show('H card after', (await card.innerText()).split('\n').filter(Boolean));
    await q.context().close();

    const p = await start(browser, '/finance', width);
    await financeTab(p, width, 'Məsrəf');
    await p.getByRole('button', { name: /Maaş hesabla/ }).first().click(); await wait(p, 900);
    const row = dlg(p).getByRole('button', { name: '+ İşçi əlavə et (aylıq maaşlı)' });
    show('H dialog row', await row.evaluate((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}|${c.borderTopStyle} ${c.borderTopColor}|${c.fontSize}/${c.fontWeight}|${c.color}`; }));
    await row.click(); await wait(p, 600);
    show('H form over dialog', [(await form(p)).text[0], await p.locator('[role=dialog]').count()]);
    await dlg(p).getByRole('button', { name: 'Ləğv et' }).click(); await wait(p, 500);
    show('H after cancel', await dlg(p).evaluate((d) => d.innerText.split('\n')[0]));
    await p.keyboard.press('Escape');
    await p.context().close();

    const m = await start(browser, '/materials', width);
    await m.getByRole('button', { name: 'Tara' }).click(); await wait(m, 600);
    await m.getByRole('button', { name: 'Yeni tara qəbzi' }).click(); await wait(m, 600);
    await dlg(m).getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis'); await wait(m, 400);
    const assigned = dlg(m).getByRole('combobox', { name: /^Tapşırıq verən/ });
    await assigned.click(); await wait(m, 300);
    const add = dlg(m).getByRole('button', { name: '+ Yeni işçi əlavə et… (tam forma)' });
    show('H picker add row', await add.evaluate((b) => { const c = getComputedStyle(b); return `${b.innerText}|${c.color}|${c.fontWeight}|${b.disabled}`; }));
    await add.click(); await wait(m, 600);
    show('H picker form', (await form(m)).text.slice(0, 2));
    await field(m, /^Ad\b/).fill('Murad'); await field(m, /^Soyad/).fill('Əsədov'); await field(m, /^Aylıq maaş \(₼\)/).fill('700'); await field(m, /^Ödəniş günləri/).fill('1-5');
    await dlg(m).getByRole('button', { name: 'Əlavə et' }).click();
    show('H picker toast', await toastAfter(m));
    await wait(m, 900);
    show('H picker value', await dlg(m).getByRole('combobox', { name: /^Tapşırıq verən/ }).inputValue());
  });
} finally {
  await browser.close();
}
