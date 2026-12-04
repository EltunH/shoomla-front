// AV part B, prototype side (owner data, Sahib): the finance rows M-12, M-14, M-15, M-20, M-22, M-23, Y-11, Y-12,
// F2-04, F2-08, F2-11, F2-12, F2-16. Read only: nothing is saved (every card is left by reload / context close).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/av/b-proto.mjs <width> [part,...|all]
//   parts: rec, sale, cashop, cashopall, close, pad, maya, zytex, zyval, lotform, lotcap, ship
import { openFin, finTab, finFarm, launch, show, wait, step, card, styleOf, selects, lines } from './b-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const run = (tag, opts, fn) =>
  step(tag, async () => {
    const p = await openFin(browser, width, opts);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });

const browser = await launch();
try {
  // M-12 «Təsvir» of a fuel-stock record (MS-097, QA-SEZON); M-14 no × in the head.
  if (on('rec')) await run('REC', { farm: 'QA-SEZON', tab: 'Məsrəf' }, async (p) => {
    show('REC farm button', (await lines(p, 12)).join(' | '));
    // MS-095: fuelStock 1 in the owner data (MS-097 shows no number in the list).
    const hit = p.getByText(/· MS-095$/).first();
    show('REC hits', await p.getByText(/· MS-095$/).count());
    show('REC MS lines', (await lines(p, 600)).filter((t) => /MS-\d|Yanacaq|səhifə|daha/.test(t)).slice(0, 30));
    show('REC row', (await hit.locator('xpath=ancestor::tr[1]').innerText().catch(() => 'no tr')).replace(/\s+/g, ' ').slice(0, 200));
    await hit.click();
    await wait(p, 800);
    show('REC card', await card(p));
    show('REC head', await p.evaluate(() => {
      const c = [...document.querySelectorAll('.agri-modal-card')].at(-1);
      const head = c?.firstElementChild;
      return head ? { text: head.innerText, buttons: head.querySelectorAll('button').length, svgs: head.querySelectorAll('svg, i').length } : null;
    }));
  });

  // M-15 a nisyə sale's detail lines (Gəlir, Quba Bağı).
  if (on('sale')) await run('SALE', { tab: 'Gəlir' }, async (p) => {
    const rows = p.locator('tbody tr:visible, .agri-row:visible').filter({ hasText: /alınacaq|qismən|nisyə/i });
    show('SALE nisyə rows', await rows.count());
    for (let i = 0; i < Math.min(6, await rows.count()); i += 1) {
      const row = rows.nth(i);
      const eye = row.locator('button[title*="Detal"], button[title*="Bax"], button[title*="bax"]');
      if (await eye.count()) await eye.first().click();
      else await row.click();
      await wait(p, 800);
      const t = (await card(p))?.text ?? [];
      const at = (k) => (t.indexOf(k) >= 0 ? t[t.indexOf(k) + 1] : null);
      show(`SALE ${i}`, { title: t[0], status: at('Status'), paid: at('Ödənilib'), qaliq: at('QALIQ'), fifo: t.some((x) => /KÖHNƏDƏN YENİYƏ/.test(x)), payBox: t.includes('BU QEYDİN ÖDƏNİŞLƏRİ') });
      await btn(p, /^Bağla$/).last().click();
      await wait(p, 600);
    }
  });

  // M-20 the transfer drawer, one farm and «Bütün bağlar»: subs before a pick, Haraya options.
  for (const [tag, farm] of [['CASHOP', null], ['CASHOPALL', 'Bütün bağlar']]) {
    if (!on(tag.toLowerCase())) continue;
    await run(tag, { tab: 'Kassa', ...(farm ? { farm } : {}) }, async (p) => {
      const b = btn(p, /Kassa əməliyyatı/);
      show(`${tag} opener`, await b.count());
      await b.first().click();
      await wait(p, 800);
      show(`${tag} selects`, await selects(p));
      show(`${tag} subs`, await styleOf(p, 'qalıq', ['fontSize', 'fontWeight', 'color']));
      show(`${tag} drawer lines`, (await lines(p, 400)).filter((t) => /qalıq|Haradan|Haraya|Digər bağ|seçin/.test(t)));
    });
  }

  // M-22 «Bağla» of the party detail (P:3389) and the movement detail (P:3409).
  if (on('close')) await run('CLOSE', { tab: 'Kassa' }, async (p) => {
    await p.getByText('Alacaq — kənar', { exact: true }).first().click();
    await wait(p, 800);
    const eyes = p.locator('[title^="Sətrə klik"]:visible, [title="Detallar"]:visible');
    show('CLOSE party eyes', await eyes.count());
    show('CLOSE titles', await p.evaluate(() => [...new Set([...document.querySelectorAll('[title]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => `${e.tagName}:${e.title.slice(0, 50)}`))].slice(0, 40)));
    show('CLOSE lines', (await lines(p, 200)).slice(0, 60));
    await eyes.first().click();
    await wait(p, 800);
    const c1 = await card(p);
    show('CLOSE party card', { box: c1?.box, padding: c1?.padding, maxHeight: c1?.maxHeight, title: c1?.text?.[0] });
    show('CLOSE party Bağla', await styleOf(p, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
    await btn(p, /^Bağla$/).last().click();
    await wait(p, 600);
    const all = await lines(p, 900);
    const at = all.findIndex((t) => /hərəkətləri/i.test(t));
    show('CLOSE journal lines', all.slice(at, at + 25));
    show('CLOSE tbody rows', await p.locator('tbody tr').count());
    const mv = p.locator('tbody tr:visible, .agri-row:visible').filter({ hasText: /₼/ }).filter({ hasText: /ÖD-|MS-|GS-|KÖ-|KS-/ });
    show('CLOSE movement rows', await mv.count());
    await mv.first().click();
    await wait(p, 800);
    const c2 = await card(p);
    show('CLOSE movement card', { box: c2?.box, title: c2?.text?.slice(0, 3) });
    show('CLOSE movement Bağla', await styleOf(p, '^Bağla$', ['fontSize', 'fontWeight', 'padding', 'color']));
  });

  // M-23 card padding of the payment modal (P:3262) and the void modal (P:3995).
  if (on('pad')) await run('PAD', { tab: 'Məsrəf' }, async (p) => {
    const pay = btn(p, /^Ödə$/);
    show('PAD Ödə count', await pay.count());
    await pay.first().click();
    await wait(p, 800);
    const c1 = await card(p);
    show('PAD pay card', { box: c1?.box, padding: c1?.padding, title: c1?.text?.[0] });
    await p.keyboard.press('Escape');
    await btn(p, /^İmtina$|^Ləğv et$|^Bağla$/).last().click().catch(() => {});
    await wait(p, 600);
    const x = p.locator('button[title*="Ləğv"]:visible, button[title*="ləğv"]:visible');
    show('PAD void openers', await x.count());
    await x.first().click();
    await wait(p, 800);
    const c2 = await card(p);
    show('PAD void card', { box: c2?.box, padding: c2?.padding, title: c2?.text?.[0] });
  });

  // Y-11 «Sezonları idarə et»; Y-12 the Xərc-izahat filter colours (Maya).
  if (on('maya')) await run('MAYA', { tab: 'Maya' }, async (p) => {
    show('MAYA seasons', await styleOf(p, '^Sezonları idarə et$', ['fontSize', 'fontWeight', 'color', 'padding']));
    show('MAYA filters', await p.evaluate(() =>
      [...document.querySelectorAll('main select, main input')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => {
          const c = getComputedStyle(e);
          return `${e.tagName} ${e.placeholder || e.value} ${c.color} ${c.fontSize}`;
        })));
  });

  // F2-04 Ziyan «Yeni» → Texnika: machine options and hint.
  if (on('zytex')) await run('ZYTEX', { tab: 'Ziyan' }, async (p) => {
    await btn(p, /^Yeni/).first().click();
    await wait(p, 800);
    const cat = p.locator('.agri-modal-card select').filter({ has: p.locator('option', { hasText: 'Texnika' }) }).first();
    await cat.selectOption({ label: 'Texnika' });
    await wait(p, 600);
    show('ZYTEX selects', await selects(p));
    const mach = p.locator('.agri-modal-card select').filter({ has: p.locator('option', { hasText: /maşın seçin/ }) }).first();
    const opts = await mach.locator('option').allInnerTexts();
    if (opts.length > 1) await mach.selectOption({ index: 1 });
    await wait(p, 500);
    show('ZYTEX card', (await card(p))?.text);
  });

  // F2-11 «₼ dəyər» value card; how a written value shows in the row.
  if (on('zyval')) await run('ZYVAL', { tab: 'Ziyan' }, async (p) => {
    show('ZYVAL written', await p.evaluate(() =>
      [...document.querySelectorAll('span.tnum, button')]
        .filter((e) => e.getBoundingClientRect().width > 0 && /₼$/.test(e.innerText.trim()) && e.closest('.agri-row, tr'))
        .slice(0, 3)
        .map((e) => `${e.tagName} «${e.innerText.trim()}» ${getComputedStyle(e).cursor}`)));
    const b = btn(p, /₼ dəyər/);
    show('ZYVAL openers', await b.count());
    await b.first().click();
    await wait(p, 700);
    show('ZYVAL card', await card(p));
  });

  // F2-08 «Yeni lot» → Alış: «Ödəyən» start value and the picker's last item.
  if (on('lotform')) await run('LOTFORM', { tab: 'Saxlama lotları' }, async (p) => {
    await btn(p, /^Yeni lot/).first().click();
    await wait(p, 800);
    const src = p.locator('.agri-modal-card').getByText(/^Alış/).first();
    await src.click();
    await wait(p, 600);
    show('LOTFORM inputs', await p.evaluate(() =>
      [...[...document.querySelectorAll('.agri-modal-card')].at(-1).querySelectorAll('input, select')]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => `${e.tagName} ph «${e.placeholder || ''}» val «${e.value}»`)));
    const od = p.locator('.agri-modal-card input[placeholder="işçi axtar…"]');
    show('LOTFORM person pickers', await od.count());
    await od.first().click();
    await wait(p, 500);
    show('LOTFORM picker list tail', (await lines(p, 600)).filter((t) => /Yeni işçi|tam forma/.test(t)));
  });

  // F2-12 the lot card's max height (P:4339).
  if (on('lotcap')) await run('LOTCAP', { tab: 'Saxlama lotları' }, async (p) => {
    await p.locator('tbody tr', { hasText: 'LT-' }).first().click();
    await wait(p, 800);
    const c = await card(p);
    show('LOTCAP card', { box: c?.box, maxHeight: c?.maxHeight, padding: c?.padding, overflowY: c?.overflowY, title: c?.text?.[0] });
  });

  // F2-16 shipment «+ Xərc əlavə et» → expense drawer: the add list (scope) and the closed-load text.
  if (on('ship')) await run('SHIP', { tab: 'Göndərmələr' }, async (p) => {
    await p.locator('tbody tr').first().click();
    await wait(p, 800);
    await btn(p, /Xərc əlavə et/).first().click();
    await wait(p, 900);
    show('SHIP selects', await selects(p));
    show('SHIP all sales docNos per farm', await p.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
      const fin = d.userFin || [];
      const by = {};
      for (const r of fin) if (r.kind === 'gelir' && !r.giKind && Number(r.qty) > 0 && r.status !== 'ləğv') (by[r.farm] ??= []).push(r.docNo);
      return by;
    }));
  });
} finally {
  await browser.close();
}
