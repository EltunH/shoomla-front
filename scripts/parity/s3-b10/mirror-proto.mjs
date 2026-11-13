// S3 B10b M-05 on the prototype (owner data): the Texnika / Aqreqat cards open the «Reyestrə güzgü» machine list —
// card state, what hides, header, rows, badge, sub, «Reyestrdə bax», row click, a second click, another card, empty.
// Map: wiki/prototype/Materials Stock Logic.md §5, §6. Usage:
//   SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/mirror-proto.mjs [width] [role] [farm]
import { chromium, openFin, show, LOGINS, finFarm } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const farm = process.argv[4] ?? 'Quba Bağı';
const browser = await chromium.launch();
const p = await openFin(browser, width, { email: LOGINS[role], noNav: true });
await finFarm(p, farm);
if (width < 820) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
await p.locator('.agri-nav', { hasText: 'Materiallar' }).click();
await p.waitForTimeout(900);

const card = async (label) => {
  await p.evaluate((label) => {
    for (const d of document.querySelectorAll('.agri-view div')) {
      if (getComputedStyle(d).borderLeftWidth === '5px' && d.innerText.split(String.fromCharCode(10))[0].trim() === label) d.setAttribute('data-card', label);
    }
  }, label);
  return p.locator('[data-card="' + label + '"]').first();
};
const page = () =>
  p.evaluate(() => {
    const v = document.querySelector('.agri-view') ?? document.body;
    const txt = v.innerText;
    const head = [...v.querySelectorAll('div')].find((d) => getComputedStyle(d).backgroundColor === 'rgb(255, 251, 235)' && /Reyestrə güzgü/.test(d.innerText));
    const box = head?.parentElement;
    const r = box?.getBoundingClientRect();
    const rows = box ? [...box.querySelectorAll('.agri-row')].map((row) => {
      const rr = row.getBoundingClientRect();
      const badge = [...row.querySelectorAll('span')].find((s) => /^(Özügedən|Aqreqat)$/.test(s.innerText.trim()));
      const bc = badge && getComputedStyle(badge);
      return { text: row.innerText.split('\n').map((t) => t.trim()).filter(Boolean), h: Math.round(rr.height), cursor: getComputedStyle(row).cursor, badge: bc && `${bc.backgroundColor} ${bc.color} ${bc.padding} ${bc.fontSize}` };
    }) : [];
    return {
      mirror: box ? { box: [Math.round(r.width), Math.round(r.height)], head: head.innerText.split('\n'), headPad: getComputedStyle(head).padding, empty: [...box.querySelectorAll('div')].map((d) => d.innerText.trim()).find((t) => /qeydi yoxdur/.test(t)), rows } : null,
      hasStrip: /Anbar dəyəri:/.test(txt),
      hasStateCards: /Yararsız/.test(txt) && /Anbarda/.test(txt),
      hasSearch: !!v.querySelector('input[placeholder*="Axtar"], input[placeholder*="axtar"]'),
      hasFooter: /fiziki|ikili uçot/.test(txt) && /Qeyd:/.test(txt),
    };
  });
const cardStyle = async (label) => (await card(label)).evaluate((d) => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return [d.innerText.split('\n').join(' | '), c.backgroundColor, c.borderTopColor, c.borderLeftColor, Math.round(r.width), Math.round(r.height)]; });

show('C0 before', await page());
show('C0 texnika card', await cardStyle('Texnika'));
await (await card('Texnika')).click(); await p.waitForTimeout(500);
show('C1 Texnika on', await page());
show('C1 card', await cardStyle('Texnika'));
await (await card('Aqreqat')).click(); await p.waitForTimeout(500);
show('C2 Aqreqat on', await page());
await (await card('Aqreqat')).click(); await p.waitForTimeout(500);
show('C3 Aqreqat off', (await page()).mirror);
await (await card('Texnika')).click(); await p.waitForTimeout(500);
show('C4a Texnika again', (await page()).mirror?.head);
await (await card('İnventar')).click(); await p.waitForTimeout(500);
show('C4 Texnika then İnventar', [(await page()).mirror, (await page()).hasStrip]);
await (await card('Texnika')).click(); await p.waitForTimeout(500);
const row = p.locator('.agri-row', { hasText: 'Reyestrdə bax' }).first();
if (await row.count()) {
  await row.click(); await p.waitForTimeout(800);
  show('C5 after row click', await p.evaluate(() => (document.querySelector('.agri-view')?.innerText ?? '').split(/\n/).filter(Boolean).slice(0, 6)));
}
await browser.close();
