// Gate S3 B13b round 2, G-1 / G-2 controls the round 1 scripts do not cover (sahib@ unless given, one width).
// A fetch wrapper (window.__rule = {re, mode: 503|net|slow, ms}) fails or slows chosen reads; a MutationObserver logs
// every distinct state of <main> (path, breadcrumb, title, start point, KPI line, skeleton count) with its time.
// Steps:
//  restore  - f1k4 archived under Quba and seen archived under «Bütün bağlar», restored from the archive list, reopened
//             under «Bütün bağlar» with a slowed parcel read (no redirect from a cached ARCHIVED answer); KPI line
//             of the «Bütün bağlar» list after archive and after restore.
//  create   - f1k1 cached under «Bütün bağlar», a new kvartal created under Quba, f1k1 reopened under «Bütün bağlar»
//             with a slowed read (a write while another kvartal's answer is cached), the new kvartal under «Bütün
//             bağlar», the KPI line.
//  failflash- the words read of Şamaxı fails once (detail shown with the base word), then answers slowly: does the
//             next visit draw «kvartal» before «parsel»? (errorUpdateCount is kept by the cache)
//  switch   - words + names of Şamaxı slowed 3 s, full load of f2k1 under «Bütün bağlar», scope switched to Şamaxı
//             while they load; then the reverse.
//  ownwrite - the detail under its own orchard after an edit (start point), no slow rule: the new value at once.
// Usage: node gate2-b13b-writes.mjs [width] [login] [steps]
import { chromium, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const steps = (process.argv[4] ?? 'restore,create,failflash,switch,ownwrite').split(',');
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name, wait = 1200) => {
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: name }).first().click();
  await p.waitForTimeout(wait);
};
// SNAP is this script's own constant, evaluated in the test page only (no outside input reaches eval).
const SNAP = `(() => {
  const main = document.querySelector('main');
  const h = [...(main?.querySelectorAll('h2') ?? [])].map((x) => x.innerText.trim()).filter((x) => x.includes('·')).join('/');
  const crumb = main?.querySelector('nav[aria-label]')?.innerText.replace(/\\s+/g, ' ') ?? '';
  const text = main?.innerText ?? '';
  const kpi = (text.match(/\\n(Bağ|Kvartal)\\n[^]*?\\n(Ümumi sahə|Sahə)[^\\n]*\\n[^\\n]*/) ?? [''])[0].replace(/\\s+/g, ' ').slice(0, 120);
  const start = (text.match(/Başlanğıc nöqtəsi\\n([^\\n]*)/) ?? ['', ''])[1];
  return location.pathname + ' crumb=' + crumb + ' title=' + h + ' start=' + start + ' kpi=' + kpi + ' pulse=' + (main ? main.querySelectorAll('[class*=animate-pulse]').length : 0);
})()`;
const startLog = (p) => p.evaluate((snapSrc) => {
  window.__log = [];
  const t0 = performance.now();
  const snap = () => { const k = eval(snapSrc); if (window.__log.at(-1)?.k !== k) window.__log.push({ ms: Math.round(performance.now() - t0), k }); };
  snap();
  window.__mo?.disconnect();
  window.__mo = new MutationObserver(snap);
  window.__mo.observe(document.body, { subtree: true, childList: true, characterData: true });
}, SNAP);
const readLog = (p) => p.evaluate(() => { window.__mo?.disconnect(); return window.__log; });
const now = (p) => p.evaluate((s) => eval(s), SNAP);
const show = (tag, v) => console.log(tag, typeof v === 'string' ? v : JSON.stringify(v, null, 1));
const rule = (p, r) => p.evaluate((x) => { window.__rule = x; window.__hits = 0; }, r);
const mainHead = async (p, n = 30) => (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n).join(' | ');

async function login_(context) {
  const p = await context.newPage();
  await p.goto(APP_URL + '/login');
  await p.getByLabel('E-poçt').fill(login);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((u) => !u.pathname.startsWith('/login'));
  await p.waitForTimeout(1200);
  return p;
}

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    try { window.__rule = JSON.parse(localStorage.getItem('__gateRule') || 'null'); } catch { window.__rule = null; }
    window.__hits = 0;
    window.__req = [];
    const t0 = performance.now();
    const real = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const rule = window.__rule;
      if (rule && new RegExp(rule.re).test(url)) {
        window.__hits += 1;
        window.__req.push(`${Math.round(performance.now() - t0)} ${url.replace(/^https?:\/\/[^/]+/, '')}`);
        if (rule.mode === 'net') throw new TypeError('Failed to fetch');
        if (rule.mode === 'slow') { await new Promise((r) => setTimeout(r, rule.ms ?? 2500)); return real(input, init); }
        return new Response(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'gate' } }), { status: Number(rule.mode), headers: { 'content-type': 'application/json' } });
      }
      return real(input, init);
    };
  });
  const p = await login_(context);
  await go(p, '/orchards');
  await p.waitForTimeout(1200);
  await pick(p, 'Bütün bağlar');

  if (steps.includes('restore')) {
    show('R0 KPI under all before', await now(p));
    await go(p, '/orchards/f1k4');
    await p.waitForTimeout(1500);
    show('R1 f1k4 under all', await now(p));
    await pick(p, 'Quba Bağı');
    await p.locator('main button', { hasText: /^Sil$/ }).first().click();
    await p.waitForTimeout(500);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(1500);
    show('R2 after archive under Quba', await now(p));
    // The organisation rollup read slowed, to see what the KPI row draws while it refreshes.
    const kms = Number(process.env.GATE_SLOW_MS ?? 1500);
    if (kms) await rule(p, { re: '/v1/farms/rollup', mode: 'slow', ms: kms });
    await startLog(p);
    await pick(p, 'Bütün bağlar', 2500 + kms);
    show(`R3 the «Bütün bağlar» list after the archive, org rollup slowed ${kms} ms (states over time)`, await readLog(p));
    await rule(p, null);
    await go(p, '/orchards/f1k4');
    await p.waitForTimeout(1500);
    show('R4 archived f1k4 under all (fresh read)', await now(p));
    await pick(p, 'Quba Bağı');
    await go(p, '/orchards');
    await p.waitForTimeout(1200);
    // The archive list: open its disclosure if closed, then «Geri qaytar» of f1k4's row.
    const restore = p.locator('main button', { hasText: /^Geri qaytar$/ }).locator('visible=true');
    const summary = p.locator('main details summary').filter({ hasText: /Arxiv ·/ });
    show('R5 archive summary', await summary.count() ? await summary.first().innerText() : 'none');
    if (await summary.count()) { await summary.first().click(); await p.waitForTimeout(800); }
    show('R5 restore buttons', await restore.count());
    if (await restore.count()) {
      await restore.first().click();
      await p.waitForTimeout(500);
      const dlg = p.getByRole('alertdialog').or(p.getByRole('dialog'));
      show('R5 dialog', (await dlg.first().innerText()).replace(/\s+/g, ' ').slice(0, 160));
      await dlg.first().getByRole('button', { name: 'Geri qaytar' }).click();
      await p.waitForTimeout(1500);
      show('R6 after restore under Quba', await now(p));
      await rule(p, { re: '/v1/parcels/f1k4(\\?|$)', mode: 'slow', ms: Number(process.env.GATE_SLOW_MS ?? 1500) });
      await pick(p, 'Bütün bağlar', 300);
      await startLog(p);
      await go(p, '/orchards/f1k4');
      await p.waitForTimeout(3000);
      show('R7 restored f1k4 reopened under all, parcel read slowed (states over time)', await readLog(p));
      await rule(p, null);
      await go(p, '/orchards');
      await p.waitForTimeout(1500);
      show('R8 KPI under all after restore', await now(p));
    }
  }

  if (steps.includes('create')) {
    await pick(p, 'Bütün bağlar');
    await go(p, '/orchards/f1k1');
    await p.waitForTimeout(1500);
    show('C1 f1k1 under all (cached)', await now(p));
    await go(p, '/orchards');
    await p.waitForTimeout(800);
    show('C1b KPI under all before create', await now(p));
    await pick(p, 'Quba Bağı');
    await p.getByRole('button', { name: /Kvartal əlavə et/ }).first().click();
    const drawer = p.getByRole('dialog');
    await drawer.getByLabel(/Meyvə/).click();
    await drawer.getByRole('option', { name: 'Alma' }).click();
    const next = drawer.getByRole('button', { name: 'Növbəti' });
    await next.click();
    await drawer.getByLabel(/Cərgə sayı/).fill('20');
    await drawer.getByLabel(/Uzunluq/).fill('150');
    await p.waitForTimeout(500);
    await next.click();
    await p.waitForTimeout(500);
    await next.click();
    await p.waitForTimeout(600);
    await drawer.getByRole('button', { name: 'Kvartalı yarat' }).click();
    await p.waitForTimeout(2000);
    const created = await now(p);
    show('C2 after create under Quba', created);
    const newPath = created.split(' ')[0];
    await rule(p, { re: '/v1/parcels/f1k1(\\?|$)', mode: 'slow', ms: Number(process.env.GATE_SLOW_MS ?? 1500) });
    await pick(p, 'Bütün bağlar', 300);
    await startLog(p);
    await go(p, '/orchards/f1k1');
    await p.waitForTimeout(3000);
    show('C3 f1k1 reopened under all after another kvartal was created, read slowed (states over time)', await readLog(p));
    await rule(p, null);
    if (newPath.startsWith('/orchards/')) {
      await go(p, newPath);
      await p.waitForTimeout(1500);
      show('C4 the new kvartal under all', await now(p));
    }
    await go(p, '/orchards');
    await p.waitForTimeout(1500);
    show('C5 KPI under all after create', await now(p));
  }

  if (steps.includes('ownwrite')) {
    await pick(p, 'Şamaxı Bağı');
    await go(p, '/orchards/f2k1');
    await p.waitForTimeout(1500);
    show('O1 f2k1 under Şamaxı', await now(p));
    await p.locator('main button', { hasText: /^Redaktə$/ }).first().click();
    await p.waitForTimeout(1200);
    const dlg = p.getByRole('dialog');
    const sp = dlg.getByLabel(/Başlanğıc nöqtəsi/);
    if (await sp.count()) {
      await sp.first().fill('Gate iki');
      for (let i = 0; i < 6; i += 1) {
        const save = dlg.getByRole('button', { name: /Yadda saxla|Saxla/ });
        if (await save.count() && await save.first().isEnabled()) { await startLog(p); await save.first().click(); break; }
        const nx = dlg.getByRole('button', { name: /Növbəti|İrəli|Davam/ });
        if (!(await nx.count())) break;
        await nx.first().click();
        await p.waitForTimeout(700);
      }
      await p.waitForTimeout(2000);
      show('O2 own-orchard detail after the edit (states over time)', await readLog(p));
    } else show('O2 no start point field', '');
  }

  if (steps.includes('failflash')) {
    // A full load with the words of Şamaxı failing: the detail shows with the base word (G-1).
    // FF_SCOPE: the scope of the run («Bütün bağlar» by default; «Şamaxı Bağı» for the one-orchard detail).
    await pick(p, process.env.FF_SCOPE ?? 'Bütün bağlar');
    await p.evaluate(() => localStorage.setItem('__gateRule', JSON.stringify({ re: 'farm-settings\\?.*farmId=f2', mode: '503' })));
    await p.goto(APP_URL + '/orchards/f2k1');
    await p.waitForTimeout(12000);
    show(`FF1 f2k1 under ${process.env.FF_SCOPE ?? 'Bütün bağlar'}, words failing, after 12 s`, await now(p));
    await p.evaluate(() => localStorage.removeItem('__gateRule'));
    // The backend is back but slow: leave the detail and come back (no reload, the failed query stays cached).
    await rule(p, { re: 'farm-settings\\?.*farmId=f2', mode: 'slow', ms: 2000 });
    await go(p, '/orchards');
    await p.waitForTimeout(600);
    show('FF2 list', (await now(p)).slice(0, 120));
    await startLog(p);
    await go(p, '/orchards/f2k2');
    await p.waitForTimeout(3500);
    show('FF3 another Şamaxı parcel after the failure, words now slow-then-success (states over time)', await readLog(p));
    show('FF3 requests', await p.evaluate(() => window.__req.slice(-6)));
    await rule(p, null);
  }

  if (steps.includes('switch')) {
    for (const [from, to] of [['Bütün bağlar', 'Şamaxı Bağı'], ['Şamaxı Bağı', 'Bütün bağlar']]) {
      await p.evaluate(() => localStorage.removeItem('__gateRule'));
      await p.goto(APP_URL + '/orchards');
      await p.waitForTimeout(1500);
      await pick(p, from);
      await p.evaluate(() => localStorage.setItem('__gateRule', JSON.stringify({ re: '(farm-settings|products)\\?.*farmId=f2', mode: 'slow', ms: 3000 })));
      await p.goto(APP_URL + '/orchards/f2k1');
      await startLog(p);
      await p.waitForTimeout(1000);
      await pick(p, to, 0);
      await p.waitForTimeout(5000);
      show(`SW ${from} -> ${to} while the words load (states over time from page load)`, await readLog(p));
      await p.evaluate(() => localStorage.removeItem('__gateRule'));
    }
  }
} finally {
  await browser.close();
}
