// Gate LGF + MX closeout (R2-1, R2-2): the per-row money mask before the search, the count, the preview and the file,
// on the MSW mock app (5173). Each context starts from the seed; the run writes only to the page's own in-browser mock db.
// Readers: Sahib, Menecer, Mühasib with money on, money off on f2 only (header f1), money off on f1 and f2.
// Per reader: the table (no search), «Məbləğ» and the amounts «1800» / «3500» / «18124» (found = shown), the count chip,
// the export preview hint, the file (rows, amounts), a finance row's detail, and a direct file request.
// Usage: timeout 400 node scripts/parity/gates/lgf-mx/closeout.mjs <width>
import { readFileSync } from 'node:fs';
import { launch } from '../bg5/lock.mjs';

const APP = 'http://localhost:5173';
const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${width} ${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await launch();

const keysOf = (url) =>
  [...new URL(url).searchParams.entries()]
    .filter(([k]) => !['from', 'to', 'page', 'limit'].includes(k))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
const fold = (x) => (x ?? '').replace(/[İIı]/g, 'i').toLowerCase();

async function openAs(email, selection) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  await context.addInitScript((value) => {
    performance.setResourceTimingBufferSize(10000);
    localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: value }, version: 1 }));
  }, selection);
  const page = await context.newPage();
  const log = { lists: [], previews: [], bad: [], console: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.console.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.lists.push({ url: r.url(), status: r.status(), total: j?.meta?.total });
    } else if (u.pathname === '/v1/exports/preview') {
      const j = await r.json().catch(() => null);
      log.previews.push({ status: r.status(), rowCount: j?.data?.rowCount, keys: keysOf(r.url()) });
    } else if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await settle(page, 700);
  return { context, page, log };
}
async function settle(p, ms = 800) {
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(ms);
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await settle(p);
};
const count = (p) =>
  p.locator('span').filter({ hasText: /qeyd/ }).filter({ hasText: /\// }).first().innerText().catch(() => 'none');
const box = (p) => p.getByRole('textbox', { name: 'jurnalda axtar — kim / modul / dəyişiklik…' });
const search = async (p, text) => {
  await box(p).fill(text);
  await settle(p, 1000);
};
const tableRows = (p) =>
  p.locator('table tbody tr').evaluateAll((trs) =>
    trs.map((tr) => {
      const td = [...tr.querySelectorAll('td')];
      const who = td[0]?.querySelector('[title]')?.getAttribute('title') ?? td[0]?.innerText.trim();
      return {
        text: [who, td[1]?.innerText.trim(), td[2]?.getAttribute('title'), td[3]?.innerText.trim(), td[4]?.getAttribute('title')].join(' | '),
        module: td[2]?.getAttribute('title') ?? '',
        change: td[4]?.getAttribute('title') ?? '',
      };
    }),
  );
const allRows = async (p) => {
  for (let i = 0; i < 30; i += 1) {
    const more = p.getByRole('button', { name: /^Daha .*göstər/ });
    if (!(await more.count())) break;
    await more.first().click();
    await settle(p, 500);
  }
  return tableRows(p);
};
const inPage = (p, res, fn, arg) =>
  p.evaluate(
    async ([res, source, arg]) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const mods = [];
      for (const re of res) {
        const found = names.find((n) => new RegExp(re).test(n));
        if (!found) return { error: `no module ${re}` };
        mods.push(await import(new URL(found).pathname + new URL(found).search));
      }
      return new Function('mods', 'arg', `return (${source})(mods, arg)`)(mods, arg);
    },
    [res, fn.toString(), arg],
  );
const M = { roles: '/src/mocks/roles\\.ts(\\?|$)', db: '/src/mocks/db\\.ts(\\?|$)', fx: '/src/mocks/fixtures\\.ts(\\?|$)' };

/** The export drawer: types offered; with «audit», the preview hint and the downloaded file. */
async function exportFile(p, log) {
  await p.getByRole('button', { name: 'İxrac' }).click();
  await settle(p);
  const dialog = p.getByRole('dialog');
  const options = await dialog.getByRole('combobox').locator('option').evaluateAll((os) => os.map((o) => o.value));
  if (!options.includes('audit')) {
    await dialog.getByRole('button', { name: 'Ləğv et' }).click();
    await settle(p, 400);
    return { offered: false, options };
  }
  log.previews.length = 0;
  await dialog.getByRole('combobox').selectOption('audit');
  await settle(p);
  const hint = ((await dialog.innerText()).match(/Audit jurnalı[^\n]*sətir/) ?? [''])[0].replace(/\s/g, ' ');
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 10000 }),
    dialog.getByRole('button', { name: 'İxrac et' }).click(),
  ]);
  const text = readFileSync(await download.path(), 'utf8');
  const lines = text.split('\r\n').slice(1);
  await settle(p, 500);
  return {
    offered: true,
    hint,
    preview: log.previews.at(-1),
    fileRows: lines.length,
    fileFinanceWithMoney: lines.filter((l) => l.includes('"Maliyyə"') && l.includes('₼')).length,
    fileFinance: lines.filter((l) => l.includes('"Maliyyə"')).length,
  };
}

const READERS = [
  { email: 'sahib@shoomla.az', off: [], tag: 'Sahib' },
  { email: 'menecer@shoomla.az', off: [], tag: 'Menecer' },
  { email: 'muhasib@shoomla.az', off: [], tag: 'Muhasib money on' },
  { email: 'muhasib@shoomla.az', off: ['f2'], tag: 'Muhasib off f2' },
  { email: 'muhasib@shoomla.az', off: ['f1', 'f2'], tag: 'Muhasib off f1+f2' },
];

for (const { email, off, tag } of READERS) {
  const { context, page: p, log } = await openAs(email, 'f1');
  try {
    await go(p, '/audit');
    if (off.length)
      await inPage(p, [M.roles], ([roles], farms) => {
        for (const farm of farms) {
          const row = roles.roleMatrixOf(farm).find((r) => r.role === 'ACCOUNTANT');
          row.toggles = row.toggles.map((t) => (t.module === 'finance' && t.key === 'SEE_MONEY' ? { ...t, on: false } : t));
        }
      }, off);
    await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
    await settle(p, 1000);
    const all = await allRows(p);
    const finance = all.filter((r) => /Maliyyə/.test(r.module));
    show(`${tag} no search`, {
      list: log.lists.at(-1)?.total,
      chip: (await count(p)).replace(/\s/g, ' '),
      tableRows: all.length,
      tableFinanceWithMoney: `${finance.filter((r) => /₼/.test(r.change)).length} of ${finance.length}`,
    });
    // Details of SR-002 (an f2 row) and SR-001: the amount shows in the detail iff the table line shows it.
    for (const doc of ['SR-002', 'SR-001']) {
      const row = p.locator('table tbody tr').filter({ has: p.locator(`td[title^="${doc} ·"]`) }).first();
      if (!(await row.count())) {
        show(`${tag} ${doc} detail`, 'row not listed');
        continue;
      }
      const line = (await row.locator('td').nth(4).getAttribute('title')) ?? '';
      await row.click();
      await settle(p, 500);
      const dialog = p.getByRole('dialog');
      const detail = await dialog.innerText().catch(() => '');
      show(`${tag} ${doc} detail`, { lineHasMoney: line.includes('₼'), detailHasMoney: detail.includes('₼') });
      await dialog.getByRole('button', { name: 'Bağla' }).first().click();
      await settle(p, 400);
    }
    show(`${tag} file, no search`, await exportFile(p, log));
    const shownWith = (word) => all.filter((r) => fold(r.text).includes(fold(word))).length;
    for (const word of ['Məbləğ', '1800', '3500', '18124']) {
      log.lists.length = 0;
      await search(p, word);
      const last = log.lists.at(-1);
      const found = await allRows(p);
      const foundFinance = found.filter((r) => /Maliyyə/.test(r.module));
      const result = {
        sent: last ? `${last.status} ${keysOf(last.url)}` : 'no read',
        total: last?.total,
        chip: (await count(p)).replace(/\s/g, ' '),
        foundRows: found.length,
        // Every found row must show what was typed: the word, or for an amount a «₼» in its line.
        foundWithoutIt:
          word === 'Məbləğ'
            ? found.filter((r) => !fold(r.text).includes(fold(word))).length
            : foundFinance.filter((r) => !/₼/.test(r.change)).length,
      };
      if (word === 'Məbləğ') result.shownBeforeSearch = shownWith(word);
      show(`${tag} «${word}»`, result);
      if (word === '1800') show(`${tag} file «1800»`, await exportFile(p, log));
    }
    show(
      `${tag} direct file request`,
      await inPage(p, [M.db, M.fx], async ([{ db }, fx], mail) => {
        const user = fx.USERS.find((u) => u.email === mail);
        const token = [...db.tokens.entries()].find(([, id]) => id === user.id)?.[0];
        const r = await fetch('http://localhost:3000/v1/exports?type=audit&from=2020-01-01T00:00:00%2B04:00&to=2026-12-31T23:59:59.999%2B04:00', { headers: { Authorization: `Bearer ${token}` } });
        const j = await r.json();
        return `${r.status} ${j?.error?.code ?? ''} rows ${j?.data?.rowCount ?? '-'} amounts ${(j?.data?.content?.match(/Məbləğ: [^"·]*₼/g) ?? []).length}`;
      }, email),
    );
    show(`${tag} width / bad / console`, {
      width: await p.evaluate(() => document.documentElement.scrollWidth),
      bad: log.bad,
      console: log.console.slice(0, 3),
    });
  } catch (error) {
    show(`${tag} ERROR`, String(error).split('\n').slice(0, 3).join(' / ').slice(0, 400));
  } finally {
    await context.close();
  }
}
await browser.close();
