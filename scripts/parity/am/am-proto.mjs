// Group AM (inventory): the audit rows the mock can carry, live on the prototype with the owner's data.
// Parts: src (sources of the prototype functions the rows rest on), kassa (F-3 «Bu gün» salary rows, F-4 schedule chip
// cycle), void (M-18 block text through `_fcPayOver` and the live dialog), maya (Y-8 «Tam qeydə bax» per tip), land
// (LND-32 lake tiles), set (fuel tolerance row), alerts (Texnika rows; tolerance 50 → variance row).
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/am/am-proto.mjs [width] [part|all]
import { LOGINS, openAs, nav, farm, show, wait } from '../s3-lf/lf-lib.mjs';
import { openFin, finTab, modal, toasts } from '../fin-a/lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { regTab } from '../s3-rs/rs-h.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const lines = (p, re, n = 20) => p.evaluate(({ re, n }) => {
  const t = (document.querySelector('main') ?? document.body).innerText.split('\n').map((x) => x.trim()).filter(Boolean);
  const i = t.findIndex((x) => new RegExp(re).test(x));
  return i < 0 ? null : t.slice(i, i + n);
}, { re, n });
const store = (p, keys) => p.evaluate((keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)?.slice(0, 600) ?? null])), keys);

const browser = await launch();
try {
  if (on('src')) await step('SRC', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    show('SRC fns', await p.evaluate(() => Object.fromEntries(['_fcPayOver', 'alWasStr', '_alRec', 'paySchedLbl', 'paySchedDueOf', '_payCatLbl', 'cfgFuelTol', '_mxFuelInfo', 'openDetail'].map((n) => {
      let f; try { f = eval(n); } catch { f = undefined; }
      return [n, typeof f === 'function' ? f.toString().slice(0, 1400) : typeof f];
    }))));
    show('SRC storage keys', await p.evaluate(() => Object.keys(localStorage).filter((k) => /Ov|Al|alias|rename|Pay|Fuel|Lake|cfg/i.test(k))));
    await p.context().close();
  });

  if (on('kassa')) await step('K', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    show('K1 Bu gün', await lines(p, '^Verəcəyik — bu gün', 40));
    show('K1 ay maaş lines', await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /ay maaş/.test(d.innerText) && !/ay maaş/.test([...d.children].map((c) => c.innerText).join(' ')) ).map((d) => d.innerText.trim()).slice(0, 6)));
    await p.locator('main').getByText('Verəcək — kənar', { exact: true }).first().click(); await wait(p, 600);
    const chip = p.locator('main button[title^="Ödəniş qrafiki (S2d)"]');
    show('K2 chips', { n: await chip.count(), texts: (await chip.allInnerTexts()).slice(0, 5), title: await chip.first().getAttribute('title').catch(() => null) });
    show('K2 chip style', await chip.first().evaluate((b) => { const c = getComputedStyle(b); return `${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} ${c.fontSize} ${c.fontWeight} ${c.color} ${c.backgroundColor} ${c.border} ${c.borderRadius} ${c.padding} ${c.cursor}`; }).catch(() => null));
    show('K2 row of chip', await chip.first().evaluate((b) => b.closest('.agri-row, div[style*="padding"]')?.innerText.replace(/\n/g, ' | ')).catch(() => null));
    for (let i = 1; i <= 3; i++) {
      await chip.first().click(); await wait(p, 600);
      show(`K3 click ${i}`, { chip: await chip.first().innerText().catch(() => null), toasts: await toasts(p), ov: await store(p, ['cfgPayOv']), audit: await p.evaluate(() => JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userAudit?.[0] ?? null) });
    }
    await p.context().close();
    const v = await openFin(browser, width, { tab: 'Kassa', email: LOGINS.qaMuhasib });
    await v.locator('main').getByText('Verəcək — kənar', { exact: true }).first().click().catch(() => {}); await wait(v, 600);
    const c2 = v.locator('main button[title^="Ödəniş qrafiki (S2d)"]');
    show('K4 qa-muhasib chips', { n: await c2.count() });
    if (await c2.count()) { await c2.first().click(); await wait(v, 500); show('K4 qa-muhasib after click', { chip: await c2.first().innerText(), toasts: await toasts(v) }); }
    await v.context().close();
  });

  if (part === 'shape') await step('SH', async () => {
    const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
    show('SH data keys', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'))));
    show('SH pays', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userPays ?? []).slice(0, 3)));
    show('SH kassa lines', await lines(p, 'Kassa', 30));
    show('SH void-ish buttons', await p.evaluate(() => [...document.querySelectorAll('main button, main [title]')].map((b) => b.title || b.getAttribute('aria-label') || '').filter((x) => /ləğv|Ləğv/.test(x)).slice(0, 10)));
    show('SH all localStorage keys', await p.evaluate(() => Object.keys(localStorage)));
    await p.context().close();
  });

  if (on('void')) await step('V', async () => {
    // Throw-away state: a 200 000 ₼ outgoing payment from the same kassa as ÖD-074 (3 000 ₼ in), so the kassa is below it.
    const mutate = (d) => {
      const inc = d.userPays.find((x) => x.docNo === 'ÖD-074');
      d.userPays.push({ ...inc, id: 'pyAM1', docNo: 'ÖD-999', dir: 'out', amount: 200000, party: 'AgroKimya MMC', recId: null, recNo: null, date: '2026-11-01' });
    };
    for (const [tag, m] of [['spent', mutate], ['plain', null]]) {
      const p = await openFin(browser, width, { tab: 'Kassa', farm: 'QA-SEZON', mutate: m ?? undefined });
      show(`V0 ${tag} kassa`, await lines(p, '^Bu gün$', 3));
      const b = p.locator('[title="Ödənişi ləğv et"], button[aria-label="Ödənişi ləğv et"]');
      show(`V0 ${tag} void buttons`, await b.count());
      const rowsOf = await b.evaluateAll((els) => els.map((e, i) => `${i}: ${(e.closest('.agri-row') ?? e.parentElement?.parentElement)?.innerText.replace(/\n/g, ' | ').slice(0, 120)}`));
      show(`V0 ${tag} rows`, rowsOf.slice(0, 8));
      const i = Math.max(0, rowsOf.findIndex((r) => /ÖD-074/.test(r)));
      await b.nth(i).click(); await wait(p, 600);
      const m1 = await modal(p);
      show(`V1 ${tag} dialog`, m1);
      await p.locator('textarea').last().fill('səhv yazılıb').catch(() => {}); await wait(p, 300);
      show(`V2 ${tag} confirm`, await p.getByRole('button', { name: 'Ləğv et', exact: true }).last().evaluate((x) => `${getComputedStyle(x).backgroundColor} ${getComputedStyle(x).cursor} disabled=${x.disabled}`).catch(() => null));
      show(`V2 ${tag} block box`, await p.evaluate(() => { const d = [...document.querySelectorAll('div')].filter((x) => /xərclənib/.test(x.innerText) && ![...x.children].some((c) => /xərclənib/.test(c.innerText))).at(-1); if (!d) return null; const c = getComputedStyle(d); return `${d.innerText.trim()} | ${Math.round(d.getBoundingClientRect().width)}x${Math.round(d.getBoundingClientRect().height)} ${c.fontSize} ${c.color} ${c.backgroundColor} ${c.border} ${c.borderRadius} ${c.padding}`; }));
      await p.getByRole('button', { name: 'Ləğv et', exact: true }).last().click().catch(() => {}); await wait(p, 600);
      show(`V3 ${tag} after click`, { open: Boolean(await modal(p)), toasts: await toasts(p), pay: await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userPays ?? []).find((x) => x.docNo === 'ÖD-074')?.cancelled ?? null) });
      await p.context().close();
    }
  });

  if (on('f7')) await step('F7', async () => {
    let picked = {};
    const mutate = (d) => {
      const pick = (kind) => d.userFin.find((r) => r.kind === kind && typeof r.party === 'string' && r.party && r.status !== 'ləğv');
      const x = pick('xerc'), g = pick('gelir'), s = pick('sermaye');
      picked = { xerc: x && [x.docNo, x.party, x.cat, x.farm], gelir: g && [g.docNo, g.party, g.farm], sermaye: s && [s.docNo, s.party, s.farm], kinds: [...new Set(d.userFin.map((r) => r.kind))] };
      d.userRenames = [x, g, s].filter(Boolean).map((r) => ({ k: 'party', farm: null, o: r.party, n: `${r.party} (yeni ad)` }));
      if (x?.cat) d.userRenames.push({ k: 'cat', farm: null, o: x.cat, n: `${x.cat} (yeni)` });
    };
    for (const tab of ['Məsrəf', 'Gəlir', 'Sərmayə', 'Kassa']) {
      const p = await openFin(browser, width, { tab, farm: 'Bütün bağlar', mutate });
      if (tab === 'Məsrəf') show('F7 picked', picked);
      show(`F7 ${tab} lines`, await p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((x) => x.trim()).filter((x) => /köhnə ad|yeni ad\)|\(yeni\)/.test(x)).slice(0, 8)));
      show(`F7 ${tab} style`, await p.evaluate(() => { const d = [...document.querySelectorAll('main *')].find((e) => /qeyddə köhnə ad/.test(e.innerText) && ![...e.children].some((c) => /qeyddə köhnə ad/.test(c.innerText))); if (!d) return null; const c = getComputedStyle(d); return `${d.tagName} ${d.innerText.slice(0, 160)} | ${c.fontSize} ${c.fontWeight} ${c.color}`; }));
      await p.context().close();
    }
  });

  if (on('maya')) await step('Y', async () => {
    for (const tip of ['yanacaq', 'material sərfi', 'tara amortizasiyası', 'tara', 'silinmə', 'keçid', 'əmək']) {
      const p = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı' });
      const tipSel = p.locator('.agri-view select').filter({ has: p.locator('option', { hasText: 'Bütün tiplər' }) });
      const opts = await tipSel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`));
      if (tip === 'yanacaq') show('Y0 tip options', opts);
      const val = opts.map((o) => o.split('=')[0]).find((v) => v && v.toLowerCase().includes(tip));
      if (!val) { show(`Y ${tip}`, 'no such tip'); await p.context().close(); continue; }
      await tipSel.selectOption(val); await wait(p, 500);
      const grp = p.locator('.agri-view .agri-row[title^="Bölgünü aç"]').first();
      if (await grp.count()) { await grp.click(); await wait(p, 400); await p.locator('.agri-row[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first().click().catch(() => {}); }
      else await p.locator('.agri-view .agri-row[title^="Ətraflı bax"]').first().click().catch(() => {});
      await wait(p, 500);
      const m = await modal(p);
      show(`Y ${val} modal`, m ? { title: m.text?.slice(0, 3), buttons: m.buttons } : null);
      const full = p.getByRole('button', { name: 'Tam qeydə bax' });
      if (await full.count()) {
        await full.click(); await wait(p, 900);
        const m2 = await modal(p);
        show(`Y ${val} after full`, { nav: await p.locator('.agri-nav.active, .agri-nav[aria-current], .agri-nav[style*="background"]').allInnerTexts().catch(() => null), main: await lines(p, '.', 8), modal: m2?.text?.slice(0, 6) ?? null, drawer: await p.locator('.agri-drawer-head').innerText().catch(() => null) });
      }
      await p.context().close();
    }
  });

  if (part === 'maya2') await step('Y2', async () => {
    // The explain rows by source, found through the search box: fuel (YN-), tara (TAM- / TA-), a write-off (ZY- / ziyan),
    // a carried season (keçid), an expense record (MS-).
    for (const q of ['YN-', 'TAM-', 'TA-', 'ZY', 'keçən sezon', 'növbəti sezon', 'MS-0']) {
      const p = await openFin(browser, width, { tab: 'Maya', farm: 'Quba Bağı' });
      await p.locator('.agri-view input[placeholder="axtar: tərəf, sənəd №, təsvir"]').fill(q); await wait(p, 600);
      const rows = p.locator('.agri-view .agri-row[title^="Ətraflı bax — ümumi"], .agri-view .agri-row[title^="Bölgünü aç"]');
      const n = await rows.count();
      show(`Y2 «${q}» rows`, { n, first: n ? (await rows.first().innerText()).replace(/\n/g, ' | ').slice(0, 160) : null });
      if (!n) { await p.context().close(); continue; }
      const first = rows.first();
      if (/^Bölgünü aç/.test(await first.getAttribute('title'))) { await first.click(); await wait(p, 400); await p.locator('.agri-row[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first().click(); }
      else await first.click();
      await wait(p, 500);
      const m = await modal(p);
      show(`Y2 «${q}» modal`, m ? { title: m.text?.slice(0, 2), buttons: m.buttons } : null);
      const full = p.getByRole('button', { name: 'Tam qeydə bax' });
      if (await full.count()) {
        await full.click(); await wait(p, 1000);
        const m2 = await modal(p);
        show(`Y2 «${q}» after full`, { nav: await p.evaluate(() => [...document.querySelectorAll('.agri-nav')].filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.innerText.trim())), main: await lines(p, '.', 10), modal: m2?.text?.slice(0, 5) ?? null });
      }
      await p.context().close();
    }
  });

  if (on('land')) await step('L', async () => {
    for (const f of ['Quba Bağı', 'QA-SEZON', 'Test']) {
      const p = await openAs(browser, width, LOGINS.sahib);
      await farm(p, width, f).catch(() => {});
      await nav(p, width, 'Bağlar & Torpaq');
      show(`L ${f} card`, await p.evaluate(() => {
        const h = [...document.querySelectorAll('main div')].filter((d) => /^Göllər & Suvarma/.test(d.innerText.trim()) && /Doluluq|Hələ göl/.test(d.innerText)).at(-1);
        if (!h) return null;
        const grid = [...h.querySelectorAll('div')].find((d) => /auto-fill/.test(d.style.gridTemplateColumns));
        const cs = (e, k) => (e ? k.map((x) => getComputedStyle(e)[x]).join(' ') : null);
        const tiles = grid ? [...grid.children] : [];
        return {
          lines: h.innerText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30),
          grid: cs(grid, ['gridTemplateColumns', 'gap', 'padding']),
          tiles: tiles.slice(0, 3).map((t) => ({
            box: `${Math.round(t.getBoundingClientRect().width)}x${Math.round(t.getBoundingClientRect().height)}`, st: cs(t, ['border', 'borderRadius', 'padding']),
            kids: [...t.querySelectorAll('*')].filter((e) => e.children.length === 0 || e.style.height).slice(0, 12).map((e) => `${e.tagName}|${e.innerText?.trim().slice(0, 40)}|${cs(e, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'height', 'width', 'borderRadius'])}`),
          })),
        };
      }));
      await p.context().close();
    }
  });

  if (on('set') || on('alerts')) await step('S', async () => {
    const p = await openAs(browser, width, LOGINS.sahib);
    await farm(p, width, 'Quba Bağı').catch(() => {});
    await nav(p, width, 'Xəbərdarlıqlar');
    const chipT = p.locator('main button', { hasText: /^Texnika · \d+/ });
    show('A1 chips', await p.locator('main button', { hasText: / · \d+$/ }).allInnerTexts());
    if (await chipT.count()) { await chipT.first().click(); await wait(p, 500); }
    show('A1 Texnika rows', await lines(p, 'Texnika · \\d+', 40));
    await nav(p, width, 'Reyestr');
    await regTab(p, width, 'config');
    const row = () => p.evaluate(() => { const r = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '14px 20px' && /^Yanacaq sayım toleransı/.test(d.innerText.trim())); if (!r) return null; r.setAttribute('data-am-fuel', '1'); const i = r.querySelector('input'); return { text: r.innerText.split('\n').map((x) => x.trim()).filter(Boolean), input: i ? `${i.type}|${i.value}|ph=${i.placeholder}|${i.inputMode}` : null }; });
    show('S1 fuel row', await row());
    const inp = p.locator('[data-am-fuel] input').first();
    for (const v of ['', 'abc', '-1', '2.5', '50']) {
      await row(); await inp.fill(v); await inp.blur(); await wait(p, 700);
      show(`S2 typed «${v}»`, { row: (await row())?.input, toasts: await toasts(p), cfg: await store(p, ['cfgFuelTol']) });
    }
    await nav(p, width, 'Xəbərdarlıqlar');
    if (await chipT.count()) { await chipT.first().click(); await wait(p, 500); }
    show('A2 Texnika rows with tol 50', await lines(p, 'Texnika · \\d+', 40));
    await p.context().close();
  });
} finally {
  await browser.close();
}
