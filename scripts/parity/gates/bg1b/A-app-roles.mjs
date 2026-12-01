// Gate BG1b checker A: Registry «İşçilər» per role and «Bütün bağlar» (RS1a S-25, S-26), app side, MSW mock.
// For each login: the Reyestr nav item, the staff route, header lines, columns, rows, write controls, detail buttons.
// A «RELOAD» line voids the run. Usage: node scripts/parity/gates/bg1b/A-app-roles.mjs [width=1280] [emails comma list]
import { start, show, wait, dlg, lines, pickFarm } from '../../s3-rc/rcx-lib.mjs';
import { launchLocked } from './lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'muhasib,menecer,baxis,aqronom,operator,sezonbaxis,teskilat,bos,yeni,sezon,sahib-all').split(',');
const browser = await launchLocked();

const state = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const vis = (e) => e.getClientRects().length > 0;
  const table = [...main.querySelectorAll('table')].filter(vis).at(-1);
  return {
    url: location.pathname,
    heads: table ? [...table.querySelectorAll('th')].map((t) => t.innerText.trim()) : [],
    rows: table ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim().replace(/\n+/g, ' / ')).join(' ¦ ')) : [],
    cards: [...main.querySelectorAll('ul[aria-label] > li')].map((li) => li.innerText.trim().replace(/\n+/g, ' | ')),
    switches: main.querySelectorAll('[role=switch]').length,
    pencils: main.querySelectorAll('button[title="Redaktə et"]').length,
    kassaButtons: [...main.querySelectorAll('button[title^="Kassa icazəsi"]')].length,
    primary: [...main.querySelectorAll('button')].filter((b) => b.innerText.trim() === 'Yeni işçi').length,
  };
});

try {
  for (const who of emails) {
    const all = who === 'sahib-all';
    const email = `${all ? 'sahib' : who}@shoomla.az`;
    const p = await start(browser, '/registry/customers', width, email);
    const navItem = await p.locator('aside a[href="/registry"], aside a[href^="/registry"]').count();
    show(`R ${who} nav registry links`, navItem);
    await p.evaluate(() => { history.pushState({}, '', '/registry/staff'); dispatchEvent(new PopStateEvent('popstate')); });
    await wait(p, 1200);
    if (all) await pickFarm(p, 'Bütün bağlar');
    show(`R ${who} header`, await lines(p, /^(İşçilər|Reyestr · \d+ qeyd|Yeni işçi|Bu modulda.*|Bütün bağlar — .*|Adlı heyət.*|Giriş.*|İcazə.*)$/));
    show(`R ${who} farm`, await p.locator('header').innerText().then((t) => t.split('\n').filter((l) => /Bağ|bağlar/.test(l)).slice(0, 2)).catch(() => null));
    const s = await state(p);
    show(`R ${who} state`, s);
    if (s.rows.length) {
      await p.locator('main table tbody tr').first().locator('td').nth(1).click(); await wait(p, 600);
      show(`R ${who} detail buttons`, await dlg(p).locator('button').evaluateAll((a) => a.map((b) => b.innerText.trim() || b.getAttribute('aria-label'))).catch(() => 'no dialog'));
      await p.keyboard.press('Escape'); await wait(p, 300);
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
