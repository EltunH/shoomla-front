// S3 B6 (audit D-5) app side: «Yeni məsrəf» split lines with the kvartal group options, as `proto.mjs` of this folder.
// Dev server 5173 (MSW). A page load resets the mock DB.
// Usage: node scripts/parity/s3-b6/app.mjs [width] [email]
import { chromium, login, show, pickFarm } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();

const drawerOf = (p) => p.getByRole('dialog', { name: 'Yeni məsrəf' });
async function options(p, box) {
  await box.click();
  await p.waitForTimeout(300);
  const items = await p.getByRole('listbox').getByRole('option').allInnerTexts();
  return items.map((x) => x.trim());
}
async function pick(p, box, text) {
  await box.click();
  await p.waitForTimeout(250);
  await p.getByRole('listbox').getByRole('option', { name: text, exact: true }).click();
  await p.waitForTimeout(500);
}
const lineBox = (d, n) => d.getByRole('combobox', { name: `Kvartal — sətir ${n}` });
async function openSplit(p) {
  await p.getByRole('button', { name: /Yeni məsrəf/ }).first().click();
  const d = drawerOf(p);
  await d.waitFor();
  await d.getByRole('button', { name: 'Kvartal üzrə bölgü' }).click();
  await p.waitForTimeout(400);
  return d;
}

try {
  const p = await login(browser, { width, email, path: '/finance?tab=opex' });
  const d = await openSplit(p);
  const all = await options(p, lineBox(d, 1));
  show('O1 options', all);
  await p.keyboard.press('Escape');
  const almaGroup = all.find((x) => x.startsWith('Alma bağı — bütün'));
  const farmGroup = all.find((x) => x.startsWith('Quba Bağı — bütün'));
  await pick(p, lineBox(d, 1), almaGroup);
  show('O2 hint', await d.getByText(/^Bütün kvartallara aiddir/).allInnerTexts());
  show('O2 rows input count', await d.getByRole('textbox', { name: 'Cərgə — sətir 1' }).count());
  const sort = d.getByRole('combobox', { name: /sətir 1/ }).nth(1);
  show('O2 group sorts', await options(p, sort).catch(() => 'no sort picker'));
  await p.keyboard.press('Escape');
  await d.getByRole('textbox', { name: /Məbləğ — sətir 1/ }).fill('30');
  await d.getByRole('button', { name: /Kvartal əlavə et/ }).click();
  await pick(p, lineBox(d, 2), farmGroup);
  await d.getByRole('textbox', { name: /Məbləğ — sətir 2/ }).fill('20');
  await p.waitForTimeout(900);
  show('O3 CƏMİ', (await d.innerText()).split('\n').filter((x, i, a) => a[i - 1]?.trim() === 'CƏMİ'));
  await d.getByRole('textbox', { name: /Məbləğ — sətir 1/ }).fill('');
  await pick(p, lineBox(d, 1), 'Alma bağı · 1-ci kvartal');
  show('O4 back to a kvartal: rows input', await d.getByRole('textbox', { name: /Cərgə — sətir 1/ }).count());
  await d.getByRole('textbox', { name: /Məbləğ — sətir 1/ }).fill('30');
  await pick(p, lineBox(d, 1), almaGroup);
  for (const label of [/^Tapşırıq verən/, /^Ödəyən/]) {
    const box = d.getByRole('combobox', { name: label });
    await box.click();
    await p.waitForTimeout(250);
    await p.getByRole('listbox').getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  await p.waitForTimeout(800);
  await d.getByRole('button', { name: 'Məsrəfi qeyd et' }).click();
  await p.waitForTimeout(1500);
  show('S1 drawer open', await drawerOf(p).count());
  show(
    'S1 rows with bütün',
    (await p.locator('main').innerText()).split('\n').filter((x) => /bütün kvartallar/.test(x)),
  );
  await p.context().close();
  const q = await login(browser, { width, email: 'yeni@shoomla.az', path: '/finance?tab=opex' });
  const e = await openSplit(q);
  show('O5 empty farm options', await options(q, lineBox(e, 1)));
  await q.context().close();
  const r = await login(browser, { width, email, path: '/finance?tab=opex' });
  await pickFarm(r, 'Şamaxı Bağı');
  const f = await openSplit(r);
  show('O6 Şamaxı options', await options(r, lineBox(f, 1)));
  await r.context().close();
} finally {
  await browser.close();
}
