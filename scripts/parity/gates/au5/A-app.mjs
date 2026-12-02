// Gate AU5 round 1, app side (http://localhost:5173, MSW mock), Sahib: the box at the width, the list geometry, the
// trimmed text sent, keys (ArrowUp first, Tab, Escape closed), hover + marked row, the list while the pause runs, the last
// answer wins (a slow earlier answer), a failed answer and a retry, a 403 farm, odd characters, the hit clicks the builder
// did not make (IN_FIELD / UNUSABLE material, a click on the same screen, the Anbar filters cleared, Back, «Bütün bağlar»
// planting / material / work entry / finance), a double click on a hit, the other screens' own search boxes.
// Usage: node scripts/parity/gates/au5/A-app.mjs [width] > <scratch>/A-app-<width>.txt (copy into out/ afterwards)
import { go, open, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';
import { WRAP_INIT, clearLog, searchLog, setWrap } from './wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const input = (p) => p.locator('header input[role="combobox"]');
const hits = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const panel = list?.parentElement;
    if (!panel) return null;
    const rows = [...list.querySelectorAll('[role="option"]')].map((o) =>
      [...o.querySelectorAll('span')].map((s) => s.textContent.replace(/[  ]/g, ' ')).join(' | '),
    );
    return [...rows, ...[...panel.querySelectorAll('p')].map((e) => e.textContent)];
  });
const type = async (p, text, ms = 800) => {
  await input(p).fill(text);
  await wait(p, ms);
  return hits(p);
};
const where = (p) => {
  const u = new URL(p.url());
  return `${u.pathname}${u.search}`;
};
const head = async (p) => clean((await p.locator('main').innerText()).split('\n').slice(0, 2).join(' / '));
const farmLabel = (p) => p.evaluate(() => [...document.querySelectorAll('header button')].find((b) => (b.getAttribute('aria-label') ?? '').startsWith('Bağ seçimi'))?.textContent?.trim() ?? '');
const expanded = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) => b.textContent.replace(/\s+/g, ' ').trim().slice(0, 70)),
  );
const pickRow = async (p, q, re) => {
  await type(p, q);
  const option = p.locator('header [role="option"]').filter({ hasText: re }).first();
  const text = clean((await option.innerText()).replace(/\n/g, ' | '));
  await option.click();
  await wait(p, 1500);
  return text;
};

try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
  await step('S box', async () => {
    show('S box', await p.evaluate(() => {
      const i = document.querySelector('header input[role="combobox"]');
      if (!i || !i.offsetParent) return 'hidden or absent';
      const r = i.closest('label').getBoundingClientRect();
      const c = getComputedStyle(i);
      return { placeholder: i.placeholder, box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, font: c.fontSize, color: c.color, bg: getComputedStyle(i.closest('label')).backgroundColor, radius: getComputedStyle(i.closest('label')).borderRadius, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }));
  });
  if (width < 820) {
    await p.context().close();
  } else {
    await step('G list geometry', async () => {
      await type(p, 'Sİ-0');
      show('G list vs box', await p.evaluate(() => {
        const b = document.querySelector('header input[role="combobox"]').closest('label').getBoundingClientRect();
        const l = document.querySelector('header [role="listbox"]').parentElement.getBoundingClientRect();
        return { box: [Math.round(b.x), Math.round(b.width)], list: [Math.round(l.x), Math.round(l.width), Math.round(l.height)], scroll: document.querySelector('header [role="listbox"]').parentElement.scrollHeight };
      }));
    });
    await step('T trimmed text sent', async () => {
      await type(p, '');
      await clearLog(p);
      await type(p, '  bakı  ');
      show('T «  bakı  » requests', await searchLog(p));
      await clearLog(p);
      for (const q of ['50%', 'a+b', '(', 'GS-0#', 'ə']) show(`T «${q}»`, { rows: await type(p, q), req: (await searchLog(p)).slice(-1) });
    });
    await step('K keys', async () => {
      await type(p, 'bakı');
      await p.keyboard.press('ArrowUp');
      show('K ArrowUp first', await p.evaluate(() => document.querySelector('header [role="option"][aria-selected="true"]')?.textContent ?? null));
      await p.keyboard.press('ArrowUp');
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('ArrowDown');
      show('K ArrowDown past the end', await p.evaluate(() => [...document.querySelectorAll('header [role="option"]')].findIndex((o) => o.getAttribute('aria-selected') === 'true')));
      await p.locator('header [role="option"]').nth(1).hover();
      await wait(p, 200);
      show('K hover row 1 with row 3 marked: tinted rows', await p.evaluate(() => [...document.querySelectorAll('header [role="option"]')].map((o, i) => [i, getComputedStyle(o).backgroundColor]).filter(([, c]) => c !== 'rgba(0, 0, 0, 0)').map(([i]) => i)));
      await p.mouse.move(5, 600);
      await p.keyboard.press('Tab');
      await wait(p, 200);
      show('K Tab', { open: Boolean(await hits(p)), focus: await p.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName) });
      await input(p).focus();
      await wait(p, 200);
      show('K focus back (no click)', { open: Boolean(await hits(p)) });
      await p.keyboard.press('Escape');
      show('K Escape on a closed list', { open: Boolean(await hits(p)), value: await input(p).inputValue(), at: where(p) });
      await p.keyboard.press('Enter');
      await wait(p, 300);
      show('K Enter on a closed list', { open: Boolean(await hits(p)), at: where(p) });
      await p.keyboard.press('ArrowDown');
      await wait(p, 200);
      await p.keyboard.press('Enter');
      await wait(p, 300);
      show('K ArrowDown (reopen) + Enter, nothing marked', { open: Boolean(await hits(p)), at: where(p) });
    });
    await step('P pause: what the list shows while the next text waits', async () => {
      await type(p, 'bakı');
      await input(p).fill('zzzz');
      await wait(p, 60);
      show('P 60 ms after «bakı» -> «zzzz»', await hits(p));
      await wait(p, 800);
      show('P 860 ms', await hits(p));
      await input(p).fill('b');
      await wait(p, 40);
      show('P «b» at once', await hits(p));
    });
    await step('L last answer wins', async () => {
      await type(p, '');
      await clearLog(p);
      await setWrap(p, { __slow: { q: 'Golden', ms: 2500 } });
      await input(p).fill('Golden');
      await wait(p, 450);
      await input(p).fill('Parsinka');
      await wait(p, 900);
      show('L «Parsinka» shown before the slow «Golden» lands', await hits(p));
      await wait(p, 2500);
      show('L after «Golden» landed', await hits(p));
      show('L requests', await searchLog(p));
      await setWrap(p, { __slow: null });
    });
    await step('F failed answer, then the same text again', async () => {
      await type(p, '');
      await setWrap(p, { __fail: 500 });
      show('F «Bordo» 500', await type(p, 'Bordo'));
      await setWrap(p, { __fail: 0 });
      await type(p, '');
      await clearLog(p);
      show('F «Bordo» again (backend back)', { rows: await type(p, 'Bordo', 1200), req: await searchLog(p) });
      await setWrap(p, { __farm: 'f4' });
      await type(p, '');
      await clearLog(p);
      show('F farmId rewritten to f4 (not held)', { rows: await type(p, 'Ting', 1200), req: await searchLog(p) });
      await setWrap(p, { __farm: null });
      show('F toasts', await p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').trim()));
      await type(p, '');
    });
    await step('M material hits', async () => {
      for (const q of ['Məftil', 'Damcı', 'Ting', 'Parsinka', 'Bordo', 'Kəndir', 'Şpaqat']) show(`M «${q}»`, await type(p, q));
    });
    await step('C material IN_FIELD', async () => {
      const text = await pickRow(p, 'Məftil', /Sahədə/);
      show(`C IN_FIELD «${text}»`, { at: where(p), head: await head(p), expanded: await expanded(p) });
    });
    await step('C material UNUSABLE with Anbar filters set before', async () => {
      await go(p, '/materials');
      const search = p.getByRole('textbox', { name: 'Materiallarda axtar' });
      if (await search.count()) await search.fill('Bordo');
      await wait(p, 500);
      show('C filters before', { anbarSearch: (await search.count()) ? await search.inputValue() : 'no box' });
      const text = await pickRow(p, 'Parsinka', /Yararsız/);
      show(`C UNUSABLE on the same screen «${text}»`, { at: where(p), anbarSearch: (await search.count()) ? await search.inputValue() : 'no box', expanded: await expanded(p), groups: (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /^(Sahədə işlək|Anbarda|Yararsız)$/.test(l)) });
      const again = await pickRow(p, 'Parsinka', /Anbarda/);
      show(`C IN_STOCK right after «${again}»`, { expanded: await expanded(p) });
    });
    await step('C planting on Əkmələr itself, then Back', async () => {
      await go(p, '/plantings');
      const text = await pickRow(p, 'Golden', /Golden/);
      show(`C planting on the same screen «${text}»`, { at: where(p), search: await p.locator('main input').first().inputValue().catch(() => null) });
      await p.goBack();
      await wait(p, 900);
      await p.goForward();
      await wait(p, 900);
      show('C planting Back / Forward', { at: where(p), search: await p.locator('main input').first().inputValue().catch(() => null) });
    });
    await step('C work entry, close, Back', async () => {
      const text = await pickRow(p, 'Sİ-014', /Sİ-014/);
      show(`C work «${text}»`, { at: where(p), dialog: await p.locator('[role="dialog"]').last().innerText().then((t) => t.split('\n').slice(0, 2)).catch(() => null) });
      await p.keyboard.press('Escape');
      await wait(p, 500);
      await go(p, '/');
      await p.goBack();
      await wait(p, 1000);
      show('C work after Back', { at: where(p), dialogs: await p.locator('[role="dialog"]').count() });
    });
    await step('C double click on a hit', async () => {
      await go(p, '/');
      await type(p, 'bakı marketl');
      const before = await p.evaluate(() => history.length);
      await p.locator('header [role="option"]').filter({ hasText: /Müştəri/ }).first().dblclick();
      await wait(p, 1200);
      show('C dblclick party', { at: where(p), historyAdded: (await p.evaluate(() => history.length)) - before, value: await input(p).inputValue(), open: Boolean(await hits(p)), errors: log.errors });
    });
    await step('A «Bütün bağlar» clicks', async () => {
      await pickFarm(p, 'Bütün bağlar');
      for (const [q, re, tag] of [['Golden', /Golden/, 'planting'], ['Ting', /Anbarda/, 'material'], ['Sİ-013', /Sİ-013/, 'work'], ['GS-0', /GS-0/, 'sale'], ['Ting', /Sərmayə/, 'capex']]) {
        await go(p, '/');
        const text = await pickRow(p, q, re);
        show(`A ${tag} «${text}»`, { at: where(p), farm: await farmLabel(p), head: await head(p), expanded: tag === 'material' ? await expanded(p) : undefined, search: tag === 'planting' ? await p.locator('main input').first().inputValue().catch(() => null) : undefined, dialog: tag === 'work' ? await p.locator('[role="dialog"]').last().innerText().then((t) => t.split('\n').slice(0, 2)).catch(() => null) : undefined });
        await p.keyboard.press('Escape');
        await wait(p, 300);
      }
    });
    await step('O other screens own search boxes', async () => {
      await pickFarm(p, 'Quba Bağı');
      await go(p, '/materials');
      const m = p.getByRole('textbox', { name: 'Materiallarda axtar' });
      show('O materials box', await m.count());
      if (await m.count()) {
        await m.fill('Bordo');
        await wait(p, 600);
        show('O materials «Bordo»', (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /Bordo|Parsinka/.test(l)).slice(0, 4));
        await m.fill('');
      }
      await go(p, '/plantings');
      const pl = p.locator('main input[type="search"], main input[placeholder]').first();
      show('O plantings box', await pl.getAttribute('placeholder').catch(() => null));
      await pl.fill('Golden');
      await wait(p, 600);
      show('O plantings «Golden» lines', (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /kvartal/.test(l)).slice(0, 6));
      await pl.fill('');
      await go(p, '/finance?tab=income');
      const fi = p.locator('main input[type="search"], main input[placeholder*="xtar"]').first();
      show('O finance box', await fi.getAttribute('placeholder').catch(() => null));
      await fi.fill('Aaf');
      await wait(p, 900);
      show('O finance «Aaf» lines', (await p.locator('main').innerText()).split('\n').map(clean).filter((l) => /GS-0/.test(l)).slice(0, 6));
      show('O header still empty', await input(p).inputValue());
    });
    show('console errors', log.errors);
    show('/v1 >= 400', log.bad.filter((b) => !/auth\/refresh/.test(b)));
    await p.context().close();
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
