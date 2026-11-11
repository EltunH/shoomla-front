// Gate S3 B11b round 2: the Anbar state card next to the Tara filters in the shared session store (G-4 side effects).
// Usage: node scripts/parity/s3-b11/gate-balance-r2-anbar.mjs
import { chromium, openApp } from '../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const p = await openApp(browser, '/materials', 1280, 900, 'sahib@shoomla.az');
await wait(p, 1500);
const pressed = () => p.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => `${b.getAttribute('aria-pressed') === 'true' ? '[x]' : '[ ]'} ${b.innerText.split('\n')[0]}`));
const tabTo = async (name) => { await p.getByRole('button', { name, exact: true }).click(); await wait(p, 1200); };
show('A0 cards', await pressed());
const all = p.locator('main button[aria-pressed]');
const n = await all.count();
// The last aria-pressed button is a state card (the state row follows the category cards).
await all.nth(n - 1).click();
await wait(p);
show('A1 after a state card', await pressed());
await tabTo('Tara');
const card = p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
await card.locator('select').selectOption({ index: 2 });
await card.getByRole('textbox').fill('qu');
await wait(p);
await tabTo('Anbar');
show('A2 Anbar after Tara with filters', await pressed());
await all.nth(n - 1).click();
await wait(p);
show('A3 state card off', await pressed());
await tabTo('Tara');
show('T0 Tara kept', await card.evaluate((s) => [s.querySelector('input').value, s.querySelector('select').selectedOptions[0]?.text, [...s.querySelectorAll('li > button')].map((b) => b.innerText.split('\n')[0])]));
await browser.close();
