// AVG live run (lot card head × and the sort table). Read only on both sides: nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/av/avg-live.mjs <width> [part,...|all]
//   parts: plot (prototype LT-008, Sahib), alot (app mock LT-002, sahib@), roles (app mock, every role: head buttons),
//          close (Escape / outside click on both sides)
import { openFin, openApp, launch, show, wait, step } from './b-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);

/** Head buttons and the sort table, row by row and cell by cell, plus the scrolling ancestors. */
const geo = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const c =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return ['no card'];
    const f = (r) => `@${Math.round(r.x * 10) / 10},${Math.round(r.y)} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
    const cs = getComputedStyle(c);
    const out = [`CARD ${f(c.getBoundingClientRect())} overflowX ${cs.overflowX} scrollW ${c.scrollWidth} clientW ${c.clientWidth}`];
    // Head = the strip with the title: every visible button in it.
    const title = [...c.querySelectorAll('*')].find((e) => /^LT-\d+ · /.test((e.innerText || '').trim()) && !e.children.length);
    let head = title;
    while (head && head.parentElement !== c && !head.querySelector('button, [role="button"]')) head = head.parentElement;
    const headBtns = head ? [...head.querySelectorAll('button')].filter(vis) : [];
    out.push(`HEAD ${head ? f(head.getBoundingClientRect()) : '-'} buttons ${headBtns.length} ${headBtns.map((b) => `«${b.getAttribute('aria-label') || b.innerText.trim()}» ${f(b.getBoundingClientRect())}`).join(' | ')}`);
    const sortHead = [...c.querySelectorAll('*')].find((e) => vis(e) && (e.innerText || '').trim() === 'SORT' && !e.children.length);
    if (!sortHead) return [...out, 'no SORT head'];
    const headRow = sortHead.parentElement;
    const boxTitle = [...c.querySelectorAll('*')].find((e) => (e.innerText || '').trim().startsWith('SORT-SORT QALIQ') && !e.children.length);
    const box = boxTitle?.parentElement;
    out.push(`BOX ${box ? f(box.getBoundingClientRect()) : '-'} overflowX ${box ? getComputedStyle(box).overflowX : '-'} scrollW ${box?.scrollWidth} clientW ${box?.clientWidth}`);
    for (let a = headRow.parentElement; a && a !== box; a = a.parentElement)
      out.push(`  WRAP ${a.tagName} ${f(a.getBoundingClientRect())} overflowX ${getComputedStyle(a).overflowX} minW ${getComputedStyle(a).minWidth} scrollW ${a.scrollWidth} clientW ${a.clientWidth}`);
    [...headRow.parentElement.children].forEach((row, i) => {
      const rs = getComputedStyle(row);
      out.push(`ROW${i} ${f(row.getBoundingClientRect())} gap ${rs.columnGap} border-b ${rs.borderBottomWidth} ${rs.borderBottomColor} pad ${rs.padding}`);
      for (const cell of row.children) {
        const s = getComputedStyle(cell);
        out.push(`  «${(cell.innerText || '').trim().slice(0, 20)}» ${f(cell.getBoundingClientRect())} ${s.fontSize}/${s.fontWeight} ${s.textAlign} flex ${s.flex}`);
      }
    });
    return out;
  });

const browser = await launch();
const appStep = (tag, email, fn) =>
  step(tag, async () => {
    const p = await openApp(browser, '/finance?tab=storage-lots', width, 900, email);
    await wait(p, 1200);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const openAppLot = async (p) => {
  const lot = p.getByRole('button', { name: /LT-00\d — lot kartını aç/ }).first();
  if (!(await lot.count())) return false;
  await lot.click();
  await wait(p, 1200);
  return true;
};
const openProtoLot = async (p) => {
  await p.locator('tbody tr', { hasText: 'LT-008' }).first().click();
  await wait(p, 800);
};
const cardOpen = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"], .agri-modal-card')].some((e) => e.getBoundingClientRect().width > 0 && /LT-\d+ · /.test(e.innerText)),
  );

try {
  if (on('plot'))
    await step('PLOT', async () => {
      const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
      try {
        await openProtoLot(p);
        for (const line of await geo(p)) show('PLOT', line);
      } finally {
        await p.context().close();
      }
    });

  if (on('alot'))
    await appStep('ALOT', 'sahib@shoomla.az', async (p) => {
      await openAppLot(p);
      for (const line of await geo(p)) show('ALOT', line);
    });

  if (on('roles'))
    for (const role of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'teskilat', 'sezonbaxis'])
      await appStep(`ROLE ${role}`, `${role}@shoomla.az`, async (p) => {
        if (!(await openAppLot(p))) return show(`ROLE ${role}`, 'no lot button (tab hidden or empty)');
        const lines = await geo(p);
        show(`ROLE ${role}`, lines.filter((l) => /^(CARD|HEAD)/.test(l)));
        const foot = await p.locator('[role="dialog"]').last().locator('button:visible').allInnerTexts();
        show(`ROLE ${role} buttons`, foot.map((t) => t.trim()).filter(Boolean));
      });

  if (on('close')) {
    await step('PCLOSE', async () => {
      const p = await openFin(browser, width, { tab: 'Saxlama lotları' });
      try {
        await openProtoLot(p);
        await p.keyboard.press('Escape');
        await wait(p, 500);
        show('PCLOSE after Escape open', await cardOpen(p));
        await p.mouse.click(5, 5);
        await wait(p, 500);
        show('PCLOSE after outside click open', await cardOpen(p));
        await p.locator('button:visible', { hasText: /^Bağla$/ }).last().click();
        await wait(p, 500);
        show('PCLOSE after Bağla open', await cardOpen(p));
      } finally {
        await p.context().close();
      }
    });
    await appStep('ACLOSE', 'sahib@shoomla.az', async (p) => {
      await openAppLot(p);
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('ACLOSE after Escape open', await cardOpen(p));
      await openAppLot(p);
      await p.mouse.click(5, 5);
      await wait(p, 500);
      show('ACLOSE after outside click open', await cardOpen(p));
      await openAppLot(p);
      await p.locator('[role="dialog"]').last().getByRole('button', { name: /^Bağla$/ }).last().click();
      await wait(p, 500);
      show('ACLOSE after Bağla open', await cardOpen(p));
    });
  }
} finally {
  await browser.close();
}
