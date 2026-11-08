// Gate R1: at 390 open a card's detail, read «Balans — canlı» and follow its link (both sides).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/shell/gate-r1/detail-390.mjs <proto|app>
import { chromium, openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { openProto } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const balOf = (p) =>
  p.evaluate(() => {
    const lab = [...document.querySelectorAll('span, dt')].find((s) => s.innerText?.trim() === 'Balans — canlı' && !s.children.length);
    const v = lab ? [...lab.parentElement.querySelectorAll('button, span')].filter((e) => e !== lab && /₼|hərəkət/.test(e.innerText)).at(-1) : null;
    if (!v) return null;
    const c = getComputedStyle(v);
    const r = v.getBoundingClientRect();
    return `${v.tagName} «${v.innerText}» ${c.fontSize}/${c.fontWeight} ${c.color} title=${v.title} box:${Math.round(r.width)}x${Math.round(r.height)}`;
  });
try {
  if (side === 'app') {
    const p = await openApp(browser, 390, 'sahib@shoomla.az', '/registry/suppliers');
    await p.locator('main li').first().waitFor({ timeout: 15000 });
    await p.locator('main li').first().locator('button').first().click();
    await p.waitForTimeout(500);
    show('app detail bal', await balOf(p));
    await p.locator('[role="dialog"] button[title^="Kassa"]').click();
    await p.waitForTimeout(1500);
    show('app after', { href: p.url(), modal: await p.locator('[role="dialog"]').count(), picked: await p.locator('main button[aria-pressed="true"]').allInnerTexts() });
  } else {
    const p = await openProto(browser, 390);
    await p.locator('button:visible').first().click(); await p.waitForTimeout(500);
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(800);
    await p.mouse.click(380, 600); await p.waitForTimeout(400);
    await p.locator('main select').first().selectOption('suppliers'); await p.waitForTimeout(600);
    await p.locator('main div', { hasText: /^AgroKimya MMC$/ }).last().click(); await p.waitForTimeout(500);
    show('proto detail bal', await balOf(p));
    await p.locator('button[title="Kassa & Balanslara keç"]').click(); await p.waitForTimeout(900);
    show('proto after', { head: (await p.locator('main').innerText()).split('\n').slice(0, 2), picked: await p.evaluate(() => [...document.querySelectorAll('main div')].filter((d) => /1\.5px solid/.test(d.getAttribute('style') || '') && d.style.cursor === 'pointer').map((d) => d.innerText.split('\n')[0])) });
  }
} catch (e) {
  console.log('ERR', e.message.slice(0, 400));
}
await browser.close();
