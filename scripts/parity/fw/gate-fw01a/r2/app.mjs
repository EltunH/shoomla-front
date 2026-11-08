// Gate FW-01a round 2, app side: re-check of the round 1 fixes and of every control that reads the lifted journal view.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/r2/app.mjs <mode> [width] [email]
//   switch : filters / search / kvartal name across header farm switches, flash on a switch, reload default
//   single : one orchard (Quba, Şamaxı): options, each option count, counter, clear, «Filtri təmizlə»
//   writes : PHI resolve + water fact from «Bütün bağlar» refresh the merged row; plan doc number; options after a plan
//   att    : attendance tab under «Bütün bağlar» and on one orchard; the tab switch keeps the journal filters
//   roles  : switcher, head buttons, row actions under «Bütün bağlar» (or the one farm)
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const mode = process.argv[2] ?? 'switch';
const width = Number(process.argv[3] ?? 1280);
const email = process.argv[4] ?? 'sahib@shoomla.az';

async function farm(p, name, wait = 1200) {
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(wait);
}
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? ''));
    if (!c) return { notice: document.querySelector('main')?.innerText.slice(0, 400) };
    const hdr = c.firstElementChild;
    const sels = [...hdr.querySelectorAll('select')];
    return {
      search: hdr.querySelector('input[type=search]')?.value,
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      selects: sels.map((s) => s.value),
      kvShown: sels[0] ? { idx: sels[0].selectedIndex, text: sels[0].options[sels[0].selectedIndex]?.text ?? null } : null,
      kvOpts: [...(sels[0]?.options ?? [])].map((o) => o.text),
      chips: [...hdr.querySelectorAll('span')].filter((s) => / qeyd$|tərsdir/.test(s.innerText.trim())).map((s) => s.innerText.trim()),
      rows: [...c.querySelectorAll('tbody tr')].map((r) => {
        const td = [...r.children];
        return `${td[0].innerText.replace(/\n/g, ' ')} | ${td[1].innerText} | ${td[2].innerText.replace(/\n/g, ' / ')} | ${td[6].innerText.replace(/\n/g, ' / ')} | ${td[4].innerText.replace(/\n/g, ' / ')} | ${td[5].innerText.replace(/\n/g, ' / ')}`;
      }),
      skeleton: c.querySelectorAll('[class*="animate-pulse"]').length,
      empty: /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText),
      emptyBtn: [...c.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Filtri təmizlə'),
    };
  });
const brief = async (p) => {
  const c = await card(p);
  if (c.notice) return c;
  return { search: c.search, dates: c.dates, selects: c.selects, kvShown: c.kvShown, chips: c.chips, rows: c.rows.length, empty: c.empty, emptyBtn: c.emptyBtn, docs: c.rows.map((r) => r.split(' | ')[0].split(' ')[1]) };
};
const sel = (p, n) => p.locator('main section select').nth(n);
const clearBtn = (p) => p.getByRole('button', { name: 'Təmizlə', exact: true });
const dialog = (p) => p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 40)));
const row = (p, doc) => p.locator('main tbody tr', { hasText: doc });
/** MSW override in the page: `fn` source runs with { http, HttpResponse, delay, worker }. */
const mswUse = (p, body) =>
  p.evaluate(async (body) => {
    const src = await (await fetch('/src/mocks/handlers/fieldWork.ts')).text();
    const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
    const msw = await import(mswUrl);
    const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
    const { worker } = await import(new URL(url).pathname + new URL(url).search);
    new Function('msw', 'worker', body)(msw, worker);
  }, body);

const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, email, '/field-work');
  await p.waitForTimeout(1000);
  const reqs = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.endsWith('/work-entries')) reqs.push(`${u.searchParams.get('farmId') ?? '*'} ${u.searchParams.get('parcelIds') ?? ''} ${u.searchParams.get('status') ?? ''}`);
  });

  if (mode === 'switch') {
    show('S0 Quba fresh', await brief(p));
    await farm(p, 'Bütün bağlar');
    show('S1 all fresh', await brief(p));
    // status + search + from date on «Bütün bağlar», then Quba, Şamaxı, back
    await sel(p, 1).selectOption('COMPLETED');
    await p.locator('main section input[type=search]').fill('a');
    await p.locator('main section input[type=date]').nth(0).fill('2026-10-01');
    await p.waitForTimeout(800);
    show('S2 all COMPLETED + «a» + from 01.10', await brief(p));
    await farm(p, 'Quba Bağı');
    show('S3 → Quba', await brief(p));
    await farm(p, 'Şamaxı Bağı');
    show('S4 → Şamaxı', await brief(p));
    await farm(p, 'Bütün bağlar');
    show('S5 → all', await brief(p));
    await clearBtn(p).click();
    await p.waitForTimeout(700);
    show('S6 «Təmizlə» on all', await brief(p));
    // kvartal name only Şamaxı has, then switch to Quba (name absent), Şamaxı, all
    await sel(p, 0).selectOption('Üzüm bağı · 1-ci parsel');
    await p.waitForTimeout(800);
    show('S7 all + kvartal «Üzüm bağı · 1-ci parsel»', await brief(p));
    reqs.length = 0;
    await farm(p, 'Quba Bağı');
    show('S8 → Quba (name absent)', { ...(await brief(p)), reqs: [...reqs] });
    await farm(p, 'Şamaxı Bağı');
    show('S9 → Şamaxı (name present)', await brief(p));
    await farm(p, 'Bütün bağlar');
    show('S10 → all', await brief(p));
    // kvartal set on Quba, then Şamaxı; the empty-state button clears it
    await farm(p, 'Quba Bağı');
    await clearBtn(p).click().catch(() => {});
    await p.waitForTimeout(500);
    await sel(p, 0).selectOption('Alma bağı · 1-ci kvartal');
    await p.waitForTimeout(800);
    show('S11 Quba + «Alma bağı · 1-ci kvartal»', await brief(p));
    await farm(p, 'Şamaxı Bağı');
    show('S12 → Şamaxı', await brief(p));
    // user picks the visible «Bütün kvartallar» (already shown) — can a change event even fire?
    await sel(p, 0).selectOption('').catch((e) => show('S12b select «Bütün kvartallar»', String(e).slice(0, 120)));
    await p.waitForTimeout(600);
    show('S12b after choosing «Bütün kvartallar»', await brief(p));
    await farm(p, 'Quba Bağı');
    await sel(p, 0).selectOption('Alma bağı · 1-ci kvartal');
    await p.waitForTimeout(600);
    await farm(p, 'Şamaxı Bağı');
    await p.getByRole('button', { name: 'Filtri təmizlə' }).click();
    await p.waitForTimeout(600);
    show('S13 «Filtri təmizlə» on Şamaxı', await brief(p));
    // search kept across farms
    await farm(p, 'Bütün bağlar');
    await p.locator('main section input[type=search]').fill('Göylər');
    await p.waitForTimeout(500);
    show('S14 all + search «Göylər»', await brief(p));
    await farm(p, 'Quba Bağı');
    show('S15 → Quba, search kept', await brief(p));
    // flash: a kvartal name on a switch while the every-line read is slow (1.5 s)
    await p.locator('main section input[type=search]').fill('');
    await farm(p, 'Bütün bağlar');
    await sel(p, 0).selectOption('Üzüm bağı · 1-ci parsel');
    await p.waitForTimeout(800);
    await mswUse(p, `
      worker.use(msw.http.get('*/work-entries', async ({ request }) => {
        const q = new URL(request.url).searchParams;
        if (q.get('farmId') === 'f2' && !q.get('parcelIds') && !q.get('from') && q.get('limit') !== '1') await msw.delay(1500);
        return undefined;
      }));`);
    reqs.length = 0;
    await farm(p, 'Şamaxı Bağı', 0);
    const frames = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 2600) {
      const b = await brief(p);
      const f = `${b.skeleton ?? ''}${b.empty ? 'EMPTY' : ''} rows ${b.rows} chips ${JSON.stringify(b.chips)} kv ${JSON.stringify(b.kvShown)}`;
      if (frames.at(-1)?.f !== f) frames.push({ ms: Date.now() - t0, f });
      await p.waitForTimeout(40);
    }
    show('S16 → Şamaxı with slow every-line read: frames', frames);
    show('S16 requests', reqs);
    // reload: page state is gone, default range again
    await sel(p, 1).selectOption('PENDING');
    await p.waitForTimeout(400);
    await p.reload();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
    show('S17 after reload', { farm: await p.locator('button[aria-label^="Bağ seçimi:"]').getAttribute('aria-label'), ...(await brief(p)) });
  }

  if (mode === 'single') {
    for (const f of ['Quba Bağı', 'Şamaxı Bağı']) {
      if (f !== 'Quba Bağı') await farm(p, f);
      const c = await card(p);
      show(`O1 ${f} default`, { dates: c.dates, chips: c.chips, rows: c.rows.length, kvOpts: c.kvOpts });
      // the filters are kept across the switch: Şamaxı arrives already cleared
      await clearBtn(p).click({ timeout: 2000 }).catch(() => {});
      await p.waitForTimeout(600);
      const all = await card(p);
      show(`O2 ${f} cleared`, { chips: all.chips, rows: all.rows.length, kvNames: [...new Set(all.rows.map((r) => r.split(' | ')[2].split(' / ')[0]))].sort() });
      for (const o of all.kvOpts.slice(1)) {
        await sel(p, 0).selectOption(o);
        await p.waitForTimeout(500);
        const k = await card(p);
        show(`O3 ${f} kvartal «${o}»`, { chips: k.chips, parcels: [...new Set(k.rows.map((r) => r.split(' | ')[2].split(' / ')[0]))] });
      }
      await sel(p, 1).selectOption('PENDING');
      await p.waitForTimeout(500);
      show(`O4 ${f} kvartal + PENDING`, await brief(p));
      await p.locator('main section input[type=search]').fill('ZZZ');
      await p.waitForTimeout(400);
      show(`O5 ${f} + search ZZZ`, await brief(p));
      await p.getByRole('button', { name: 'Filtri təmizlə' }).click();
      await p.waitForTimeout(500);
      show(`O6 ${f} «Filtri təmizlə»`, await brief(p));
    }
  }

  if (mode === 'writes') {
    await farm(p, 'Bütün bağlar');
    await clearBtn(p).click();
    await p.waitForTimeout(600);
    // PHI resolve on Sİ-027 (Quba) from the merged journal
    show('W1 Sİ-027 before', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    await row(p, 'Sİ-027').locator('button[title="Ətraflı bax"]').click();
    await p.waitForTimeout(800);
    await p.locator('[role="dialog"]').getByRole('button', { name: /həll edildi/i }).first().click();
    await p.waitForTimeout(400);
    await p.locator('[role="dialog"] input').last().fill('gate r2 PHI');
    await p.locator('[role="dialog"]').getByRole('button', { name: /Təsdiq|Yadda saxla|həll edildi/i }).last().click();
    await p.waitForTimeout(1500);
    show('W2 Sİ-027 row behind the open detail', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(600);
    show('W3 Sİ-027 after close', (await card(p)).rows.find((r) => /Sİ-027/.test(r)));
    // water fact: a done irrigation line without water
    const c = await card(p);
    const noWater = c.rows.filter((r) => /Su yazılmayıb/.test(r));
    show('W4 lines «Su yazılmayıb»', noWater);
    const target = noWater[0]?.split(' | ')[0].split(' ')[1];
    if (target) {
      await row(p, target).locator('button[title="Ətraflı bax"]').click();
      await p.waitForTimeout(800);
      await p.locator('[role="dialog"]').getByRole('button', { name: 'Su faktını yaz' }).click();
      await p.waitForTimeout(800);
      show('W5 water form', (await dialog(p)).flat().filter((t) => /Su|Göl|saat/.test(t)));
      const lake = p.locator('[role="dialog"] select[aria-label="Göl"]');
      const opts = await lake.locator('option').allInnerTexts();
      show('W5b lake options', opts);
      const pick = await lake.locator('option').evaluateAll((os) => os.map((o) => o.value).find((v) => v));
      if (pick) await lake.selectOption(pick);
      await p.locator('[role="dialog"] input[aria-label="Neçə saat"]').fill('3');
      await p.locator('[role="dialog"] form button[type=submit]').click();
      await p.waitForTimeout(1500);
      show('W6 detail after save', (await dialog(p)).flat().filter((t) => /Su/.test(t)));
      show('W7 row behind the detail', (await card(p)).rows.find((r) => r.includes(target)));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(600);
      show('W8 row after close', (await card(p)).rows.find((r) => r.includes(target)));
    }
    // options and doc number after a plan on a Quba kvartal without rows
    const before = await card(p);
    show('W9 options before plan', before.kvOpts);
    show('W10 counter before plan', { rows: before.rows.length });
  }

  if (mode === 'att') {
    await farm(p, 'Bütün bağlar');
    await sel(p, 1).selectOption('COMPLETED');
    await p.waitForTimeout(500);
    await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
    await p.waitForTimeout(800);
    show('T1 all, attendance tab', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 12)));
    await farm(p, 'Quba Bağı', 2000);
    show('T2 Quba attendance', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 30)));
    await farm(p, 'Şamaxı Bağı', 2000);
    show('T3 Şamaxı attendance', await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').filter(Boolean).slice(0, 30)));
    // an entry link of the sheet, if any
    const link = p.locator('main button', { hasText: /^Sİ-\d+/ }).first();
    if (await link.count()) {
      await link.click();
      await p.waitForTimeout(800);
      show('T4 entry from the sheet', (await dialog(p)).flat().slice(0, 6));
      await p.keyboard.press('Escape');
    } else show('T4 no entry link on the sheet', null);
    await p.getByRole('button', { name: 'Jurnal' }).click();
    await p.waitForTimeout(800);
    show('T5 back to Jurnal on Şamaxı (filters kept?)', await brief(p));
    await farm(p, 'Bütün bağlar');
    show('T6 all journal', await brief(p));
    show('T7 layout', await p.evaluate(() => ({ docW: document.documentElement.scrollWidth, vw: innerWidth })));
  }

  if (mode === 'roles') {
    await p.locator('button[aria-label^="Bağ seçimi:"]').click().catch(() => {});
    await p.waitForTimeout(300);
    const items = await p.getByRole('menuitemradio').allInnerTexts().catch(() => []);
    show(`R1 ${email} switcher`, items.map((t) => t.replace(/\n/g, ' / ')));
    await p.keyboard.press('Escape');
    if (items.some((t) => t.startsWith('Bütün bağlar'))) await farm(p, 'Bütün bağlar');
    show(`R2 ${email} page`, await p.evaluate(() => ({
      url: location.pathname,
      head: [...document.querySelectorAll('main button')].slice(0, 6).map((b) => b.innerText.trim()).filter(Boolean),
      banner: /yalnız baxışdır/.test(document.querySelector('main')?.innerText ?? ''),
    })));
    const c = await card(p);
    if (!c.notice) {
      await sel(p, 1).selectOption('PENDING');
      await p.waitForTimeout(600);
      const k = await card(p);
      show(`R3 ${email} pending rows`, { chips: k.chips, kvOpts: k.kvOpts.length, acts: await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(0, 3).map((r) => [...r.lastElementChild.querySelectorAll('button')].map((b) => b.innerText.trim() || b.title).join(','))) });
    } else show(`R3 ${email}`, c.notice);
  }
} finally {
  await browser.close();
}
