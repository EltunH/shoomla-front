// AV part B, app side (mock 5173, sahib@): the finance rows M-12, M-14, M-15, M-20, M-22, M-23, Y-11, Y-12, F2-04,
// F2-08, F2-11, F2-12, F2-16. Read only: nothing is saved. M-12 adds one fuel expense to this tab's in-page mock db
// (a clone of a seeded expense in the farm's Yanacaq category), the state the fuel purchase writes (fuel.ts:558-575).
// Usage: node scripts/parity/av/b-app.mjs <width> [part,...|all]
//   parts: rec, sale, cashop, cashopall, close, pad, maya, zytex, zyval, lotform, lotcap, ship
import { openApp, launch, show, wait, step, card, styleOf, selects, lines } from './b-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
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
const spaGo = async (p, path) => {
  await p.evaluate((path) => {
    const idx = (history.state?.idx ?? 0) + 1;
    history.pushState({ usr: null, key: `bav${idx}`, idx }, '', path);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, path);
  await wait(p, 1500);
};
const run = (tag, path, fn, email) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    await wait(p, 1200);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const rowOf = (p, re) => p.locator('main tbody tr:visible, main [role="row"]:visible, main li:visible').filter({ hasText: re }).first();
const view = (row) => row.locator('button[title="Ətraflı bax"], button[aria-label$="ətraflı bax"]').first();

const browser = await launch();
try {
  if (on('rec')) await run('REC', '/', async (p) => {
    show('REC inject', await inMock(p, 'db.ts', `(m) => {
      const e = m.db.financeEvents.find((x) => x.kind === 'EXPENSE' && x.payment === 'PAID' && x.docNo);
      const c = { ...e, id: 'ev-av-fuel', docNo: 'YN-AV1', categoryId: 'fc-' + e.farmId + '-fuel', note: null };
      m.db.financeEvents.push(c);
      return [e.farmId, e.docNo, c.categoryId];
    }`));
    await spaGo(p, '/finance?tab=opex');
    const row = rowOf(p, /YN-AV1/);
    show('REC row', (await row.innerText()).replace(/\s+/g, ' ').slice(0, 200));
    await view(row).click();
    await wait(p, 1000);
    show('REC card', await card(p));
    show('REC head', await p.evaluate(() => {
      const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
      const head = d?.firstElementChild;
      return head ? { text: head.innerText, buttons: [...head.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return `${b.getAttribute('aria-label')} ${r.width}x${r.height}`; }) } : null;
    }));
  });

  if (on('sale')) await run('SALE', '/finance?tab=income', async (p) => {
    const rows = p.locator('main tbody tr:visible').filter({ hasText: /alınacaq|qismən|nisyə/i });
    show('SALE nisyə rows', await rows.count());
    for (let i = 0; i < (await rows.count()); i += 1) {
      const row = rows.nth(i);
      show(`SALE row ${i}`, (await row.innerText()).replace(/\s+/g, ' ').slice(0, 200));
      if (await view(row).count()) await view(row).click();
      else await row.click();
      await wait(p, 1000);
      show(`SALE card ${i}`, await card(p));
      await btn(p, /^Bağla$/).last().click();
      await wait(p, 600);
    }
  });

  for (const [tag, email] of [['CASHOP', undefined], ['CASHOPALL', 'teskilat@shoomla.az']]) {
    if (!on(tag.toLowerCase())) continue;
    await run(tag, '/finance?tab=cash', async (p) => {
      if (tag === 'CASHOPALL') {
        await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ|Bütün bağlar/ }).first().click();
        await wait(p, 500);
        await p.getByText('Bütün bağlar', { exact: true }).last().click();
        await wait(p, 1200);
      }
      show(`${tag} head`, (await lines(p, 30)).slice(0, 14));
      const b = btn(p, /Kassa əməliyyatı/);
      show(`${tag} opener`, await b.count());
      if (!(await b.count())) return;
      await b.first().click();
      await wait(p, 900);
      show(`${tag} selects`, await selects(p));
      show(`${tag} subs`, await styleOf(p, 'qalıq|^—$', ['fontSize', 'fontWeight', 'color']));
      show(`${tag} drawer lines`, (await lines(p, 400)).filter((t) => /qalıq|Haradan|Haraya|Digər bağ|seçin|^—$/.test(t)));
    }, email);
  }

  if (on('close')) await run('CLOSE', '/finance?tab=cash', async (p) => {
    await p.getByText('Alacaq — kənar', { exact: true }).first().click();
    await wait(p, 900);
    const eyes = p.locator('main button[title*="Detal"]:visible, main button[aria-label*="etal"]:visible, main [title*="klik"]:visible');
    show('CLOSE party openers', await eyes.count());
    show('CLOSE titles', await p.evaluate(() => [...new Set([...document.querySelectorAll('main [title], main [aria-label]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => `${e.tagName}:${(e.title || e.getAttribute('aria-label')).slice(0, 50)}`))].slice(0, 30)));
    await eyes.first().click();
    await wait(p, 900);
    const c1 = await card(p);
    show('CLOSE party card', { box: c1?.box, padding: c1?.padding, title: c1?.text?.[0] });
    show('CLOSE party Bağla', await styleOf(p, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
    await btn(p, /^Bağla$/).last().click();
    await wait(p, 600);
    const mv = p.locator('main tbody tr:visible').filter({ hasText: /₼/ });
    show('CLOSE movement rows', await mv.count());
    const desc = mv.first().locator('button').first();
    if (await desc.count()) await desc.click();
    else await mv.first().click();
    await wait(p, 900);
    const c2 = await card(p);
    show('CLOSE movement card', { box: c2?.box, title: c2?.text?.slice(0, 3) });
    show('CLOSE movement Bağla', await styleOf(p, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
  });

  if (on('pad')) await run('PAD', '/finance?tab=opex', async (p) => {
    const pay = btn(p, /^Ödə$/);
    show('PAD Ödə count', await pay.count());
    await pay.first().click();
    await wait(p, 900);
    const c1 = await card(p);
    show('PAD pay card', { box: c1?.box, padding: c1?.padding, title: c1?.text?.[0] });
    await p.keyboard.press('Escape');
    await wait(p, 600);
    const x = p.locator('main button[title="Ləğv et"]:visible');
    show('PAD void openers', await x.count());
    await x.first().click();
    await wait(p, 900);
    const c2 = await card(p);
    show('PAD void card', { box: c2?.box, padding: c2?.padding, title: c2?.text?.[0] });
  });

  if (on('maya')) await run('MAYA', '/finance?tab=cost-price', async (p) => {
    show('MAYA seasons', await styleOf(p, '^Sezonları idarə et$', ['fontSize', 'fontWeight', 'color', 'padding']));
    show('MAYA filters', await p.evaluate(() =>
      [...document.querySelectorAll('main select, main input')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => {
          const c = getComputedStyle(e);
          return `${e.tagName} ${e.placeholder || e.value} ${c.color} ${c.fontSize}`;
        })));
  });

  if (on('zytex')) await run('ZYTEX', '/finance?tab=write-offs', async (p) => {
    await btn(p, /^Yeni$/).first().click();
    await wait(p, 900);
    const cat = p.locator('[role="dialog"] select').filter({ has: p.locator('option', { hasText: 'Texnika' }) }).first();
    await cat.selectOption({ label: 'Texnika' });
    await wait(p, 800);
    show('ZYTEX selects', await selects(p));
    const mach = p.locator('[role="dialog"] select').filter({ has: p.locator('option', { hasText: /maşın seçin/ }) }).first();
    await mach.selectOption({ index: 1 });
    await wait(p, 600);
    show('ZYTEX card after pick', (await card(p))?.text?.filter((t) => /alış|Dəyər|maşın|Texnika/.test(t)));
  });

  if (on('zyval')) await run('ZYVAL', '/finance?tab=write-offs', async (p) => {
    show('ZYVAL written', await p.evaluate(() =>
      [...document.querySelectorAll('main button, main span')]
        .filter((e) => e.getBoundingClientRect().width > 0 && /\d\s₼$/.test(e.innerText.trim()) && !e.querySelector('button, span') && e.classList.contains('min-w-[84px]'))
        .slice(0, 4)
        .map((e) => `${e.tagName} «${e.innerText.trim()}» ${getComputedStyle(e).cursor}`)));
    const b = btn(p, /₼ dəyər/);
    show('ZYVAL openers', await b.count());
    await b.first().click();
    await wait(p, 800);
    show('ZYVAL card', await card(p));
  });

  if (on('lotform')) await run('LOTFORM', '/finance?tab=storage-lots', async (p) => {
    await btn(p, /^Yeni lot$/).first().click();
    await wait(p, 900);
    await p.locator('[role="dialog"]').getByText(/^Alış/).first().click();
    await wait(p, 700);
    show('LOTFORM inputs', await p.evaluate(() =>
      [...[...document.querySelectorAll('[role="dialog"]')].at(-1).querySelectorAll('input, select')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => `${e.tagName} [${e.getAttribute('aria-label') || document.querySelector(`label[for="${e.id}"]`)?.innerText || ''}] ph «${e.placeholder || ''}» val «${e.value}»`)));
    const od = p.locator('[role="dialog"]').getByLabel(/Ödəyən/).first();
    show('LOTFORM Ödəyən', await od.count());
    if (await od.count()) {
      await od.click();
      await wait(p, 600);
      show('LOTFORM picker list tail', (await lines(p, 900)).filter((t) => /Yeni işçi|tam forma/.test(t)).slice(0, 4));
    }
  });

  if (on('lotcap')) await run('LOTCAP', '/finance?tab=storage-lots', async (p) => {
    await rowOf(p, /LT-/).click();
    await wait(p, 900);
    const c = await card(p);
    show('LOTCAP card', { box: c?.box, maxHeight: c?.maxHeight, padding: c?.padding, overflowY: c?.overflowY, title: c?.text?.[0] });
    show('LOTCAP viewport', await p.evaluate(() => [innerWidth, innerHeight]));
  });

  if (on('ship')) await run('SHIP', '/finance?tab=shipments', async (p) => {
    await rowOf(p, /GS-/).click();
    await wait(p, 900);
    await btn(p, /Xərc əlavə et/).first().click();
    await wait(p, 1200);
    show('SHIP selects', await selects(p));
    show('SHIP all loads per farm', await inMock(p, 'db.ts', `(m) => {
      const by = {};
      for (const e of m.db.financeEvents) if (e.kind === 'INCOME' && e.docNo && e.docNo.startsWith('GS-')) (by[e.farmId] ??= []).push(e.docNo);
      return by;
    }`));
  });
} finally {
  await browser.close();
}
