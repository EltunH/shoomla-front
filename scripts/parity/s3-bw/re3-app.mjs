// Group RE sub-slice RE3 (docs/inventory/drafts/registry-role-editor-re.md RE3-1 .. RE3-20): «Yeni rol» and «Rolu sil»
// measured element by element on the prototype (owner data, Sahib on Quba Bağı; form `sysrole` P:16344 on the catalogue
// frame P:4226-4264, the role modal's delete row P:4160-4175) and on the app (http://localhost:5173, dev server
// `npx vite`, sahib@, header farm Quba Bağı): the card head button, the form card, title, ×, label, input, the two
// buttons disabled / enabled; the new column; the new role's «Rolu sil» row; the used note after a user takes the role;
// the delete ask. Then the app's behaviour: the duplicate refusal under the field, Escape / outside click, one POST with
// its body keys, the toast, the user form's options, one DELETE on a double click, the column gone; every /v1 answer
// >= 400 (the duplicate's 409 is the intended one), console errors, overflow. The prototype page is a throw-away
// context: the owner file is never written.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-bw/re3-app.mjs [width] > scripts/parity/s3-bw/out/re3-app-<width>.txt
import { openApp } from '../proto.mjs';
import {
  chromium,
  clickBtn,
  fillOv,
  lastAudit,
  openAs,
  regTab,
  selectOv,
  stored,
  wait,
} from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const NAME = 'QA RE Rol';

// STYLE and CARD are this script's own source text, evaluated inside the page (a function cannot be passed to
// page.evaluate); nothing from the page or the network is evaluated.
/** Box and style of one element (relative to `origin` when given). */
const STYLE = `(e, origin) => {
  if (!e) return '-';
  const r = e.getBoundingClientRect();
  const o = origin ? origin.getBoundingClientRect() : { x: 0, y: 0 };
  const c = getComputedStyle(e);
  return [
    Math.round(r.x - o.x) + ',' + Math.round(r.y - o.y) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height),
    'font ' + c.fontSize + '/' + c.fontWeight + ' ' + c.color + ' lh ' + c.lineHeight,
    'bg ' + c.backgroundColor,
    'border ' + c.borderTopWidth + ' ' + c.borderTopColor + ' radius ' + c.borderRadius,
    'pad ' + c.padding,
    'cursor ' + c.cursor + ' opacity ' + c.opacity,
  ].join(' | ');
}`;

/** The top card: the prototype's last fixed overlay child, the app's last dialog. */
const CARD = `(side) => side === 'proto'
  ? [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed'
      && /rgba\\(15, 23, 42, 0\\.5\\)/.test(getComputedStyle(e).backgroundColor) && e.getBoundingClientRect().width > 0)
      .at(-1)?.firstElementChild
  : [...document.querySelectorAll('[role=dialog]')].at(-1)`;

/** The «Yeni rol» form: card, title, ×, label, input, buttons, texts. */
const measureForm = (p, side) =>
  p.evaluate(
    ([side, STYLE, CARD]) => {
      const sty = eval(STYLE);
      const card = eval(CARD)(side);
      if (!card) return null;
      const deepest = (start) =>
        [...card.querySelectorAll('*')].filter((e) => e.innerText?.trim().startsWith(start)).at(-1);
      const button = (text) => [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === text);
      const input = card.querySelector('input');
      const close = side === 'proto' ? card.firstElementChild.querySelector('button') : card.querySelector('button[aria-label="Bağla"]');
      return {
        card: `${sty(card)} | scroll ${card.scrollHeight}/${card.clientHeight}`,
        title: `${deepest('Yeni rol')?.innerText.trim()} | ${sty(deepest('Yeni rol'), card)}`,
        close: sty(close, card),
        label: `${deepest('Rol adı')?.innerText.trim()} | ${sty(deepest('Rol adı'), card)}`,
        input: `ph «${input?.placeholder}» max ${input?.maxLength} | ${sty(input, card)}`,
        add: sty(button('Əlavə et'), card),
        cancel: sty(button('Ləğv et'), card),
        texts: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        focus: `${document.activeElement?.tagName} ${document.activeElement?.placeholder ?? document.activeElement?.getAttribute('aria-label') ?? ''}`,
      };
    },
    [side, STYLE, CARD],
  );

/** The role modal's end: «Rolu sil» or the used note, its strip, the card's bottom. */
const measureEnd = (p, side) =>
  p.evaluate(
    ([side, STYLE, CARD]) => {
      const sty = eval(STYLE);
      const card = eval(CARD)(side);
      if (!card) return null;
      const del = [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Rolu sil');
      const note = [...card.querySelectorAll('*')].filter((e) => e.innerText?.trim().startsWith('Bu rolda')).at(-1);
      const strip = (del ?? note)?.parentElement;
      const sc = strip ? getComputedStyle(strip) : null;
      const cr = card.getBoundingClientRect();
      return {
        delete: del ? `${sty(del, card)} | icon ${del.querySelector('svg, i') ? Math.round(del.querySelector('svg, i').getBoundingClientRect().width) : '-'}` : '-',
        note: note ? `${note.innerText.trim()} | ${sty(note, card)}` : '-',
        strip: strip
          ? `${sty(strip, card)} | border-top ${sc.borderTopWidth} ${sc.borderTopColor} | position ${sc.position} | gap to card bottom ${Math.round(cr.bottom - strip.getBoundingClientRect().bottom)}`
          : '-',
        card: `${Math.round(cr.width)}x${Math.round(cr.height)}`,
        title: [...card.querySelectorAll('*')].filter((e) => e.innerText?.trim().startsWith('Rol icazələri')).at(-1)?.innerText.trim(),
      };
    },
    [side, STYLE, CARD],
  );

/** The delete ask: the prototype's row in the modal, the app's confirm dialog. */
const measureAsk = (p, side) =>
  p.evaluate(
    ([side, STYLE, CARD]) => {
      const sty = eval(STYLE);
      const card = eval(CARD)(side);
      if (!card) return null;
      const button = (text) => [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === text);
      const ask = [...card.querySelectorAll('*')].filter((e) => /rolu silinsin\?$/.test(e.innerText?.trim() ?? '')).at(-1);
      return {
        ask: `${ask?.innerText.trim()} | ${sty(ask, card)}`,
        cancel: sty(button('İmtina'), card),
        yes: sty(button('Bəli, sil'), card),
      };
    },
    [side, STYLE, CARD],
  );

const headStyle = (p, side) =>
  p.evaluate(
    ([side, STYLE]) => {
      const sty = eval(STYLE);
      const b = [...document.querySelectorAll('main button')].find((x) => x.innerText.trim() === 'Yeni rol' && x.getBoundingClientRect().width > 0);
      return `${side} ${sty(b)} | disabled ${b?.disabled}`;
    },
    [side, STYLE],
  );

const lastColumn = (p, side) =>
  p.evaluate((side) => {
    const table = side === 'proto' ? document.querySelectorAll('main table')[1] : document.querySelector('table[aria-label="Rol – icazə matrisi"]');
    const heads = [...table.querySelectorAll('thead th')];
    const i = heads.length - 1;
    const cells = [...table.querySelectorAll('tbody tr')].map((r) => r.children[i]);
    const c = getComputedStyle(cells[0]);
    return `${heads[i].innerText.trim()} | ${cells.map((x) => x.innerText.trim()).join('')} | cell ${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding}`;
  }, side);

const P = {};
const A = {};
// --- prototype -------------------------------------------------------------------------------------------------------
{
  const p = await openAs(browser, width);
  await regTab(p, width, 'users');
  P.head = await headStyle(p, 'proto');
  await p.locator('main button', { hasText: 'Yeni rol' }).click();
  await wait(p, 500);
  P.formEmpty = await measureForm(p, 'proto');
  await fillOv(p, 0, '  ab  ');
  P.formReady = await measureForm(p, 'proto');
  await fillOv(p, 0, 'aqronom');
  await clickBtn(p, 'Əlavə et');
  await wait(p, 400);
  P.duplicate = await p.evaluate(() => [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).zIndex === '130' && getComputedStyle(e).position === 'fixed')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
  await fillOv(p, 0, `  ${NAME}  `);
  await clickBtn(p, 'Əlavə et');
  await wait(p, 700);
  P.created = { roles: await stored(p, 'userRoles'), audit: (await lastAudit(p))[0] };
  await p.waitForTimeout(3300);
  P.column = await lastColumn(p, 'proto');
  const openRole = () =>
    p.evaluate((rn) => {
      const th = [...document.querySelectorAll('main th')].find((h) => h.textContent.trim() === rn);
      th?.querySelector('button')?.click();
    }, NAME);
  const closeRole = () =>
    p.evaluate(([CARD]) => eval(CARD)('proto')?.firstElementChild.querySelector('button')?.click(), [CARD]);
  await openRole();
  await wait(p, 500);
  P.endFree = await measureEnd(p, 'proto');
  await closeRole();
  await wait(p, 300);
  // A user takes the role → the used note.
  await p.locator('main button', { hasText: 'Yeni istifadəçi' }).first().click();
  await wait(p, 500);
  await fillOv(p, 0, 'QA RE İstifadəçi');
  await fillOv(p, 1, 'qare3@agroshefa.az');
  await selectOv(p, 0, NAME);
  await clickBtn(p, 'Əlavə et');
  await wait(p, 600);
  await p.waitForTimeout(3300);
  await openRole();
  await wait(p, 500);
  P.endUsed = await measureEnd(p, 'proto');
  await closeRole();
  await wait(p, 300);
  await p.locator('main table').first().locator('tbody tr', { hasText: 'QA RE İstifadəçi' }).first().locator('button[title="Redaktə et"]').click();
  await wait(p, 500);
  await selectOv(p, 0, 'Baxış');
  await clickBtn(p, 'Yadda saxla');
  await wait(p, 600);
  await p.waitForTimeout(3300);
  await openRole();
  await wait(p, 500);
  await clickBtn(p, 'Rolu sil');
  await wait(p, 300);
  P.ask = await measureAsk(p, 'proto');
  await p.context().close();
}

// --- app -------------------------------------------------------------------------------------------------------------
const page = await openApp(browser, '/registry/users', width);
const bad = [];
const writes = [];
page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 160)}`));
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
page.on('request', (r) => {
  const url = new URL(r.url());
  if (url.pathname.startsWith('/v1/custom-roles') && r.method() !== 'GET') writes.push(`${r.method()} ${url.pathname} ${r.postData() ?? ''}`);
});
await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
await wait(page, 500);
A.head = await headStyle(page, 'app');
await page.getByRole('button', { name: 'Yeni rol', exact: true }).click();
await page.getByRole('dialog', { name: 'Yeni rol' }).waitFor();
await wait(page, 400);
A.formEmpty = await measureForm(page, 'app');
const form = page.getByRole('dialog', { name: 'Yeni rol' });
const field = form.getByLabel(/^Rol adı/);
await field.fill('  ab  ');
await wait(page, 400);
A.formReady = await measureForm(page, 'app');
await field.fill('R'.repeat(130));
A.typed130 = await field.evaluate((e) => e.value.length);
await page.keyboard.press('Escape');
await wait(page, 300);
await page.mouse.click(5, 5);
await wait(page, 300);
A.escapeOutside = await form.count();
await field.fill('aqronom');
await form.getByRole('button', { name: 'Əlavə et' }).click();
await wait(page, 700);
A.duplicate = await page.evaluate(([STYLE, CARD]) => {
  const sty = eval(STYLE);
  const card = eval(CARD)('app');
  const err = [...card.querySelectorAll('*')].filter((e) => e.innerText?.trim().endsWith('adlı rol artıq var.')).at(-1);
  return `${err?.innerText.trim()} | ${sty(err, card)}`;
}, [STYLE, CARD]);
await field.fill(`  ${NAME}  `);
await form.getByRole('button', { name: 'Əlavə et' }).dblclick();
await wait(page, 900);
A.created = { writes: [...writes], toasts: await page.locator('[data-toast]').allInnerTexts(), formOpen: await form.count() };
A.column = await lastColumn(page, 'app');
const openRole = async () => {
  await page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${NAME}` }).click();
  await page.getByRole('dialog', { name: `Rol icazələri — ${NAME}` }).waitFor();
  await wait(page, 400);
};
const closeRole = async () => {
  await page.getByRole('dialog', { name: `Rol icazələri — ${NAME}` }).getByRole('button', { name: 'Bağla', exact: true }).click();
  await wait(page, 400);
};
await openRole();
A.endFree = await measureEnd(page, 'app');
await closeRole();
// A user takes the role through the user form → the used note, the users table pill.
await page.getByRole('button', { name: 'Yeni istifadəçi' }).click();
const userForm = page.getByRole('dialog', { name: 'Yeni istifadəçi' });
await userForm.waitFor();
A.userFormOptions = await userForm.getByLabel(/^Rol/).evaluate((s) => [...s.options].map((o) => o.text));
await userForm.getByLabel(/^Ad Soyad/).fill('QA RE İstifadəçi');
await userForm.getByLabel(/^E-poçt/).fill('qare3@shoomla.az');
await userForm.getByLabel(/^Rol/).selectOption({ label: NAME });
await userForm.getByRole('button', { name: 'Əlavə et' }).click();
await wait(page, 900);
A.userPill = await page.evaluate(() => {
  const row = [...document.querySelectorAll('table[aria-label="İstifadəçilər"] tbody tr')].find((r) => r.innerText.includes('QA RE İstifadəçi'));
  const pill = [...(row?.querySelectorAll('span') ?? [])].find((s) => s.innerText.trim() === 'QA RE Rol');
  if (!pill) return '-';
  const c = getComputedStyle(pill);
  return `${pill.innerText} | ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} pad ${c.padding}`;
});
await openRole();
A.endUsed = await measureEnd(page, 'app');
await closeRole();
await page.getByRole('button', { name: 'Redaktə et: QA RE İstifadəçi' }).click();
const editForm = page.getByRole('dialog', { name: 'Redaktə — istifadəçi' });
await editForm.waitFor();
await editForm.getByLabel(/^Rol/).selectOption({ label: 'Baxış' });
await editForm.getByRole('button', { name: 'Yadda saxla' }).click();
await wait(page, 900);
await openRole();
A.endAfterMove = await measureEnd(page, 'app');
await page.getByRole('button', { name: 'Rolu sil' }).click();
await page.getByRole('dialog', { name: `«${NAME}» rolu silinsin?` }).waitFor();
await wait(page, 300);
A.ask = await measureAsk(page, 'app');
A.askTexts = await page.getByRole('dialog', { name: `«${NAME}» rolu silinsin?` }).innerText();
await page.getByRole('button', { name: 'İmtina' }).click();
await wait(page, 300);
A.afterCancel = { dialogs: await page.getByRole('dialog').count(), writes: writes.filter((w) => w.startsWith('DELETE')).length };
await page.getByRole('button', { name: 'Rolu sil' }).click();
await page.getByRole('button', { name: 'Bəli, sil' }).dblclick();
const deletedToast = await page
  .getByText(`${NAME} rolu silindi`)
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
await wait(page, 600);
A.deleted = {
  deletes: writes.filter((w) => w.startsWith('DELETE')).length,
  toast: deletedToast,
  dialogs: await page.getByRole('dialog').count(),
  heads: await page.evaluate(() => [...document.querySelectorAll('table[aria-label="Rol – icazə matrisi"] thead th')].map((h) => h.innerText.trim())),
};
await page.getByRole('button', { name: 'Yeni istifadəçi' }).click();
await page.getByRole('dialog', { name: 'Yeni istifadəçi' }).waitFor();
A.userFormAfterDelete = await page.getByRole('dialog', { name: 'Yeni istifadəçi' }).getByLabel(/^Rol/).evaluate((s) => [...s.options].map((o) => o.text));
await page.getByRole('dialog', { name: 'Yeni istifadəçi' }).getByRole('button', { name: 'Ləğv et' }).click();
A.overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
A.writes = writes;
A.bad = bad;
await browser.close();

// --- output: prototype and app side by side ---------------------------------------------------------------------------
const pair = (tag, p, a) => console.log(`${tag}\n  P ${typeof p === 'string' ? p : JSON.stringify(p)}\n  A ${typeof a === 'string' ? a : JSON.stringify(a)}`);
pair('head button', P.head, A.head);
for (const state of ['formEmpty', 'formReady'])
  for (const key of ['card', 'title', 'close', 'label', 'input', 'add', 'cancel', 'texts', 'focus'])
    pair(`${state}.${key}`, P[state]?.[key], A[state]?.[key]);
pair('duplicate', P.duplicate, A.duplicate);
pair('created', P.created, A.created);
pair('new column', P.column, A.column);
for (const state of ['endFree', 'endUsed'])
  for (const key of ['title', 'delete', 'note', 'strip', 'card']) pair(`${state}.${key}`, P[state]?.[key], A[state]?.[key]);
for (const key of ['ask', 'cancel', 'yes']) pair(`ask.${key}`, P.ask?.[key], A.ask?.[key]);
show('A typed 130 → length', A.typed130);
show('A Escape + outside click, form still open', A.escapeOutside);
show('A user form options', A.userFormOptions);
show('A users table pill', A.userPill);
show('A end after the user moved to Baxış', A.endAfterMove);
show('A ask texts', A.askTexts);
show('A after İmtina', A.afterCancel);
show('A deleted (double click)', A.deleted);
show('A user form after delete', A.userFormAfterDelete);
show('A overflow', A.overflow);
show('A writes', A.writes);
show('A bad', A.bad);
