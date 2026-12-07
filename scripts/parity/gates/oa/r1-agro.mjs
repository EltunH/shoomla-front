// OA gate round 1, checker's own run: OA3 optional kvartal (Q688 b, Q719 a) on the mock app (writes only into the
// page's own mock db). Usage: timeout 280 node scripts/parity/gates/oa/r1-agro.mjs <width> [part: sahib|roles]
import { overflow, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'sahib';
const DIALOG = 'div[role="dialog"]';
const LIST = 'ul[aria-label="Aqronom tövsiyələri"] > li';
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await launch();
async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { posts: [], errors: [], bad: [] };
  page.on('console', (m) => m.type() === 'error' && log.errors.push(m.text().split('\n')[0].slice(0, 180)));
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (r.status() >= 400) log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    if (r.request().method() === 'POST' && !u.pathname.startsWith('/v1/auth')) {
      const j = await r.json().catch(() => null);
      log.posts.push(`${r.status()} ${u.pathname} ${(r.request().postData() ?? '').slice(0, 260)} → parcelId ${JSON.stringify(j?.data?.parcelId)}`);
    }
  });
  await page.goto('http://localhost:5173/login');
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  await page.evaluate(() => {
    window.history.pushState({}, '', '/agronomy');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
  return { page, log };
}
const cards = (p) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((li) => li.innerText.replace(/\n/g, ' | ').slice(0, 400)), LIST);
const form = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('div[role="dialog"]');
    if (!d) return null;
    const s = d.querySelectorAll('select')[1];
    const label = d.querySelector(`label[for="${s.id}"]`);
    const r = s.getBoundingClientRect();
    const cs = getComputedStyle(s);
    return {
      farm: d.querySelectorAll('select')[0].selectedOptions[0]?.text,
      label: label?.innerText,
      required: s.required || s.getAttribute('aria-required'),
      value: s.value,
      options: [...s.options].slice(0, 3).map((o) => o.textContent),
      count: s.options.length,
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${cs.fontSize} pad ${cs.padding}`,
      optionFits: s.scrollWidth <= s.clientWidth,
      line: d.querySelector('[data-testid="agro-missing"]')?.innerText ?? null,
      save: [...d.querySelectorAll('button')].find((b) => /Tövsiyəni yaz/.test(b.innerText))?.disabled,
      overflow: `${document.documentElement.scrollWidth - window.innerWidth} / dialog ${d.scrollWidth - d.clientWidth}`,
    };
  });
try {
  if (part === 'sahib') {
    const { page, log } = await openAs('sahib@shoomla.az');
    show('cards before', (await cards(page)).slice(0, 4));
    await step('form', async () => {
      await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
      await page.waitForSelector(DIALOG);
      await wait(page, 800);
      show('open', await form(page));
      const sel = page.locator(`${DIALOG} select`);
      const k = await sel.nth(1).evaluate((s) => s.options[1]?.value);
      await sel.nth(1).selectOption(k);
      await wait(page, 300);
      show('kvartal picked', await form(page));
      await sel.nth(1).selectOption('');
      await wait(page, 300);
      show('back whole', await form(page));
      const targets = await sel.nth(2).evaluate((s) => [...s.options].map((o) => o.value));
      await sel.nth(2).selectOption(targets[1]);
      await wait(page, 300);
      show('target only', await form(page));
      const prep = page.locator(`${DIALOG} select[aria-label="Preparat"]`).first();
      const preps = await prep.evaluate((s) => [...s.options].map((o) => o.value));
      await prep.selectOption(preps[1]);
      await page.getByLabel('Qeyd').fill('GATE-OA bütün bağ yoxlama');
      await wait(page, 300);
      show('all set', await form(page));
      await page.getByRole('button', { name: 'Tövsiyəni yaz' }).dblclick();
      await wait(page, 1800);
      show('posts after dblclick', log.posts);
      show('dialog after', await page.locator(DIALOG).count());
    });
    const mine = (await cards(page)).filter((c) => c.includes('GATE-OA'));
    show('new card', mine);
    await step('search', async () => {
      const box = page.getByLabel(/Tövsiyə axtar/).first();
      await box.fill('bütün bağ');
      await wait(page, 900);
      show('search «bütün bağ»', await cards(page));
      await box.fill('');
      await wait(page, 700);
    });
    await step('convert', async () => {
      const li = page.locator(LIST, { hasText: 'GATE-OA' }).first();
      const btn = li.getByRole('button', { name: /İş qeydinə çevir/ });
      show('convert button', await btn.count());
      if (await btn.count()) {
        await btn.first().click();
        await wait(page, 1200);
        show('convert dialog', await page.evaluate(() => {
          const d = [...document.querySelectorAll('[role="dialog"]')].at(-1);
          if (!d) return null;
          return {
            title: d.querySelector('h2')?.innerText,
            selects: [...d.querySelectorAll('select')].map((s) => `${s.getAttribute('aria-label') ?? document.querySelector(`label[for="${s.id}"]`)?.innerText}=${s.selectedOptions[0]?.text}`).slice(0, 6),
            text: d.innerText.replace(/\n+/g, ' | ').slice(0, 300),
          };
        }));
        await page.keyboard.press('Escape');
        await wait(page, 600);
      }
    });
    show('overflow', await overflow(page));
    show('bad', log.bad);
    show('errors', log.errors);
  } else {
    for (const email of ['sezon@shoomla.az', 'teskilat@shoomla.az', 'aqronom@shoomla.az', 'menecer@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'muhasib@shoomla.az']) {
      await step(email, async () => {
        const { page, log } = await openAs(email);
        show(`${email} url`, page.url());
        show(`${email} switcher`, await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'none'));
        const c = await cards(page);
        show(`${email} cards`, `${c.length}; whole: ${JSON.stringify(c.filter((x) => /bütün bağ/.test(x)).slice(0, 3))}`);
        const write = page.getByRole('button', { name: '+ Tövsiyə yaz' });
        show(`${email} write button`, await write.count());
        if (await write.count() && await write.first().isEnabled()) {
          await write.first().click();
          await wait(page, 900);
          show(`${email} form`, await form(page));
          if (email === 'sezon@shoomla.az') {
            const farm = page.locator(`${DIALOG} select`).first();
            const opts = await farm.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`));
            show('sezon farms', opts);
            const big = opts.find((o) => /Böyük/.test(o));
            if (big) {
              await page.locator(`${DIALOG} select`).nth(1).selectOption({ index: 1 }).catch(() => {});
              await farm.selectOption(big.split('=')[0]);
              await wait(page, 900);
              show('sezon Böyük Bağ', await form(page));
            }
          }
          await page.keyboard.press('Escape');
          await wait(page, 400);
        }
        show(`${email} overflow`, await overflow(page));
        show(`${email} bad`, log.bad);
        show(`${email} errors`, log.errors);
        await page.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
