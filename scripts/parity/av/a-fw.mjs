// AV part A: FW-18 (390 journal «Əməliyyat» column pinned or scrolling), FW-21 (Complete dialog dose header «hədd ±N%» and
// the no-recommendation text). Prototype (owner data, Sahib) and app (mock, sahib@). Nothing is saved.
// Usage: node scripts/parity/av/a-fw.mjs <fw18|fw21>
import { launch, openApp, openAs, show, wait, step, save } from './a-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const id = process.argv[2];
if (id === 'fw21') {
  // The owner export has no pending entry: clone Sİ-058 (spraying, Quba Bağı) as «gözləyir» Sİ-202, as
  // `scripts/parity/fw/complete.mjs:15-32` does, into a temp copy (the owner file is not changed).
  const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
  const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
  const { actual, actualQty, diff, sortSplit, water, machineHours, fuelL, normaAlti, dozaKen, agDiff, agNoRec, phiKen, doneKen, mats, cancelled, attendees, pieceQty, pieceSplit, pieceTreesCalc, ...w } = u.fwList.find((x) => x.docNo === 'Sİ-058');
  u.fwList = [{ ...w, id: '920200000000000-0', docNo: 'Sİ-202', status: 'gözləyir', date: '05.11.2026', groupId: 920200000000000, groupN: 1, wageShare: undefined }, ...u.fwList];
  const tmp = join(tmpdir(), 'av-a-fw21-seed.json');
  writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
  process.env.SHOOMLA_OWNER_DATA = tmp;
}
const browser = await launch();
const actCol = (p) =>
  p.evaluate(async () => {
    const th = [...document.querySelectorAll('th')].find((e) => /^Əməliyyat$/i.test(e.textContent.trim()));
    if (!th) return 'no th';
    let sc = th.parentElement;
    while (sc && !(sc.scrollWidth > sc.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowX))) sc = sc.parentElement;
    const r = () => {
      const b = th.getBoundingClientRect();
      return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)}`;
    };
    const before = r();
    const out = { th: before, sticky: getComputedStyle(th).position, right: getComputedStyle(th).right, docW: document.documentElement.scrollWidth };
    if (!sc) return { ...out, scroller: 'none' };
    out.scroller = `${sc.tagName.toLowerCase()} client ${sc.clientWidth} scroll ${sc.scrollWidth} display ${getComputedStyle(sc).display}`;
    sc.scrollLeft = 400;
    await new Promise((res) => setTimeout(res, 300));
    out.afterScroll400 = r();
    const td = th.closest('table').querySelector('tbody tr td:last-child');
    if (td) { const b = td.getBoundingClientRect(); out.firstActionTd = `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)} pos ${getComputedStyle(td).position}`; }
    sc.scrollLeft = 0;
    return out;
  });
const doseLines = (p) =>
  p.evaluate(() => {
    const cards = [...document.querySelectorAll('[role="dialog"], .agri-modal-card')];
    const c = cards.at(-1);
    if (!c) return 'no dialog';
    return c.innerText.split('\n').map((l) => l.trim()).filter((l) => /DOZA|hədd|tövsiyə|norma|Doza/i.test(l)).slice(0, 12);
  });
try {
  for (const w of id === 'fw18' ? [1280, 390] : [1280]) {
    await step(`P${w}`, async () => {
      const p = await openAs(browser, w);
      await nav(p, w, 'Sahə işləri');
      await wait(p, 900);
      if (id === 'fw18') show(`proto ${w} actions column`, await actCol(p));
      if (id === 'fw21') {
        show('proto Dərmanlama rows', (await p.locator('tr').filter({ hasText: 'Dərmanlama' }).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').slice(0, 110)));
        const row = p.locator('tr').filter({ hasText: 'Sİ-202' }).first();
        show('proto row', (await row.innerText()).replace(/\s+/g, ' ').slice(0, 120));
        await row.getByText('Tamamla', { exact: true }).first().click();
        await wait(p, 900);
        show('proto dose lines (open)', await doseLines(p));
        const used = p.locator('.agri-modal-card').last().getByPlaceholder('sərf');
        show('proto sərf inputs', await used.count());
        if (await used.count()) { await used.first().fill('0,5'); await wait(p, 900); show('proto dose lines (0,5 used)', await doseLines(p)); }
      }
      await p.context().close();
    });
    await step(`A${w}`, async () => {
      const p = await openApp(browser, '/field-work', w);
      await wait(p, 1200);
      const clear = p.getByRole('button', { name: 'Təmizlə' });
      if (await clear.count()) { await clear.first().click(); await wait(p, 900); }
      if (id === 'fw18') show(`app ${w} actions column`, await actCol(p));
      if (id === 'fw21') {
        const row = p.locator('tr').filter({ hasText: 'Dərmanlama' }).filter({ has: p.getByRole('button', { name: 'Tamamla' }) }).first();
        show('app rows Dərmanlama+Tamamla', await p.locator('tr').filter({ hasText: 'Dərmanlama' }).filter({ has: p.getByRole('button', { name: 'Tamamla' }) }).count());
        show('app row', (await row.innerText()).replace(/\s+/g, ' ').slice(0, 120));
        await row.getByRole('button', { name: 'Tamamla' }).click();
        await wait(p, 1200);
        show('app dose lines (open)', await doseLines(p));
        const dlg = p.getByRole('dialog').last();
        const used = dlg.getByPlaceholder(/sərf/i);
        show('app sərf inputs', await used.count());
        if (await used.count()) { await used.first().fill('0,5'); await wait(p, 1500); show('app dose lines (0,5 used)', await doseLines(p)); }
        else show('app dialog placeholders', await dlg.locator('input').evaluateAll((es) => es.map((e) => e.placeholder || e.getAttribute('aria-label'))));
      }
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save(id === 'fw18' ? 'FW-18' : 'FW-21');
}
