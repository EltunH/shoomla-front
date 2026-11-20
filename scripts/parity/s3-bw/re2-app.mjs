// Group RE sub-slice RE2 (docs/inventory/drafts/registry-role-editor-re.md RE2-1 .. RE2-17): the «əlavə icazə» toggles
// under the module rows of the role modal. The toggles have no prototype (P:4153-4159 has only the segment); their row
// and switch follow the prototype's kassa switch row (P:4424, switch P:9606), so that row is measured on the prototype
// (owner data, Sahib, «Kassa icazəsi» of Kamran Vəliyev on Quba Bağı) and compared with every toggle row of the app's
// Operator modal (http://localhost:5173, dev server `npx vite`, sahib@, header farm Quba Bağı): row box, padding,
// border, radius, font; switch size and on / off colours; the hint. Then the app's behaviour: rows stacked under their
// module (RE2-13), one PUT per switch with the body keys (RE2-5), the toast, Sahə işləri Tam → Baxır locking «Planı
// ləğv» (RE2-9), back to Tam (RE2-10), the Baxış modal (RE2-12), the matrix after a toggle (RE2-14); every /v1 answer
// >= 400, console errors, overflow of the page and of the modal. The prototype page is a throw-away context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-bw/re2-app.mjs [width] > scripts/parity/s3-bw/out/re2-app-<width>.txt
import { openApp } from '../proto.mjs';
import { chromium, openAs, regTab, wait } from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

/** Row and switch styles of one switch row (`row` the clickable row, `sw` the 40×22 track). */
const rowStyle = (row, sw, knob) => {
  const box = (e) => {
    const r = e.getBoundingClientRect();
    return `${Math.round(r.width)}x${Math.round(r.height)}`;
  };
  const c = getComputedStyle(row);
  const s = getComputedStyle(sw);
  const k = knob ? getComputedStyle(knob) : null;
  return {
    row: `${box(row)} minH ${c.minHeight} pad ${c.padding} border ${c.borderTopWidth} ${c.borderTopColor} radius ${c.borderRadius} bg ${c.backgroundColor} font ${c.fontSize}/${c.fontWeight} ${c.color} cursor ${c.cursor}`,
    switch: `${box(sw)} radius ${s.borderRadius} bg ${s.backgroundColor}`,
    knob: k ? `${box(knob)} bg ${k.backgroundColor}` : '-',
  };
};

// --- prototype: the kassa switch row ----------------------------------------------------------------------------------
{
  const p = await openAs(browser, width);
  await regTab(p, width, 'users');
  await p
    .locator('main table')
    .first()
    .locator('tbody tr', { hasText: 'Kamran Vəliyev' })
    .first()
    .locator('td')
    .nth(4)
    .locator('button')
    .click();
  await wait(p, 700);
  const measure = () =>
    p.evaluate(`(() => {
      const rowStyle = ${rowStyle.toString()};
      const ov = [...document.querySelectorAll('div')].find((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '65');
      const row = [...ov.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Pul verir');
      const sw = row.lastElementChild;
      return rowStyle(row, sw, sw.firstElementChild);
    })()`);
  show('P kassa row (off)', await measure());
  await p
    .locator('button', { hasText: 'Pul verir' })
    .first()
    .click();
  await wait(p, 500);
  show('P kassa row (on)', await measure());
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
  if (url.pathname.startsWith('/v1/roles') && r.method() !== 'GET')
    writes.push(`${r.method()} ${url.pathname} ${r.postData()}`);
});
await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
const operatorColumn = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('table[aria-label="Rol – icazə matrisi"] tbody tr')].map((r) => r.querySelectorAll('td')[1].textContent).join(''),
  );
const columnBefore = await operatorColumn();
await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
const dialog = page.getByRole('dialog');
await dialog.waitFor();
await wait(page, 400);

const appRows = () =>
  page.evaluate(`(() => {
    const rowStyle = ${rowStyle.toString()};
    const card = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
    const groups = [...card.querySelectorAll('[role=group]')];
    return {
      card: { scrollW: card.scrollWidth, clientW: card.clientWidth, scrollH: card.scrollHeight, clientH: card.clientHeight },
      rows: [...card.querySelectorAll('[role=switch]')].map((sw) => {
        const label = sw.closest('label');
        const name = sw.getAttribute('aria-label');
        const module = name.split(': ')[0];
        const group = groups.find((g) => g.getAttribute('aria-label') === module);
        const moduleRow = group.parentElement;
        const next = groups[groups.indexOf(group) + 1]?.parentElement;
        const [lx, ly, lw, lh] = box(label);
        const [mx, my, mw, mh] = box(moduleRow);
        const hint = [...label.querySelectorAll('span span')].find((s) => s.textContent === 'Tam səviyyəsində açılır');
        const hs = hint && getComputedStyle(hint);
        const text = label.firstElementChild.firstChild.textContent;
        const tb = label.firstElementChild.getBoundingClientRect();
        return {
          name,
          checked: sw.getAttribute('aria-checked'),
          disabled: sw.disabled,
          style: rowStyle(label, sw, sw.firstElementChild),
          opacity: getComputedStyle(sw).opacity,
          // RE2-13: under its module row, inside the module's width, before the next module.
          under: ly >= my + mh && lx >= mx && lx + lw <= mx + mw && (!next || ly + lh <= next.getBoundingClientRect().y),
          textFitsBeforeSwitch: Math.round(tb.right) <= Math.round(sw.getBoundingClientRect().left),
          text,
          hint: hint ? hint.textContent + ' ' + hs.fontSize + '/' + hs.fontWeight + ' ' + hs.color : '-',
        };
      }),
    };
  })()`);

const first = await appRows();
show('A modal scroll', first.card);
show('A toggle rows', first.rows.length);
for (const r of first.rows)
  console.log(
    `  ${r.name} | checked ${r.checked} disabled ${r.disabled} opacity ${r.opacity} under ${r.under} textFits ${r.textFitsBeforeSwitch}\n    row ${r.style.row}\n    switch ${r.style.switch} knob ${r.style.knob}\n    hint ${r.hint}`,
  );

// The card is capped at 86vh (P:4148): its body scrolls, and the last module row is reachable.
show('A body scroll', await page.evaluate(() => {
  const card = [...document.querySelectorAll('[role=dialog]')].at(-1);
  const body = [...card.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
  if (!body) return 'no scrolling body';
  body.scrollTop = body.scrollHeight;
  const last = card.querySelector('[role=group][aria-label="Audit jurnalı"]').getBoundingClientRect();
  const b = body.getBoundingClientRect();
  return `body ${body.scrollHeight}/${body.clientHeight} scrollX ${body.scrollWidth > body.clientWidth}; Audit jurnalı segment visible after scroll: ${last.top >= b.top && last.bottom <= b.bottom + 1}`;
}));
await page.evaluate(() => {
  const card = [...document.querySelectorAll('[role=dialog]')].at(-1);
  for (const e of card.querySelectorAll('*')) e.scrollTop = 0;
});

const sw = (name) => dialog.getByRole('switch', { name });
const stateOf = async (name) => ({
  checked: await sw(name).getAttribute('aria-checked'),
  disabled: await sw(name).isDisabled(),
});
// RE2-5: switch the day rate on.
await sw('Sahə işləri: Günlük haqqı dəyişə bilər').click();
await wait(page, 900);
show('A RE2-5 day rate on', {
  writes,
  state: await stateOf('Sahə işləri: Günlük haqqı dəyişə bilər'),
  toasts: await page.locator('[data-toast]').allInnerTexts(),
});
// RE2-9: Sahə işləri Tam → Baxır: «Planı ləğv» off and locked by the answer.
const writesBefore = writes.length;
await dialog.getByRole('button', { name: 'Sahə işləri: Baxır' }).click();
await wait(page, 900);
show('A RE2-9 Sahə işləri Baxır', {
  writes: writes.slice(writesBefore),
  cancel: await stateOf('Sahə işləri: Planı ləğv edə bilər'),
  dayRate: await stateOf('Sahə işləri: Günlük haqqı dəyişə bilər'),
});
// RE2-10: back to Tam: unlocked, still off.
await dialog.getByRole('button', { name: 'Sahə işləri: Tam' }).click();
await wait(page, 900);
show('A RE2-10 Sahə işləri Tam', {
  cancel: await stateOf('Sahə işləri: Planı ləğv edə bilər'),
  dayRate: await stateOf('Sahə işləri: Günlük haqqı dəyişə bilər'),
});
// RE2-14: the matrix after the toggle changes.
await dialog.getByRole('button', { name: 'Bağla', exact: true }).click();
await wait(page, 600);
show('A RE2-14 Operator column', { before: columnBefore, after: await operatorColumn() });
// RE2-12: Baxış.
await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Baxış' }).click();
await dialog.waitFor();
await wait(page, 400);
const viewer = await appRows();
show(
  'A RE2-12 Baxış',
  viewer.rows.map((r) => `${r.name} ${r.checked}${r.disabled ? ' disabled' : ''}`),
);
show('A Baxış modal scroll', viewer.card);
await dialog.getByRole('button', { name: 'Bağla', exact: true }).click();
await wait(page, 400);
show('A page overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));
show('A writes (all)', writes);
show('A bad', bad);
await browser.close();
