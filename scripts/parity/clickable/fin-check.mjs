// Clickable rows audit, group «fin» (scripts/parity/clickable/AUDIT-BRIEF.md). For every finance list whose prototype
// row has onClick: open the app, take the first row, click with page.mouse at the centre of a part that is NOT the
// name link / own button (a number cell), record what opened and the cursor there.
// Usage: node scripts/parity/clickable/fin-check.mjs   (app dev server on :5173; writes out/fin-check.txt)
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium, openApp, APP_URL } from '../proto.mjs';

const lines = [];
const log = (s) => {
  lines.push(s);
};

const dialogs = (page) => page.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
const dialogText = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"]')]
      .map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 50))
      .join(' || '),
  );

async function go(page, path) {
  await page.goto(APP_URL + path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(700);
}

// mark(page, fn) runs fn in the page: it must set data-probe on the target and return a short note, or null.
async function hit(page, id, mark, expect) {
  try {
    await page.evaluate(() => document.querySelectorAll('[data-probe]').forEach((e) => e.removeAttribute('data-probe')));
    const note = await page.evaluate(mark);
    if (!note) {
      log(`${id}\tNO-TARGET`);
      return;
    }
    const box = await page.locator('[data-probe]').first().boundingBox();
    if (!box) {
      log(`${id}\tNO-BOX\t${note}`);
      return;
    }
    await page.locator('[data-probe]').first().scrollIntoViewIfNeeded();
    const b = await page.locator('[data-probe]').first().boundingBox();
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    const at = await page.evaluate(
      ([px, py]) => {
        const el = document.elementFromPoint(px, py);
        if (!el) return { cursor: '?', tag: '?' };
        return {
          cursor: getComputedStyle(el).cursor,
          tag: `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`,
        };
      },
      [x, y],
    );
    const before = await expect.before(page);
    await page.mouse.click(x, y);
    await page.waitForTimeout(700);
    const after = await expect.after(page);
    const opened = expect.ok(before, after);
    log(
      `${id}\t${opened ? 'OPENED' : 'NOTHING'}\tcursor=${at.cursor}\thit=${at.tag}\ttarget=${note}\tbefore=${JSON.stringify(before)}\tafter=${JSON.stringify(after)}`,
    );
  } catch (error) {
    log(`${id}\tERROR\t${String(error.message).split('\n')[0]}`);
  }
}

const dialogOpens = {
  before: dialogs,
  after: dialogs,
  ok: (b, a) => a > b,
};

// First td of the first tr.cursor-pointer (or any tbody tr) that holds no button / link and has text.
const firstPlainCell = (rowSel) => `(() => {
  const row = document.querySelector(${JSON.stringify(rowSel)});
  if (!row) return null;
  const cells = [...row.querySelectorAll('td')];
  const cell = cells.find((td) => !td.querySelector('button,a,input,select') && td.innerText.trim()) ;
  if (!cell) return null;
  cell.setAttribute('data-probe', '1');
  return 'td#' + cells.indexOf(cell) + ' «' + cell.innerText.trim().slice(0, 30) + '»';
})()`;

async function run(width) {
  const browser = await chromium.launch();
  try {
    const page = await openApp(browser, '/finance?tab=cash', width, 900);
    const w = `@${width}`;

    // FIN-1 Kassa hərəkətləri journal row (P:2222)
    await go(page, '/finance?tab=cash');
    await hit(page, `FIN-1 cashbook${w}`, firstPlainCell('tr.cursor-pointer'), dialogOpens);

    // FIN-2 section cards (P:2060): a card that is not pressed, centre of the card
    await go(page, '/finance?tab=cash');
    await hit(
      page,
      `FIN-2 section-card${w}`,
      () => {
        const card = [...document.querySelectorAll('main button[aria-pressed="false"]')].find((b) =>
          b.innerText.includes('₼'),
        );
        if (!card) return null;
        const value = [...card.querySelectorAll('span,div')].find((e) => e.innerText.includes('₼')) ?? card;
        value.setAttribute('data-probe', '1');
        card.setAttribute('data-probe-card', '1');
        return `card «${card.innerText.replace(/\s+/g, ' ').slice(0, 30)}» value`;
      },
      {
        before: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-pressed')),
        after: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-pressed')),
        ok: (b, a) => a === 'true',
      },
    );

    // FIN-3 Alacaq row (P:2120): the amount span of the first row
    await go(page, '/finance?tab=cash&section=receivable');
    await hit(
      page,
      `FIN-3 receivable-amount${w}`,
      () => {
        const amount = [...document.querySelectorAll('main span.text-danger.tnum')].find((s) =>
          s.parentElement?.className.includes('border-t'),
        );
        if (!amount) return null;
        amount.setAttribute('data-probe', '1');
        return `amount «${amount.innerText}»`;
      },
      dialogOpens,
    );
    // FIN-3b empty space of the same row: between name block and amount is flex-1 name button, so probe the
    // row's right padding area left of the amount: use the row's vertical centre 4px left of the amount.
    // (covered by FIN-3; the amount is the only non-button cell)

    // FIN-4 party detail item (P:3380): open the first receivable by its name, then click the item's amount
    await go(page, '/finance?tab=cash&section=receivable');
    try {
      await page.evaluate(() => {
        const amount = [...document.querySelectorAll('main span.text-danger.tnum')].find((s) =>
          s.parentElement?.className.includes('border-t'),
        );
        amount?.parentElement?.querySelector(':scope > button')?.setAttribute('data-probe-name', '1');
      });
      await page.locator('[data-probe-name]').first().click({ timeout: 5000 });
      await page.waitForTimeout(800);
      await hit(
        page,
        `FIN-4 party-item${w}`,
        () => {
          const item = [...document.querySelectorAll('[role="dialog"] li > button')].find((b) => !b.disabled);
          if (!item) return null;
          const spans = [...item.querySelectorAll(':scope > *')];
          const target = spans[spans.length - 1] ?? item;
          target.setAttribute('data-probe', '1');
          return `item «${item.innerText.replace(/\s+/g, ' ').slice(0, 30)}» last child`;
        },
        { before: dialogText, after: dialogText, ok: (b, a) => a !== b },
      );
    } catch (error) {
      log(`FIN-4 party-item${w}\tERROR\t${String(error.message).split('\n')[0]}`);
    }

    // FIN-5 Məsrəf row (P:1851)
    await go(page, '/finance?tab=opex');
    await hit(page, `FIN-5 expense${w}`, firstPlainCell('tr.cursor-pointer'), dialogOpens);

    // FIN-6 Lots row (P:1960)
    await go(page, '/finance?tab=storage-lots');
    await hit(page, `FIN-6 lot${w}`, firstPlainCell('tr.cursor-pointer'), dialogOpens);

    // FIN-7 Shipments row (P:1909)
    await go(page, '/finance?tab=shipments');
    await hit(page, `FIN-7 shipment${w}`, firstPlainCell('tr.cursor-pointer'), dialogOpens);

    // FIN-8 Ziyan row (P:2033): the date block of the first row
    await go(page, '/finance?tab=write-offs');
    await hit(
      page,
      `FIN-8 write-off${w}`,
      () => {
        const btn = document.querySelector('main button.absolute.inset-0[title]');
        if (!btn) return null;
        const date = btn.parentElement.querySelector(':scope > div');
        if (!date) return null;
        date.setAttribute('data-probe', '1');
        return `date «${date.innerText.replace(/\s+/g, ' ').slice(0, 20)}»`;
      },
      dialogOpens,
    );

    // FIN-9 Maya kvartal row (P:1636): the kg cell
    await go(page, '/finance?tab=cost-price');
    await hit(
      page,
      `FIN-9 kvartal-row${w}`,
      () => {
        const btn = document.querySelector('main button.absolute.inset-0[aria-expanded]');
        if (!btn) return null;
        btn.setAttribute('data-probe-card', '1');
        const cells = [...btn.parentElement.querySelectorAll(':scope > span')];
        const cell = cells[2] ?? cells[0];
        cell.setAttribute('data-probe', '1');
        return `cell «${cell.innerText.trim().slice(0, 20)}»`;
      },
      {
        before: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-expanded')),
        after: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-expanded')),
        ok: (b, a) => a === 'true',
      },
    );

    // FIN-10 Maya sort row inside the open kvartal (P:1660): the harvest cell; expect the Xərc-izahat count to change
    const countText = (p) =>
      p.evaluate(() => {
        const el = [...document.querySelectorAll('main *')].find(
          (e) => e.children.length === 0 && /bölgü sətri/.test(e.textContent ?? ''),
        );
        return el ? el.textContent.trim() : null;
      });
    await hit(
      page,
      `FIN-10 sort-row${w}`,
      () => {
        const row = document.querySelector('main tr.cursor-pointer[title]');
        if (!row) return null;
        const cells = [...row.querySelectorAll('td')];
        const cell = cells[1];
        if (!cell) return null;
        cell.setAttribute('data-probe', '1');
        return `td#1 «${cell.innerText.trim()}»`;
      },
      { before: countText, after: countText, ok: (b, a) => a !== b },
    );

    // FIN-11 Maya Explain category bar (P:1703): the pct cell
    await go(page, '/finance?tab=cost-price');
    await hit(
      page,
      `FIN-11 explain-category${w}`,
      () => {
        const bar = [...document.querySelectorAll('main button[aria-pressed="false"]')].find((b) =>
          /%/.test(b.innerText),
        );
        if (!bar) return null;
        bar.setAttribute('data-probe-card', '1');
        const parts = [...bar.querySelectorAll(':scope > *')];
        const last = parts[parts.length - 1] ?? bar;
        last.setAttribute('data-probe', '1');
        return `bar «${bar.innerText.replace(/\s+/g, ' ').slice(0, 30)}» last child`;
      },
      {
        before: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-pressed')),
        after: (p) => p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-pressed')),
        ok: (b, a) => a === 'true',
      },
    );

    // FIN-12 Maya Explain group row (P:1715): the right amount block
    await go(page, '/finance?tab=cost-price');
    await hit(
      page,
      `FIN-12 explain-row${w}`,
      () => {
        // MayaExplain.tsx record row: `flex min-h-11 w-full items-start` with a title (rowToggle / rowOpen)
        const row = [...document.querySelectorAll('main button.min-h-11.w-full.items-start[title]')].find((b) =>
          /₼/.test(b.innerText),
        );
        if (!row) return null;
        row.setAttribute('data-probe-card', '1');
        const parts = [...row.querySelectorAll(':scope > *')];
        const last = parts[parts.length - 1] ?? row;
        last.setAttribute('data-probe', '1');
        return `row «${row.innerText.replace(/\s+/g, ' ').slice(0, 30)}» expanded=${row.getAttribute('aria-expanded')}`;
      },
      {
        before: async (p) => ({
          d: await dialogs(p),
          e: await p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-expanded')),
        }),
        after: async (p) => ({
          d: await dialogs(p),
          e: await p.evaluate(() => document.querySelector('[data-probe-card]')?.getAttribute('aria-expanded')),
        }),
        ok: (b, a) => a.d > b.d || a.e !== b.e,
      },
    );

    // FIN-12b part row of an open group (P:1727): first group with aria-expanded, open it, click a part's amount
    await go(page, '/finance?tab=cost-price');
    try {
      await page.evaluate(() => {
        document
          .querySelector('main button.min-h-11.w-full.items-start[aria-expanded="false"]')
          ?.setAttribute('data-probe-name', '1');
      });
      await page.locator('[data-probe-name]').first().click({ timeout: 5000 });
      await page.waitForTimeout(500);
      await hit(
        page,
        `FIN-12b explain-part${w}`,
        () => {
          const group = document.querySelector('[data-probe-name]');
          const part = group?.parentElement?.querySelector(':scope > div button.min-h-11');
          if (!part) return null;
          const parts = [...part.querySelectorAll(':scope > *')];
          const last = parts[parts.length - 1] ?? part;
          last.setAttribute('data-probe', '1');
          return `part «${part.innerText.replace(/\s+/g, ' ').slice(0, 30)}» last child`;
        },
        dialogOpens,
      );
    } catch (error) {
      log(`FIN-12b explain-part${w}\tERROR\t${String(error.message).split('\n')[0]}`);
    }

    // FIN-13 Gəlir row (P:1541-1556, prototype: row click does nothing) - record only
    await go(page, '/finance?tab=income');
    await hit(page, `FIN-13 income${w}`, firstPlainCell('main tbody tr'), dialogOpens);
  } finally {
    await browser.close();
  }
}

await run(1280);
await run(390);
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
writeFileSync(new URL('./out/fin-check.txt', import.meta.url), lines.join('\n') + '\n');
console.log(`done ${lines.length} lines; OPENED ${lines.filter((l) => l.includes('\tOPENED')).length}`);
