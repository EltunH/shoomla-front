// AV4 live run, app side (mock 5173, sahib@): F2-04, F2-08, F2-11, F2-12, F2-16, element by element.
// Read only on the server side: the mock lives in the page; F2-16 marks one load closed in this tab's in-page mock db
// (db.shipmentClosures, as finance.test.tsx does) and clicks Save, which must write nothing.
// Usage: node scripts/parity/av/av4-app.mjs <width> [part,...|all]   parts: zytex, zyval, lotform, lotcap, ship
import { openApp, launch, show, wait, step, card, selects } from './b-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const dlg = (p) => p.locator('[role="dialog"]').last();
const inMock = (p, file, fnSrc) =>
  p.evaluate(
    async ({ file, fnSrc }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const url = names.find((n) => n.includes(`/src/mocks/${file}`)) ?? `/src/mocks/${file}`;
      const mod = await import(url);
      return new Function('mod', `return (${fnSrc})(mod)`)(mod);
    },
    { file, fnSrc },
  );
/** Box and styles of one element: x, y, w x h, font, weight, padding, colour, background, border. */
const geo = async (loc) => {
  if (!(await loc.count())) return 'none';
  return loc.first().evaluate((e) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    const n = (v) => Math.round(v * 10) / 10;
    return `${e.tagName} @${n(r.x)},${n(r.y)} ${n(r.width)}x${n(r.height)} ${c.fontSize}/${c.fontWeight} pad ${c.padding} ${c.color} bg ${c.backgroundColor} border ${c.borderTopWidth} ${c.borderTopColor} radius ${c.borderTopLeftRadius}`;
  });
};
const run = (tag, path, fn) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900);
    await wait(p, 1200);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });

const browser = await launch();
try {
  if (on('zytex')) await run('ZYTEX', '/finance?tab=write-offs', async (p) => {
    await btn(p, /^Yeni$/).first().click();
    await wait(p, 900);
    const cat = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: 'Texnika' }) }).first();
    await cat.selectOption({ label: 'Texnika' });
    await wait(p, 1200);
    show('ZYTEX selects', await selects(p));
    const mach = dlg(p).locator('select').filter({ has: p.locator('option', { hasText: /maşın seçin/ }) }).first();
    show('ZYTEX machine select', await geo(mach));
    await mach.selectOption({ index: 1 });
    await wait(p, 700);
    show('ZYTEX picked', await mach.evaluate((s) => s.options[s.selectedIndex].text));
    const desc = dlg(p).getByRole('textbox', { name: /^Nə zərər gördü/ });
    show('ZYTEX description', (await desc.count()) ? await desc.inputValue() : 'none');
    const hint = dlg(p).locator('p').filter({ hasText: /maşının tam qiyməti DEYİL/ });
    show('ZYTEX hint text', (await hint.count()) ? (await hint.first().innerText()).trim() : 'none');
    show('ZYTEX hint box', await geo(hint));
    const value = dlg(p).getByRole('textbox', { name: /^Dəyər/ });
    show('ZYTEX value input', await geo(value));
  });

  if (on('zyval')) await run('ZYVAL', '/finance?tab=write-offs', async (p) => {
    const b = btn(p, /₼ dəyər/);
    show('ZYVAL openers', await b.count());
    await b.first().click();
    await wait(p, 800);
    show('ZYVAL card', await card(p));
    show('ZYVAL card geo', await geo(dlg(p)));
    show('ZYVAL title', await geo(dlg(p).locator('h2, [id$="-title"]').first()));
    show('ZYVAL text', await geo(dlg(p).locator('p').first()));
    show('ZYVAL input', await geo(dlg(p).locator('input').first()));
    show('ZYVAL İmtina', await geo(dlg(p).getByRole('button', { name: 'İmtina' })));
    show('ZYVAL Saxla', await geo(dlg(p).getByRole('button', { name: 'Saxla' })));
  });

  if (on('lotform')) await run('LOTFORM', '/finance?tab=storage-lots', async (p) => {
    await btn(p, /^Yeni lot$/).first().click();
    await wait(p, 900);
    await dlg(p).getByRole('button', { name: /^Alış/ }).first().click();
    await wait(p, 1200);
    const od = dlg(p).getByRole('combobox', { name: /^Ödəyən/ });
    show('LOTFORM Ödəyən value', (await od.count()) ? await od.inputValue() : 'none');
    show('LOTFORM Ödəyən box', await geo(od));
    show('LOTFORM Tapşıran value', await dlg(p).getByRole('combobox', { name: /^Tapşırıq verən/ }).first().inputValue().catch(() => 'none'));
    show('LOTFORM card', (await card(p))?.box);
  });

  if (on('lotcap')) await run('LOTCAP', '/finance?tab=storage-lots', async (p) => {
    await p.getByRole('button', { name: /LT-00\d — lot kartını aç/ }).first().click();
    await wait(p, 1200);
    const c = await card(p);
    show('LOTCAP card', { box: c?.box, maxHeight: c?.maxHeight, padding: c?.padding, overflowY: c?.overflowY, title: c?.text?.[0] });
    show('LOTCAP card geo', await geo(dlg(p)));
    show('LOTCAP scrollers', await dlg(p).evaluate((d) =>
      [d, ...d.querySelectorAll('*')]
        .filter((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))
        .map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} client ${e.clientHeight} scroll ${e.scrollHeight}`)));
    show('LOTCAP viewport', await p.evaluate(() => [innerWidth, innerHeight]));
  });

  if (on('ship')) await run('SHIP', '/finance?tab=shipments', async (p) => {
    await p.getByRole('button', { name: 'GS-001 — partiya kartını aç' }).click();
    await wait(p, 1200);
    await btn(p, /Xərc əlavə et/).first().click();
    await wait(p, 1500);
    show('SHIP add list', await selects(p).then((s) => s.filter((x) => /göndərmə/.test(x))));
    show('SHIP close GS-001', await inMock(p, 'db.ts', `(m) => {
      const e = m.db.financeEvents.find((x) => x.docNo === 'GS-001');
      m.db.shipmentClosures.set(e.id, { closedAt: '2026-10-30T09:00:00.000Z', closedByName: 'Elçin Şəfa',
        figures: { lines: [], fullCost: 0, fullPerKgE4: null, revenuePerKgE4: 0, net: 0, netPerKgE4: null, marginPercent: null } });
      return e.id;
    }`));
    const amount = dlg(p).getByRole('textbox', { name: /^Məbləğ/ }).first();
    await amount.fill('50');
    await dlg(p).getByRole('button', { name: /^Köhnə qeyd$/ }).click();
    await wait(p, 2000);
    show('SHIP chips', await dlg(p).locator('li').allInnerTexts());
    show('SHIP alerts', await dlg(p).getByRole('alert').allInnerTexts());
    const save = dlg(p).getByRole('button', { name: /^Məsrəfi qeyd et$/ });
    show('SHIP save', `${await geo(save)} disabled=${await save.isDisabled()}`);
    const before = await inMock(p, 'db.ts', '(m) => m.db.financeEvents.length');
    await save.click({ force: true, timeout: 3000 }).catch(() => {});
    await wait(p, 600);
    show('SHIP toasts', await p.locator('[data-toast]').allInnerTexts());
    show('SHIP toast box', await geo(p.locator('[data-toast]')));
    show('SHIP written', `${before} -> ${await inMock(p, 'db.ts', '(m) => m.db.financeEvents.length')}`);
    show('SHIP drawer open', await p.locator('[role="dialog"]').count());
  });
} finally {
  await browser.close();
}
