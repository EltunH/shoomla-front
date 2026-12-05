// AV1 on the real backend app (http://localhost:5180): AR-22 login column (before the login), then ONE Sahib login and
// in-app navigation only (BR-02): AR-20 nav rows, FW-18 journal actions column, FW-21 complete dialog dose header (from
// GET /v1/farm-settings `dosePct`; no no-recommendation box: no preview, AN-382 / BR-153), M-13 transfer card; at 1280
// and 390 (viewport resize, no reload). Nothing is saved: dialogs close with «İmtina».
// Usage: AV_OUT=av1-real node scripts/parity/av/av1-real.mjs
import { chromium } from '@playwright/test';
import { show, wait, step, save, probeText, styleOf } from './a-lib.mjs';

const APP = 'http://localhost:5180';
const NAV = ['İdarə paneli', 'Bağlar & Torpaq', 'Maliyyə', 'Reyestr'];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const seen = [];
page.on('response', async (response) => {
  const url = new URL(response.url());
  if (!url.pathname.startsWith('/v1/')) return;
  let extra = '';
  if (url.pathname === '/v1/farm-settings') {
    extra = await response.json().then((b) => ` dosePct=${b?.data?.dosePct}`).catch(() => '');
  }
  seen.push(`${response.request().method()} ${url.pathname} ${response.status()}${extra}`);
});
const loginProbe = () =>
  page.evaluate((src) => {
    const styleOf = new Function(`return (${src})`)();
    const inp = document.querySelector('input');
    let box = inp;
    while (box && getComputedStyle(box).maxWidth !== '380px') box = box.parentElement;
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Daxil ol');
    return { form380: box && styleOf(box), formCol: box && styleOf(box.parentElement), firstInput: styleOf(inp), submit: btn && styleOf(btn), aside: styleOf(document.querySelector('aside')) };
  }, styleOf.toString());
const actCol = () =>
  page.evaluate(async () => {
    const th = [...document.querySelectorAll('th')].find((e) => /^Əməliyyat$/i.test(e.textContent.trim()));
    if (!th) return 'no th';
    let sc = th.parentElement;
    while (sc && !(sc.scrollWidth > sc.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowX))) sc = sc.parentElement;
    const r = () => { const b = th.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}@${Math.round(b.left)}`; };
    const out = { th: r(), sticky: getComputedStyle(th).position };
    if (!sc) return { ...out, scroller: 'none' };
    out.scroller = `client ${sc.clientWidth} scroll ${sc.scrollWidth}`;
    sc.scrollLeft = 400;
    await new Promise((res) => setTimeout(res, 300));
    out.afterScroll400 = r();
    sc.scrollLeft = 0;
    return out;
  });
const openMenu = async () => {
  if ((page.viewportSize()?.width ?? 1280) >= 820) return;
  await page.locator('header button:visible').first().click();
  await wait(page, 700);
};
const go = async (name) => {
  await openMenu();
  await page.getByRole('navigation').getByRole('link', { name }).first().click();
  await wait(page, 1500);
};
try {
  await step('login 1280', async () => {
    await page.goto(`${APP}/login`);
    await page.getByLabel('E-poçt').waitFor();
    await wait(page, 800);
    show('real 1280 login', await loginProbe());
  });
  await step('login 390', async () => {
    await page.setViewportSize({ width: 390, height: 900 });
    await wait(page, 800);
    show('real 390 login', await loginProbe());
    await page.setViewportSize({ width: 1280, height: 900 });
  });
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    await step(`AR-20 ${w}`, async () => {
      await openMenu();
      show(`real ${w} nav rows`, await probeText(page, NAV, 'nav'));
      if (w < 820) { await page.keyboard.press('Escape'); await wait(page, 500); }
    });
    await step(`FW ${w}`, async () => {
      await go('Sahə işləri');
      const clear = page.getByRole('button', { name: 'Təmizlə' });
      if (await clear.count()) { await clear.first().click(); await wait(page, 1200); }
      show(`real ${w} actions column`, await actCol());
      if (w !== 1280) return;
      const rows = page.locator('tr').filter({ hasText: /Dərmanlama|Spraying/ }).filter({ has: page.getByRole('button', { name: 'Tamamla' }) });
      show('real pending spray rows', await rows.count());
      if (!(await rows.count())) return;
      show('real spray row', (await rows.first().innerText()).replace(/\s+/g, ' ').slice(0, 120));
      await rows.first().getByRole('button', { name: 'Tamamla' }).click();
      await wait(page, 2000);
      show('real dose lines (open)', await page.evaluate(() => {
        const c = [...document.querySelectorAll('[role="dialog"]')].at(-1);
        return c ? c.innerText.split('\n').map((l) => l.trim()).filter((l) => /DOZA|hədd|tövsiyə|norma|Doza/i.test(l)).slice(0, 12) : 'no dialog';
      }));
      await page.getByRole('dialog').last().getByRole('button', { name: 'İmtina' }).click().catch(() => {});
      await wait(page, 600);
    });
    await step(`M-13 ${w}`, async () => {
      await go('Materiallar & Anbar');
      const transfer = page.getByRole('button', { name: 'Transfer' });
      show(`real ${w} transfer buttons`, await transfer.count());
      if (!(await transfer.count())) return;
      await transfer.first().click();
      await page.getByRole('dialog').waitFor();
      await wait(page, 900);
      show(`real ${w} transfer`, await page.evaluate(() => {
        const c = [...document.querySelectorAll('[role="dialog"]')].at(-1);
        const px = (n) => Math.round(n * 10) / 10;
        const b = (e) => { const r = e.getBoundingClientRect(); return `${px(r.width)}x${px(r.height)}@${px(r.left)},${px(r.top)}`; };
        const qty = [...c.querySelectorAll('input')].find((e) => /neçə/.test(e.placeholder));
        const row = qty?.closest('.grid');
        return { title: c.querySelector('h2')?.textContent, card: b(c), pad: getComputedStyle(c).padding, row: row && b(row), inputs: [...c.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => `${e.tagName.toLowerCase()} ${b(e)}`) };
      }));
      await page.getByRole('dialog').last().getByRole('button', { name: 'İmtina' }).click().catch(() => {});
      await wait(page, 600);
    });
  }
} finally {
  show('requests', seen.filter((s) => /farm-settings|work-entries|complete|stock|transfer/.test(s)).slice(0, 40));
  await browser.close();
  save('real');
}
