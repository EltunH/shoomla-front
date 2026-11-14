// S3 B15c: the app's kvartal «Yararsız» dialog after the slice: box, texts, the choice segments off / on, the confirm
// «Seçin» / «Ziyan yaz» / «Mayaya yaz» styles, «Seçin» click toast, the over line, Maya with an empty qty on «Məftil»
// (toast, count), Ziyan 2 on «Gripler» (toast, row). Writes to the mock only (reset on reload).
// Usage: node cells-app-b15c.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
const dialog = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role=dialog]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const st = (x) => { const c = getComputedStyle(x); const b = x.getBoundingClientRect(); return `«${x.innerText.replace(/\n/g, ' / ')}» ${Math.round(b.width)}x${Math.round(b.height)} ${c.fontSize}/${c.fontWeight} bg ${c.backgroundColor} ${c.color} border ${c.borderTopColor} r ${c.borderRadius} cursor ${c.cursor} pressed ${x.getAttribute('aria-pressed')} disabled ${x.getAttribute('aria-disabled')}`; };
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: d.innerText.replace(/\n+/g, ' | '), buttons: [...d.querySelectorAll('button')].map(st) };
  });
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert]')].map((e) => e.innerText.replace(/\n/g, ' ')).filter(Boolean));
const list = (p) => p.evaluate(() => { const b = document.querySelector('[data-field-materials]'); return b ? [b.querySelector('button').innerText, ...[...b.querySelectorAll('li')].map((li) => li.innerText.replace(/\n/g, ' | '))] : null; });

try {
  const p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p, 4000);
  await p.locator('[data-field-materials] > button').click(); await settle(p, 400);
  const row = (name) => p.locator('[data-field-materials] li').filter({ hasText: name });
  await row('Məftil').getByRole('button', { name: 'Yararsız' }).click(); await settle(p, 500);
  show('open', await dialog(p));
  await p.locator('[role=dialog] button[type=submit]').click({ force: true }); await settle(p, 500);
  show('Seçin click toasts', await toasts(p));
  show('still open', (await dialog(p)) !== null);
  await p.locator('[role=dialog] button[aria-pressed]').first().click(); await settle(p, 200);
  show('Ziyan on', await dialog(p));
  await p.locator('[role=dialog] button[aria-pressed]').nth(1).click(); await settle(p, 200);
  show('Maya on', (await dialog(p)).buttons);
  await p.locator('[role=dialog] input').fill('99999'); await settle(p, 200);
  show('over', (await dialog(p)).text);
  await p.locator('[role=dialog] input').fill(''); await settle(p, 200);
  await p.locator('[role=dialog] button[type=submit]').click(); await settle(p, 1500);
  show('Maya toasts', await toasts(p));
  show('after Maya', await list(p));
  await row('Gripler').getByRole('button', { name: 'Yararsız' }).click(); await settle(p, 500);
  show('reopen choice reset', (await dialog(p)).buttons);
  await p.locator('[role=dialog] button[aria-pressed]').first().click();
  await p.locator('[role=dialog] input').fill('2');
  await p.locator('[role=dialog] button[type=submit]').click(); await settle(p, 1500);
  show('Ziyan toasts', await toasts(p));
  show('after Ziyan', await list(p));
  show('scroll', await p.evaluate(() => `${document.documentElement.scrollWidth} / ${innerWidth}`));
} finally {
  await browser.close();
}
