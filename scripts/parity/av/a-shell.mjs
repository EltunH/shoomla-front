// AV part A: AR-20 (phone nav row height), AR-21 (Registry sub-nav head / items / gap), AR-22 (login form position).
// Prototype (owner data, Sahib) and app (mock, sahib@) at 1280 and 390. Usage: node scripts/parity/av/a-shell.mjs <ar20|ar21|ar22>
import { launch, openApp, openAs, show, wait, step, save, probeText, styleOf } from './a-lib.mjs';
import { PROTO_URL, APP_URL } from '../proto.mjs';

const id = process.argv[2];
const NAV = ['İdarə paneli', 'Bağlar & Torpaq', 'Maliyyə', 'Reyestr', 'Çıxış'];
const SUB = ['Reyestr', 'Tərəflər','TƏRƏFLƏR', 'Müştərilər', 'Təchizatçılar', 'Torpaq sahibləri', 'İşçilər', 'Kataloq', 'KATALOQ', 'Məhsullar', 'Sortlar'];
const browser = await launch();
try {
  for (const w of [1280, 390]) {
    if (id === 'ar22') {
      await step(`P${w}`, async () => {
        const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
        const p = await ctx.newPage();
        await p.goto(PROTO_URL);
        await wait(p, 1500);
        show(`proto ${w} login`, await p.evaluate((src) => {
          const styleOf = new Function(`return (${src})`)();
          const inp = document.querySelector('input');
          let box = inp;
          while (box && getComputedStyle(box).maxWidth !== '380px') box = box.parentElement;
          const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Daxil ol');
          return { innerH: innerHeight, scrollH: document.documentElement.scrollHeight, form380: box && styleOf(box), formCol: box && styleOf(box.parentElement), firstInput: styleOf(inp), submit: btn && styleOf(btn) };
        }, styleOf.toString()));
        await ctx.close();
      });
      await step(`A${w}`, async () => {
        const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
        const p = await ctx.newPage();
        await p.goto(`${APP_URL}/login`);
        await p.getByLabel('E-poçt').waitFor();
        await wait(p, 800);
        show(`app ${w} login`, await p.evaluate((src) => {
          const styleOf = new Function(`return (${src})`)();
          const inp = document.querySelector('input');
          let box = inp;
          while (box && getComputedStyle(box).maxWidth !== '380px') box = box.parentElement;
          const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Daxil ol');
          return { innerH: innerHeight, scrollH: document.documentElement.scrollHeight, form380: box && styleOf(box), formCol: box && styleOf(box.parentElement), firstInput: styleOf(inp), submit: btn && styleOf(btn) };
        }, styleOf.toString()));
        await ctx.close();
      });
      continue;
    }
    await step(`P${w}`, async () => {
      const p = await openAs(browser, w);
      if (w < 820) { await p.locator('button:visible').first().click(); await wait(p, 600); }
      if (id === 'ar20') show(`proto ${w} nav rows`, await probeText(p, NAV, 'aside'));
      if (id === 'ar21') {
        await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
        await wait(p, 1000);
        if (w < 820 && !(await p.locator('aside').isVisible().catch(() => false))) { await p.locator('button:visible').first().click(); await wait(p, 600); }
        show(`proto ${w} sub-nav`, await probeText(p, SUB, 'aside'));
      }
      await p.context().close();
    });
    await step(`A${w}`, async () => {
      const p = await openApp(browser, id === 'ar21' ? '/registry' : '/', w);
      await wait(p, 1200);
      if (w < 820) { await p.locator('header button:visible').first().click(); await wait(p, 700); }
      const scope = w < 820 ? 'body' : 'nav';
      if (id === 'ar20') show(`app ${w} nav rows`, await probeText(p, NAV, 'body'));
      if (id === 'ar21') show(`app ${w} sub-nav`, await probeText(p, SUB, scope));
      await p.context().close();
    });
  }
} finally {
  await browser.close();
  save(id === 'ar20' ? 'AR-20' : id === 'ar21' ? 'AR-21' : 'AR-22');
}
