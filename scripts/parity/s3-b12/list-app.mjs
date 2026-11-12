// S3 B12 land list on the app today (MSW mock), per demo login and orchard, at one width: KPI cards (and which are
// «tezliklə»), the ledger header, orchard header, fruit group headers, first rows, the global «Daha çox» button.
// Read-only: no click besides the orchard switcher.
// Usage: node scripts/parity/s3-b12/list-app.mjs [width] [login ...]   (logins: sahib menecer muhasib aqronom operator baxis yeni)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const logins = process.argv.slice(3).length ? process.argv.slice(3) : ['sahib', 'menecer', 'muhasib', 'aqronom', 'operator', 'baxis', 'yeni'];
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function appFarm(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
const read = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const vis = (e) => e.offsetParent !== null;
  const soon = [...main.querySelectorAll('[aria-disabled="true"], [data-coming-soon], [title*="ezliklə"]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).slice(0, 4);
  const grid = [...main.querySelectorAll('div')].find((d) => vis(d) && getComputedStyle(d).display === 'grid' && /Ümumi sahə|Sahə/.test(d.innerText));
  const kpi = grid ? { cols: getComputedStyle(grid).gridTemplateColumns, cards: [...grid.children].map((c) => c.innerText.split('\n').map((t) => t.trim()).filter(Boolean)) } : null;
  const head = [...main.querySelectorAll('thead th')].filter(vis).map((t) => t.innerText.trim());
  const groups = [...main.querySelectorAll('th[scope=colgroup], th[scope=rowgroup], h3')].filter(vis).map((t) => t.innerText.replace(/\s+/g, ' ').trim());
  const rows = [...main.querySelectorAll('tbody tr')].filter((r) => vis(r) && r.querySelectorAll('td').length).slice(0, 3).map((r) => [...r.cells].map((c) => c.innerText.trim()).join(' | '));
  const cards = [...main.querySelectorAll('li')].filter(vis).slice(0, 3).map((li) => li.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | '));
  const more = [...main.querySelectorAll('button')].filter((b) => vis(b) && /Daha çox|göstər|Göstər/.test(b.innerText)).map((b) => b.innerText.trim());
  const callouts = [...main.querySelectorAll('[role=note], [role=status], p')].filter((e) => vis(e) && /yalnız baxış|Bütün bağlar|bağ seçin|hələ/i.test(e.innerText)).map((e) => e.innerText.trim()).slice(0, 3);
  return { kpi, soon, head, groups, rows, cards, more, callouts };
});

try {
  for (const who of logins) {
    const p = await openApp(browser, '/orchards', width, 900, `${who}@shoomla.az`);
    await p.waitForTimeout(1500);
    const farms = who === 'yeni' ? ['Test Bağı', 'Bütün bağlar'] : ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar'];
    for (const [i, farm] of farms.entries()) {
      if (i > 0 || who === 'yeni') await appFarm(p, farm).catch((e) => show(`${who} ${farm} switch failed`, String(e).slice(0, 120)));
      show(`${who} ${farm}`, await read(p));
    }
    await p.context().close();
  }
} finally {
  await browser.close();
}
