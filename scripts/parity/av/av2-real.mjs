// AV2 on the real backend app (http://localhost:5180): ONE Sahib login, in-app navigation only (BR-02). Gəlir: the
// «Ziyan — bu il» chip (when the farm has Ziyan rows), «Yeni gəlir» channel segment (D-12), «Xidmət / Digər gəlir» Müştəri
// width (D-11), İxrac + Nisyə past due: due-late text / reason input / destination error (D-17). Məsrəf: the farms in the
// farm select and the «Lota bağla» entry (D-15 needs two farms). Nothing is saved: drawers close with «Ləğv et» / Escape.
// Usage: AV_OUT=av2 node scripts/parity/av/av2-real.mjs
import { chromium } from '@playwright/test';
import { show, wait, step, save, styleOf } from './a-lib.mjs';

const APP = 'http://localhost:5180';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const seen = [];
page.on('response', (response) => {
  const url = new URL(response.url());
  if (url.pathname.startsWith('/v1/finance') || url.pathname.startsWith('/v1/storage') || url.pathname.startsWith('/v1/sales')) {
    seen.push(`${response.request().method()} ${url.pathname} ${response.status()}`);
  }
});
const dialog = () => page.getByRole('dialog').last();
const inDialog = (fn) =>
  page.evaluate(({ src, fnSrc }) => {
    const styleOf = new Function(`return (${src})`)();
    const root = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    return root ? new Function('root', 'styleOf', `return (${fnSrc})(root, styleOf)`)(root, styleOf) : 'no dialog';
  }, { src: styleOf.toString(), fnSrc: fn.toString() });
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
const close = async () => {
  await dialog().getByRole('button', { name: 'Ləğv et', exact: true }).last().click().catch(() => {});
  await wait(page, 600);
  // A dirty form asks before it closes: take the confirm's last button (leave without saving).
  if (await page.getByRole('alertdialog').count()) {
    await page.getByRole('alertdialog').getByRole('button').last().click().catch(() => {});
  }
  await wait(page, 600);
  show('dialogs open after close', await page.getByRole('dialog').count());
};
try {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 2000);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await wait(page, 800);
    await step(`income ${w}`, async () => {
      await go('Maliyyə');
      const tab = page.getByRole('tab', { name: /^Gəlir/ });
      if (await tab.count()) { await tab.first().click(); await wait(page, 1200); }
      show(`real ${w} Ziyan chip`, await page.evaluate((src) => {
        const styleOf = new Function(`return (${src})`)();
        const el = [...document.querySelectorAll('main button')].find((e) => /^Ziyan — bu il/.test(e.textContent.trim()));
        return el ? { ...styleOf(el), display: getComputedStyle(el).display } : 'no chip (no Ziyan rows this year)';
      }, styleOf.toString()));
      await page.getByRole('button', { name: /Yeni gəlir/ }).first().click();
      await dialog().waitFor();
      await wait(page, 1200);
      show(`real ${w} channel segment`, await inDialog((root, styleOf) => [...root.querySelectorAll('button')].filter((b) => /^(Yerli|İxrac)$/.test(b.textContent.trim())).map(styleOf)));
      await dialog().getByRole('button', { name: /^İxrac$/ }).click();
      await dialog().getByRole('button', { name: /Nisyə/ }).click();
      const dates = dialog().locator('input[type="date"]');
      await dates.nth(0).fill('2026-11-01'); await dates.nth(0).blur(); await wait(page, 400);
      await dates.nth(1).fill('2026-11-15'); await dates.nth(1).blur(); await wait(page, 800);
      await dialog().locator('input[placeholder^="ölkə/şəhər"]').fill('a');
      await wait(page, 600);
      show(`real ${w} due-late + dest`, await inDialog((root, styleOf) => {
        const late = [...root.querySelectorAll('span')].find((e) => /^Ödəniş tarixi keçib/.test(e.textContent.trim()));
        const reason = [...root.querySelectorAll('input')].find((e) => /ən azı 5/.test(e.placeholder));
        const dest = [...root.querySelectorAll('p')].find((e) => /MƏCBURİDİR/.test(e.textContent));
        return { late: late && styleOf(late), reason: reason && styleOf(reason), destError: dest && styleOf(dest) };
      }));
      await dialog().getByRole('button', { name: /^Xidmət \/ Digər gəlir$/ }).click();
      await wait(page, 600);
      show(`real ${w} other-income customer`, await inDialog((root, styleOf) => {
        const c = [...root.querySelectorAll('input')].find((e) => e.getAttribute('role') === 'combobox' && /Müştəri/.test(e.closest('div')?.parentElement?.textContent ?? ''));
        return c ? styleOf(c) : 'no customer input';
      }));
      await close();
    });
    await step(`expense ${w}`, async () => {
      const tab = page.getByRole('tab', { name: /^Məsrəf/ }).or(page.getByRole('link', { name: /^Məsrəf/ })).or(page.getByRole('button', { name: /^Məsrəf$/ }));
      show(`real ${w} expense tab candidates`, await tab.count());
      if (await tab.count()) { await tab.first().click(); await wait(page, 1500); }
      await page.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click();
      await dialog().waitFor();
      await wait(page, 1200);
      show(`real ${w} expense farms + lot entry`, await inDialog((root) => ({
        farms: [...(root.querySelector('select')?.options ?? [])].map((o) => o.text),
        lotEntry: [...root.querySelectorAll('select')].some((s) => /lota bağla/.test(s.textContent)),
        noteLabel: [...root.querySelectorAll('label')].map((l) => l.textContent.trim()).find((l) => /^Qeyd/.test(l)) ?? null,
      })));
      await close();
    });
  }
} finally {
  show('requests', seen.slice(0, 40));
  await browser.close();
  save('real');
}
