// Gate term-f2 round 1: the owner's five check points (docs/inventory/gates/term-f2.md).
// P1 seasons panel / loss dialog parcel labels under «Bütün bağlar»; P2 React duplicate-key warning on the en Şamaxı
// plantings list; P3 the F2d full-size button at 390 with a long free-text term (fetch wrapper on /farm-settings);
// P5 the Maya explain strip with a Şamaxı kvartal picked under «Bütün bağlar». Nothing is saved.
// Usage: node scripts/parity/gate-term-f2/owner-points.mjs <width> <p1|p2|p3|p5> > out/owner-<part>-<width>.txt
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'p1';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

/** Fresh context: farm selection, language, optional long level-2 term on one farm (fetch wrapper). */
async function open(selection, path, { email = 'sahib@shoomla.az', lang = 'az', longTerm = null, slowProducts = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(
    ([selection, lang, longTerm, slowProducts]) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: lang }, version: 1 }));
      if (!longTerm && !slowProducts) return;
      const real = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = String(input instanceof Request ? input.url : input);
        // A slow products read: the list renders its rows before the product names exist.
        if (slowProducts && url.includes('/products')) await new Promise((done) => setTimeout(done, 2500));
        const response = await real(input, init);
        if (!longTerm) return response;
        if (!url.includes('/farm-settings') || !url.includes(`farmId=${longTerm.farmId}`)) return response;
        const body = await response.clone().json();
        return new Response(JSON.stringify({ ...body, data: { ...body.data, terminologyL2: longTerm.l2, terminologyL3: longTerm.l3 } }), {
          status: response.status,
          headers: { 'content-type': 'application/json' },
        });
      };
    },
    [selection, lang, longTerm, slowProducts],
  );
  const page = await context.newPage();
  const warnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') warnings.push(msg.text().slice(0, 400));
  });
  await page.goto(APP_URL + path);
  await page.locator('input[type="email"], input[autocomplete="username"]').first().fill(email);
  await page.locator('input[type="password"]').fill('demo1234');
  await page.locator('button[type="submit"]').click();
  await page.locator('main h1').first().waitFor();
  await page.waitForLoadState('networkidle');
  return { page, warnings };
}
const settle = (page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished))).catch(() => {});
const overflow = (page) =>
  page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth }));

if (part === 'p1') {
  // Seasons panel under «Bütün bağlar» (sahib@ over Quba f1 + Şamaxı f2): the toggle «{{Term}}: n» takes the season's
  // orchard (useTerm(farmId)), the parcel rows useParcelLabel() (SeasonsPanel.tsx:183).
  for (const selection of ['all', 'f2']) {
    const { page } = await open(selection, '/plantings');
    await page.getByRole('heading', { level: 2, name: /siyahısı$/ }).waitFor();
    await page.getByRole('button', { name: 'İdarə et ›' }).click();
    await page.waitForLoadState('networkidle');
    const toggles = page.locator('button[aria-expanded]', { hasText: /^▸/ });
    await toggles.first().waitFor({ timeout: 10_000 }).catch(() => {});
    const n = await toggles.count();
    for (let i = 0; i < n; i += 1) {
      const toggle = toggles.nth(i);
      // The season block heading above the toggle names the orchard and product.
      const block = await toggle.evaluate((b) => {
        let e = b.parentElement;
        while (e && !/Bağı/.test(e.textContent.slice(0, 120))) e = e.parentElement;
        return e ? e.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : '?';
      });
      await toggle.click();
      await settle(page);
      const rows = await toggle.evaluate((b) =>
        [...b.nextElementSibling.querySelectorAll(':scope > div > span:first-child')].map((s) => s.textContent.trim()),
      );
      say(`${selection} season ${i} block`, block);
      say(`${selection} season ${i} toggle`, (await toggle.textContent()).replace(/\s+/g, ' ').trim());
      say(`${selection} season ${i} parcel rows`, rows);
    }
    if (selection === 'all') {
      // The loss dialog cannot open under «Bütün bağlar» (onLoss undefined, PlantingsView.tsx:387).
      await page.goto(`${APP_URL}/plantings?farm=f2&parcel=f2k3`);
      await page.getByRole('heading', { level: 2, name: /siyahısı$/ }).waitFor();
      await page.waitForLoadState('networkidle');
      const panel = page.getByRole('region').filter({ hasText: /parsel/ }).first();
      say('all Şamaxı panel shown', await panel.count());
      say('all «İtki / köçür» buttons', await page.getByRole('button', { name: 'İtki / köçür' }).count());
    }
    await page.context().close();
  }
}

if (part === 'p2') {
  // React «same key» warnings on the plantings list, per locale and orchard.
  for (const [lang, selection, slowProducts] of [
    ['en', 'f2', false], ['az', 'f2', false], ['en', 'f1', false], ['en', 'all', false],
    // Products read late: rows with product «—» sort by label only and one product's rows split (ParcelPlantingList.tsx:104-118).
    ['en', 'f2', true], ['az', 'f2', true],
  ]) {
    const { page, warnings } = await open(selection, '/plantings', { lang, slowProducts });
    if (slowProducts) {
      await page.locator('main section[aria-label]').first().waitFor();
      say(`${lang} ${selection} slow products: groups before names`, await page.evaluate(() =>
        [...document.querySelectorAll('main section[aria-label]')].map((s) => s.getAttribute('aria-label'))));
    }
    await page.locator('main h2').first().waitFor();
    await page.waitForLoadState('networkidle');
    await settle(page);
    const groups = await page.evaluate(() =>
      [...document.querySelectorAll('main section[aria-label]')].map(
        (s) => `${s.getAttribute('aria-label')}: ${[...s.querySelectorAll('li > div > button')].map((b) => b.textContent.trim().split(/\s{2,}|(?<=\d)(?=[A-ZÜ])/)[0]).join(' | ')}`,
      ),
    );
    say(`${lang} ${selection} groups`, groups);
    say(`${lang} ${selection} key warnings`, warnings.filter((w) => /same key/i.test(w)));
    say(`${lang} ${selection} other console`, warnings.filter((w) => !/same key/i.test(w)).slice(0, 5));
    await page.context().close();
  }
}

if (part === 'p3') {
  // F2d full-size button (CompleteDialog.tsx:1048 whitespace-nowrap) with long free-text terms on Quba (f1).
  for (const l2 of [null, 'Cənub yamacındakı meyvə sahəsi', 'Şimal-qərb suvarma zolağı №2 (köhnə)']) {
    const longTerm = l2 ? { farmId: 'f1', l2, l3: 'Alt sahə' } : null;
    const { page } = await open('f1', '/field-work', { longTerm });
    await page.getByRole('heading', { name: /jurnal/ }).first().waitFor();
    await page.locator('tr', { hasText: 'Sİ-011' }).getByRole('button', { name: 'Tamamla' }).click();
    const dialog = page.getByRole('dialog').first();
    await dialog.waitFor();
    await page.waitForLoadState('networkidle');
    await settle(page);
    const full = dialog.getByRole('button', { name: /^Bütün .+ · \d+/ });
    await full.waitFor({ timeout: 10_000 }).catch(() => {});
    if (!(await full.count())) {
      say(`${l2 ?? 'base'} full button`, 'none');
    } else {
      const m = await full.evaluate((b) => {
        const r = b.getBoundingClientRect();
        const d = b.closest('[role=dialog]').getBoundingClientRect();
        const p = b.parentElement.getBoundingClientRect();
        return {
          text: b.textContent.trim(),
          button: `${Math.round(r.left)}..${Math.round(r.right)} (${Math.round(r.width)}x${Math.round(r.height)})`,
          parent: `${Math.round(p.left)}..${Math.round(p.right)}`,
          dialog: `${Math.round(d.left)}..${Math.round(d.right)}`,
          scrollW: b.scrollWidth,
          clientW: b.clientWidth,
          pastDialog: Math.round(r.right - d.right),
          dialogScrollX: b.closest('[role=dialog]').scrollWidth > b.closest('[role=dialog]').clientWidth,
        };
      });
      say(`${l2 ?? 'base'} full button`, m);
    }
    say(`${l2 ?? 'base'} page overflow`, await overflow(page));
    await page.context().close();
  }
}

if (part === 'p5') {
  // Maya explain strip under «Bütün bağlar» (sahib@): the parcel filter options and the level text per pick.
  const { page } = await open('all', '/finance?tab=cost-price');
  const select = page.getByRole('combobox', { name: /: hamısı$/ }).first();
  await select.waitFor({ timeout: 15_000 });
  const options = await select.locator('option').allTextContents();
  say('all explain options', options);
  const level = () =>
    page.evaluate(() => {
      const el = [...document.querySelectorAll('span.font-medium')].find((s) => /^— /.test(s.textContent));
      return el ? el.textContent : null;
    });
  say('all level (no pick)', await level());
  for (const option of options.slice(1)) {
    await select.selectOption({ label: option });
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => [...document.querySelectorAll('span.font-medium')].some((s) => /^— bu /.test(s.textContent)), null, { timeout: 8_000 }).catch(() => {});
    say(`all pick «${option}» level`, await level());
    say(`all pick «${option}» filter aria`, await select.getAttribute('aria-label'));
  }
  await page.context().close();
}

await browser.close();
