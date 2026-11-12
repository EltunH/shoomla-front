// S3 B12b gate round 2 (G-1 re-check): does the land list «Meyvə · Sort» cell and band follow a loss and a loss void
// made in Əkmələr, read within the 30 s staleTime (nav links only, the mock db lives in the page)?
// sahib, Quba Bağı «1-ci kvartal»: record a loss of every live tree of one sort, back to the list, read the row; then
// void that loss (trash icon on the history tab, reason), back to the list, read the row again.
// Usage: node scripts/parity/s3-b12/gate2-b12b-writes.mjs [width] [variety]   defaults: 1280 Rozblov
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const variety = process.argv[3] ?? 'Rozblov';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const TRASH = 'Yanlış yazılmış itki qeydini sil — canlı say geri qayıdır, audit izi qalır';
const browser = await chromium.launch();

const rowOf = (p) =>
  p.evaluate(() => {
    const row = [...document.querySelectorAll('main tr')].find((tr) => tr.innerText.trim().startsWith('1-ci kvartal'));
    if (!row) return null;
    const band = row.querySelector('[data-testid="variety-band"]');
    // The KPI row and group headings (fruit headings carry the group totals) around the row, to see they still render.
    const main = document.querySelector('main').innerText;
    const kpi = main.slice(main.indexOf('Kvartal'), main.indexOf('Kvartal') + 140).replace(/\s+/g, ' ');
    const groups = [...document.querySelectorAll('main tr')].map((tr) => tr.innerText.trim().split('\n')[0]).filter((t) => /BAĞI|bağı/i.test(t)).map((t, i, a) => t.replace(/\s+/g, ' '));
    const errors = /Məlumat yüklənmədi/.test(main);
    return {
      kpi,
      groups,
      errors,
      text: row.children[1]?.innerText.trim(),
      band: band ? [...band.children].map((s) => `${getComputedStyle(s).flexGrow}:${getComputedStyle(s).backgroundColor}`) : null,
    };
  });

try {
  const p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  const t0 = Date.now();
  const sec = () => Math.round((Date.now() - t0) / 1000);
  show('before', await rowOf(p));

  await p.locator('a[href="/plantings"]').first().click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(800);
  const panel = p.getByRole('region', { name: 'Alma · 1-ci kvartal' });
  await panel.getByRole('button', { name: new RegExp(variety) }).first().click();
  await p.waitForTimeout(500);
  show('planting card', (await panel.innerText()).replace(/\s+/g, ' ').slice(0, 500));
  await panel.getByRole('button', { name: 'İtki / köçür' }).click();
  await p.waitForTimeout(600);
  const dialog = p.getByRole('dialog', { name: 'Ağac itkisi / köçürmə' });
  const dtext = (await dialog.innerText()).replace(/\s+/g, ' ');
  show('loss dialog', dtext.slice(0, 400));
  const live = Number((dtext.match(/HAZIRDA\s+([\d\s]+?)\s*ağac/i) ?? [])[1]?.replace(/\s/g, ''));
  show('live trees read', live);
  await dialog.getByLabel('İtən ağac sayı').fill(String(live));
  await dialog.getByRole('button', { name: 'İtkini qeyd et' }).click();
  await p.waitForTimeout(1500);
  show('dialog after save', (await p.getByRole('dialog').count()) ? (await p.getByRole('dialog').innerText()).slice(0, 200) : 'closed');

  await p.locator('a[href="/orchards"]').first().click();
  await p.waitForTimeout(1500);
  show(`after loss (${sec()} s)`, await rowOf(p));

  // Void the loss just recorded (newest first on the history tab).
  await p.locator('a[href="/plantings"]').first().click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: '1-ci kvartal' }).first().click();
  await p.waitForTimeout(800);
  await p.getByRole('region', { name: 'Alma · 1-ci kvartal' }).getByText('Tarixçə', { exact: true }).first().click();
  await p.waitForTimeout(800);
  const trash = p.locator(`button[title="${TRASH}"]`);
  show('trash count', await trash.count());
  const rows = await trash.evaluateAll((els) =>
    els.map((e) => {
      let n = e;
      while (n.parentElement && n.parentElement.innerText.length < 160) n = n.parentElement;
      return n.innerText.replace(/\s+/g, ' ');
    }),
  );
  show('loss rows', rows);
  const index = rows.findIndex((r) => r.includes(variety) && r.includes(String(live)));
  await trash.nth(index < 0 ? 0 : index).click();
  await p.waitForTimeout(600);
  const vd = p.getByRole('dialog');
  show('void dialog', (await vd.innerText()).replace(/\s+/g, ' ').slice(0, 300));
  await vd.getByLabel(/Səbəb/).first().fill('Gate yoxlaması');
  await vd.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await p.waitForTimeout(1500);
  show('dialog after void', (await p.getByRole('dialog').count()) ? (await p.getByRole('dialog').innerText()).slice(0, 200) : 'closed');
  await p.locator('a[href="/orchards"]').first().click();
  await p.waitForTimeout(1500);
  show(`after void (${sec()} s)`, await rowOf(p));
} finally {
  await browser.close();
}
