// Group RS slice RS2b (Registry worker form, day-labour variant), app side, MSW mock (Sahib, Quba Bağı), to compare with
// rs2-proto.mjs parts add, edit, phone. Parts: add (fields, styles, gate, «Hər N…» errors, weekdays chips, a valid
// create, a duplicate, «Növ» switch), edit (prefill, schedule change, rename clash), drawer (plan drawer crew picker row
// opens the form, the saved category goes into the line; Operator without the row). Writes stay in the mock of this
// browser context. Write the output outside the repo first.
// Usage: node scripts/parity/s3-rs/rs2b-app.mjs [width=1280] [part=all]   (app dev server on :5173)
import { chromium, start, show, wait, toastAfter, clearToasts, dlg, rowByName, cardByName, registryTab, navTo } from '../s3-rc/rcx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (name) => part === 'all' || part === name;
const browser = await chromium.launch();
const phone = width < 768;

async function openWorkers(email = 'sahib@shoomla.az') {
  const p = await start(browser, '/registry/customers', width, email);
  await registryTab(p, width, 'workers');
  return p;
}
const dialogInfo = (p) => dlg(p).evaluate((d) => { const r = d.getBoundingClientRect(); return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.split('\n').map((t) => t.trim()).filter(Boolean), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`) }; });
const field = (p, label) => dlg(p).getByLabel(new RegExp(`^${label}`));
const saveState = (p) => dlg(p).locator('button[type=submit]').evaluate((b) => `${b.innerText.trim()} ${b.disabled ? 'disabled' : 'enabled'}`);
const errors = (p) => dlg(p).locator('[id$="-error"]').allInnerTexts();
async function run(name, fn) {
  if (!on(name)) return;
  try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 300)); }
}

try {
  await run('add', async () => {
    const p = await openWorkers();
    await p.getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 500);
    show('F open', await dialogInfo(p));
    show('F inputs', await dlg(p).locator('input, select').evaluateAll((a) => a.map((i) => { const r = i.getBoundingClientRect(); return `${i.id.slice(-12)}|${i.tagName}|${i.placeholder ?? ''}|${Math.round(r.width)}x${Math.round(r.height)}|${getComputedStyle(i).fontSize}`; })));
    await field(p, 'Kateqoriya adı').fill('K'); await field(p, 'Günəmuzd qiyməti — kişi').fill('25');
    show('F gate «K» + 25', await saveState(p));
    await field(p, 'Kateqoriya adı').fill('QA Live');
    for (const v of ['0', 'abc', '-5', '1,5']) { await field(p, 'Günəmuzd qiyməti — kişi').fill(v); show(`F rate «${v}»`, [await field(p, 'Günəmuzd qiyməti — kişi').inputValue(), await saveState(p)]); }
    await field(p, 'Ödəniş qrafiki').selectOption('EVERY_N'); await wait(p, 200);
    for (const v of ['0', '61', '1,5', '10']) { await field(p, 'Neçə gündən bir').fill(v); await wait(p, 100); show(`F N «${v}»`, [await errors(p), await saveState(p)]); }
    show('F start', await field(p, 'İlk ödəniş günü').evaluate((i) => `${i.type}|${i.value}`));
    await field(p, 'Ödəniş qrafiki').selectOption('WEEKDAYS'); await wait(p, 200);
    show('F weekdays (none)', [await dlg(p).getByRole('group').evaluate((g) => g.innerText.replace(/\n+/g, ' | ')), await saveState(p)]);
    show('F chip style', await dlg(p).getByRole('button', { name: 'Cümə', exact: true }).evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor}|${c.color}|${c.borderTopColor}|${c.borderRadius}|${c.padding}|${c.fontSize}/${c.fontWeight}`; }));
    for (const d of ['Bazar ertəsi', 'Cümə', 'Bazar']) await dlg(p).getByRole('button', { name: d, exact: true }).click();
    show('F chip on style', await dlg(p).getByRole('button', { name: 'Cümə', exact: true }).evaluate((b) => { const c = getComputedStyle(b); return `${c.backgroundColor}|${c.color}|${c.borderTopColor}`; }));
    show('F weekdays (3)', await saveState(p));
    await clearToasts(p);
    await dlg(p).locator('button[type=submit]').dblclick();
    show('F create toast', await toastAfter(p));
    await wait(p, 700);
    show('F new row', phone ? await cardByName(p, 'QA Live').innerText() : await rowByName(p, 'QA Live').locator('td').allInnerTexts());
    await p.getByRole('button', { name: 'Yeni kateqoriya' }).click(); await wait(p, 400);
    await field(p, 'Kateqoriya adı').fill('göylərdən'); await field(p, 'Günəmuzd qiyməti — kişi').fill('25');
    await dlg(p).locator('button[type=submit]').click(); await wait(p, 700);
    show('F duplicate', await errors(p));
    await field(p, 'Növ').selectOption('MONTHLY'); await wait(p, 400);
    show('F Növ → Aylıq maaşlı', (await dialogInfo(p)).text.slice(0, 6));
    await field(p, 'Növ').selectOption('DAILY'); await wait(p, 400);
    show('F Növ → Günəmuzd', (await dialogInfo(p)).text.slice(0, 4));
  });

  await run('edit', async () => {
    const p = await openWorkers();
    if (phone) await cardByName(p, 'Göylərdən').getByRole('button', { name: 'Redaktə' }).click();
    else await rowByName(p, 'Göylərdən').getByRole('button', { name: /^Redaktə et/ }).click();
    await wait(p, 500);
    show('E open', await dialogInfo(p));
    show('E values', await dlg(p).locator('input, select').evaluateAll((a) => a.map((i) => i.value)));
    await field(p, 'Ödəniş qrafiki').selectOption('WEEKDAYS'); await wait(p, 200);
    await dlg(p).getByRole('button', { name: 'Cümə', exact: true }).click();
    await clearToasts(p);
    await dlg(p).locator('button[type=submit]').click();
    show('E save toast', await toastAfter(p));
    await wait(p, 600);
    show('E row', phone ? await cardByName(p, 'Göylərdən').innerText() : await rowByName(p, 'Göylərdən').locator('td').allInnerTexts());
    if (phone) await cardByName(p, 'Alətli işçi').getByRole('button', { name: 'Redaktə' }).click();
    else await rowByName(p, 'Alətli işçi').getByRole('button', { name: /^Redaktə et/ }).click();
    await wait(p, 400);
    await field(p, 'Kateqoriya adı').fill('Elşən Quliyev');
    await dlg(p).locator('button[type=submit]').click(); await wait(p, 700);
    show('E rename clash', await errors(p));
  });

  await run('drawer', async () => {
    for (const email of ['sahib@shoomla.az', 'operator@shoomla.az']) {
      const p = await start(browser, '/registry/customers', width, email);
      await navTo(p, width, '/field-work'); await wait(p, 800);
      await p.getByRole('button', { name: 'Yeni iş qeydi' }).first().click(); await wait(p, 800);
      const who = dlg(p).locator('input[role=combobox][id*="-who-"]').first();
      await who.click(); await wait(p, 300);
      const add = dlg(p).getByRole('button', { name: '+ Yeni işçi/kateqoriya əlavə et… (tam forma)' });
      show(`D ${email} add row`, await add.count());
      if (!(await add.count())) continue;
      await add.click(); await wait(p, 500);
      show('D form', (await dialogInfo(p)).text.slice(0, 4));
      await field(p, 'Kateqoriya adı').fill('QA Drawer'); await field(p, 'Günəmuzd qiyməti — kişi').fill('27');
      await clearToasts(p);
      await dlg(p).locator('button[type=submit]').click();
      show('D toast', await toastAfter(p));
      await wait(p, 600);
      show('D crew value', await dlg(p).locator('input[role=combobox][id*="-who-"]').first().inputValue());
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
