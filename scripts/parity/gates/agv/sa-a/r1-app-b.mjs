// AGV SA-A gate round 1, second app run: audit paging (26+ rows), detail search, freeze + tenant frozen card.
// Usage: node scripts/parity/gates/agv/sa-a/r1-app-b.mjs [1280|390]. Out: ./out/r1-app-b-<w>.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, measure, stepper, wait } from '../../../agv/sa/lib.mjs';

const APP = 'http://localhost:5173';
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const mainText = (page) => page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').trim() ?? '');
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 140)));
const rangeText = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => /Növbəti/.test(x.innerText));
  return b ? (b.parentElement?.parentElement ?? b.parentElement).innerText.replace(/\s+/g, ' ').trim() : null;
});
const nav = async (page, label) => { await page.locator('nav a:visible', { hasText: label }).first().click(); await wait(900); };
const btn = (page, name) => page.getByRole('button', { name, exact: true });

async function run(width, height) {
  const r = { width };
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await context.newPage();
    await page.goto(APP + '/platform/login');
    await page.getByLabel('E-poçt').fill('admin@shoomla.az');
    await page.getByLabel('Şifrə').fill('demo1234');
    await btn(page, 'Daxil ol').click();
    await page.waitForURL(/\/platform$/);
    await wait(1200);

    await step('audit.manyPages', async () => {
      await nav(page, 'Müştərilər');
      for (let i = 0; i < 24; i++) { await btn(page, 'CSV ixrac').click(); await wait(400); }
      await nav(page, 'Platforma auditi');
      const p1 = await rangeText(page);
      const n1 = (await rows(page)).length;
      await page.locator('main button', { hasText: 'Növbəti' }).first().click(); await wait(900);
      const p2 = await rangeText(page);
      const n2 = (await rows(page)).length;
      const s = page.locator('main input').first();
      await s.fill('Şəfa'); await wait(1000);
      const p3 = await rangeText(page);
      await s.fill('sətir'); await wait(1000);
      const detailSearch = { range: await rangeText(page), rows: (await rows(page)).length, empty: (await mainText(page)).includes('Qeyd tapılmadı.') };
      await s.fill('Rəhimov'); await wait(1000);
      const adminSearch = { rows: (await rows(page)).length, empty: (await mainText(page)).includes('Qeyd tapılmadı.') };
      await s.fill(''); await wait(900);
      return { p1, n1, p2, n2, afterSearchFromPage2: p3, detailSearch, adminSearch };
    });
    await step('audit.csvToast', async () => { await btn(page, 'CSV ixrac').click(); await wait(1500); return { toasts: await toasts(page), first: (await rows(page))[0] }; });

    await step('freeze', async () => {
      await nav(page, 'Müştərilər');
      await page.locator('main tbody tr', { hasText: 'Şəfa Bağları' }).first().click();
      await wait(1000);
      await btn(page, 'Dondur').click();
      await wait(500);
      const d = await page.locator('[role="dialog"]').last().innerText();
      const ta = page.locator('[role="dialog"] textarea');
      await ta.fill('2 aydır ödəniş yoxdur');
      await page.keyboard.press('Escape'); await wait(400);
      const askOnEsc = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 80)));
      const back = page.getByRole('button', { name: 'Formaya qayıt' });
      if (await back.count()) { await back.click(); await wait(300); }
      await page.locator('[role="dialog"]').last().getByRole('button', { name: 'Dondur' }).dblclick();
      await wait(1200);
      return { dialog: d.replace(/\s+/g, ' '), askOnEsc, toasts: await toasts(page) };
    });
    await step('signOut', async () => { await btn(page, 'Çıxış').click(); await wait(1000); return page.url(); });
    await step('frozen', async () => {
      await page.evaluate(() => { history.pushState({}, '', '/login'); dispatchEvent(new PopStateEvent('popstate')); });
      await wait(1500);
      const before = await page.evaluate(() => document.body.innerText.includes('Hesabınız dondurulub'));
      await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
      await page.getByLabel('Parol').fill('wrong-pass');
      await btn(page, 'Daxil ol').click(); await wait(1200);
      const wrong = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      await page.getByLabel('Parol').fill('demo1234');
      await btn(page, 'Daxil ol').dblclick(); await wait(1500);
      const card = await page.locator('[role="alert"]').first().innerText().catch(() => null);
      const styles = await page.evaluate(() => {
        const el = document.querySelector('[role="alert"]');
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { bg: cs.backgroundColor, border: cs.borderColor, radius: cs.borderRadius, kids: [...el.querySelectorAll('*')].filter((k) => k.children.length === 0).map((k) => ({ t: k.innerText?.slice(0, 40), fs: getComputedStyle(k).fontSize, fw: getComputedStyle(k).fontWeight, c: getComputedStyle(k).color })) };
      });
      return { before, wrong, card: card?.replace(/\s+/g, ' '), url: page.url(), styles, box: await measure(page, { card: '[role="alert"]' }) };
    });
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

const [w, h] = process.argv[2] === '390' ? [390, 844] : [1280, 900];
const f = new URL(`r1-app-b-${w}.json`, outDir);
writeFileSync(f, JSON.stringify(await run(w, h), null, 2));
console.log(f.pathname);
