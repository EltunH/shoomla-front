// S3 B7 (audit Y-1, Y-3) app side: the Maya R-07g suffix and the archived-season view, as `proto.mjs` of this folder.
// Dev server 5173 (MSW). A page load resets the mock DB, so the run moves inside the app (no reload).
// Usage: node scripts/parity/s3-b7/app.mjs [width] [email]
import { chromium, login, show, pickFarm } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();

const head = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((e) => /Maya dəyəri/.test(e.innerText));
    const row = h?.parentElement;
    return row ? row.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : null;
  });
const chip = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[role="group"]')]
      .filter((e) => /ARXİV|ARCHIVE/.test(e.innerText))
      .map((e) => {
        const c = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        const badge = [...e.querySelectorAll('span')].find((s) => /^(ARXİV|ARCHIVE)$/.test(s.innerText));
        const b = e.querySelector('button');
        const bs = b && getComputedStyle(b);
        const bc = badge && getComputedStyle(badge);
        return {
          text: e.innerText.replace(/\s+/g, ' '),
          box: `${Math.round(r.width)}x${Math.round(r.height)}`,
          pad: c.padding, radius: c.borderRadius, font: `${c.fontSize}/${c.fontWeight}`, color: c.color, bg: c.backgroundColor, border: c.borderTopColor,
          badge: bc && `${bc.fontSize}/${bc.fontWeight} ${bc.backgroundColor} r${bc.borderRadius}`,
          button: bs && `${bs.fontSize}/${bs.fontWeight} ${bs.color} ${bs.backgroundColor} ${bs.borderTopColor} ${bs.padding} r${bs.borderRadius}`,
        };
      }),
  );
const fruits = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /sort/.test(b.innerText) && /kq/.test(b.innerText) && /₼/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
const kvRows = (p) =>
  p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^Alma bağı · Kvartal \d|^Şaftalı bağı · Kvartal \d/.test(b.innerText.trim()) && /₼/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ')));
const sortTable = (p) =>
  p.evaluate(() => [...document.querySelectorAll('table')].filter((t) => t.offsetParent && /Hədəfli|HƏDƏFLİ/i.test(t.innerText)).map((t) => [...t.querySelectorAll('tr')].map((r) => r.innerText.replace(/\s+/g, ' '))));

try {
  const p = await login(browser, { width, email, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(800);
  show('C0 head', await head(p));
  show('C1 kvartal rows', await kvRows(p));
  for (const n of [1, 3]) {
    await p.getByRole('button', { name: new RegExp(`Alma bağı · Kvartal ${n}`) }).first().click();
    await p.waitForTimeout(400);
    show(`C2 kvartal ${n} sort table`, await sortTable(p));
  }
  show('C3 fruits', await fruits(p));

  // Archive: Əkmələr › Sezonları idarə et › Arxiv › Mayaya bax (inside the app, no reload).
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Arxiv: 1 bağlı sezon/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByRole('link', { name: 'Mayaya bax' }).first().click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(1000);
  show('A2 head', await head(p));
  show('A2 chip', await chip(p));
  show('A2 fruits', await fruits(p));
  show('A2 kvartal rows', await kvRows(p));
  // Gate G-1: back on Əkmələr › Sezonlar with the view on.
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.waitForTimeout(800);
  show('G1 Sezonlar with the view', await p.evaluate(() => {
    const r = [...document.querySelectorAll('section')].find((e) => /Sezonlar/.test(e.innerText) && /mayaya|arxiv sezonu/.test(e.innerText));
    return r ? r.innerText.split(/\n/).map((x) => x.trim()).filter((x) => /mayaya|arxiv sezonu|^Golden|^Fuji|kq|—/.test(x)).slice(0, 14) : null;
  }));
  await p.getByRole('button', { name: /^Golden/ }).first().click();
  await p.waitForTimeout(500);
  show('G1 sort modal', await p.evaluate(() => document.querySelector('[role="dialog"]')?.innerText.split(/\n/).slice(0, 4)));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  // Back to the Maya tab inside the app (a reload would reset the mock DB and the view).
  await p.getByRole('link', { name: 'Maliyyə' }).first().click();
  await p.waitForTimeout(800);
  await p.getByRole('link', { name: 'Maya', exact: true }).first().click().catch(() => p.getByRole('button', { name: 'Maya', exact: true }).first().click());
  await p.waitForTimeout(1200);
  await pickFarm(p, 'Şamaxı');
  show('A3 other farm', { head: await head(p), chip: await chip(p) });
  await pickFarm(p, 'Bütün bağlar');
  show('A4 all farms', { head: await head(p), chip: (await chip(p)).map((c) => c.text) });
  await pickFarm(p, 'Quba');
  await p.getByRole('button', { name: 'Cari sezona qayıt' }).click();
  await p.waitForTimeout(800);
  show('A5 after back', { head: await head(p), chip: await chip(p), fruits: await fruits(p) });
  await p.context().close();
} finally {
  await browser.close();
}
