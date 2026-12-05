// Gate AVG round 1 (checker's own probes). Read only on both sides: nothing is saved.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/avg/r1.mjs <width> <part,...>
//   parts: plot (prototype LT-008, Sahib), alot (app mock, sahib@, every lot of the list), roles (app mock, every
//          demo login), close (both sides), scroll (390 sort box sideways), exp (other closeButton={false} caller)
import { launch } from '../bg5/lock.mjs';
import { openFin } from '../../fin-a/lib.mjs';
import { openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const parts = (process.argv[3] ?? 'plot').split(',');
const on = (x) => parts.includes(x);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

/** Card, head (strip holding the title), its buttons, title / sub / chip styles, focus, body scroll, footer buttons. */
const probe = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const c =
      [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ??
      [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return ['no card'];
    const f = (r) => `@${Math.round(r.x * 10) / 10},${Math.round(r.y * 10) / 10} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}`;
    const st = (e) => {
      const s = getComputedStyle(e);
      return `${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} pad ${s.padding} rad ${s.borderRadius}`;
    };
    const out = [];
    const cs = getComputedStyle(c);
    out.push(`CARD ${f(c.getBoundingClientRect())} pad ${cs.padding} border ${cs.borderTopWidth} maxH ${cs.maxHeight} overflowX ${cs.overflowX} scrollW ${c.scrollWidth} clientW ${c.clientWidth}`);
    const title = [...c.querySelectorAll('*')].find((e) => /^LT-\d+ · /.test((e.innerText || '').trim()) && !e.children.length);
    out.push(`TITLE «${title?.innerText.trim()}» ${title ? f(title.getBoundingClientRect()) + ' ' + st(title) : '-'}`);
    let head = title;
    while (head && head.parentElement !== c && head.parentElement.children.length < 3) head = head.parentElement;
    // climb to the strip that holds the icon tile + title + chip
    while (head && head.parentElement !== c && !/AÇIQ|YEKUN|açıq|yekun/i.test(head.innerText)) head = head.parentElement;
    const hs = head ? getComputedStyle(head) : null;
    const headBtns = head ? [...head.querySelectorAll('button, [role="button"]')].filter(vis) : [];
    out.push(`HEAD ${head ? f(head.getBoundingClientRect()) : '-'} border-b ${hs?.borderBottomWidth} ${hs?.borderBottomColor} padB ${hs?.paddingBottom} position ${hs?.position} children ${head?.children.length} buttons ${headBtns.length} ${headBtns.map((b) => `«${b.getAttribute('aria-label') || b.innerText.trim()}» ${f(b.getBoundingClientRect())}`).join(' | ')}`);
    if (head)
      for (const ch of head.children) out.push(`  HCHILD ${ch.tagName} «${(ch.innerText || '').trim().replace(/\n/g, ' / ').slice(0, 60)}» ${f(ch.getBoundingClientRect())} ${st(ch)}`);
    const sub = [...c.querySelectorAll('*')].find((e) => /saxlama lotu/i.test((e.innerText || '').trim()) && !e.children.length);
    out.push(`SUB «${sub?.innerText.trim()}» ${sub ? f(sub.getBoundingClientRect()) + ' ' + st(sub) : '-'}`);
    const chip = [...c.querySelectorAll('*')].find((e) => /^(AÇIQ|YEKUN|açıq|yekun)$/i.test((e.innerText || '').trim()) && !e.children.length);
    out.push(`CHIP «${chip?.innerText.trim()}» ${chip ? f(chip.getBoundingClientRect()) + ' ' + st(chip) + ' tt ' + getComputedStyle(chip).textTransform : '-'}`);
    const a = document.activeElement;
    out.push(`FOCUS ${a === document.body ? 'body' : `${a?.tagName} «${(a?.getAttribute('aria-label') || a?.innerText || '').trim().slice(0, 40)}» in card ${c.contains(a)} ${a ? f(a.getBoundingClientRect()) : ''} focusVisible ${a?.matches?.(':focus-visible')}`}`);
    const scrollers = [c, ...c.querySelectorAll('*')].filter((e) => vis(e) && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
    out.push(`VSCROLL ${scrollers.map((e) => `${e.tagName} top ${e.scrollTop} h ${e.clientHeight}/${e.scrollHeight}`).join(' | ') || 'none'}`);
    out.push(`BUTTONS ${[...c.querySelectorAll('button')].filter(vis).map((b) => `«${(b.innerText.trim() || b.getAttribute('aria-label') || '').slice(0, 30)}» ${f(b.getBoundingClientRect())}`).join(' | ')}`);
    // meta rows: key/value pairs before the SORT box
    const lines = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    out.push(`TEXT ${JSON.stringify(lines.slice(0, 40))}`);
    // sort table
    const sortHead = [...c.querySelectorAll('*')].find((e) => vis(e) && (e.innerText || '').trim() === 'SORT' && !e.children.length);
    if (!sortHead) return [...out, 'no SORT head'];
    const headRow = sortHead.parentElement;
    for (let w = headRow.parentElement, i = 0; w && w !== c && i < 3; w = w.parentElement, i++) {
      const s = getComputedStyle(w);
      out.push(`  SWRAP ${w.tagName} ${f(w.getBoundingClientRect())} overflowX ${s.overflowX} minW ${s.minWidth} scrollW ${w.scrollWidth} clientW ${w.clientWidth} bg ${s.backgroundColor} pad ${s.padding}`);
    }
    [...headRow.parentElement.children].slice(0, 4).forEach((row, i) => {
      const rs = getComputedStyle(row);
      if (!row.children.length) return;
      out.push(`SROW${i} ${f(row.getBoundingClientRect())} gap ${rs.columnGap} bb ${rs.borderBottomWidth} ${rs.borderBottomColor} pad ${rs.padding}`);
      for (const cell of row.children) {
        const s = getComputedStyle(cell);
        out.push(`  «${(cell.innerText || '').trim().slice(0, 20)}» ${f(cell.getBoundingClientRect())} ${s.fontSize}/${s.fontWeight} ${s.color} ${s.textAlign} ws ${s.whiteSpace}`);
      }
    });
    return out;
  });

const cardOpen = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"], .agri-modal-card')].some((e) => e.getBoundingClientRect().width > 0 && /LT-\d+ · /.test(e.innerText)),
  );
const lotOpeners = (p) => p.getByRole('button', { name: /LT-\d+ — lot kartını aç/ });
const browser = await launch();
const app = async (tag, email, fn, path = '/finance?tab=storage-lots') =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    await wait(p, 1500);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const proto = async (tag, fn, email) =>
  step(tag, async () => {
    const p = await openFin(browser, width, { tab: 'Saxlama lotları', ...(email ? { email } : {}) });
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const openProtoLot = async (p, no = 'LT-008') => {
  await p.locator('tbody tr', { hasText: no }).first().click();
  await wait(p, 900);
};

try {
  if (on('plot'))
    await proto('PLOT', async (p) => {
      show('PLOT rows', await p.locator('tbody tr').allInnerTexts().then((r) => r.map((t) => t.replace(/\s+/g, ' ').slice(0, 70)).slice(0, 12)));
      await openProtoLot(p);
      for (const l of await probe(p)) show('PLOT', l);
    });

  if (on('alot'))
    await app('ALOT', 'sahib@shoomla.az', async (p) => {
      const names = await lotOpeners(p).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText));
      show('ALOT openers', names);
      for (let i = 0; i < names.length; i++) {
        await lotOpeners(p).nth(i).click();
        await wait(p, 1300);
        const lines = await probe(p);
        show(`ALOT ${i}`, i === 0 ? lines.join('\n    ') : lines.filter((l) => /^(TITLE|HEAD|CHIP|FOCUS|VSCROLL|BUTTONS|CARD)/.test(l)).join('\n    '));
        await p.locator('[role="dialog"]').last().getByRole('button', { name: /^Bağla$/ }).click();
        await wait(p, 600);
        const a = await p.evaluate(() => `${document.activeElement?.tagName} «${(document.activeElement?.getAttribute('aria-label') || '').slice(0, 40)}»`);
        show(`ALOT ${i} focus after Bağla`, a);
      }
    });

  if (on('roles'))
    for (const role of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis', 'yeni', 'sezon', 'sezonbaxis', 'teskilat', 'bos'])
      await app(`ROLE ${role}`, `${role}@shoomla.az`, async (p) => {
        const n = await lotOpeners(p).count();
        show(`ROLE ${role} url`, new URL(p.url()).pathname + new URL(p.url()).search);
        if (!n) {
          const main = await p.locator('main').innerText().catch(() => 'no main');
          return show(`ROLE ${role}`, `no opener; main ${JSON.stringify(main.split('\n').filter(Boolean).slice(0, 14))}`);
        }
        await lotOpeners(p).first().click();
        await wait(p, 1300);
        show(`ROLE ${role}`, (await probe(p)).filter((l) => /^(TITLE|HEAD|BUTTONS|FOCUS)/.test(l)).join('\n    '));
      });

  if (on('close')) {
    await proto('PCLOSE', async (p) => {
      await openProtoLot(p);
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('PCLOSE Escape open', await cardOpen(p));
      await p.mouse.click(5, 450);
      await wait(p, 500);
      show('PCLOSE outside open', await cardOpen(p));
      await p.locator('button:visible', { hasText: /^Bağla$/ }).last().click();
      await wait(p, 500);
      show('PCLOSE Bağla open', await cardOpen(p));
    });
    await app('ACLOSE', 'sahib@shoomla.az', async (p) => {
      await lotOpeners(p).first().click();
      await wait(p, 1000);
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('ACLOSE Escape open', await cardOpen(p));
      await lotOpeners(p).first().click();
      await wait(p, 1000);
      await p.mouse.click(5, 450);
      await wait(p, 500);
      show('ACLOSE outside open', await cardOpen(p));
      await lotOpeners(p).first().click();
      await wait(p, 1000);
      show('ACLOSE reopen (cached)', (await probe(p)).filter((l) => /^(HEAD|FOCUS|VSCROLL)/.test(l)));
      // Tab cycle inside the card: every stop
      const stops = [];
      for (let i = 0; i < 6; i++) {
        await p.keyboard.press('Tab');
        stops.push(await p.evaluate(() => `${document.activeElement?.tagName}«${(document.activeElement?.innerText || document.activeElement?.getAttribute('aria-label') || '').trim().slice(0, 25)}»`));
      }
      show('ACLOSE tab stops', stops);
      await p.locator('[role="dialog"]').last().getByRole('button', { name: /^Bağla$/ }).click();
      await wait(p, 500);
      show('ACLOSE Bağla open', await cardOpen(p));
    });
  }

  if (on('scroll')) {
    const sideways = (p) =>
      p.evaluate(() => {
        const vis = (e) => e.getBoundingClientRect().width > 0;
        const c = [...document.querySelectorAll('[role="dialog"]')].filter(vis).at(-1) ?? [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
        const sortHead = [...c.querySelectorAll('*')].find((e) => vis(e) && (e.innerText || '').trim() === 'SORT' && !e.children.length);
        let s = sortHead;
        while (s && s !== document.body && !(s.scrollWidth > s.clientWidth && /auto|scroll/.test(getComputedStyle(s).overflowX))) s = s.parentElement;
        if (!s || s === document.body) return 'no sideways scroller';
        const before = s.scrollLeft;
        s.scrollLeft = 10000;
        const perKg = [...c.querySelectorAll('*')].find((e) => vis(e) && /^₼\/KQ$/.test((e.innerText || '').trim()) && !e.children.length);
        const r = perKg.getBoundingClientRect();
        const sr = s.getBoundingClientRect();
        const title = [...c.querySelectorAll('*')].find((e) => /^LT-\d+ · /.test((e.innerText || '').trim()) && !e.children.length).getBoundingClientRect();
        const meta = [...c.querySelectorAll('*')].find((e) => /^Tarix$/.test((e.innerText || '').trim()) && !e.children.length)?.getBoundingClientRect();
        const out = `scroller ${s.tagName}${s === c ? ' (card)' : ''} ${Math.round(sr.x)}..${Math.round(sr.right)} left ${before}→${s.scrollLeft} scrollW ${s.scrollWidth} clientW ${s.clientWidth}; ₼/KQ ${Math.round(r.x)}..${Math.round(r.right)}; title x ${Math.round(title.x)}; meta «Tarix» x ${meta ? Math.round(meta.x) : '-'}`;
        s.scrollLeft = 0;
        return out;
      });
    await proto('PSCROLL', async (p) => {
      await openProtoLot(p);
      show('PSCROLL', await sideways(p));
    });
    await app('ASCROLL', 'sahib@shoomla.az', async (p) => {
      await lotOpeners(p).first().click();
      await wait(p, 1300);
      show('ASCROLL', await sideways(p));
      show('ASCROLL page', await p.evaluate(() => `doc scrollW ${document.documentElement.scrollWidth} clientW ${document.documentElement.clientWidth}`));
    });
  }

  if (on('exp'))
    await app('EXP', 'sahib@shoomla.az', async (p) => {
      const row = p.getByRole('button', { name: /kartını aç|detal/i }).first();
      show('EXP openers', await p.getByRole('button', { name: /aç/ }).evaluateAll((bs) => bs.slice(0, 6).map((b) => b.getAttribute('aria-label') || b.innerText.trim().slice(0, 40))));
      if (!(await row.count())) return show('EXP', 'no opener');
      await row.click();
      await wait(p, 1300);
      show('EXP', await p.evaluate(() => {
        const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
        if (!d) return 'no dialog';
        return `title «${d.querySelector('h2')?.innerText}» close-named ${[...d.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') || b.innerText).trim() === 'Bağla').length} buttons ${[...d.querySelectorAll('button')].map((b) => (b.innerText.trim() || b.getAttribute('aria-label') || '').slice(0, 20)).join(' | ')}`;
      }));
    }, '/finance?tab=expenses');
} finally {
  await browser.close();
}
