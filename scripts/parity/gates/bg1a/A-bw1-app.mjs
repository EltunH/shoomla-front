// Gate BG1a round 1, checker A: BW1 «oxşar ad var» note on the 9 catalogue forms (registry-names-bw1.md B-1 .. B-10).
// Per tab: the first and the last row name as shown (first = a system row on most tabs, last = a user row); in «Yeni …»
// type name + «.» (similar), the name in capitals (equal key), one letter (no request), then clear (note goes); the note
// box against the name input, its colour, the save state, the similarTo requests. Then units with similarTo aborted
// (B-8) and the edit of a user unit with its own name (B-7). Nothing is saved.
// Usage: node scripts/parity/gates/bg1a/A-bw1-app.mjs [width=1280]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const TABS = [
  ['units', 'Yeni vahid'],
  ['products', 'Yeni məhsul'],
  ['varieties', 'Yeni sort'],
  ['tasks', 'Yeni əməliyyat'],
  ['materials', 'Yeni material'],
  ['categories', 'Yeni kateqoriya'],
  ['staff', 'Yeni işçi'],
  ['workers', 'Yeni kateqoriya'],
  ['customers', 'Yeni müştəri'],
];
const browser = await chromium.launch();
const go = async (p, to) => {
  await p.evaluate((path) => { history.pushState({}, '', path); dispatchEvent(new PopStateEvent('popstate')); }, to);
  await wait(p, 1500);
};
const measure = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const note = d?.querySelector('p[role=status]');
    const input = d?.querySelector('input');
    const save = [...(d?.querySelectorAll('button') ?? [])].find((b) => /Əlavə et|Yadda saxla/.test(b.innerText));
    const r = (e) => e?.getBoundingClientRect();
    return {
      note: note?.innerText ?? null,
      gap: note ? Math.round(r(note).y - r(input).bottom) : null,
      left: note ? Math.round(r(note).x - r(input).x) : null,
      color: note ? getComputedStyle(note).color : null,
      saveOn: save ? !save.disabled : null,
      overflowX: d ? d.scrollWidth > d.clientWidth : null,
    };
  });
const names = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const trs = [...document.querySelectorAll('main tbody tr')].filter(vis);
    const cell = (tr) => tr.querySelector('td')?.innerText.split('\n')[0].trim();
    if (trs.length) return [cell(trs[0]), cell(trs.at(-1))];
    const lis = [...document.querySelectorAll('main ul > li')].filter(vis);
    return [lis[0], lis.at(-1)].map((li) => li?.innerText.split('\n')[0].trim());
  });
try {
  const p = await openApp(browser, '/registry/units', width);
  const sim = [];
  p.on('request', (r) => r.url().includes('similarTo=') && sim.push(decodeURIComponent(new URL(r.url()).search)));
  await wait(p, 1000);
  for (const [tab, title] of TABS) {
    await go(p, `/registry/${tab}`);
    const [first, last] = await names(p);
    for (const name of [...new Set([first, last])]) {
      try {
        await p.getByRole('button', { name: title }).first().click(); await wait(p, 600);
        const input = p.locator('[role=dialog]').last().locator('input').first();
        sim.length = 0;
        await input.fill(name.slice(0, 1)); await wait(p, 700);
        const oneChar = sim.length;
        await input.fill(`${name}.`); await wait(p, 1000);
        const similar = await measure(p);
        await input.fill(name.toLocaleUpperCase('az')); await wait(p, 1000);
        const caps = (await measure(p)).note;
        await input.fill(''); await wait(p, 600);
        const cleared = (await measure(p)).note;
        show(`${width} ${tab} «${name}»`, { oneCharRequests: oneChar, similar, capsNote: caps, clearedNote: cleared, requests: sim.slice(-3) });
        await p.keyboard.press('Escape'); await wait(p, 400);
      } catch (e) {
        show(`${width} ${tab} «${name}» FAILED`, String(e).split('\n')[0]);
        await p.keyboard.press('Escape').catch(() => {});
      }
    }
  }
  // B-8: similarTo fails → no note, the form still saves.
  await go(p, '/registry/units');
  await p.route('**/v1/units?*similarTo=*', (route) => route.fulfill({ status: 500, body: '{}' }));
  await p.getByRole('button', { name: 'Yeni vahid' }).click(); await wait(p, 500);
  const d = p.locator('[role=dialog]').last();
  await d.locator('input').nth(0).fill('Kilo gram'); await d.locator('input').nth(1).fill('kg'); await wait(p, 1000);
  show('B-8 similarTo 500', await measure(p));
  await p.keyboard.press('Escape'); await wait(p);
  await p.unroute('**/v1/units?*similarTo=*');
  // B-7: edit a user unit, own name unchanged (and «dest» typed when «dəst» exists).
  const pencil = p.locator('main tr', { has: p.getByRole('button', { name: 'test', exact: true }) }).getByRole('button', { name: 'Redaktə et' });
  const card = p.locator('main ul > li', { has: p.getByText('test', { exact: true }) }).getByRole('button', { name: 'Redaktə', exact: true });
  await ((await pencil.locator('visible=true').count()) ? pencil : card).first().click(); await wait(p, 1200);
  show('B-7 own name', await measure(p));
  await p.locator('[role=dialog]').last().locator('input').first().fill('tests'); await wait(p, 1000);
  show('B-7 «tests»', await measure(p));
} finally {
  await browser.close();
}
