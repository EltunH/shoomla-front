// Gate FW-01a round 2, app: a plan saved from «Bütün bağlar» on a Quba kvartal that has no journal line yet:
// doc number (G-11), counter, kvartal options of the merged and the Quba journal (G-4 after a write); then a flash check:
// a kvartal name kept across a first switch to an orchard whose every-line read is slow.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01a/r2/plan.mjs plan|flash [width]
import { chromium, openApp, show } from '../../../a3-sz/gate-s1/lib.mjs';

const mode = process.argv[2] ?? 'plan';
const width = Number(process.argv[3] ?? 1280);
async function farm(p, name, wait = 1200) {
  await p.locator('button[aria-label^="Bağ seçimi:"]').click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await p.waitForTimeout(wait);
}
const kvOpts = (p) => p.locator('main section select').first().locator('option').allInnerTexts();
const state = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('section')].find((s) => /Sahə işləri jurnalı/.test(s.querySelector('h2')?.innerText ?? ''));
    if (!c) return 'no card';
    const s = c.querySelector('select');
    return `skel ${c.querySelectorAll('[class*="animate-pulse"]').length} rows ${c.querySelectorAll('tbody tr').length} empty ${/Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText)} chip ${[...c.firstElementChild.querySelectorAll('span')].map((x) => x.innerText.trim()).filter((t) => / qeyd$/.test(t))} kv «${s?.options[s.selectedIndex]?.text}» opts ${s?.options.length}`;
  });

const browser = await chromium.launch();
try {
  const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
  if (mode === 'plan') {
    await farm(p, 'Bütün bağlar');
    await p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
    await p.waitForTimeout(600);
    const before = await kvOpts(p);
    show('N1 merged options before', before);
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
    const d = p.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await d.waitFor();
    const kv = d.getByRole('combobox', { name: 'kvartal seçin' }).first();
    await kv.click();
    const kvChoices = await kv.locator('..').getByRole('option').allInnerTexts();
    show('N2 drawer kvartal choices (Quba catalogue)', kvChoices);
    const fresh = kvChoices.find((o) => !before.includes(o.trim()));
    show('N3 picked (no journal line yet)', fresh ?? null);
    if (fresh) await kv.locator('..').getByRole('option', { name: fresh.trim() }).first().click();
    else await p.keyboard.press('Escape');
    const task = d.getByRole('combobox', { name: 'iş növü seçin' }).first();
    await task.click();
    await task.locator('..').getByRole('option', { name: 'Budama' }).first().click();
    await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('gate FW-01a r2 plan');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(2500);
    show('N4 drawer still open', await d.isVisible());
    show('N5 merged after', { opts: await kvOpts(p), first: await p.evaluate(() => [...document.querySelectorAll('main tbody tr')].slice(0, 2).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 120))), rows: await p.locator('main tbody tr').count() });
    if (fresh) {
      await p.locator('main section select').first().selectOption(fresh.trim());
      await p.waitForTimeout(600);
      show('N6 merged filtered by the new name', await state(p));
    }
    await farm(p, 'Quba Bağı');
    show('N7 Quba after (filter kept)', { state: await state(p), opts: await kvOpts(p) });
    // the Quba counter after the write
    await p.getByRole('button', { name: 'Təmizlə', exact: true }).click().catch(() => {});
    await p.waitForTimeout(500);
    show('N8 Quba cleared', await state(p));
  }
  if (mode === 'plan2') {
    // a plan on a Şamaxı parcel without lines, made on Şamaxı; the merged options must gain the name
    await farm(p, 'Bütün bağlar');
    show('P1 merged options before', await kvOpts(p));
    await farm(p, 'Şamaxı Bağı');
    await p.getByRole('button', { name: 'Yeni iş qeydi' }).click();
    const d = p.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await d.waitFor();
    const kv = d.getByRole('combobox', { name: 'kvartal seçin' }).first();
    await kv.click();
    const choices = await kv.locator('..').getByRole('option').allInnerTexts();
    show('P2 Şamaxı drawer kvartal choices', choices);
    const fresh = choices.map((o) => o.trim()).find((o) => o !== 'Üzüm bağı · 1-ci parsel');
    await kv.locator('..').getByRole('option', { name: fresh }).first().click();
    const task = d.getByRole('combobox', { name: 'iş növü seçin' }).first();
    await task.click();
    await task.locator('..').getByRole('option', { name: 'Budama' }).first().click();
    await d.getByLabel('Səhər planı — nə görüləcək (təsvir)').first().fill('gate FW-01a r2 plan2');
    await d.getByRole('button', { name: 'Yadda saxla' }).click();
    await p.waitForTimeout(2500);
    show('P3 saved, drawer open', await d.isVisible());
    show('P4 Şamaxı options', await kvOpts(p));
    await farm(p, 'Bütün bağlar');
    show('P5 merged options after', await kvOpts(p));
    await p.locator('main section select').first().selectOption(fresh);
    await p.waitForTimeout(600);
    show('P6 merged filtered by it', await state(p));
  }
  if (mode === 'flash') {
    await farm(p, 'Bütün bağlar');
    await p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
    await p.waitForTimeout(500);
    await p.locator('main section select').first().selectOption('Üzüm bağı · 1-ci parsel');
    await p.waitForTimeout(800);
    show('F1 all + Şamaxı name', await state(p));
    await p.evaluate(async () => {
      const src = await (await fetch('/src/mocks/handlers/fieldWork.ts')).text();
      const mswUrl = src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1];
      const { http, delay } = await import(mswUrl);
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
      const { worker } = await import(new URL(url).pathname + new URL(url).search);
      worker.use(
        http.get('*/work-entries', async ({ request }) => {
          const q = new URL(request.url).searchParams;
          // only the every-line read of Şamaxı (no range, no kvartal, not the one-row total)
          if (!window.__noDelay && q.get('farmId') === 'f2' && !q.get('parcelIds') && !q.get('from') && q.get('limit') !== '1') await delay(1500);
          return undefined;
        }),
      );
    });
    // `flash nodelay`: the mock's own latency only
    if (process.argv[4] === 'nodelay') await p.evaluate(() => { window.__noDelay = true; });
    const reqs = [];
    const t0 = Date.now();
    p.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname.endsWith('/work-entries')) reqs.push(`${Date.now() - t0}ms farm ${u.searchParams.get('farmId')} parcelIds «${u.searchParams.get('parcelIds') ?? ''}» limit ${u.searchParams.get('limit') ?? ''}`);
    });
    await farm(p, 'Şamaxı Bağı', 0);
    const frames = [];
    while (Date.now() - t0 < 3000) {
      const f = await state(p);
      if (frames.at(-1)?.f !== f) frames.push({ ms: Date.now() - t0, f });
      await p.waitForTimeout(30);
    }
    show('F2 frames after the switch to Şamaxı', frames);
    show('F3 requests', reqs);
  }
} finally {
  await browser.close();
}
