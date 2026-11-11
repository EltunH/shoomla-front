// S3 B10b M-05 on the app (MSW mock): Texnika / Aqreqat cards and the «Reyestrə güzgü». Counterpart of mirror-proto.mjs.
// Usage: node scripts/parity/s3-b10/mirror-app.mjs [width] [email] [farm: f1 | f2 | all]   (dev server on :5173)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const farm = process.argv[4] ?? 'f1';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', width, 900, email);
await p.getByText('Anbarda', { exact: true }).first().waitFor();
if (farm !== 'f1') {
  await p.getByRole('button', { name: /Quba Bağı/ }).first().click();
  await p.getByText(farm === 'all' ? 'Bütün bağlar' : 'Şamaxı Bağı', { exact: true }).last().click();
  await p.waitForTimeout(800);
}
const card = (label) => p.getByRole('button', { name: new RegExp(`^${label}`) });
const cardStyle = (label) => card(label).evaluate((d) => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return [d.innerText.split('\n').join(' | '), d.getAttribute('aria-pressed'), c.backgroundColor, c.borderTopColor, c.borderInlineStartColor, c.cursor, Math.round(r.width), Math.round(r.height)]; });
const page = () =>
  p.evaluate(() => {
    const box = [...document.querySelectorAll('section')].find((s) => /Reyestrə güzgü/.test(s.innerText));
    const txt = document.querySelector('main')?.innerText ?? '';
    const out = { hasStrip: /Anbar dəyəri:/.test(txt), hasSearch: !!document.querySelector('input[aria-label]'), hasFooter: /Yararsız kimi işarələnməyən/.test(txt) };
    if (!box) return { mirror: null, ...out };
    const r = box.getBoundingClientRect();
    const head = box.firstElementChild;
    const hc = getComputedStyle(head);
    const rows = [...box.querySelectorAll('a')].map((a) => {
      const rr = a.getBoundingClientRect();
      const badge = [...a.querySelectorAll('span')].find((s) => /^(Özügedən|Aqreqat)$/.test(s.innerText.trim()));
      const bc = badge && getComputedStyle(badge);
      return { text: a.innerText.split('\n').map((t) => t.trim()).filter(Boolean), h: Math.round(rr.height), pad: getComputedStyle(a).padding, cursor: getComputedStyle(a).cursor, href: a.getAttribute('href'), badge: bc && `${bc.backgroundColor} ${bc.color} ${bc.padding} ${bc.fontSize} ${bc.fontWeight}` };
    });
    const empty = box.querySelector('p:last-child');
    return { mirror: { box: [Math.round(r.width), Math.round(r.height)], radius: getComputedStyle(box).borderRadius, head: head.innerText.split('\n'), headBg: hc.backgroundColor, headPad: hc.padding, empty: rows.length ? null : empty?.innerText, rows }, ...out };
  });
show('C0 before', await page());
show('C0 card', await cardStyle('Texnika'));
await card('Texnika').click(); await p.waitForTimeout(400);
show('C1 Texnika on', await page());
show('C1 card', await cardStyle('Texnika'));
await card('Aqreqat').click(); await p.waitForTimeout(400);
show('C2 Aqreqat on', await page());
await card('Aqreqat').click(); await p.waitForTimeout(400);
show('C3 Aqreqat off', [(await page()).mirror, (await page()).hasFooter]);
await card('Texnika').click(); await p.waitForTimeout(400);
await card('İnventar').click(); await p.waitForTimeout(400);
show('C4 Texnika then İnventar', [(await page()).mirror, await card('İnventar').getAttribute('aria-pressed')]);
await card('Texnika').click(); await p.waitForTimeout(400);
const row = p.locator('section a').first();
if (await row.count()) {
  await row.click(); await p.waitForTimeout(700);
  show('C5 after row click', [new URL(p.url()).pathname, await p.locator('h1').first().innerText()]);
}
show('C6 scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
