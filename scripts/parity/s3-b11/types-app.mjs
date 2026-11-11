// S3 B11a M-02 on the app (MSW mock): Tara tab frame and the «Tara növləri» table. Counterpart of
// scripts/parity/mat/tara-tab.mjs proto. Usage: node scripts/parity/s3-b11/types-app.mjs [width] [email] [f1|f2|all]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const farm = process.argv[4] ?? 'f1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.getByText('Anbarda', { exact: true }).first().waitFor();
if (farm !== 'f1') {
  await p.getByRole('button', { name: /Quba Bağı|Test Bağı/ }).first().click();
  await p.getByText(farm === 'all' ? 'Bütün bağlar' : 'Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(800);
}
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return [e.innerText.replace(/\n/g, ' | '), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.fontSize, c.fontWeight, c.padding, c.cursor]; });
await p.getByRole('button', { name: 'Tara', exact: true }).click();
await p.waitForTimeout(600);
show('T0 segment', [await box(p.getByRole('button', { name: 'Anbar', exact: true })), await box(p.getByRole('button', { name: 'Tara', exact: true }))]);
show('T0 header', await p.locator('header ~ * button, main button').evaluateAll((a) => a.filter((b) => b.offsetParent && /İmport|İxrac|Yeni tara qəbzi|Alış|Sayım|Tara növü/.test(b.innerText)).map((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return [b.innerText.trim(), Math.round(r.width), Math.round(r.height), c.backgroundColor, c.color, c.fontSize, c.padding, b.disabled]; })));
show('T1 intro', await box(p.getByText(/^Hərəkət yalnız qəbzlə/)));
const empty = p.getByText('Hələ tara balansı yoxdur');
show('T2 empty card', (await empty.count()) ? await empty.locator('..').evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return [e.innerText.split('\n'), Math.round(r.width), Math.round(r.height), c.borderTopStyle, c.borderTopColor, c.padding]; }) : null);
const card = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
show('T3 types head', await card.locator('h2').evaluate((h) => [h.innerText, getComputedStyle(h).fontSize, getComputedStyle(h).fontWeight]));
show('T3 types rows', await card.locator('li').evaluateAll((a) => a.map((li) => { const r = li.getBoundingClientRect(); return [li.innerText.replace(/\n/g, ' | '), Math.round(r.width), Math.round(r.height), getComputedStyle(li).opacity, li.scrollWidth, [...li.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.title}${b.disabled ? ' (disabled)' : ''} ${Math.round(b.getBoundingClientRect().right)}`)]; })));
show('T3 none', await card.getByText(/^Növ yoxdur/).count());
const toggle = card.locator('li').filter({ hasText: 'Bim' }).first().getByRole('button', { name: /^(Aktiv|Deaktiv)$/ });
if (await toggle.count()) {
  await toggle.click();
  await p.waitForTimeout(700);
  show('T4 toggle', [await p.locator('[data-sonner-toast]').allInnerTexts(), await toggle.innerText()]);
  await toggle.click();
  await p.waitForTimeout(700);
}
show('T5 scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
