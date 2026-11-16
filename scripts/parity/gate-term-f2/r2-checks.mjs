// Gate term-f2 round 2: the controls that read the round 1 fixes (e066c18), beyond owner-points / panel-back /
// long-term. s1 Sezonlar panel (G-1) on Quba, Şamaxı, «Bütün bağlar» sahib@ / teskilat@, maturity save on Şamaxı;
// g3 plantings list order / search / merged list with slow /products; g4 full-size button row and click fill;
// g5 phone back button closes the panel, hidden at 1280; g7 materials stock groups and orphan tips (a Şamaxı orphan
// added by a fetch wrapper on /materials/field, nothing saved). Fetch wrappers change only the browser's view.
// Usage: node scripts/parity/gate-term-f2/r2-checks.mjs <width> <s1|g3|g4|g5|g7>
import { APP_URL, chromium } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 's1';
const browser = await chromium.launch();
const say = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

async function open(selection, path, { email = 'sahib@shoomla.az', lang = 'az', longTerm = null, slowProducts = false, shamakhiOrphan = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(
    ([selection, lang, longTerm, slowProducts, shamakhiOrphan]) => {
      localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection }, version: 1 }));
      localStorage.setItem('shoomla.language', JSON.stringify({ state: { language: lang }, version: 1 }));
      const real = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = String(input instanceof Request ? input.url : input);
        if (slowProducts && url.includes('/products')) await new Promise((done) => setTimeout(done, 2500));
        const response = await real(input, init);
        if (longTerm && url.includes('/farm-settings') && url.includes(`farmId=${longTerm.farmId}`) && response.ok) {
          const body = await response.clone().json();
          return new Response(JSON.stringify({ ...body, data: { ...body.data, terminologyL2: longTerm.l2, terminologyL3: longTerm.l3 } }), {
            status: response.status,
            headers: { 'content-type': 'application/json' },
          });
        }
        if (shamakhiOrphan && url.includes('/materials/field') && !url.includes('farmId=f1') && response.ok) {
          const body = await response.clone().json();
          const list = Array.isArray(body.data) ? body.data : body.data?.items;
          const orphan = list?.find((row) => row.isOrphan);
          if (orphan) {
            const copy = { ...structuredClone(orphan), id: `${orphan.id}-f2gate`, farmId: 'f2', farmName: 'Şamaxı Bağı', name: 'Anker' };
            if (url.includes('farmId=f2')) list.splice(0, list.length, ...list, copy);
            else list.push(copy);
          }
          return new Response(JSON.stringify(body), { status: response.status, headers: { 'content-type': 'application/json' } });
        }
        return response;
      };
    },
    [selection, lang, longTerm, slowProducts, shamakhiOrphan],
  );
  const page = await context.newPage();
  const warnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') warnings.push(msg.text().slice(0, 300));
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
const overflow = (page) => page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth }));

if (part === 's1') {
  for (const [email, selection] of [['sahib@shoomla.az', 'f1'], ['sahib@shoomla.az', 'f2'], ['sahib@shoomla.az', 'all'], ['teskilat@shoomla.az', 'all']]) {
    const tag = `${email.split('@')[0]} ${selection}`;
    const { page, warnings } = await open(selection, '/plantings', { email });
    await page.getByRole('heading', { level: 2, name: /siyahısı$/ }).waitFor();
    await page.waitForLoadState('networkidle');
    const manage = page.getByRole('button', { name: 'İdarə et ›' });
    if (!(await manage.count())) {
      // No open season to manage (teskilat@'s orchards): say what the strip shows instead.
      say(`${tag} no «İdarə et ›»; season strip`, (await page.locator('main').textContent()).replace(/\s+/g, ' ').slice(0, 300));
      await page.context().close();
      continue;
    }
    await manage.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    // Parcel toggles only: «▸ Arxiv: n bağlı sezon» opens the archive and leaves the page.
    const toggles = page.locator('button[aria-expanded]', { hasText: /^▸/ }).filter({ hasNotText: /Arxiv|Archive/ });
    await toggles.first().waitFor({ timeout: 10_000 }).catch(() => {});
    const n = await toggles.count();
    say(`${tag} toggles`, n);
    for (let i = 0; i < n; i += 1) {
      const toggle = toggles.nth(i);
      const block = await toggle.evaluate((b) => {
        let e = b.parentElement;
        while (e && !/Bağı|Bağ\b/.test(e.textContent.slice(0, 120))) e = e.parentElement;
        return e ? e.textContent.replace(/\s+/g, ' ').trim().slice(0, 70) : '?';
      });
      await toggle.click();
      await settle(page);
      const rows = await toggle.evaluate((b) =>
        [...b.nextElementSibling.querySelectorAll(':scope > div')].map((d) => ({
          name: d.querySelector('span:first-child')?.textContent.trim(),
          ask: [...d.querySelectorAll('span')].find((s) => /məhsul|harvest/i.test(s.textContent) && s.className.includes('warning'))?.textContent.trim().slice(0, 120) ?? null,
          input: d.querySelector('input')?.disabled ? 'disabled' : 'enabled',
        })),
      );
      say(`${tag} season ${i} block`, block);
      say(`${tag} season ${i} toggle`, (await toggle.textContent()).replace(/\s+/g, ' ').trim());
      say(`${tag} season ${i} rows`, rows.slice(0, 6));
      if (rows.length > 6) say(`${tag} season ${i} rows count`, rows.length);
    }
    if (selection === 'f2' && n > 0) {
      // Maturity save on a Şamaxı row: type a year, blur, read the toast and the row label after the refetch.
      const toggle = toggles.first();
      const input = toggle.locator('xpath=following-sibling::div[1]').locator('input').first();
      const before = await input.inputValue();
      await input.fill('2030');
      await input.blur();
      await page.waitForTimeout(2500);
      await page.waitForLoadState('networkidle');
      await settle(page);
      say(`${tag} maturity save before`, before);
      say(`${tag} maturity save toasts`, await page.locator('[data-sonner-toast]').allTextContents());
      const seasons = page.getByRole('region', { name: /Sezon/ }).first();
      say(`${tag} after save panel text`, (await seasons.textContent({ timeout: 5_000 }).catch(() => null))?.replace(/\s+/g, ' ').slice(0, 400) ?? null);
      const again = page.locator('button[aria-expanded]', { hasText: /^▸/ }).filter({ hasNotText: /Arxiv|Archive/ });
      say(`${tag} after save toggles`, await again.allTextContents());
      if (await again.count()) {
        if ((await again.first().getAttribute('aria-expanded')) === 'false') await again.first().click();
        say(`${tag} maturity save after rows`, await again.first().evaluate((b) =>
          [...(b.nextElementSibling?.querySelectorAll(':scope > div') ?? [])].map((d) => `${d.querySelector('span:first-child')?.textContent.trim()} | ${d.querySelector('input')?.value} | ${d.querySelector('label span')?.textContent.trim()}`)));
      }
    }
    say(`${tag} page overflow`, await overflow(page));
    say(`${tag} console`, warnings.slice(0, 4));
    await page.context().close();
  }
}

if (part === 'g3') {
  const groupsOf = (page) => page.evaluate(() =>
    [...document.querySelectorAll('main section[aria-label]')].map(
      (s) => `${s.getAttribute('aria-label')}: ${[...s.querySelectorAll('li > div > button')].map((b) => b.textContent.trim()).join(' | ')}`,
    ));
  for (const [lang, selection, email] of [['az', 'f2', 'sahib@shoomla.az'], ['en', 'f2', 'sahib@shoomla.az'], ['az', 'f1', 'sahib@shoomla.az'], ['az', 'all', 'sahib@shoomla.az'], ['en', 'all', 'sahib@shoomla.az'], ['az', 'all', 'teskilat@shoomla.az']]) {
    for (const slowProducts of [false, true]) {
      const tag = `${lang} ${selection} ${email.split('@')[0]}${slowProducts ? ' slow' : ''}`;
      const { page, warnings } = await open(selection, '/plantings', { lang, email, slowProducts });
      if (slowProducts) {
        await page.locator('main section[aria-label], main [aria-busy], main .animate-pulse').first().waitFor({ timeout: 8_000 }).catch(() => {});
        say(`${tag} before names`, (await groupsOf(page)).map((g) => g.slice(0, 140)));
      }
      await page.locator('main h2').first().waitFor();
      await page.waitForLoadState('networkidle');
      // The delayed products read sits in the fetch wrapper, not on the network: wait it out.
      if (slowProducts) await page.waitForTimeout(3000);
      await settle(page);
      const groups = await groupsOf(page);
      say(`${tag} groups (${groups.length})`, groups.slice(0, 8).map((g) => g.slice(0, 160)));
      // Search: a product word and a number.
      const search = page.locator('main input[placeholder*="sort" i], main input[aria-label*="sort" i]').first();
      if (await search.count()) {
        for (const q of [selection === 'f1' || email.startsWith('teskilat') ? 'kvartal 1' : 'parsel 2', lang === 'en' ? 'Apple' : 'Alma']) {
          await search.fill(q);
          await page.waitForTimeout(400);
          say(`${tag} search «${q}»`, (await groupsOf(page)).slice(0, 6).map((g) => g.slice(0, 160)));
        }
      }
      say(`${tag} key warnings`, warnings.filter((w) => /same key/i.test(w)).length);
      await page.context().close();
    }
  }
}

if (part === 'g4') {
  for (const l2 of [null, 'Sahə Lotu', 'Cənub yamacındakı meyvə sahəsi', 'Şimal-qərb suvarma zolağı №2 (köhnə)']) {
    const longTerm = l2 ? { farmId: 'f1', l2, l3: 'Alt sahə' } : null;
    const { page } = await open('f1', '/field-work', { longTerm });
    await page.getByRole('heading', { name: /jurnal/ }).first().waitFor();
    await page.locator('tr', { hasText: 'Sİ-011' }).getByRole('button', { name: 'Tamamla' }).first().click().catch(async () => {
      // Phone layout: rows are cards.
      await page.locator('li, article', { hasText: 'Sİ-011' }).getByRole('button', { name: 'Tamamla' }).first().click();
    });
    const dialog = page.getByRole('dialog').first();
    await dialog.waitFor();
    await page.waitForLoadState('networkidle');
    await settle(page);
    const full = dialog.getByRole('button', { name: /^Bütün .+ · \d+/ });
    await full.waitFor({ timeout: 10_000 }).catch(() => {});
    const tag = l2 ?? 'base';
    if (!(await full.count())) { say(`${tag} full button`, 'none'); await page.context().close(); continue; }
    const m = await full.evaluate((b) => {
      const box = (el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.left)}..${Math.round(r.right)} x ${Math.round(r.top)}..${Math.round(r.bottom)}`; };
      const d = b.closest('[role=dialog]');
      const input = b.parentElement.querySelector('input');
      const lh = parseFloat(getComputedStyle(b).lineHeight) || 16;
      const textH = [...b.childNodes].filter((n) => n.nodeType === 3).reduce((h, n) => { const r = document.createRange(); r.selectNodeContents(n); return Math.max(h, r.getBoundingClientRect().height); }, 0);
      return {
        text: b.textContent.trim(),
        button: box(b),
        inputBox: box(input.parentElement),
        sameLine: Math.round(b.getBoundingClientRect().top) === Math.round(input.parentElement.getBoundingClientRect().top),
        dialog: box(d),
        pastDialog: Math.round(b.getBoundingClientRect().right - d.getBoundingClientRect().right),
        clipped: b.scrollWidth > b.clientWidth,
        textLines: Math.round(textH / lh),
        whiteSpace: getComputedStyle(b).whiteSpace,
        iconSize: box(b.querySelector('svg')),
      };
    });
    say(`${tag} full button`, m);
    const input = dialog.locator('input[inputmode="decimal"]').first();
    await input.fill('');
    await full.click();
    say(`${tag} after click actual`, await input.inputValue());
    await full.dblclick();
    say(`${tag} after double click actual`, await input.inputValue());
    say(`${tag} page overflow`, await overflow(page));
    await page.context().close();
  }
}

if (part === 'g5') {
  for (const l2 of [null, 'Parsel', 'Meyvə sahəsi', 'Cənub yamacındakı meyvə sahəsi', 'Şimal-qərb suvarma zolağı №2 (köhnə)']) {
    const longTerm = l2 ? { farmId: 'f1', l2, l3: 'Alt sahə' } : null;
    const { page } = await open('f1', '/plantings?parcel=f1k1', { longTerm });
    const back = page.getByRole('button', { name: /siyahısı$/ }).first();
    await page.locator('main section[aria-label] h2').first().waitFor({ timeout: 10_000 }).catch(() => {});
    await page.waitForLoadState('networkidle');
    await settle(page);
    const tag = l2 ?? 'base';
    const m = await back.evaluate((b) => {
      const title = b.parentElement.querySelector('h2');
      const r = b.getBoundingClientRect();
      const t = title.getBoundingClientRect();
      const lines = (el) => Math.round(el.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).lineHeight) || 20));
      return {
        display: getComputedStyle(b).display,
        back: `${Math.round(r.left)}..${Math.round(r.right)} (${Math.round(r.width)}x${Math.round(r.height)})`,
        backLines: lines(b) || 0,
        backText: b.textContent.trim(),
        title: `${title.textContent.trim()} ${Math.round(t.width)}px`,
        titleLines: lines(title),
        clipped: b.scrollWidth > b.clientWidth,
      };
    });
    say(`${tag} back`, m);
    say(`${tag} page overflow`, await overflow(page));
    if (m.display !== 'none') {
      await back.click();
      await settle(page);
      say(`${tag} after click panel title count`, await page.locator('main section[aria-label] h2', { hasText: /1-ci/ }).count());
      say(`${tag} after click url`, page.url().replace(APP_URL, ''));
    }
    await page.context().close();
  }
}

if (part === 'g7') {
  for (const [selection, shamakhiOrphan] of [['all', false], ['all', true], ['f1', false], ['f2', true]]) {
    const tag = `${selection}${shamakhiOrphan ? ' +Şamaxı orphan' : ''}`;
    const { page, warnings } = await open(selection, '/materials', { shamakhiOrphan });
    await page.locator('main h2, main h3').first().waitFor();
    await page.waitForLoadState('networkidle');
    await settle(page);
    const heads = await page.evaluate(() => [...document.querySelectorAll('main section h2, main section h3')].map((h) => h.textContent.trim()).slice(0, 8));
    say(`${tag} group heads`, heads);
    // Open every material row with a «diqqət» chip or in the field group.
    const field = page.locator('main section').filter({ has: page.getByRole('heading', { name: /Sahədə işlək/ }) }).first();
    if (await field.count()) {
      const rows = field.locator('button[aria-expanded="false"]');
      for (let i = (await rows.count()) - 1; i >= 0; i -= 1) await rows.nth(i).click().catch(() => {});
      await settle(page);
      const tips = await field.evaluate((s) =>
        [...s.querySelectorAll('[title]')].filter((e) => /redaktəsində/.test(e.title)).map((e) => {
          let row = e.parentElement; while (row && !row.querySelector('button[aria-expanded]')) row = row.parentElement;
          const head = row?.querySelector('button[aria-expanded]')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
          return `${head} => ${e.title.slice(0, 40)}`;
        }));
      say(`${tag} orphan tips`, tips);
    } else say(`${tag} field group`, 'none');
    const foot = await page.evaluate(() => [...document.querySelectorAll('main p')].map((p) => p.textContent).find((x) => /səviyyəsi yetərlidir/.test(x)) ?? null);
    say(`${tag} foot`, foot && foot.match(/baxılarkən (.+?) səviyyəsi/)?.[1]);
    say(`${tag} page overflow`, await overflow(page));
    say(`${tag} console`, warnings.slice(0, 3));
    await page.context().close();
  }
}

await browser.close();
