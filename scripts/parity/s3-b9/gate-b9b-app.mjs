// S3 B9b gate round 1 (app side): the seed orphan «Anker» (Alma · 1-ci kvartal, rows 1–90 of 84) on /materials.
// Parts: look (chips, pills, dialog styles, Escape / outside / Cancel), edge (typed values -> what the POST carries),
// flow (partial then the rest, the Anbarda line, the chip after, loss into Yararsız and the Ziyan journal),
// dbl (double click on confirm), fail (500 on the POST), roles (every demo login, one farm and «Bütün bağlar»).
// Usage: node scripts/parity/s3-b9/gate-b9b-app.mjs [width] [look|edge|flow|loss|dbl|fail|roles]
import { chromium, login, show, gate, pickFarm } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'look';
const browser = await chromium.launch();

const field = (p) => p.getByRole('heading', { name: 'Sahədə işlək' }).locator('xpath=ancestor::section[1]');
const group = (p, name) => p.getByRole('heading', { name, exact: true }).locator('xpath=ancestor::section[1]');
const sty = (loc) =>
  loc.evaluate((e) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return `${(e.innerText || '').trim().slice(0, 60)} | ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} lh${c.lineHeight} ${c.color} bg${c.backgroundColor} bd${c.borderTopColor} p${c.padding} m${c.margin} cur${c.cursor} svg=${e.querySelectorAll('svg').length}`;
  });
// Record every POST to the orphan endpoints with its body (in-page; a reload would reset the mock db).
const tap = (p) =>
  p.evaluate(() => {
    window.__posts = [];
    const f = window.fetch;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (/materials\/field\/.+\/(return|write-off)/.test(url)) window.__posts.push(`${url.replace(location.origin, '')} ${init?.body ?? ''}`);
      return f(input, init);
    };
  });
const posts = (p) => p.evaluate(() => window.__posts);
const nav = async (p, path) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(900);
};
const toastsNow = (p) => p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], li[role="status"], [role="status"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
const lines = async (sec) => (await sec.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);

async function openAnker(p) {
  const sec = field(p);
  await sec.waitFor();
  await p.waitForTimeout(500);
  const row = sec.getByRole('button', { name: /^Anker/ });
  await row.click();
  await p.waitForTimeout(300);
  return sec;
}
async function openDialog(p, action) {
  const sec = field(p);
  await sec.getByRole('button', { name: action === 'return' ? 'anbara qaytar' : 'ziyan yaz', exact: true }).click();
  const d = p.getByRole('dialog');
  await d.waitFor();
  await p.waitForTimeout(250);
  return d;
}
const confirmName = (action) => (action === 'return' ? 'Anbara qaytar' : 'Ziyan yaz');

try {
  if (part === 'look') {
    const p = await login(browser, { width });
    const sec = await openAnker(p);
    show('L0 diqqət chip', await sty(sec.getByText('diqqət', { exact: true })));
    show('L1 place chip', await sty(sec.getByText('silinmiş cərgəyə istinad', { exact: true })));
    const pill = sec.getByRole('button', { name: 'anbara qaytar', exact: true });
    show('L2 pill', await sty(pill));
    await pill.hover(); await p.waitForTimeout(200);
    show('L2 pill hover', await sty(pill));
    show('L3 place line', await sec.getByText('silinmiş cərgəyə istinad', { exact: true }).locator('xpath=ancestor::li[1]').evaluate((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} | ${e.innerText.replace(/\s+/g, ' ')}`; }).catch((e) => String(e).slice(0, 80)));
    for (const action of ['return', 'loss']) {
      const d = await openDialog(p, action);
      show(`D0 ${action} box`, await d.evaluate((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); const o = getComputedStyle(e.parentElement); return `${Math.round(r.width)}x${Math.round(r.height)} pad ${c.padding} radius ${c.borderRadius} shadow ${c.boxShadow} | overlay ${o.backgroundColor} z${o.zIndex}`; }));
      show(`D1 ${action} bold in text`, await d.evaluate((e) => [...e.querySelectorAll('p b, p strong')].map((b) => b.innerText)));
      show(`D2 ${action} text p`, await sty(d.locator('p').first()));
      show(`D3 ${action} label`, await d.locator('label').first().evaluate((e) => { const c = getComputedStyle(e); return `${e.innerText} | ${c.fontSize}/${c.fontWeight} ${c.color} | spans ${[...e.querySelectorAll('span')].map((s) => `${s.innerText}:${getComputedStyle(s).color}/${getComputedStyle(s).fontWeight}`).join(',')}`; }));
      const input = d.getByRole('textbox');
      show(`D4 ${action} input`, await input.evaluate((e) => { const c = getComputedStyle(e); return `type=${e.type} inputmode=${e.inputMode} value=${e.value} ${c.fontSize} p${c.padding} r${c.borderRadius} bd${c.borderTopColor}`; }));
      const hint = d.getByText(/^Az yazsan/);
      show(`D5 ${action} hint`, await sty(hint));
      await input.fill('99999'); await p.waitForTimeout(150);
      show(`D6 ${action} over line`, await sty(d.getByText(/^Maksimumdan çoxdur/)));
      if (action === 'loss') show('D7 loss note', await sty(d.getByText(/^Pul hərəkəti yoxdur/)));
      for (const b of ['İmtina', confirmName(action)]) show(`D8 ${action} button ${b}`, await sty(d.getByRole('button', { name: b, exact: true })));
      await input.fill('5');
      // Escape, then an outside click, then Cancel.
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      show(`D9 ${action} after Escape open`, await p.getByRole('dialog').count());
      if (await p.getByRole('dialog').count()) {
        await p.mouse.click(5, 5); await p.waitForTimeout(300);
        show(`D9 ${action} after outside click open`, await p.getByRole('dialog').count());
      }
      if (!(await p.getByRole('dialog').count())) await openDialog(p, action);
      show(`D9 ${action} reopened value`, await p.getByRole('dialog').getByRole('textbox').inputValue());
      await p.getByRole('dialog').getByRole('button', { name: 'İmtina', exact: true }).click(); await p.waitForTimeout(300);
      show(`D9 ${action} after Cancel open`, await p.getByRole('dialog').count());
    }
    show('S scroll', await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]));
  }

  if (part === 'edge') {
    // Each typed value on a fresh login (a move changes the record): what the confirm sends and what the dialog shows.
    for (const [action, v] of [['return', '-'], ['return', 'abc'], ['return', '1,5'], ['return', '0.5'], ['return', '120.0004'], ['return', '120'], ['return', '0.0001'], ['loss', '  '], ['loss', '0'], ['loss', '7,25']]) {
      const p = await login(browser, { width });
      await openAnker(p);
      await tap(p);
      const d = await openDialog(p, action);
      const input = d.getByRole('textbox');
      await input.fill(v); await p.waitForTimeout(150);
      const shown = await input.inputValue();
      const over = await d.getByText(/^Maksimumdan çoxdur/).count();
      await d.getByRole('button', { name: confirmName(action), exact: true }).click();
      await p.waitForTimeout(1200);
      show(`E ${action} «${v}»`, { shown, over, posts: await posts(p), open: await p.getByRole('dialog').count(), toasts: await toastsNow(p), field: (await lines(field(p))).filter((x) => /Anker|cərgə 1–90|^\d[\d ,]* ədəd$/.test(x)).slice(0, 5) });
      await p.context().close();
    }
  }

  if (part === 'flow' || part === 'loss') {
    const action = part === 'flow' ? 'return' : 'loss';
    const p = await login(browser, { width });
    show('F0 Anbarda before', (await lines(group(p, 'Anbarda'))).filter((x) => /Anker/.test(x)));
    show('F0 Yararsız before', (await lines(group(p, 'Yararsız'))).filter((x) => /Anker/.test(x)));
    show('F0 cards', await p.evaluate(() => [...document.querySelectorAll('button, div')].filter((e) => /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(e.innerText) && e.offsetParent && e.innerText.length < 120).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 3)));
    await openAnker(p);
    await tap(p);
    let d = await openDialog(p, action);
    await d.getByRole('textbox').fill('50');
    await d.getByRole('button', { name: confirmName(action), exact: true }).click();
    await p.waitForTimeout(1200);
    show('F1 toasts', await toastsNow(p));
    show('F1 field', (await lines(field(p))).slice(0, 40));
    d = await openDialog(p, action);
    show('F2 second dialog', await d.evaluate((e) => `${e.innerText.replace(/\s+/g, ' ')} | input=${e.querySelector('input').value}`));
    await d.getByRole('textbox').fill('');
    await d.getByRole('button', { name: confirmName(action), exact: true }).click();
    await p.waitForTimeout(1200);
    show('F3 posts', await posts(p));
    show('F3 toasts', await toastsNow(p));
    show('F3 field after the rest', (await lines(field(p))).slice(0, 40));
    show('F3 diqqət count', await field(p).getByText('diqqət', { exact: true }).count());
    const target = group(p, action === 'return' ? 'Anbarda' : 'Yararsız');
    const ank = target.getByRole('button', { name: /^Anker/ });
    show('F4 target has Anker', await ank.count());
    if (await ank.count()) { await ank.first().click(); await p.waitForTimeout(300); }
    show('F4 target lines', (await lines(target)).filter((x, i, a) => /Anker|qaytar|ziyan|cərgə|anbar|ədəd/.test(x)).slice(0, 20));
    show('F5 cards', await p.evaluate(() => [...document.querySelectorAll('button, div')].filter((e) => /^(Sahədə işlək|Anbarda|Yararsız)\n/.test(e.innerText) && e.offsetParent && e.innerText.length < 120).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 3)));
    await nav(p, '/finance?tab=write-offs');
    show('F6 Ziyan journal', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((x) => /Anker|Silinmiş|cərgə azald/.test(x)).slice(0, 12));
  }

  if (part === 'dbl') {
    for (const action of ['return', 'loss']) {
      const p = await login(browser, { width });
      await openAnker(p);
      await tap(p);
      await gate(p, [{ match: '/materials/field/', method: 'POST', delay: 1200 }]);
      const d = await openDialog(p, action);
      await d.getByRole('textbox').fill('10');
      const btn = d.getByRole('button', { name: confirmName(action), exact: true });
      await btn.dblclick();
      await p.waitForTimeout(200);
      show(`B ${action} during`, { disabled: await btn.isDisabled().catch(() => 'gone'), busy: await btn.getAttribute('aria-busy').catch(() => null), cancelDisabled: await d.getByRole('button', { name: 'İmtina' }).isDisabled().catch(() => 'gone') });
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      show(`B ${action} open after Escape while pending`, await p.getByRole('dialog').count());
      await p.waitForTimeout(2000);
      show(`B ${action} posts`, await posts(p));
      show(`B ${action} field`, (await lines(field(p))).filter((x) => /Anker|cərgə 1–90|ədəd$/.test(x)).slice(0, 4));
      await p.context().close();
    }
  }

  if (part === 'fail') {
    const p = await login(browser, { width });
    await openAnker(p);
    await gate(p, [{ match: '/materials/field/', method: 'POST', fail: 500 }]);
    const d = await openDialog(p, 'return');
    await d.getByRole('textbox').fill('10');
    await d.getByRole('button', { name: 'Anbara qaytar', exact: true }).click();
    for (const ms of [150, 400, 1200]) {
      await p.waitForTimeout(ms);
      show(`X0 page text with Xəta/xəta after +${ms}`, await p.evaluate(() => document.body.innerText.split('\n').filter((x) => /xəta|Xəta|alınmadı|yenidən/i.test(x)).slice(0, 5)));
    }
    show('X0 after 500', { open: await p.getByRole('dialog').count(), toasts: await toastsNow(p), enabled: await d.getByRole('button', { name: 'Anbara qaytar', exact: true }).isEnabled().catch(() => 'gone'), value: await d.getByRole('textbox').inputValue().catch(() => 'gone') });
  }

  if (part === 'roles') {
    for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az']) {
      const p = await login(browser, { width, email });
      const has = await p.getByRole('heading', { name: 'Sahədə işlək' }).count();
      const info = { url: p.url().replace('http://localhost:5173', ''), fieldGroup: has };
      if (has) {
        const sec = await openAnker(p).catch(() => null);
        if (sec) {
          info.diqqet = await sec.getByText('diqqət', { exact: true }).count();
          info.placeChip = await sec.getByText('silinmiş cərgəyə istinad', { exact: true }).count();
          info.pills = await sec.getByRole('button', { name: /^(anbara qaytar|ziyan yaz)$/ }).count();
          info.price = (await lines(sec)).filter((x) => /₼|^—$/.test(x)).slice(0, 3);
        }
        if (email === 'sahib@shoomla.az' || email === 'menecer@shoomla.az') {
          await pickFarm(p, 'Bütün bağlar').catch((e) => { info.allErr = String(e).slice(0, 80); });
          const sec2 = field(p);
          if (await sec2.count()) {
            await sec2.getByRole('button', { name: /^Anker/ }).first().click().catch(() => {});
            await p.waitForTimeout(300);
            info.all = { diqqet: await sec2.getByText('diqqət', { exact: true }).count(), placeChip: await sec2.getByText('silinmiş cərgəyə istinad', { exact: true }).count(), pills: await sec2.getByRole('button', { name: /^(anbara qaytar|ziyan yaz)$/ }).count() };
          }
        }
      }
      show(`R ${email}`, info);
      await p.context().close();
    }
  }

  if (part === 'after') {
    // Full loss, then: the Yararsız group, a third move on the 0 record, the Ziyan row detail and its delete text.
    const p = await login(browser, { width });
    show('A0 Yararsız before', (await lines(group(p, 'Yararsız'))).slice(0, 12));
    await openAnker(p);
    await tap(p);
    let d = await openDialog(p, 'loss');
    await d.getByRole('button', { name: 'Ziyan yaz', exact: true }).click();
    await p.waitForTimeout(1200);
    const yar = group(p, 'Yararsız');
    for (const b of await yar.locator('button[aria-expanded]').all()) { await b.click().catch(() => {}); await p.waitForTimeout(150); }
    show('A1 Yararsız after full loss', (await lines(yar)).slice(0, 20));
    d = await openDialog(p, 'loss');
    show('A2 third dialog', await d.evaluate((e) => `${e.innerText.replace(/\s+/g, ' ')} | input=${e.querySelector('input').value}`));
    await d.getByRole('button', { name: 'Ziyan yaz', exact: true }).click();
    await p.waitForTimeout(1200);
    show('A2 posts / toasts', { posts: await posts(p), toasts: await toastsNow(p), open: await p.getByRole('dialog').count() });
    await nav(p, '/finance?tab=write-offs');
    const row = p.getByRole('button', { name: /Silinmiş cərgəyə istinad|Anker/ }).first();
    show('A3 journal row', await row.evaluate((e) => e.closest('div').innerText.replace(/\s+/g, ' ')).catch((e) => String(e).slice(0, 80)));
    await row.click().catch(() => {});
    await p.waitForTimeout(500);
    show('A4 detail', await p.getByRole('dialog').last().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const del = p.getByRole('button', { name: /^Sil/ }).first();
    show('A5 delete buttons', await p.getByRole('button', { name: /^Sil/ }).count());
    if (await del.count()) {
      await del.click(); await p.waitForTimeout(500);
      show('A5 delete dialog', await p.getByRole('dialog').last().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null));
    }
  }

  if (part === 'journal') {
    // One loss of 50: how many Ziyan journal rows it writes and how each reads (row text and detail).
    const p = await login(browser, { width });
    await nav(p, '/finance?tab=write-offs');
    const before = (await p.locator('main').innerText()).split('\n').filter((x) => /Anker|Silinmiş|silinmiş/.test(x));
    show('J0 journal rows naming Anker before', before);
    await nav(p, '/materials');
    await openAnker(p);
    const d = await openDialog(p, 'loss');
    await d.getByRole('textbox').fill('50');
    await d.getByRole('button', { name: 'Ziyan yaz', exact: true }).click();
    await p.waitForTimeout(1200);
    await nav(p, '/finance?tab=write-offs');
    const txt = (await p.locator('main').innerText()).split(/\n/).map((x) => x.trim()).filter(Boolean);
    const at = txt.map((x, i) => (/Anker|Silinmiş|silinmiş/.test(x) ? i : -1)).filter((i) => i >= 0);
    show('J1 journal lines around Anker after one loss', at.map((i) => txt.slice(Math.max(0, i - 3), i + 3).join(' | ')));
    const btns = p.locator('main button').filter({ hasText: /^Anker/ });
    for (let i = 0; i < (await btns.count()); i++) {
      await btns.nth(i).click(); await p.waitForTimeout(500);
      show(`J2 detail ${i}`, await p.getByRole('dialog').last().innerText().then((x) => x.replace(/\s+/g, ' ')).catch(() => null));
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    }
    show('J3 month sum line', (await p.locator('main').innerText()).split('\n').filter((x) => /qeyd/.test(x)).slice(0, 3));
  }

  if (part === 'stocklines') {
    // How other Anbarda lines read (the label format a returned batch should follow).
    const p = await login(browser, { width });
    await p.getByRole('heading', { name: 'Anbarda' }).first().waitFor();
    const sec = group(p, 'Anbarda');
    for (const b of (await sec.locator('button[aria-expanded]').all()).slice(0, 3)) { await b.click().catch(() => {}); await p.waitForTimeout(150); }
    show('K0 Anbarda lines', (await lines(sec)).slice(0, 30));
  }
} finally {
  await browser.close();
}
