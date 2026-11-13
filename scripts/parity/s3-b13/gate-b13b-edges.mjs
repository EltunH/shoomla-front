// Gate S3 B13b round 1: the edge set on the kvartal detail under «Bütün bağlar» (sahib@ unless given), one width.
// A fetch wrapper (window.__rule = {re, mode: 503|net|slow, ms}) fails or slows chosen reads; a MutationObserver logs
// every distinct state of <main> (breadcrumb shown, title, notes, error) with its time, so short flashes are seen.
// Steps: hover / double click / keyboard on the breadcrumb, Escape, Back, parcel read 503 + retry, slow orchard words,
// sub-read failures, then the archive flow (B-15) and a write under one orchard seen under «Bütün bağlar» (I-24).
// Usage: node scripts/parity/s3-b13/gate-b13b-edges.mjs [width] [login] [steps comma list: ui,fail,sub,slow,archive,write]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const steps = (process.argv[4] ?? 'ui,fail,sub,slow,archive,write').split(',');
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name) => {
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: name }).first().click();
  await p.waitForTimeout(1200);
};
const state = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const t = main ? main.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : [];
  return {
    path: location.pathname,
    crumb: !!main?.querySelector('nav'),
    title: [...(main?.querySelectorAll('h2') ?? [])].map((h) => h.innerText.trim()).filter((x) => x.includes('·')).join(' / '),
    notes: t.filter((x) => /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test(x)).map((x) => x.slice(0, 22)),
    errors: t.filter((x) => /Yenidən cəhd et|alınmadı|xəta/i.test(x)),
    skeleton: main ? main.querySelectorAll('[class*=animate-pulse]').length : 0,
    head: t.slice(0, 14).join(' | ').slice(0, 260),
  };
});
const startLog = (p) => p.evaluate(() => {
  window.__log = [];
  const t0 = performance.now();
  const snap = () => {
    const main = document.querySelector('main');
    const nav = main?.querySelector('nav');
    const h = [...(main?.querySelectorAll('h2') ?? [])].map((x) => x.innerText.trim()).filter((x) => x.includes('·')).join('/');
    const text = main?.innerText ?? '';
    const k = `${location.pathname} crumb=${!!nav} title=${h} size=${(text.match(/\d+,\d ha[^\n]*/) ?? [''])[0]} start=${(text.match(/Başlanğıc nöqtəsi\n([^\n]*)/) ?? ['', ''])[1]} pulse=${main ? main.querySelectorAll('[class*=animate-pulse]').length : 0}`;
    if (window.__log.at(-1)?.k !== k) window.__log.push({ ms: Math.round(performance.now() - t0), k });
  };
  snap();
  window.__mo = new MutationObserver(snap);
  window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true });
});
const readLog = (p) => p.evaluate(() => { window.__mo?.disconnect(); return window.__log; });
const show = (tag, v) => console.log(tag, typeof v === 'string' ? v : JSON.stringify(v));

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    // A rule set in localStorage applies from the first request of a new page (full page loads).
    try { window.__rule = JSON.parse(localStorage.getItem('__gateRule') || 'null'); } catch { window.__rule = null; }
    window.__hits = 0;
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const rule = window.__rule;
      if (rule && new RegExp(rule.re).test(url)) {
        window.__hits += 1;
        if (rule.mode === 'net') throw new TypeError('Failed to fetch');
        if (rule.mode === 'slow') {
          await new Promise((r) => setTimeout(r, rule.ms ?? 2500));
          return real(input, init);
        }
        return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'gate' } }), { status: Number(rule.mode), headers: { 'content-type': 'application/json' } });
      }
      return real(input, init);
    };
  });
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  await p.waitForTimeout(1200);
  await go(p, '/orchards');
  await p.waitForTimeout(1200);
  await pick(p, 'Bütün bağlar');
  const rule = (r) => p.evaluate((x) => { window.__rule = x; window.__hits = 0; }, r);

  if (steps.includes('ui')) {
    // Row click from the list (desktop link or phone card).
    const row = p.locator('main a[href="/orchards/f1k1"]').locator('visible=true').first();
    show('row link count', await p.locator('main a[href="/orchards/f1k1"]').count());
    await row.click();
    await p.waitForTimeout(1500);
    show('U1 row click', await state(p));
    const crumbA = p.locator('main nav a').first();
    const before = await crumbA.evaluate((e) => getComputedStyle(e).textDecorationLine);
    await crumbA.hover();
    await p.waitForTimeout(200);
    show('U2 breadcrumb hover text-decoration before/after', `${before} / ${await crumbA.evaluate((e) => getComputedStyle(e).textDecorationLine)}`);
    show('U2b last item', await p.locator('main nav li[aria-current]').evaluate((e) => { const s = getComputedStyle(e); return `${e.innerText.replace('›', '').trim()} ${s.fontWeight} ${s.color} tag ${e.tagName} cursor ${s.cursor}`; }));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    show('U3 Escape', await state(p));
    // Double click on the fruit item.
    await p.locator('main nav a').nth(1).dblclick();
    await p.waitForTimeout(1500);
    show('U4 dblclick fruit item', await state(p));
    show('U4 header', await p.evaluate(() => document.querySelector('header button[aria-label*=":"]')?.getAttribute('aria-label')));
    await p.goBack();
    await p.waitForTimeout(1500);
    show('U5 Back after dblclick', await state(p));
    await p.goBack();
    await p.waitForTimeout(1500);
    show('U5b Back again', await state(p));
    // Keyboard: focus the orchard item with Tab and press Enter.
    await go(p, '/orchards/f1k1');
    await p.waitForTimeout(1500);
    await p.locator('main nav a').first().focus();
    const ring = await p.locator('main nav a').first().evaluate((e) => { const s = getComputedStyle(e); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} shadow ${s.boxShadow}`; });
    show('U6 focus ring on the orchard item', ring);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(1500);
    show('U6 Enter', await state(p));
  }

  if (steps.includes('fail')) {
    // B-10: the parcel read without farmId fails, then the retry.
    await rule({ re: '/v1/parcels/f1k2(\\?|$)', mode: '503' });
    await go(p, '/orchards/f1k2');
    await p.locator('main button', { hasText: 'Yenidən cəhd et' }).first().waitFor({ timeout: 20000 }).catch(() => {});
    show('F1 503 parcel read', { ...(await state(p)), hits: await p.evaluate(() => window.__hits) });
    const retry = p.locator('main button', { hasText: 'Yenidən cəhd et' });
    show('F1 retry buttons', await retry.count());
    if (await retry.count()) {
      // One fetch per click: the internal retries are counted apart (hits right after the double click).
      const h0 = await p.evaluate(() => window.__hits);
      await retry.first().dblclick();
      await p.waitForTimeout(150);
      show('F2 dblclick on retry while failing: hits within 150 ms', (await p.evaluate(() => window.__hits)) - h0);
      await retry.first().waitFor({ timeout: 20000 }).catch(() => {});
      show('F2b after the retry round', { ...(await state(p)), hits: await p.evaluate(() => window.__hits) });
      await rule(null);
      await retry.first().click();
      await p.waitForTimeout(1500);
      show('F3 retry after recovery', await state(p));
    }
    await rule({ re: '/v1/parcels/f1k3(\\?|$)', mode: 'net' });
    await go(p, '/orchards/f1k3');
    await p.locator('main button', { hasText: 'Yenidən cəhd et' }).first().waitFor({ timeout: 20000 }).catch(() => {});
    show('F4 network error', await state(p));
    await rule(null);
  }

  if (steps.includes('sub')) {
    // A new page per read (a full load of the kvartal URL under «Bütün bağlar»), the rule active from its first request.
    for (const [tag, re] of [['tenure', '/parcels/f2k1/tenure'], ['rows', '/parcels/f2k1/rows'], ['history', '/parcels/f2k1/history'], ['lakes f1', '/lakes\\?.*farmId=f1'], ['farm-settings f2', '/farm-settings\\?.*farmId=f2'], ['products f2', '/products\\?.*farmId=f2'], ['varieties f2', 'variet[^?]*\\?.*farmId=f2']]) {
      await p.evaluate((r) => localStorage.setItem('__gateRule', JSON.stringify(r)), { re, mode: '503' });
      // A full load in the same tab (the mock session lives in the tab); the MSW DB is reset, reads only.
      await p.goto(APP_URL + '/orchards/f2k1');
      await p.waitForTimeout(9000);
      show(`S ${tag} 503`, { ...(await state(p)), hits: await p.evaluate(() => window.__hits) });
    }
    await p.evaluate(() => { localStorage.removeItem('__gateRule'); window.__rule = null; });
  }

  if (steps.includes('slow')) {
    // B-14: the parcel answers, the orchard words / fruit names are slow (fresh page so nothing is cached).
    await p.evaluate(() => localStorage.setItem('__gateRule', JSON.stringify({ re: '(farm-settings|products)\\?.*farmId=f2', mode: 'slow', ms: 3000 })));
    const q = p;
    await q.addInitScript(() => {
      // Same log as startLog, from the first paint of the full load.
      window.__log = [];
      const t0 = performance.now();
      const snap = () => {
        const main = document.querySelector('main');
        const h = [...(main?.querySelectorAll('h2') ?? [])].map((x) => x.innerText.trim()).filter((x) => x.includes('·')).join('/');
        const crumb = main?.querySelector('nav')?.innerText.replace(/\s+/g, ' ') ?? '';
        const k = `${location.pathname} crumb=${crumb} title=${h} pulse=${main ? main.querySelectorAll('[class*=animate-pulse]').length : 0}`;
        if (window.__log.at(-1)?.k !== k) window.__log.push({ ms: Math.round(performance.now() - t0), k });
      };
      document.addEventListener('DOMContentLoaded', () => { snap(); window.__mo = new MutationObserver(snap); window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true }); });
    });
    await q.goto(APP_URL + '/orchards/f2k1');
    await q.waitForTimeout(6000);
    show('L1 slow words f2, full load (states over time)', await readLog(q));
    await p.evaluate(() => { localStorage.removeItem('__gateRule'); window.__rule = null; });
  }

  if (steps.includes('archive')) {
    // B-15: f1k4 seen under «Bütün bağlar», archived under Quba, reopened under «Bütün bağlar» with a 1.5 s parcel read.
    await go(p, '/orchards/f1k4');
    await p.waitForTimeout(1500);
    show('A1 f1k4 under all', await state(p));
    await pick(p, 'Quba Bağı');
    show('A2 f1k4 under Quba', await state(p));
    await p.locator('main button', { hasText: /^Sil$/ }).first().click();
    await p.waitForTimeout(500);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(1500);
    show('A3 after archive', await state(p));
    await pick(p, 'Bütün bağlar');
    // GATE_SLOW_MS=0: the mock's own speed (no rule).
    const ms = Number(process.env.GATE_SLOW_MS ?? 1500);
    if (ms) await rule({ re: '/v1/parcels/f1k4(\\?|$)', mode: 'slow', ms });
    await startLog(p);
    await go(p, '/orchards/f1k4');
    await p.waitForTimeout(3000);
    show(`A4 reopen archived under all, read slowed by ${ms} ms (states over time)`, await readLog(p));
    await rule(null);
  }

  if (steps.includes('write')) {
    // I-24: f2k1 seen under «Bütün bağlar», its start point edited under Şamaxı, reopened under «Bütün bağlar».
    await go(p, '/orchards/f2k1');
    await p.waitForTimeout(1500);
    show('W1 f2k1 under all', await state(p));
    await pick(p, 'Şamaxı Bağı');
    await p.locator('main button', { hasText: /^Redaktə$/ }).first().click();
    await p.waitForTimeout(1200);
    const dlg = p.getByRole('dialog');
    const sp = dlg.getByLabel(/Başlanğıc nöqtəsi/);
    show('W2 wizard start point fields', await sp.count());
    if (await sp.count()) {
      await sp.first().fill('Gate yolu');
      // Walk the wizard to its save button.
      for (let i = 0; i < 6; i += 1) {
        const save = dlg.getByRole('button', { name: /Yadda saxla|Saxla/ });
        if (await save.count() && await save.first().isEnabled()) { await save.first().click(); break; }
        const next = dlg.getByRole('button', { name: /Növbəti|İrəli|Davam/ });
        if (!(await next.count())) break;
        await next.first().click();
        await p.waitForTimeout(700);
      }
      await p.waitForTimeout(2000);
      show('W3 after save under Şamaxı', await state(p));
      // The slow read is set before the switch, so the first frames under «Bütün bağlar» show what the cache holds.
      await rule({ re: '/v1/parcels/f2k1(\\?|$)', mode: 'slow', ms: 1500 });
      await startLog(p);
      await pick(p, 'Bütün bağlar');
      await p.waitForTimeout(2500);
      show('W4 f2k1 under all after the edit, 1.5 s read (states over time)', await readLog(p));
      await rule(null);
    }
  }
} finally {
  await browser.close();
}
