// S3 B1 modal layout on both sides: top offset and height of every part of the «İlkin borc qalığı» card, relative
// to the card, plus the required-star colour. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/layout.mjs [width]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();

const measure = (page, cardSel) =>
  page.evaluate((cardSel) => {
    const card = [...document.querySelectorAll(cardSel)]
      .filter((e) => e.innerText.includes('İlkin borc qalığı') && getComputedStyle(e).borderRadius === '16px')
      .pop();
    const c = card.getBoundingClientRect();
    const out = { card: [Math.round(c.width), Math.round(c.height)], parts: [] };
    const walk = (el) => {
      for (const ch of el.children) {
        const r = ch.getBoundingClientRect();
        const t = ch.innerText?.trim().split('\n')[0].slice(0, 28);
        if (ch.matches('button,input,select,label') || ch.children.length === 0) {
          out.parts.push([t || ch.tagName.toLowerCase() + (ch.getAttribute('placeholder') ? ':' + ch.getAttribute('placeholder') : ''), Math.round(r.top - c.top), Math.round(r.height)]);
        } else walk(ch);
      }
    };
    walk(card);
    const star = [...card.querySelectorAll('*')].find((e) => e.children.length === 0 && /\*$/.test(e.textContent.trim()));
    const li = [...card.querySelectorAll('li, div')].find((e) => /^Aaf Meyvə MMC/.test(e.innerText) && e.querySelector('button, span'));
    out.row = li ? (({ display, alignItems, gap, padding, borderTopColor, borderTopWidth, opacity }) => ({ display, alignItems, gap, padding, borderTopColor, borderTopWidth, opacity }))(getComputedStyle(li)) : null;
    const head = [...card.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim() === 'BU BAĞIN İLKİN QALIQLARI');
    out.head = head ? [getComputedStyle(head).letterSpacing, getComputedStyle(head).marginBottom] : null;
    out.star = star ? [star.textContent.trim(), getComputedStyle(star).color] : null;
    return out;
  }, cardSel);

async function steps(page, tag, sel) {
  await page.locator('select').last().selectOption({ label: 'Aaf Meyvə MMC' });
  await page.locator('input[placeholder="məs. 1 250,50"]').fill('100');
  await page.getByRole('button', { name: 'Yaz', exact: true }).click();
  await page.waitForTimeout(600);
  show(tag + ' saved', await measure(page, sel));
  await page.getByRole('button', { name: 'Ləğv', exact: true }).last().click();
  await page.waitForTimeout(300);
  show(tag + ' cancel', await measure(page, sel));
  await page.locator('input').last().fill('Səhv yazılıb');
  await page.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await page.waitForTimeout(600);
  show(tag + ' voided', await measure(page, sel));
}

const proto = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
await proto.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click();
await proto.waitForTimeout(500);
await proto.getByRole('button', { name: '+ İlkin qalıq' }).first().click();
await proto.waitForTimeout(400);
show('proto', await measure(proto, 'div'));
await steps(proto, 'proto', 'div');

const ctx = await browser.newContext({ viewport: { width, height: 900 } });
const app = await ctx.newPage();
await app.goto('http://localhost:5173/finance?tab=cash');
await app.getByLabel('E-poçt').fill('sahib@shoomla.az');
await app.getByLabel('Parol').fill('demo1234');
await app.getByRole('button', { name: 'Daxil ol' }).click();
await app.waitForLoadState('networkidle');
await app.waitForTimeout(1000);
await app.getByRole('button', { name: /^Alacaq — kənar/ }).first().click();
await app.waitForTimeout(500);
await app.getByRole('button', { name: '+ İlkin qalıq' }).filter({ visible: true }).first().click();
await app.waitForTimeout(500);
show('app', await measure(app, '[role=dialog]'));
await steps(app, 'app', '[role=dialog]');
await browser.close();
