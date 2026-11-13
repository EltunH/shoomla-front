// S3 B7 (audit Y-1, Y-3): Maya R-07g carry-out suffix and the archived-season view on the prototype.
// Map: wiki/prototype/Finance Maya Logic.md §1 (`mayaSzView`), §2 (carry out), §3 (chips), §6 (sort table «Cəmi»).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b7/proto.mjs [width] [carry|arch|two|all]
// carry: «yığım bitdi» of Golden in Quba Alma moved to 2026-07-09 (this browser session only) so field costs fall after it.
// two: QA-SEZON Alma split into a closed season (to 2026-06-30) and an open one, so two archive views can be opened.
import { chromium, openFin, finTab, finFarm, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (k) => part === 'all' || part === k;
const browser = await chromium.launch();

const card1 = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-view > div')].find((e) => e.offsetParent && /Maya dəyəri — canlı/.test(e.innerText));
    return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
const kvRows = (p, only = '') =>
  p.evaluate((only) =>
    [...document.querySelectorAll('.agri-row')]
      .filter((e) => e.offsetParent && getComputedStyle(e).display === 'grid' && e.children.length >= 5 && /kvartal/.test(e.innerText))
      .map((r) => [...r.children].map((c) => c.innerText.trim().replace(/\s+/g, ' ')).join(' | '))
      .filter((t) => !only || t.includes(only)),
  only);
const fruitRows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('.agri-row')].filter((e) => e.offsetParent && /₼/.test(e.innerText) && !/kvartal/.test(e.innerText) && /sort/.test(e.innerText)).map((e) => e.innerText.replace(/\s+/g, ' ')));
const sortTable = (p) =>
  p.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => x.offsetParent && /Hədəfli xərc/.test(x.textContent));
    return t ? [...t.querySelectorAll('tr')].map((r) => r.innerText.replace(/	/g, ' | ').replace(/\s+/g, ' ')) : null;
  });
const chips = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('div, span')]
      .filter((e) => e.offsetParent && /ARXİV/.test(e.innerText) && e.innerText.length < 160 && getComputedStyle(e).backgroundColor === 'rgb(255, 251, 235)')
      .map((e) => {
        const c = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        return { text: e.innerText.replace(/\s+/g, ' '), box: `${Math.round(r.width)}x${Math.round(r.height)}`, pad: c.padding, radius: c.borderRadius, font: `${c.fontSize}/${c.fontWeight}`, color: c.color, border: c.borderTopColor };
      }),
  );
const summary = (p) =>
  p.evaluate(() => {
    const e = [...document.querySelectorAll('div, span')].find((x) => x.offsetParent && /^(Bütün sezonlar cari|qalan \d+ sezon cari)/.test(x.innerText.trim()) && x.children.length === 0);
    if (!e) return null;
    const c = getComputedStyle(e);
    return { text: e.innerText, font: `${c.fontSize}/${c.fontWeight}`, color: c.color, bg: c.backgroundColor };
  });
const scopeLabel = (p) => p.locator('button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|QA-|Test|qa-bağ/ }).first().innerText();

async function plantingsArchive(p, farmText) {
  if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Əkmələr' }).first().click();
  await p.waitForTimeout(900);
  const ready = p.getByRole('button', { name: /Mayaya bax/ });
  if ((await ready.count()) >= 2 || ((await ready.count()) && !farmText)) {
    return { views: ready, texts: await ready.evaluateAll((bs) => bs.map((b) => b.closest('div')?.parentElement?.innerText.replace(/\s+/g, ' ').slice(0, 120))) };
  }
  const idare = p.getByRole('button', { name: /İdarə et/ });
  for (let i = 0; i < (await idare.count()); i++) {
    await idare.nth(i).click();
    await p.waitForTimeout(500);
    const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
    if (await arch.count()) {
      for (let a = 0; a < (await arch.count()); a++) {
        await arch.nth(a).click();
        await p.waitForTimeout(400);
      }
      const views = p.getByRole('button', { name: /Mayaya bax/ });
      const texts = await views.evaluateAll((bs) => bs.map((b) => b.closest('div')?.parentElement?.innerText.replace(/\s+/g, ' ').slice(0, 120)));
      return { views, texts };
    }
  }
  return null;
}

try {
  if (on('carry')) {
    for (const [tag, mutate] of [
      ['base', undefined],
      ['carry', (u) => { u.userSeasons['f1|Alma'][0].sortDone.Golden = '2026-07-09'; }],
      // A sort with cost and no harvest (Fuji in kvartals 2 and 3): does it carry out?
      ['carry-nokg', (u) => { u.userSeasons['f1|Alma'][0].sortDone.Fuji = '2026-07-09'; u.userSeasons['f1|Alma'][0].sortDone.Gala = '2026-07-09'; }],
    ]) {
      const p = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı', mutate });
      show(`C1 ${tag} kvartal rows`, await kvRows(p));
      for (let i = 0; i < 3; i++) {
        const row = p.locator('.agri-row').filter({ hasText: new RegExp(`Alma bağı · ${i + 1}-c[iü] kvartal.*▼`, 's') }).first();
        if (!(await row.count())) continue;
        await row.click();
        await p.waitForTimeout(400);
        show(`C2 ${tag} Alma k${i + 1} sort table`, await sortTable(p));
      }
      const fruit = p.locator('.agri-row').filter({ hasText: /^Alma/ }).first();
      show(`C3 ${tag} fruit row`, (await fruit.innerText()).replace(/\s+/g, ' '));
      await p.context().close();
    }
  }

  if (on('arch')) {
    const p = await openFin(browser, width, { tab: 'Maya', farm: 'QA-SEZON' });
    show('A0 QA-SEZON current', { scope: await scopeLabel(p), summary: await summary(p), kv: await kvRows(p, 'Gilas'), fruits: await fruitRows(p) });
    const found = await plantingsArchive(p);
    show('A1 Mayaya bax rows', found?.texts);
    await found.views.first().click();
    await p.waitForTimeout(1000);
    show('A2 after Mayaya bax', { scope: await scopeLabel(p), summary: await summary(p), chips: await chips(p), kv: await kvRows(p, 'Gilas'), fruits: await fruitRows(p) });
    show('A2 card1', (await card1(p))?.slice(0, 16));
    await finFarm(p, 'Quba Bağı');
    show('A3 other farm keeps the view?', { summary: await summary(p), chips: await chips(p) });
    await finFarm(p, 'Bütün bağlar');
    show('A4 all farms', { summary: await summary(p), chips: await chips(p) });
    await finFarm(p, 'QA-SEZON');
    await p.getByRole('button', { name: 'Cari sezona qayıt' }).first().click();
    await p.waitForTimeout(700);
    show('A5 after Cari sezona qayıt', { summary: await summary(p), chips: await chips(p), kv: await kvRows(p, 'Gilas'), fruits: await fruitRows(p) });
    // Leave Maliyyə and come back: the view is session state.
    await found.views.count();
    await p.context().close();
  }

  if (on('two')) {
    const p = await openFin(browser, width, {
      tab: 'Maya',
      farm: 'QA-SEZON',
      mutate: (u) => {
        const alma = u.userSeasons['uf1792578915586|Alma'];
        const open = alma[0];
        alma.splice(0, 1,
          { id: 'sz-b7-closed', start: '2026-01-01', end: '2026-06-30', status: 'closed', closedBy: 'B7', closedAt: '01.07.2026 10:00', closeReason: 'b7', sortDone: {} },
          { ...open, start: '2026-07-01' });
      },
    });
    show('T0 current', { summary: await summary(p), kv: await kvRows(p, 'Gilas'), fruits: await fruitRows(p) });
    const found = await plantingsArchive(p, 'two');
    show('T1 Mayaya bax rows', found?.texts);
    const n = await found.views.count();
    for (let i = 0; i < n; i++) {
      const again = await plantingsArchive(p, 'two');
      await again.views.nth(i).click();
      await p.waitForTimeout(1000);
      show(`T2 after view ${i}`, { summary: await summary(p), chips: await chips(p), kv: await kvRows(p, 'Gilas'), fruits: await fruitRows(p) });
      if (i < n - 1) await finTab(p, 'Maya');
    }
    await p.getByRole('button', { name: 'Cari sezona qayıt' }).first().click();
    await p.waitForTimeout(700);
    show('T3 one back', { summary: await summary(p), chips: await chips(p) });
    await p.context().close();
  }
} finally {
  await browser.close();
}
