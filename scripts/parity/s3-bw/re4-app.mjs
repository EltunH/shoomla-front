// Group RE sub-slice RE4 (docs/inventory/drafts/registry-role-editor-re.md RE4-1 .. RE4-18): a matrix per farm,
// «Başqa bağdan köçür», a role per farm in the user form and the users table, the sign-in refusal by the farm roles.
// None of these has a prototype counterpart (the prototype matrix is organisation-wide and a user has one role, live
// L-4, P:16343): the app is measured against its own siblings (the copy button against «Yeni rol», the copy dialog on
// the ConfirmDialog frame, a farm's role select against the «Rol» select, the farm pills against the role pill) and
// checked for its behaviour: one POST per copy with the declared keys, the toast, the copied cell, the user form's
// body, the role column per header farm, the login refusal text (P:16731) in a fresh context; every /v1 answer >= 400,
// console errors, page overflow. The prototype's own elements of the same screens are re-measured by re1-app / re2-app
// / re3-app. App: http://localhost:5173 (`npx vite`), sahib@, header farm Quba Bağı.
// Usage: node scripts/parity/s3-bw/re4-app.mjs [width] > scripts/parity/s3-bw/out/re4-app-<width>.txt
import { openApp } from '../proto.mjs';
import { chromium, wait } from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

// STYLE is this script's own source text, evaluated inside the page; nothing from the page is evaluated.
const STYLE = `(e) => {
  if (!e) return '-';
  const r = e.getBoundingClientRect();
  const c = getComputedStyle(e);
  return [
    Math.round(r.x) + ',' + Math.round(r.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height),
    'font ' + c.fontSize + '/' + c.fontWeight + ' ' + c.color,
    'bg ' + c.backgroundColor,
    'border ' + c.borderTopWidth + ' ' + c.borderTopColor + ' radius ' + c.borderRadius,
    'pad ' + c.padding,
  ].join(' | ');
}`;
const style = (locator) => locator.evaluate((e, s) => eval(s)(e), STYLE);
const overflow = (p) =>
  p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

const page = await openApp(browser, '/registry/users', width);
const bad = [];
const writes = [];
page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 160)}`));
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
page.on('request', (r) => {
  const url = new URL(r.url());
  if (/\/v1\/(roles|users)/.test(url.pathname) && r.method() !== 'GET')
    writes.push(`${r.method()} ${url.pathname} ${r.postData() ?? ''}`);
});
const pickFarm = async (name) => {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await wait(page, 600);
};
const matrix = page.getByRole('table', { name: 'Rol – icazə matrisi' });
const operatorCell = (module) =>
  page.evaluate((module) => {
    const table = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
    const heads = [...table.querySelectorAll('thead th')].map((h) => h.textContent.trim());
    const row = [...table.querySelectorAll('tbody tr')].find((tr) => tr.querySelector('th').innerText.trim() === module);
    return row.querySelectorAll('td')[heads.indexOf('Operator') - 1].innerText.trim();
  }, module);

// RE4-1: Operator · Texnika Tam on Şamaxı; Quba keeps its own.
await pickFarm('Şamaxı Bağı');
await matrix.waitFor();
await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
const modal = page.getByRole('dialog', { name: 'Rol icazələri — Operator' });
await modal.getByRole('button', { name: 'Texnika: Tam' }).click();
await wait(page, 700);
await modal.getByRole('button', { name: 'Bağla', exact: true }).click();
await wait(page, 400);
show('RE4-1 Şamaxı Operator · Texnika', await operatorCell('Texnika'));
await pickFarm('Quba Bağı');
await matrix.waitFor();
show('RE4-1 Quba Operator · Texnika', await operatorCell('Texnika'));

// Card head: «Başqa bağdan köçür» next to «Yeni rol», the same button style.
const copyButton = page.getByRole('button', { name: 'Başqa bağdan köçür' });
const newRole = page.getByRole('button', { name: 'Yeni rol', exact: true });
show('head copy', await style(copyButton));
show('head new role', await style(newRole));
show('head h2', await style(page.getByRole('heading', { name: 'Rol – icazə matrisi' })));

// RE4-3: the dialog before and after a pick.
await copyButton.click();
const dialog = page.getByRole('dialog', { name: 'Başqa bağdan köçür' });
await dialog.waitFor();
await wait(page, 400);
const select = dialog.getByLabel(/^Hansı bağdan/);
const confirm = dialog.getByRole('button', { name: 'Köçür' });
show('dialog card', await style(dialog));
show('dialog title', await style(dialog.getByRole('heading', { name: 'Başqa bağdan köçür' })));
show('dialog select', await style(select));
show('dialog options', await select.evaluate((s) => [...s.options].map((o) => o.text)));
show('dialog Köçür (no pick)', `${await confirm.isDisabled() ? 'disabled' : 'enabled'} | ${await style(confirm)}`);
show('dialog Ləğv et', await style(dialog.getByRole('button', { name: 'Ləğv et' })));
await select.selectOption({ label: 'Şamaxı Bağı' });
await wait(page, 200);
show('dialog Köçür (picked)', `${await confirm.isDisabled() ? 'disabled' : 'enabled'} | ${await style(confirm)}`);
show('dialog texts', (await dialog.innerText()).split('\n').map((t) => t.trim()).filter(Boolean));
show('dialog overflow', await dialog.evaluate((e) => e.scrollWidth > e.clientWidth));
// RE4-5, RE4-6: a double click, one POST.
await confirm.dblclick();
await wait(page, 1200);
show('RE4-5 copy writes', writes.filter((w) => w.includes('/roles/copy')));
show('RE4-5 toasts', await page.locator('[data-toast]').allInnerTexts());
show('RE4-5 dialog open', await dialog.count());
show('RE4-5 Quba Operator · Texnika after copy', await operatorCell('Texnika'));

// RE4-9 .. RE4-11: a user with a role per farm through the form.
writes.length = 0;
await page.getByRole('button', { name: 'Yeni istifadəçi' }).click();
const form = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
await form.waitFor();
await form.getByLabel(/^Ad Soyad/).fill('QA RE4 Nəfər');
await form.getByLabel(/^E-poçt/).fill('qa.re4@shoomla.az');
show('form role select (Bütün bağlar)', await style(form.getByLabel(/^Rol/)));
await form.getByRole('checkbox', { name: 'Bütün bağlar' }).click();
await form.getByRole('checkbox', { name: 'Quba Bağı' }).click();
await form.getByRole('checkbox', { name: 'Şamaxı Bağı' }).click();
await wait(page, 300);
const quba = form.getByLabel(/^Quba Bağı — rol/);
const shamakhi = form.getByLabel(/^Şamaxı Bağı — rol/);
show('form Quba role select', await style(quba));
show('form Quba label', await style(form.getByText('Quba Bağı — rol')));
show('form Əlavə et (no roles)', await form.getByRole('button', { name: 'Əlavə et' }).isDisabled());
await quba.selectOption('MANAGER');
await shamakhi.selectOption('VIEWER');
show('form overflow', await form.evaluate((e) => e.scrollWidth > e.clientWidth));
show('form card', await style(form));
await form.getByRole('button', { name: 'Əlavə et' }).click();
await wait(page, 1200);
show('RE4-9 create writes', writes);
show('RE4-9 toasts', await page.locator('[data-toast]').allInnerTexts());

// RE4-12: the role column on Quba, Şamaxı, «Bütün bağlar».
const roleCellOf = (name) =>
  page.evaluate((name) => {
    const table = document.querySelector('table[aria-label="İstifadəçilər"]');
    const row = [...table.querySelectorAll('tbody tr')].find((tr) => tr.innerText.includes(name));
    return [...row.querySelectorAll('td')[1].querySelectorAll('span')].map((s) => s.innerText.trim()).join(' | ') ||
      row.querySelectorAll('td')[1].innerText.trim();
  }, name);
const pillStyle = (name) =>
  page.evaluate(
    ([name, s]) => {
      const table = document.querySelector('table[aria-label="İstifadəçilər"]');
      const row = [...table.querySelectorAll('tbody tr')].find((tr) => tr.innerText.includes(name));
      return [...row.querySelectorAll('td')[1].querySelectorAll('span')].map((e) => eval(s)(e));
    },
    [name, STYLE],
  );
show('RE4-12 Quba: QA RE4 / Rəşad', [await roleCellOf('QA RE4 Nəfər'), await roleCellOf('Rəşad Hüseynov')]);
show('RE4-12 Quba pill', await pillStyle('QA RE4 Nəfər'));
await pickFarm('Şamaxı Bağı');
show('RE4-12 Şamaxı: QA RE4 / Rəşad', [await roleCellOf('QA RE4 Nəfər'), await roleCellOf('Rəşad Hüseynov')]);
await pickFarm('Bütün bağlar');
show('RE4-12 Bütün bağlar: QA RE4 / Leyla', [await roleCellOf('QA RE4 Nəfər'), await roleCellOf('Leyla Məmmədova')]);
show('RE4-12 Bütün bağlar pills', await pillStyle('QA RE4 Nəfər'));
show('RE4-2 Bütün bağlar copy disabled', await copyButton.isDisabled());
show('page overflow', await overflow(page));

// RE4-11: the edit opens with the farm roles; one PATCH.
writes.length = 0;
await page.getByRole('button', { name: 'Redaktə et: QA RE4 Nəfər' }).click();
const edit = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
await edit.waitFor();
show('RE4-11 edit farm roles', [
  await edit.getByLabel(/^Quba Bağı — rol/).inputValue(),
  await edit.getByLabel(/^Şamaxı Bağı — rol/).inputValue(),
]);
await edit.getByLabel(/^Şamaxı Bağı — rol/).selectOption('AGRONOMIST');
await edit.getByRole('button', { name: 'Yadda saxla' }).click();
await wait(page, 1200);
show('RE4-11 edit writes', writes);
show('RE4-11 toasts', await page.locator('[data-toast]').allInnerTexts());
show('A bad', bad);
await page.context().close();

// RE4-14: the Operator's modules all «Görmür» on Quba → operator@ is refused with the prototype text (P:16731).
const owner = await openApp(browser, '/registry/users', width);
await owner.getByRole('button', { name: /^Bağ seçimi/ }).click();
await owner.getByRole('menuitemradio', { name: /Quba Bağı/ }).click();
await owner.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
await owner.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
const opModal = owner.getByRole('dialog', { name: 'Rol icazələri — Operator' });
for (const module of ['Sahə işləri', 'Materiallar & Anbar', 'Suvarma & Göllər', 'Texnika']) {
  await opModal.getByRole('button', { name: `${module}: Görmür` }).click();
  await wait(owner, 700);
}
// The mock store lives in this page (a reload resets it): sign out through the app and in as operator@.
await opModal.getByRole('button', { name: 'Bağla', exact: true }).click();
await wait(owner, 400);
const ownerBad = [];
owner.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && ownerBad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
if (width < 768) {
  await owner.getByRole('button', { name: 'Menyunu aç' }).click();
  await wait(owner, 400);
}
await owner.getByRole('button', { name: 'Çıxış' }).last().click();
await owner.getByLabel('E-poçt').waitFor({ timeout: 8000 });
await owner.getByLabel('E-poçt').fill('operator@shoomla.az');
await owner.getByLabel('Parol').fill('demo1234');
await owner.getByRole('button', { name: 'Daxil ol' }).click();
await wait(owner, 1200);
show('RE4-14 toasts', await owner.locator('[data-toast]').allInnerTexts());
show('RE4-14 toast style', await owner.locator('[data-toast]').first().evaluate((e, s) => eval(s)(e), STYLE).catch(() => '-'));
show('RE4-14 path', new URL(owner.url()).pathname);
show('RE4-14 callout', await owner.locator('[role=alert]').allInnerTexts());
show('RE4-14 answers >= 400', ownerBad);
await owner.context().close();
await browser.close();
