// Gate FW-04 (I-9 card width): the whole work detail of every entry kind on the prototype (owner data + a pending
// clone Sİ-301) or the app (every journal row after «Təmizlə»), at one width: card box, max height, the first block's
// distance from the header, horizontal overflow, the plan / fact and «KİM» grid columns, the last child's bottom.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/gate-piece/all.mjs proto|app [width] [docs,comma]
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { show } from './measure.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const only = process.argv[4]?.split(',');
const APP = 'http://localhost:5173';

const survey = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const card =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const c = getComputedStyle(card);
    const head = card.firstElementChild.getBoundingClientRect();
    // First content element under the header: the first visible leaf-ish block after the header in document order.
    const all = [...card.querySelectorAll('*')].filter((e) => vis(e) && !card.firstElementChild.contains(e) && e.children.length === 0 && e.innerText?.trim());
    const first = all.find((e) => e.getBoundingClientRect().top >= head.bottom - 1 && e.innerText.trim());
    const inner = r.right - parseFloat(c.paddingRight) - parseFloat(c.borderRightWidth);
    const over = [...card.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && e.getBoundingClientRect().right > inner + 1.5).map((e) => `${e.tagName}:${e.innerText?.trim().slice(0, 20)}`).slice(0, 4);
    const grids = [...card.querySelectorAll('div')].filter((e) => vis(e) && getComputedStyle(e).display === 'grid').map((e) => `${getComputedStyle(e).gridTemplateColumns.split(' ').length}col ${Math.round(e.getBoundingClientRect().width)} «${e.innerText.trim().split('\n')[0].slice(0, 18)}»`);
    const scroller = [...card.querySelectorAll('*'), card].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
    return {
      title: card.innerText.split('\n')[0],
      card: `${Math.round(r.width)}x${Math.round(r.height)} maxH ${c.maxHeight}`,
      firstGap: first ? Math.round(first.getBoundingClientRect().top - head.bottom) : null,
      first: first?.innerText.trim().split('\n')[0].slice(0, 24),
      over,
      grids,
      scrolls: Boolean(scroller),
    };
  });

const browser = await (await import('@playwright/test')).chromium.launch();
try {
  let p;
  let docs;
  if (side === 'proto') {
    const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
    const base = u.fwList.find((w) => w.docNo === 'Sİ-074');
    u.fwList = [{ ...base, id: '93301-0', docNo: 'Sİ-301', date: '05.11.2026', status: 'gözləyir', actual: '', actualQty: undefined, pieceQty: undefined, pieceTreesRows: undefined, pieceTreesCalc: undefined, rows: '1-4' }, ...u.fwList];
    const tmp = join(tmpdir(), 'fw-gate-piece-all.json');
    writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
    process.env.SHOOMLA_OWNER_DATA = tmp;
    const { openProto } = await import('../../a3-sz/gate-s1/lib.mjs');
    const { protoNav } = await import('../../a3-pl/gate/h.mjs');
    p = await openProto(browser, width, { noNav: true });
    await protoNav(p, width, 'Sahə işləri');
  } else {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    p = await ctx.newPage();
    await p.goto(`${APP}/field-work`);
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1200);
    const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
    if (await clear.count()) await clear.first().click();
    await p.waitForTimeout(700);
  }
  docs = only ?? [...new Set((await p.locator('body').innerText()).match(/Sİ-\d{3}/g) ?? [])];
  show('docs', docs);
  for (const no of docs) {
    const row = p.locator('tr', { hasText: no }).first();
    if (!(await row.count()) || !(await row.isVisible())) {
      const card = p.getByText(no, { exact: true }).first();
      if (!(await card.count())) { show(no, 'not reachable'); continue; }
      await card.click();
    } else await row.click();
    await p.waitForTimeout(600);
    show(no, await survey(p));
    const close = p.getByRole('button', { name: 'Bağla', exact: true }).last();
    if (await close.count()) await close.click();
    else await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  }
} finally {
  await browser.close();
}
