// Group DS slice DS2: the signal strip S0-S5 of the İdarə paneli (map `wiki/prototype/Dashboard Logic.md` §3, markup
// P:302-316, logic P:14345-14387). Reads per orchard: each signal's text, card or chip, icon and its colour, value
// colour, size, cursor, keyboard reach; every click under «Bütün bağlar» (all four alarms on there); the below-norm
// period (`cfgNaPeriod`) set from the Xəbərdarlıqlar period chips and its label on the strip. Writes stay in the
// throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds2-signals-proto.mjs [width] [part]
//   part: all (default: farms, clicks, period) | farms | clicks | period
import { chromium, LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const strip = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const row = view.children[1];
    const rc = getComputedStyle(row);
    return {
      row: `gap ${rc.gap} wrap ${rc.flexWrap} pb ${rc.paddingBottom} bb ${rc.borderBottomWidth} ${rc.borderBottomColor} m ${rc.margin}`,
      items: [...row.children].map((c) => {
        const cs = getComputedStyle(c); const r = c.getBoundingClientRect();
        const svg = c.querySelector('svg'); const val = c.querySelector('.tnum') ?? c.lastElementChild;
        const lab = [...c.querySelectorAll('*')].find((e) => e.childElementCount === 0 && (e.innerText || '').trim() && e !== val);
        return {
          text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / '),
          kind: cs.borderTopLeftRadius === '999px' ? 'chip' : 'card',
          box: `${Math.round(r.width)}x${Math.round(r.height)} bg ${cs.backgroundColor} bd ${cs.borderTopColor} cur ${cs.cursor} tab ${c.tabIndex}`,
          icon: `${svg?.getAttribute('class')?.match(/lucide-[a-z-]+/)?.[0] ?? c.querySelector('[data-lucide]')?.getAttribute('data-lucide')} ${svg ? getComputedStyle(svg).color : ''} ${svg ? Math.round(svg.getBoundingClientRect().width) : ''}`,
          label: lab ? `${getComputedStyle(lab).fontSize} ${getComputedStyle(lab).fontWeight} ${getComputedStyle(lab).color}` : null,
          value: val ? `${getComputedStyle(val).fontSize} ${getComputedStyle(val).fontWeight} ${getComputedStyle(val).color}` : null,
        };
      }),
    };
  });

const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) await p.keyboard.press('Escape');
};

const goNav = async (p, label) => {
  if (width < 820) { await p.locator('button:visible').first().click(); await wait(p, 500); }
  await p.locator('.agri-nav', { hasText: label }).click(); await wait(p, 900);
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  if (part === 'all' || part === 'farms') {
    await step('F farms', async () => {
      for (const n of ['Quba Bağı', 'Bütün bağlar', 'Şamaxı Bağı', 'QA-SEZON', 'qa-bağ', 'Test']) {
        if (n !== 'Quba Bağı') await pickFarm(p, n);
        if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) await goNav(p, 'İdarə paneli');
        show(`F ${n}`, await strip(p));
      }
    });
  }

  if (part === 'all' || part === 'clicks') {
    await step('K clicks', async () => {
      await pickFarm(p, 'Bütün bağlar');
      if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) await goNav(p, 'İdarə paneli');
      const n = await p.locator('main div.agri-view > div:nth-child(2) > div').count();
      for (let i = 1; i <= n; i++) {
        const el = p.locator(`main div.agri-view > div:nth-child(2) > div:nth-child(${i})`);
        const label = (await el.innerText()).split('\n')[0];
        await el.click(); await wait(p, 900);
        const ml = await mainLines(p, 60);
        // The Kassa section cards: the open one is told apart by its border / background (P:12688-12691).
        const kassa = await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => d.childElementCount > 0 && /^(Bu gün|Alacaq — kənar|Alacaq — bağlararası|Verəcək — kənar|Verəcək — bağlararası)$/.test((d.firstElementChild?.innerText || '').trim()) && getComputedStyle(d).cursor === 'pointer').map((d) => `${d.firstElementChild.innerText.trim()} bg ${getComputedStyle(d).backgroundColor} bd ${getComputedStyle(d).borderTopColor}`));
        const typeSel = await p.evaluate(() => [...document.querySelectorAll('main button, main span')].filter((b) => /İşçi \/ briqada/.test(b.innerText) && b.innerText.length < 40 && b.offsetParent).map((b) => `${b.innerText.trim()} bg ${getComputedStyle(b).backgroundColor}`).slice(0, 4));
        show(`K ${i} kassa`, { kassa, typeSel });
        const pressed = await p.evaluate(() => [...document.querySelectorAll('main button, main div, main span')].filter((b) => { const c = getComputedStyle(b); return (c.backgroundColor === 'rgb(22, 163, 74)' || c.backgroundColor === 'rgb(15, 23, 42)') && b.innerText.trim().length < 40 && b.offsetParent; }).map((b) => b.innerText.trim()).slice(0, 8));
        const selects = await p.evaluate(() => [...document.querySelectorAll('main select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text));
        const month = await p.evaluate(() => [...document.querySelectorAll('main input[type=month]')].map((i) => i.value));
        show(`K ${i} ${label}`, { after: ml.slice(0, 2), pressed, selects, month, sections: ml.filter((t) => /^(Bu gün|Alacaq|Verəcək|Norma altı|Davamiyyət|Günlük tabel)/.test(t)).slice(0, 5) });
        await goNav(p, 'İdarə paneli');
      }
    });
  }

  if (part === 'all' || part === 'period') {
    await step('N period', async () => {
      await pickFarm(p, 'Quba Bağı');
      for (const chip of ['Bu gün', 'Son 7 gün', 'Son 30 gün', 'Hamısı']) {
        await goNav(p, 'Xəbərdarlıqlar');
        await p.locator('main button, main div, main span').filter({ hasText: /^Sahə · \d+$/ }).first().click().catch(() => {});
        await wait(p, 500);
        const btn = p.locator('main button, main span, main div').filter({ hasText: new RegExp(`^${chip}$`) }).first();
        const there = await btn.count();
        if (there) { await btn.click(); await wait(p, 600); }
        await goNav(p, 'İdarə paneli');
        const s = await strip(p);
        show(`N ${chip}`, { chipFound: there, norm: s?.items.filter((x) => /Norma altı/.test(x.text)).map((x) => `${x.kind} ${x.text}`) });
      }
    });
  }
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
