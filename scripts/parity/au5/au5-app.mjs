// Slice AU5, the builder's own live run of the header search on the app (http://localhost:5173, MSW mock), the same
// steps as the prototype runs (`../s3-au/au5-proto.mjs`, `au5-proto-clicks.mjs`): box, styles, queries, «Bütün bağlar»,
// keys and dismiss, every hit kind's click, the pause (one request), a failed answer, the roles, the phone width.
// Nothing is written. Usage: node scripts/parity/au5/au5-app.mjs [width] > scripts/parity/au5/out/au5-app-<width>.txt
import { open, pickFarm, show, wait } from '../gates/bg5/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { WRAP_INIT, err, setStubs } from '../gates/bg5/fix-r1/wrap.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const clean = (text) => text.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
// CSS, not the role: an open dialog hides the header from the accessibility tree.
const input = (p) => p.locator('header input[role="combobox"]');
/** The open list: its box and each row «label | sub», or its text line; null when closed. */
const hits = (p) =>
  p.evaluate(() => {
    const list = document.querySelector('header [role="listbox"]');
    const panel = list?.parentElement;
    if (!panel) return null;
    const r = panel.getBoundingClientRect();
    const rows = [...list.querySelectorAll('[role="option"]')].map((o) =>
      [...o.querySelectorAll('span')].map((s) => s.textContent.replace(/[  ]/g, ' ')).join(' | '),
    );
    const note = [...panel.querySelectorAll('p')].map((e) => e.textContent);
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows: [...rows, ...note] };
  });
const type = async (p, text) => {
  await input(p).fill(text);
  await wait(p, 800);
  return hits(p);
};
const head = async (p) => clean((await p.locator('main').innerText()).split('\n').slice(0, 2).join(' / '));
const where = (p) => {
  const u = new URL(p.url());
  return `${u.pathname}${u.search}`;
};
const farmLabel = (p) => p.getByRole('button', { name: /^Bağ seçimi/ }).innerText().then(clean).catch(() => '');

try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width, init: WRAP_INIT });
  await step('S box', async () => {
    show('S box', await p.evaluate(() => {
      const i = document.querySelector('header input[role="combobox"]');
      if (!i || !i.offsetParent) return 'hidden or absent';
      const r = i.closest('label').getBoundingClientRect();
      return `${i.placeholder} | ${Math.round(r.width)}x${Math.round(r.height)} | disabled ${i.disabled} | title ${i.closest('[title]')?.title ?? 'none'}`;
    }));
  });
  if (width >= 768) {
    await step('Y styles', async () => {
      await type(p, 'Parsinka');
      show('Y styles', await p.evaluate(() => {
        const list = document.querySelector('header [role="listbox"]');
        const panel = list.parentElement;
        const row = list.querySelector('[role="option"]');
        const [label, sub] = row.querySelectorAll('span');
        const icon = row.querySelector('svg');
        const cs = (e, keys) => Object.fromEntries(keys.map((k) => [k, getComputedStyle(e)[k]]));
        const box = document.querySelector('header input[role="combobox"]').closest('label').getBoundingClientRect();
        return {
          dd: { ...cs(panel, ['borderRadius', 'boxShadow', 'zIndex', 'maxHeight', 'border', 'backgroundColor']), gap: Math.round(panel.getBoundingClientRect().top - box.bottom) },
          row: cs(row, ['padding', 'borderTop', 'cursor', 'gap']),
          label: cs(label, ['fontSize', 'fontWeight', 'color', 'textOverflow', 'whiteSpace']),
          sub: cs(sub, ['fontSize', 'fontWeight', 'color', 'textOverflow', 'whiteSpace']),
          icon: { w: icon.getBoundingClientRect().width, color: getComputedStyle(icon).color },
        };
      }));
      await type(p, 'zzzz');
      show('Y empty', await p.evaluate(() => {
        const e = document.querySelector('header [role="listbox"]').parentElement.querySelector('p');
        const c = getComputedStyle(e);
        return { text: e.textContent, fs: c.fontSize, color: c.color, pad: c.padding };
      }));
    });
    await step('Q queries (Quba Bağı)', async () => {
      for (const q of ['G', '  ', ' g ', 'Go', 'bakı', 'BAKI', 'Bakı Marketləri', 'aaf meyve', 'GS-0', 'Sİ-0', '1-ci kvartal', 'Ting', 'Parsinka', 'KS-', 'zzzz']) {
        show(`Q «${q}»`, await type(p, q));
      }
    });
    await step('D one request after the pause', async () => {
      await input(p).fill('');
      await wait(p, 400);
      // The MSW worker answers in the page, so Playwright sees no request: the fetch wrapper (WRAP_INIT, installed before
      // the app) counts the search calls with a pass-through stub.
      await setStubs(p, [{ method: 'GET', re: '/v1/search', patch: 'window.__n = (window.__n || 0) + 1; return json;' }]);
      // A text not asked before in this page (an asked one is read from the query cache, no request).
      await input(p).pressSequentially('Bordo', { delay: 60 });
      await wait(p, 900);
      show('D requests «Bordo» typed 60 ms per key', { count: await p.evaluate(() => window.__n ?? 0), rows: (await hits(p))?.rows.length ?? null });
      await setStubs(p, []);
    });
    await step('A Bütün bağlar', async () => {
      await input(p).fill('');
      await pickFarm(p, 'Bütün bağlar');
      await wait(p, 800);
      for (const q of ['Ting', 'bakı', '1-ci kvartal']) show(`A «${q}»`, await type(p, q));
    });
    await step('K keys and dismiss', async () => {
      await type(p, 'bakı');
      await p.keyboard.press('ArrowDown');
      show('K ArrowDown', { active: await input(p).getAttribute('aria-activedescendant'), marked: await p.evaluate(() => document.querySelector('header [role="option"][aria-selected="true"]')?.textContent ?? null) });
      await p.keyboard.press('Escape');
      await wait(p, 200);
      show('K Escape', { open: Boolean(await hits(p)), value: await input(p).inputValue() });
      await p.keyboard.press('ArrowDown');
      await wait(p, 200);
      show('K ArrowDown again', { open: Boolean(await hits(p)) });
      await p.mouse.click(width - 30, 850);
      await wait(p, 300);
      show('K outside click', { open: Boolean(await hits(p)), value: await input(p).inputValue() });
      await input(p).click();
      await wait(p, 300);
      show('K click the box again', { open: Boolean(await hits(p)) });
      await p.keyboard.press('ArrowDown');
      await p.keyboard.press('Enter');
      await wait(p, 900);
      show('K ArrowDown + Enter', { at: where(p), head: await head(p), value: await input(p).inputValue(), open: Boolean(await hits(p)) });
    });
    const click = async (tag, q, rowRe, check) => {
      await step(`C ${tag}`, async () => {
        await type(p, q);
        const option = p.locator('header [role="option"]').filter({ hasText: rowRe }).first();
        const text = clean((await option.innerText()).replace(/\n/g, ' | '));
        await option.click();
        await wait(p, 1500);
        show(`C ${tag} «${text}»`, { at: where(p), head: await head(p), value: await input(p).inputValue(), farm: await farmLabel(p), ...(check ? await check() : {}) });
      });
    };
    await click('party', 'bakı marketl', /Müştəri/);
    // Şamaxı's term is «Parsel» (FARM_SETTINGS f2): «1-ci» finds both farms' kvartals.
    show('A «1-ci»', await type(p, '1-ci'));
    await click('kvartal', '1-ci', /Şamaxı/);
    await pickFarm(p, 'Quba Bağı');
    await wait(p, 600);
    await click('sale', 'GS-005', /GS-005/);
    await click('kassa', 'KS-007', /KS-007/);
    await click('capex', 'MA-004', /MA-004/);
    await click('planting', 'Golden', /Golden/, async () => ({ search: await p.locator('main input[type="search"], main input').first().inputValue().catch(() => null) }));
    await click('material', 'Bordo', /Bordo/, async () => ({
      expanded: await p.evaluate(() => [...document.querySelectorAll('main button[aria-expanded="true"]')].map((b) => b.getAttribute('aria-labelledby')?.split(' ').map((id) => document.getElementById(id)?.textContent).join(' | '))),
      lines: (await p.locator('main').innerText()).split('\n').map(clean).filter(Boolean).filter((l) => /^(Sahədə işlək|Anbarda|Yararsız)$/.test(l)),
    }));
    await click('work entry', 'Sİ-015', /Sİ-015/, async () => ({
      dialog: await p.locator('[role="dialog"]').last().innerText().then((t) => t.split('\n').map(clean).filter(Boolean).slice(0, 4)).catch(() => null),
    }));
    await p.keyboard.press('Escape');
    await wait(p, 400);
    await step('F failed answer', async () => {
      await setStubs(p, [{ method: 'GET', re: '/v1/search', ...err(500, { code: 'INTERNAL' }) }]);
      show('F rows', await type(p, 'bakı failed'));
      show('F toasts', await p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim())));
      await setStubs(p, []);
      await input(p).fill('');
    });
    await p.context().close();
    for (const [who, email, queries] of [
      ['Operator', 'operator@shoomla.az', ['bakı', 'Bordo', 'GS-0', 'Sİ-01']],
      ['Aqronom', 'aqronom@shoomla.az', ['Go', '1-ci kvartal', 'bakı', 'Sİ-01']],
      ['Mühasib', 'muhasib@shoomla.az', ['bakı', 'Sİ-0', 'Go', 'Parsinka']],
      ['Baxış', 'baxis@shoomla.az', ['bakı', 'Sİ-01']],
    ]) {
      await step(`R ${who}`, async () => {
        const { page: q } = await open(browser, { email, width });
        for (const s of queries) show(`R ${who} «${s}»`, await type(q, s));
        await q.context().close();
      });
    }
  } else {
    await p.context().close();
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
