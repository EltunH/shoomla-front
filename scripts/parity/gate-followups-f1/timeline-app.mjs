// Gate followups-f1 (F1b I-6, I-7; F1a1 I-14): the kvartal timeline rows of one parcel («Tarixçə»), text + box.
// Usage: node scripts/parity/gate-followups-f1/timeline-app.mjs <width> <farm> <parcel id> > out/timeline-<id>-<width>.txt
import { chromium, openApp, APP_URL, log, pickFarm } from './sweep-lib.mjs';

const [width = '1280', farm = 'Quba Bağı', id = 'f1k2'] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/orchards', Number(width), 900);
await pickFarm(p, farm);
await p.goto(`${APP_URL}/orchards/${id}`);
await p.waitForTimeout(1800);
const history = p.getByRole('tab', { name: /Tarixçə/ }).or(p.getByRole('button', { name: /Tarixçə/ }));
await history.first().click();
await p.waitForTimeout(1200);
const more = p.getByRole('button', { name: /Daha çox|Hamısı|göstər/ });
if (await more.count()) await more.first().click().catch(() => {});
await p.waitForTimeout(600);
log('rows', await p.evaluate(() => [...document.querySelectorAll('main li')].filter((li) => li.offsetParent && /yaradıldı|redaktə edildi|Sİ-|əkildi/.test(li.textContent)).map((li) => {
  const r = li.getBoundingClientRect();
  return `${[...li.querySelectorAll('*')].filter((e) => e.children.length === 0).map((e) => e.textContent.trim()).filter(Boolean).join(' | ')} | ${Math.round(r.width)}x${Math.round(r.height)}`;
})));
await browser.close();
