// Gate BG1a round 1, checker C: «Reyestr › Məhsullar» on the app (RC3 + BW8b2 rows). One page per role; the MSW
// database lives in the page, so navigation is client-side. Prints rows, chips, form gates, writes with bodies,
// /v1 answers >= 400, console errors, overflow, and the product pickers of other modules after a switch-off.
// Usage: node scripts/parity/gates/bg1a/C-products-app.mjs [width] [email]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/registry/products', width, 900, email);
  const seen = { errors: [], bad: [], writes: [], gets: [] };
  page.on('console', (m) => m.type() === 'error' && seen.errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (r.method() !== 'GET') seen.writes.push(`${r.method()} ${u.pathname}${u.search} ${r.postData() ?? ''}`);
    else if (/products|product-categories|varieties/.test(u.pathname)) seen.gets.push(`${u.pathname}${u.search}`);
  });
  page.on('response', (r) => r.url().includes('/v1/') && r.status() >= 400 && seen.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  const wait = (ms = 600) => page.waitForTimeout(ms);
  const go = async (to) => {
    await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, to);
    await wait(1500);
  };
  const step = async (tag, fn) => {
    try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); await wait(400); }
  };
  const toasts = () => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
  const rows = () => page.evaluate((isPhone) => {
    if (isPhone) {
      const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
      return list ? [...list.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' · ')) : [];
    }
    return [...document.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => {
      const sw = td.querySelector('[role=switch]');
      return sw ? `switch(${sw.getAttribute('aria-checked')},${sw.title || ''})` : td.innerText.trim();
    }).join(' | '));
  }, phone);
  const head = () => page.evaluate(() => ({
    h1: document.querySelector('h1')?.innerText,
    sub: document.querySelector('h1')?.parentElement?.innerText.replace(/\n/g, ' / ').slice(0, 160),
    th: [...document.querySelectorAll('table thead th')].map((t) => t.innerText.trim()),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  const chips = () => page.evaluate(() => {
    const g = document.querySelector('[role=group][aria-label="Kateqoriyalar"]');
    if (!g) return null;
    const r = g.getBoundingClientRect();
    return { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
      buttons: [...g.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label') || b.title}${b.getAttribute('aria-pressed') === 'true' ? '[on]' : ''}`) };
  });

  console.log(`== ${email} @${width}`);
  show('head', await head());
  show('chips', await chips());
  show('rows', await rows());
  show('primary', await page.getByRole('button', { name: 'Yeni məhsul' }).count());
  show('gets', seen.gets.splice(0));

  const writer = (await page.getByRole('button', { name: 'Yeni məhsul' }).count()) > 0;
  if (writer) {
    await step('form', async () => {
      await page.getByRole('button', { name: 'Yeni məhsul' }).first().click();
      const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
      await d.waitFor();
      const r = await d.boundingBox();
      show('form box', r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]);
      show('labels', await d.locator('label').allInnerTexts());
      show('category options', await d.getByLabel(/Kateqoriya/).locator('option').allInnerTexts());
      show('unit options', await d.getByLabel(/Vahid/).locator('option').allInnerTexts());
      const save = d.getByRole('button', { name: 'Əlavə et' });
      const name = d.getByLabel(/^Ad/);
      for (const v of ['', 'A', ' A ', '   ', 'Al', '12']) { await name.fill(v); show(`gate «${v}»`, await save.isEnabled()); }
      // Duplicates: system label, folded, switched-off.
      for (const v of ['alma', 'ALMA', 'Nar ', 'saftali', 'şaftalı']) {
        await name.fill(v); await save.click(); await wait(900);
        show(`dup «${v}»`, { error: await d.locator('[role=alert], [id$="-error"]').allInnerTexts(), open: await d.isVisible(), toasts: await toasts() });
      }
      // Escape keeps or closes?
      await page.keyboard.press('Escape'); await wait(400);
      show('after Escape dialog open', await d.isVisible().catch(() => false));
    });
    await step('create new category', async () => {
      await page.getByRole('button', { name: 'Yeni məhsul' }).first().click();
      const d = page.getByRole('dialog', { name: 'Yeni məhsul' });
      await d.getByLabel(/^Ad/).fill(' Liçi C ');
      await d.getByLabel(/Kateqoriya/).selectOption({ label: '+ Yeni kateqoriya əlavə et' });
      const fresh = d.getByRole('textbox', { name: /yeni kateqoriya/i });
      const save = d.getByRole('button', { name: 'Əlavə et' });
      for (const v of ['', 'S', ' S ', 'Si']) { await fresh.fill(v); show(`newcat gate «${v}»`, await save.isEnabled()); }
      await fresh.fill('meyve');
      await d.getByLabel(/Vahid/).selectOption({ index: 1 });
      await save.dblclick(); await wait(1500);
      show('create toasts', await toasts());
      show('dialog open', await d.isVisible().catch(() => false));
      show('rows after create', await rows());
      show('chips after', await chips());
    });
    await step('new category chip form', async () => {
      await page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click();
      const d = page.getByRole('dialog').last();
      await d.waitFor();
      show('cat dialog title', await d.getAttribute('aria-label') ?? await d.locator('h2').first().innerText());
      const r = await d.boundingBox();
      show('cat box', r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]);
      const name = d.getByLabel(/^Ad/); const save = d.getByRole('button', { name: 'Əlavə et' });
      for (const v of ['', 'A', ' A ', 'Ab']) { await name.fill(v); show(`cat gate «${v}»`, await save.isEnabled()); }
      for (const v of ['meyve', 'Üzüm', ' Tropik C ']) {
        if (!(await d.isVisible().catch(() => false))) {
          await page.getByRole('group', { name: 'Kateqoriyalar' }).getByRole('button', { name: 'Yeni kateqoriya' }).click();
        }
        const dd = page.getByRole('dialog').last();
        await dd.getByLabel(/^Ad/).fill(v); await dd.getByRole('button', { name: 'Əlavə et' }).click(); await wait(1000);
        show(`cat «${v}»`, { open: await dd.isVisible().catch(() => false), err: await dd.locator('[role=alert]').allInnerTexts().catch(() => []), toasts: await toasts() });
      }
      await page.keyboard.press('Escape'); await wait(300);
      show('chips after cats', await chips());
    });
    await step('chip filter', async () => {
      const g = page.getByRole('group', { name: 'Kateqoriyalar' });
      const first = g.getByRole('button').nth(1);
      const label = await first.innerText();
      await first.click(); await wait(400);
      show(`chip ${label} rows`, (await rows()).length);
      await first.click(); await wait(400);
      show('chip again rows', (await rows()).length);
      await first.dblclick(); await wait(400);
      show('chip dblclick rows', (await rows()).length);
    });
    await step('switch Nar off', async () => {
      if (phone) return;
      await page.getByRole('switch', { name: /Nar/ }).first().click(); await wait(500);
      const dlg = page.getByRole('dialog').last();
      show('confirm', (await dlg.innerText()).split('\n').filter(Boolean));
      await dlg.getByRole('button', { name: /Deaktiv/ }).click(); await wait(1200);
      show('toasts', await toasts());
      show('rows after off', await rows());
    });
    await step('detail Alma', async () => {
      if (phone) await page.locator('[aria-label="Siyahının qeydləri"] li').first().click();
      else await page.getByRole('table').getByRole('button', { name: 'Alma', exact: true }).click();
      await wait(800);
      const d = page.getByRole('dialog').last();
      show('detail', (await d.innerText()).split('\n').filter(Boolean));
      await page.keyboard.press('Escape'); await wait(400);
    });
    // Readers after Nar off (desktop only: the switch is driven there).
    if (!phone) {
      await step('reader wizard', async () => {
        await go('/orchards');
        await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click(); await wait(800);
        const d = page.getByRole('dialog').last();
        await d.getByLabel('Meyvə', { exact: false }).first().click(); await wait(500);
        show('wizard products', await d.getByRole('listbox').getByRole('option').allInnerTexts());
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await wait(500);
      });
      await step('reader planting drawer', async () => {
        await go('/plantings');
        await page.getByRole('button', { name: 'Yeni əkmə' }).first().click(); await wait(800);
        const d = page.getByRole('dialog').last();
        await d.getByLabel(/^Məhsul/).first().click(); await wait(500);
        show('drawer products', await d.getByRole('listbox').getByRole('option').allInnerTexts());
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await wait(500);
      });
      await step('reader sort form', async () => {
        await go('/registry/varieties');
        await page.getByRole('button', { name: 'Yeni sort' }).first().click(); await wait(800);
        show('sort form products', await page.getByRole('dialog').last().getByLabel(/Məhsul/).locator('option').allInnerTexts());
        await page.keyboard.press('Escape'); await wait(400);
      });
    }
  } else {
    show('switches', await page.getByRole('switch').count());
    show('chip buttons', (await chips())?.buttons);
  }
  show('writes', seen.writes);
  show('/v1 >= 400', [...new Set(seen.bad)]);
  show('console errors', seen.errors);
} finally {
  await browser.close();
}
