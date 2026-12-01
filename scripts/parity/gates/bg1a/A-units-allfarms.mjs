// Gate BG1a round 1, checker A: «Bütün bağlar» on «Vahidlər» (teskilat@, sahib@ after picking it), the read-only banner
// text (muhasib@), and yeni@'s create answer (403 FORBIDDEN_SCOPE: which message the user sees).
// Usage: node scripts/parity/gates/bg1a/A-units-allfarms.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const main = document.querySelector('main');
    return {
      farm: [...document.querySelectorAll('header button, header select, [aria-label*="ağ"]')].filter(vis).map((e) => (e.innerText || e.value || '').trim().slice(0, 40)).filter(Boolean).slice(0, 4),
      primary: [...main.querySelectorAll('button')].filter(vis).some((b) => /Yeni vahid/.test(b.innerText)),
      switches: [...main.querySelectorAll('[role=switch]')].filter(vis).length,
      pencils: [...main.querySelectorAll('button[title="Redaktə et"]')].filter(vis).length,
      th: [...main.querySelectorAll('th')].filter(vis).map((t) => t.innerText.trim()),
      lead: main.innerText.split('\n').filter(Boolean).slice(0, 6),
      statusCells: [...main.querySelectorAll('tbody tr')].filter(vis).slice(9, 16).map((tr) => tr.querySelectorAll('td')[3]?.innerText.trim() ?? null),
    };
  });
try {
  for (const who of ['teskilat', 'sahib']) {
    const p = await openApp(browser, '/registry/units', width, 900, `${who}@shoomla.az`);
    await wait(p, 1200);
    console.log(`== ${who} @${width}`);
    show('initial', await state(p));
    // Pick «Bütün bağlar» in the farm switcher.
    const opener = p.getByRole('button', { name: /bağ|Bağ/ }).locator('visible=true').first();
    show('switcher label', await opener.innerText().catch(() => null));
    await opener.click().catch(() => {}); await wait(p, 500);
    const all = p.getByRole('option', { name: /Bütün bağlar/ }).or(p.getByRole('menuitem', { name: /Bütün bağlar/ })).or(p.getByRole('menuitemradio', { name: /Bütün bağlar/ })).first();
    if (await all.count()) { await all.click(); await wait(p, 1200); } else show('no «Bütün bağlar» option', await p.evaluate(() => [...document.querySelectorAll('[role=option],[role=menuitem],[role=menuitemradio]')].map((e) => e.innerText.trim())));
    show('after «Bütün bağlar»', await state(p));
    await p.context().close();
  }
  const m = await openApp(browser, '/registry/units', width, 900, 'muhasib@shoomla.az');
  await wait(m, 1200);
  show('muhasib banner', await m.evaluate(() => document.querySelector('main').innerText.match(/[^\n]*yalnız baxış[^\n]*/g)));
  await m.context().close();
  const y = await openApp(browser, '/registry/units', width, 900, 'yeni@shoomla.az');
  await wait(y, 1200);
  await y.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(y, 500);
  const d = y.locator('[role=dialog]').last();
  await d.locator('input').nth(0).fill('Kisə'); await d.locator('input').nth(1).fill('ks');
  await d.getByRole('button', { name: 'Əlavə et' }).click(); await wait(y, 1200);
  show('yeni create', { dialogOpen: await y.locator('[role=dialog]').count(), toasts: await y.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert], [data-sonner-toast], li[role]')].map((t) => t.innerText.trim()).filter(Boolean)), dialog: await y.locator('[role=dialog]').last().innerText().then((x) => x.replace(/\s+/g, ' ')), bodyTail: await y.evaluate(() => document.body.innerText.slice(-300)) });
  await y.context().close();
} finally {
  await browser.close();
}
