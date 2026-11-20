// Group RE sub-slice RE1 (docs/inventory/drafts/registry-role-editor-re.md RE1-1 .. RE1-19): the role modal «Rol
// icazələri — {role}» measured element by element on the prototype (owner data, Sahib on Quba Bağı, column «Operator
// (briqadir)») and on the app (http://localhost:5173, dev server `npx vite`, sahib@, header farm Quba Bağı, column
// «Operator»): card, title, ×, note, every module row, every segment button (box, colours, font). Then the app's
// behaviour: a pick (one PUT, body keys, toast, the cell ✓ and its tooltip), the same level again (no request), Escape
// and an outside click (stays), × (closes), «Bütün bağlar» (note, no read); every /v1 answer >= 400, console errors,
// overflow. The prototype page is a throw-away context: the owner file is never written.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-bw/re1-app.mjs [width] > scripts/parity/s3-bw/out/re1-app-<width>.txt
import { openApp } from '../proto.mjs';
import { chromium, openAs, regTab, wait } from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

/** Every measured element of the role modal; `side` picks the card (prototype overlay child / app dialog). */
const measure = (p, side) =>
  p.evaluate((side) => {
    const card =
      side === 'proto'
        ? [...document.querySelectorAll('div')]
            .filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '80')
            .at(-1)?.firstElementChild
        : [...document.querySelectorAll('[role=dialog]')].at(-1);
    if (!card) return null;
    const box = (e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const font = (e) => {
      const c = getComputedStyle(e);
      return `${c.fontSize}/${c.fontWeight} ${c.color}`;
    };
    const cc = getComputedStyle(card);
    const deepest = (start) =>
      [...card.querySelectorAll('*')].filter((e) => e.innerText?.trim().startsWith(start)).at(-1);
    const title = deepest('Rol icazələri');
    const close = side === 'proto' ? card.firstElementChild.querySelector('button') : card.querySelector('button[aria-label="Bağla"]');
    const note = deepest('Seçim dərhal');
    const rows = [...card.querySelectorAll('div')].filter(
      (d) => d.children.length === 2 && d.lastElementChild.querySelectorAll('button').length === 3,
    );
    return {
      card: `${box(card)} radius ${cc.borderRadius} pad ${cc.paddingTop} ${cc.paddingRight} border-top ${cc.borderTopWidth} scroll ${card.scrollHeight}/${card.clientHeight} overflowY ${cc.overflowY}`,
      overlay: getComputedStyle(card.parentElement).backgroundColor,
      title: `${title?.innerText.trim()} | ${box(title)} | ${font(title)}`,
      close: `${box(close)} | ${getComputedStyle(close).color}`,
      note: `${note?.innerText.trim()} | ${box(note)} | ${font(note)} lh ${getComputedStyle(note).lineHeight}`,
      rows: rows.map((row) => {
        const label = row.firstElementChild;
        const seg = row.lastElementChild;
        const sc = getComputedStyle(seg);
        return [
          `${label.innerText.trim()} row ${box(row)} border-bottom ${getComputedStyle(row).borderBottomColor}`,
          `label ${box(label)} ${font(label)}`,
          `segment ${box(seg)} border ${sc.borderTopColor} radius ${sc.borderRadius}`,
          ...[...seg.querySelectorAll('button')].map((b) => {
            const c = getComputedStyle(b);
            return `  ${b.innerText.trim()} ${box(b)} bg ${c.backgroundColor} ${font(b)} pad ${c.padding} cursor ${c.cursor}`;
          }),
        ];
      }),
    };
  }, side);

const compare = (proto, app) => {
  // Geometry relative to the card's top-left: the farm line under the app title shifts what follows (owner Q481 a).
  show('COMPARE card', { proto: proto.card, app: app.card });
  show('COMPARE overlay', { proto: proto.overlay, app: app.overlay });
  show('COMPARE title', { proto: proto.title, app: app.title });
  show('COMPARE close', { proto: proto.close, app: app.close });
  show('COMPARE note', { proto: proto.note, app: app.note });
  show('COMPARE rows', { proto: proto.rows.length, app: app.rows.length });
  for (let i = 0; i < Math.max(proto.rows.length, app.rows.length); i += 1) {
    const a = proto.rows[i] ?? [];
    const b = app.rows[i] ?? [];
    for (let j = 0; j < Math.max(a.length, b.length); j += 1)
      console.log(`  row${i}.${j}\n    P ${a[j] ?? '-'}\n    A ${b[j] ?? '-'}`);
  }
};

let protoMeasure = null;
// --- prototype -------------------------------------------------------------------------------------------------------
{
  const p = await openAs(browser, width);
  await regTab(p, width, 'users');
  await p.evaluate(() => {
    const th = [...document.querySelectorAll('main th')].find((h) => /^operator/i.test(h.textContent.trim()));
    th?.querySelector('button')?.click();
  });
  await wait(p, 600);
  protoMeasure = await measure(p, 'proto');
  show('P head row', await p.evaluate(() => Math.round(document.querySelectorAll('main table')[1].querySelector('thead th').getBoundingClientRect().height)));
  show('P pencil', await p.evaluate(() => {
    const b = [...document.querySelectorAll('main th button')][0];
    const r = b.getBoundingClientRect();
    return `${b.title} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(b).color}`;
  }));
  await p.context().close();
}

// --- app -------------------------------------------------------------------------------------------------------------
const page = await openApp(browser, '/registry/users', width);
const bad = [];
const writes = [];
const reads = [];
page.on('console', (m) => m.type() === 'error' && bad.push(`console: ${m.text().slice(0, 160)}`));
page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
page.on('request', (r) => {
  const url = new URL(r.url());
  if (!url.pathname.startsWith('/v1/roles')) return;
  if (r.method() === 'GET') reads.push(url.pathname + url.search);
  else writes.push(`${r.method()} ${url.pathname} ${r.postData()}`);
});
// Reload with the listeners on (the session survives it, ADR 0004) so the first read is seen.
await page.reload();
await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
await wait(page, 500);
show('A reads', reads);
show('A head row', await page.evaluate(() => {
  const th = document.querySelector('table[aria-label="Rol – icazə matrisi"] thead th');
  return Math.round(th.getBoundingClientRect().height);
}));
show('A card head', await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].find((e) => e.textContent === 'Rol – icazə matrisi');
  return h.parentElement.innerText.replace(/\n/g, ' | ');
}));
show('A pencil', await page.evaluate(() => {
  const b = document.querySelector('th button[aria-label^="Rolun icazələrini redaktə et"]');
  const r = b.getBoundingClientRect();
  return `${b.title} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(b).color} disabled=${b.disabled}`;
}));
await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
await page.getByRole('dialog').waitFor();
await wait(page, 400);
const appMeasure = await measure(page, 'app');
show('A focus on open', await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? ''} in dialog=${!!document.activeElement?.closest('[role=dialog]')}`));
if (protoMeasure && appMeasure) compare(protoMeasure, appMeasure);
else show('MEASURE FAILED', { proto: !!protoMeasure, app: !!appMeasure });

const dialog = page.getByRole('dialog');
const pressedOf = (module) =>
  dialog.getByRole('group', { name: module }).locator('button[aria-pressed=true]').innerText();
// Pick Texnika → Tam.
await dialog.getByRole('button', { name: 'Texnika: Tam' }).click();
await wait(page, 900);
show('A pick Texnika Tam', { writes, pressed: await pressedOf('Texnika'), toasts: await page.locator('[data-toast]').allInnerTexts() });
// The same level again: no request.
const before = writes.length;
await dialog.getByRole('button', { name: 'Texnika: Tam' }).click();
await wait(page, 600);
show('A same level again', { newWrites: writes.length - before });
// Escape and an outside click keep it open.
await page.keyboard.press('Escape');
await wait(page, 300);
const afterEscape = await dialog.count();
await page.mouse.click(5, 5);
await wait(page, 300);
show('A Escape / outside', { afterEscape, afterOutside: await dialog.count() });
await dialog.getByRole('button', { name: 'Bağla', exact: true }).click();
await wait(page, 600);
show('A after ×', {
  dialogs: await page.getByRole('dialog').count(),
  cell: await page.evaluate(() => {
    const table = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
    const row = [...table.querySelectorAll('tbody tr')].find((r) => r.querySelector('th').textContent === 'Texnika');
    const td = row.querySelectorAll('td')[1];
    return `${td.textContent} «${td.title}» ${getComputedStyle(td).color}`;
  }),
});
show('A overflow', await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth));

// «Bütün bağlar»: the note, no read.
const readsBefore = reads.length;
await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
await wait(page, 400);
await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).click();
await wait(page, 1200);
show('A Bütün bağlar', {
  note: await page.getByText('Rol icazələrini dəyişmək üçün yuxarıda bağ seçin').count(),
  tables: await page.getByRole('table', { name: 'Rol – icazə matrisi' }).count(),
  pencils: await page.locator('th button[aria-label^="Rolun icazələrini"]').count(),
  newReads: reads.slice(readsBefore),
});
// Back to Şamaxı: its own matrix (Texnika of the Operator still ·).
await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
await wait(page, 400);
await page.getByRole('menuitemradio', { name: /Şamaxı Bağı/ }).click();
await page.getByRole('table', { name: 'Rol – icazə matrisi' }).waitFor();
await wait(page, 800);
show('A Şamaxı Operator · Texnika', await page.evaluate(() => {
  const table = document.querySelector('table[aria-label="Rol – icazə matrisi"]');
  const row = [...table.querySelectorAll('tbody tr')].find((r) => r.querySelector('th').textContent === 'Texnika');
  return row.querySelectorAll('td')[1].textContent;
}));
show('A reads (all)', reads);
show('A bad', bad);
await browser.close();
